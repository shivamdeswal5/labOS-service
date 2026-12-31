import { Inject, Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { LabCreatedEvent } from 'src/modules/labs/domain/lab/events/lab-created.event';
import {
  ISubscriptionRepository,
  SUBSCRIPTION_REPOSITORY_TOKEN,
} from '../../domain/subscription/interfaces/subscription-repository.interface';
import {
  IPlanRepository,
  PLAN_REPOSITORY_TOKEN,
} from '../../domain/plan/interfaces/plan-repository.interface';
import { BillingCycleEnum, PlanSlugEnum } from '../../domain/enums/platform-billing.enums';
import { newTrial } from '../../domain/subscription/new-trial';

@Injectable()
export class LabCreatedProvisionSubscriptionListener {
  private readonly logger = new Logger(LabCreatedProvisionSubscriptionListener.name);

  constructor(
    @Inject(SUBSCRIPTION_REPOSITORY_TOKEN)
    private readonly subRepo: ISubscriptionRepository,
    @Inject(PLAN_REPOSITORY_TOKEN)
    private readonly planRepo: IPlanRepository,
  ) {}

  @OnEvent('lab.created')
  async handleLabCreated(event: LabCreatedEvent): Promise<void> {
    try {
      // 1. Idempotency guard: prevent duplicate trial provisioning
      const existing = await this.subRepo.findByLabId(event.labId);
      if (existing) {
        this.logger.log(
          `[Subscription Provisioning] Lab ${event.labId} already has subscription ${existing.id}. Skipping.`,
        );
        return;
      }

      // 2. Resolve Plan with safe fallback to STARTER
      let targetSlug = PlanSlugEnum.STARTER;
      if (
        event.planSlug &&
        Object.values(PlanSlugEnum).includes(event.planSlug.toUpperCase() as PlanSlugEnum)
      ) {
        targetSlug = event.planSlug.toUpperCase() as PlanSlugEnum;
      }

      let plan = await this.planRepo.findBySlug(targetSlug);
      if (!plan) {
        this.logger.warn(
          `Requested plan ${targetSlug} not found. Falling back to ${PlanSlugEnum.STARTER}.`,
        );
        plan = await this.planRepo.findBySlug(PlanSlugEnum.STARTER);
      }

      if (!plan) {
        this.logger.error(`Critical: Default ${PlanSlugEnum.STARTER} plan not found in database.`);
        return;
      }

      // 3. Resolve Billing Cycle
      const billingCycle =
        event.billingCycle?.toUpperCase() === 'YEARLY'
          ? BillingCycleEnum.YEARLY
          : BillingCycleEnum.MONTHLY;

      // 4. Start the free trial
      await this.subRepo.save(this.subRepo.create(newTrial({ labId: event.labId, planId: plan.id, billingCycle })));

      this.logger.log(
        `[Trial Started] Lab: ${event.labId} | Plan: ${plan.slug}`,
      );
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      this.logger.error(
        `Failed to provision subscription for newly created lab ${event.labId}: ${message}`,
      );
    }
  }
}
