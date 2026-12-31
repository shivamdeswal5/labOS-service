import { Inject, Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { DataSource, EntityManager, QueryFailedError } from 'typeorm';
import { IPlanRepository, PLAN_REPOSITORY_TOKEN } from '../../domain/plan/interfaces/plan-repository.interface';
import { EventsGateway } from 'src/modules/websockets/infrastructure/gateways/events.gateway';
import { RealtimeRoomBuilder } from 'src/modules/websockets/contracts/realtime-room.builder';
import { RealtimeChannelEnum } from 'src/modules/websockets/contracts/enums/realtime-channel.enum';
import { AdminAction } from '../../domain/entities/admin-action.entity';
import { PlatformPayment } from '../../domain/entities/platform-payment.entity';
import { PlatformPlan } from '../../domain/entities/platform-plan.entity';
import { SubscriptionInvoice } from '../../domain/entities/subscription-invoice.entity';
import { TenantSubscription } from '../../domain/entities/tenant-subscription.entity';
import { AdminActionEnum } from '../../domain/enums/admin-action.enum';
import {
  SubscriptionStatusEnum,
  BillingCycleEnum,
  MANUAL_UTR,
  PaymentProviderEnum,
  PaymentStatusEnum,
} from '../../domain/enums/platform-billing.enums';
import { DuplicateUtrException, PlanNotFoundException } from '../../domain/exceptions/platform-billing.exceptions';
import { nextInvoiceNumber } from '../../infrastructure/database/queries/next-invoice-number';
import { AdminManualActivationCommand } from './admin-manual-activation.command';

const DAY_MS = 24 * 60 * 60 * 1000;
const UNIQUE_VIOLATION = '23505';

export interface AdminManualActivationResult {
  success: boolean;
  paymentId: string;
  subscriptionId: string;
  invoiceNumber: string;
  planName: string;
  periodEnd: string;
}

/** Starts or extends a plan that was paid by bank transfer. */
@Injectable()
export class AdminManualActivationHandler {
  private readonly logger = new Logger(AdminManualActivationHandler.name);

  constructor(
    private readonly dataSource: DataSource,
    @Inject(PLAN_REPOSITORY_TOKEN)
    private readonly planRepo: IPlanRepository,
    private readonly eventsGateway: EventsGateway,
  ) {}

  async execute(command: AdminManualActivationCommand): Promise<AdminManualActivationResult> {
    const { planSlug, utrNumber } = command.dto;
    const plan = await this.planRepo.findBySlug(planSlug);
    if (!plan) throw new PlanNotFoundException(planSlug);

    // The plan, the payment, the invoice and the history line are saved together, or none of them is.
    const result = await this.dataSource
      .transaction((manager) => this.startPlan(manager, command, plan))
      .catch((error: unknown) => {
        // Two approvals of one reference at the same moment: the database lets only the first through.
        if (isReferenceTaken(error)) throw new DuplicateUtrException(utrNumber.trim());
        throw error;
      });

    this.tellLab(command.dto.labId, plan, result.periodEnd);
    return result;
  }

  private async startPlan(
    manager: EntityManager,
    { dto, adminEmail }: AdminManualActivationCommand,
    plan: PlatformPlan,
  ): Promise<AdminManualActivationResult> {
    const payments = manager.getRepository(PlatformPayment);
    const subscriptions = manager.getRepository(TenantSubscription);
    const utr = dto.utrNumber.trim();
    const isYearly = dto.billingCycle === BillingCycleEnum.YEARLY;
    const now = new Date();

    // A reference can be credited once. The lab's own transfer still waiting for this check is what we approve here.
    // The payment is locked before the subscription, in the same order as for online payments.
    const reported = await payments.findOne({ where: { providerPaymentId: utr }, lock: { mode: 'pessimistic_write' } });
    if (reported && (reported.labId !== dto.labId || reported.status !== PaymentStatusEnum.PENDING)) {
      this.logger.warn(`Plan not started: UTR ${utr} already belongs to payment ${reported.id}`);
      throw new DuplicateUtrException(utr);
    }

    // The price the lab was shown when it ordered, unless a different plan is being started.
    const ordered = reported?.paymentDetails;
    const isAsOrdered = ordered?.planSlug === dto.planSlug && ordered?.billingCycle === dto.billingCycle;
    const listPriceInPaise = (isYearly ? plan.yearlyPriceInr : plan.monthlyPriceInr) * 100;
    const amountInPaise = reported && isAsOrdered ? reported.amountInPaise : listPriceInPaise;

    const current = await subscriptions.findOne({ where: { labId: dto.labId }, lock: { mode: 'pessimistic_write' } });
    const periodStart = earlyRenewalStart(current, plan, dto.billingCycle, now) ?? now;
    const periodEnd = new Date(periodStart.getTime() + (isYearly ? 365 : 30) * DAY_MS);
    const subscription = await subscriptions.save(
      Object.assign(current ?? subscriptions.create({ labId: dto.labId, trialStart: now, trialEnd: now }), {
        planId: plan.id,
        status: SubscriptionStatusEnum.ACTIVE,
        billingCycle: dto.billingCycle,
        currentPeriodStart: periodStart,
        currentPeriodEnd: periodEnd,
        gracePeriodEnd: null,
        scheduledPlanId: null,
        scheduledBillingCycle: null,
        scheduledAt: null,
      }),
    );

    const payment = await payments.save(
      Object.assign(reported ?? payments.create({ providerOrderId: `manual_${randomUUID()}` }), {
        labId: dto.labId,
        subscriptionId: subscription.id,
        provider: PaymentProviderEnum.MANUAL,
        providerPaymentId: utr,
        amountInPaise,
        currency: 'INR',
        status: PaymentStatusEnum.SUCCESS,
        paymentMethod: MANUAL_UTR,
        paymentDetails: {
          ...ordered,
          planSlug: plan.slug,
          billingCycle: dto.billingCycle,
          offlineStatus: 'VERIFIED',
          utr,
          approvedBy: adminEmail,
          approvedAt: now.toISOString(),
          // The lab's own remark stays in `notes`.
          approvalNotes: dto.notes ?? null,
        },
      }),
    );

    const amountInr = amountInPaise / 100;
    const invoices = manager.getRepository(SubscriptionInvoice);
    const invoice = await invoices.save(
      invoices.create({
        invoiceNumber: await nextInvoiceNumber(manager, now),
        labId: dto.labId,
        paymentId: payment.id,
        amountInr,
        subtotalInr: amountInr,
        taxAmountInr: 0,
        billingPeriodStart: periodStart,
        billingPeriodEnd: periodEnd,
        status: 'PAID',
      }),
    );

    await manager.getRepository(AdminAction).insert({
      action: AdminActionEnum.PLAN_STARTED,
      labId: dto.labId,
      adminEmail,
      detail: `${plan.name}, ${isYearly ? 'a year' : 'a month'}, ₹${amountInr}, bank reference ${utr}`,
    });

    return {
      success: true,
      paymentId: payment.id,
      subscriptionId: subscription.id,
      invoiceNumber: invoice.invoiceNumber,
      planName: plan.name,
      periodEnd: periodEnd.toISOString(),
    };
  }

  /** Unlocks the lab's open screens. The plan is already saved, so a failure here must not look like a failed payment. */
  private tellLab(labId: string, plan: PlatformPlan, currentPeriodEnd: string): void {
    try {
      this.eventsGateway.publishToClients({
        channels: [RealtimeRoomBuilder.lab(labId)],
        event: RealtimeChannelEnum.SUBSCRIPTION_ACTIVATED,
        timestamp: new Date().toISOString(),
        traceId: randomUUID(),
        payload: {
          labId,
          planSlug: plan.slug,
          planName: plan.name,
          currentPeriodEnd,
          status: SubscriptionStatusEnum.ACTIVE,
        },
      });
    } catch (error) {
      this.logger.warn(`The lab was not told live that its plan started: ${(error as Error).message}`);
    }
  }
}

/** Paying early for the same plan adds to the days already paid for, as online renewals do. */
function earlyRenewalStart(
  current: TenantSubscription | null,
  plan: PlatformPlan,
  billingCycle: BillingCycleEnum,
  now: Date,
): Date | null {
  const isSamePaidPlan =
    current?.status === SubscriptionStatusEnum.ACTIVE && current.planId === plan.id && current.billingCycle === billingCycle;
  return isSamePaidPlan && current.currentPeriodEnd && current.currentPeriodEnd > now ? current.currentPeriodEnd : null;
}

const isReferenceTaken = (error: unknown): boolean =>
  error instanceof QueryFailedError &&
  error.driverError.code === UNIQUE_VIOLATION &&
  error.driverError.constraint === 'UQ_platform_payments_provider_payment_id';
