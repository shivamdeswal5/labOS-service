import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PaymentStatusEnum } from '../../domain/enums/platform-billing.enums';
import { AdminRefusePaymentCommand } from './admin-refuse-payment.command';
import { AdminRefusePaymentHandler } from './admin-refuse-payment.handler';

const reportedTransfer = () => ({
  id: 'payment-1',
  labId: 'lab-1',
  status: PaymentStatusEnum.PENDING,
  paymentMethod: 'MANUAL_UTR',
  providerPaymentId: '428190348122',
  amountInPaise: 99900,
  paymentDetails: { planSlug: 'STARTER' },
});

describe('AdminRefusePaymentHandler', () => {
  const paymentRepo = { findById: vi.fn(), save: vi.fn() };
  const adminActions = { record: vi.fn(), findByLabId: vi.fn() };
  const handler = new AdminRefusePaymentHandler(paymentRepo as any, adminActions);
  const command = new AdminRefusePaymentCommand('payment-1', 'Not on our bank statement', 'admin@pathiq.in');

  beforeEach(() => vi.clearAllMocks());

  it('marks the transfer as not received and frees its reference, so the lab can send it again', async () => {
    paymentRepo.findById.mockResolvedValueOnce(reportedTransfer());

    await handler.execute(command);

    expect(paymentRepo.save).toHaveBeenCalledWith(
      expect.objectContaining({
        status: PaymentStatusEnum.FAILED,
        providerPaymentId: null,
        failureReason: 'Not on our bank statement',
        paymentDetails: expect.objectContaining({ planSlug: 'STARTER', refusedBy: 'admin@pathiq.in' }),
      }),
    );
    expect(adminActions.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'PAYMENT_REFUSED', labId: 'lab-1', detail: '₹999, bank reference 428190348122. Not on our bank statement' }),
    );
  });

  it.each([
    ['already received', { status: PaymentStatusEnum.SUCCESS }],
    ['an online order without a transfer', { paymentMethod: null }],
  ])('refuses a payment that is %s', async (_case, change) => {
    paymentRepo.findById.mockResolvedValueOnce({ ...reportedTransfer(), ...change });

    await expect(handler.execute(command)).rejects.toThrow('Only a bank transfer that still waits');
    expect(paymentRepo.save).not.toHaveBeenCalled();
  });
});
