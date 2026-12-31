import { QueryFailedError } from 'typeorm';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminAction } from '../../domain/entities/admin-action.entity';
import { PlatformPayment } from '../../domain/entities/platform-payment.entity';
import { SubscriptionInvoice } from '../../domain/entities/subscription-invoice.entity';
import { TenantSubscription } from '../../domain/entities/tenant-subscription.entity';
import { BillingCycleEnum, PaymentStatusEnum, PlanSlugEnum, SubscriptionStatusEnum } from '../../domain/enums/platform-billing.enums';
import { DuplicateUtrException, PlanNotFoundException } from '../../domain/exceptions/platform-billing.exceptions';
import { AdminManualActivationCommand } from './admin-manual-activation.command';
import { AdminManualActivationHandler } from './admin-manual-activation.handler';

const DAY_MS = 24 * 60 * 60 * 1000;
const GROWTH = { id: 'plan-growth', slug: PlanSlugEnum.GROWTH, name: 'Growth', monthlyPriceInr: 999, yearlyPriceInr: 9990 };

const command = new AdminManualActivationCommand(
  { labId: 'lab-1', planSlug: PlanSlugEnum.GROWTH, billingCycle: BillingCycleEnum.MONTHLY, utrNumber: ' 428190348122 ' },
  'admin@labos.test',
);

describe('AdminManualActivationHandler', () => {
  const table = (id: string) => ({
    findOne: vi.fn().mockResolvedValue(null),
    create: vi.fn((data) => ({ id, ...data })),
    save: vi.fn((data) => Promise.resolve(data)),
    insert: vi.fn(),
  });
  let payments: ReturnType<typeof table>;
  let subscriptions: ReturnType<typeof table>;
  let invoices: ReturnType<typeof table>;
  let actions: ReturnType<typeof table>;
  let dataSource: { transaction: ReturnType<typeof vi.fn> };
  let planRepo: { findBySlug: ReturnType<typeof vi.fn> };
  let gateway: { publishToClients: ReturnType<typeof vi.fn> };
  let handler: AdminManualActivationHandler;

  beforeEach(() => {
    [payments, subscriptions, invoices, actions] = ['payment-1', 'sub-1', 'invoice-1', 'action-1'].map(table);
    const tables = new Map<unknown, unknown>([
      [PlatformPayment, payments],
      [TenantSubscription, subscriptions],
      [SubscriptionInvoice, invoices],
      [AdminAction, actions],
    ]);
    const manager = { getRepository: (entity: unknown) => tables.get(entity), query: vi.fn().mockResolvedValue([{ seq: '100007' }]) };
    dataSource = { transaction: vi.fn(async (work) => work(manager)) };
    planRepo = { findBySlug: vi.fn().mockResolvedValue(GROWTH) };
    gateway = { publishToClients: vi.fn() };
    handler = new AdminManualActivationHandler(dataSource as any, planRepo as any, gateway as any);
  });

  it('refuses a plan that does not exist, before anything is written', async () => {
    planRepo.findBySlug.mockResolvedValue(null);
    await expect(handler.execute(command)).rejects.toThrow(PlanNotFoundException);
    expect(dataSource.transaction).not.toHaveBeenCalled();
  });

  it.each([
    ['already credited', { labId: 'lab-1', status: PaymentStatusEnum.SUCCESS }],
    ['reported by another lab', { labId: 'lab-2', status: PaymentStatusEnum.PENDING }],
  ])('refuses a bank reference %s', async (_, payment) => {
    payments.findOne.mockResolvedValue({ id: 'payment-0', ...payment });
    await expect(handler.execute(command)).rejects.toThrow(DuplicateUtrException);
    expect(subscriptions.save).not.toHaveBeenCalled();
    expect(gateway.publishToClients).not.toHaveBeenCalled();
  });

  it('starts the plan, with the payment, a numbered invoice and a line of history', async () => {
    const result = await handler.execute(command);

    expect(result).toMatchObject({ success: true, planName: 'Growth' });
    expect(result.invoiceNumber).toMatch(/^PATHIQ-INV-\d{4}-100007$/);
    expect(subscriptions.save).toHaveBeenCalledWith(expect.objectContaining({ labId: 'lab-1', planId: GROWTH.id, status: SubscriptionStatusEnum.ACTIVE }));
    expect(payments.save).toHaveBeenCalledWith(
      expect.objectContaining({ providerPaymentId: '428190348122', amountInPaise: 99900, status: PaymentStatusEnum.SUCCESS }),
    );
    expect(invoices.save).toHaveBeenCalledWith(expect.objectContaining({ paymentId: 'payment-1', amountInr: 999 }));
    expect(actions.insert).toHaveBeenCalledWith(expect.objectContaining({ labId: 'lab-1', adminEmail: 'admin@labos.test' }));
    expect(gateway.publishToClients).toHaveBeenCalledOnce();
  });

  it('settles the transfer the lab reported, at the price it was shown', async () => {
    payments.findOne.mockResolvedValue({
      id: 'payment-0',
      labId: 'lab-1',
      status: PaymentStatusEnum.PENDING,
      amountInPaise: 79900,
      paymentDetails: { planSlug: PlanSlugEnum.GROWTH, billingCycle: BillingCycleEnum.MONTHLY, notes: 'Paid by my son' },
    });
    await handler.execute(command);
    expect(payments.create).not.toHaveBeenCalled();
    expect(payments.save).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'payment-0', amountInPaise: 79900, paymentDetails: expect.objectContaining({ notes: 'Paid by my son' }) }),
    );
  });

  it('adds an early renewal to the days already paid for', async () => {
    const paidUntil = new Date(Date.now() + 10 * DAY_MS);
    subscriptions.findOne.mockResolvedValue({
      id: 'sub-1',
      planId: GROWTH.id,
      status: SubscriptionStatusEnum.ACTIVE,
      billingCycle: BillingCycleEnum.MONTHLY,
      currentPeriodEnd: paidUntil,
    });
    const { periodEnd } = await handler.execute(command);
    expect(periodEnd).toBe(new Date(paidUntil.getTime() + 30 * DAY_MS).toISOString());
  });

  it('does not tell the lab when saving fails halfway', async () => {
    invoices.save.mockRejectedValue(new Error('connection lost'));
    await expect(handler.execute(command)).rejects.toThrow('connection lost');
    expect(gateway.publishToClients).not.toHaveBeenCalled();
  });

  it('says that the reference is taken when two approvals arrive together', async () => {
    const taken = Object.assign(new Error(), { code: '23505', constraint: 'UQ_platform_payments_provider_payment_id' });
    dataSource.transaction.mockRejectedValue(new QueryFailedError('INSERT', [], taken));
    await expect(handler.execute(command)).rejects.toThrow(DuplicateUtrException);
  });
});
