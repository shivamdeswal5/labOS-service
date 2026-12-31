import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PaymentStatusEnum } from '../../domain/enums/platform-billing.enums';
import { SubmitOfflinePaymentCommand } from './submit-offline-payment.command';
import { SubmitOfflinePaymentHandler } from './submit-offline-payment.handler';

describe('SubmitOfflinePaymentHandler', () => {
  const paymentRepo = { findByPaymentId: vi.fn(), findByOrderId: vi.fn(), save: vi.fn() };
  const handler = new SubmitOfflinePaymentHandler(paymentRepo as any);
  const command = new SubmitOfflinePaymentCommand('lab-1', { orderId: 'order-1', utrNumber: ' 428190348122 ' });

  beforeEach(() => vi.clearAllMocks());

  it.each([PaymentStatusEnum.SUCCESS, PaymentStatusEnum.REFUNDED])('leaves a payment that is already %s alone', async (status) => {
    paymentRepo.findByOrderId.mockResolvedValueOnce({ labId: 'lab-1', status });

    await expect(handler.execute(command)).rejects.toThrow('already settled');
    expect(paymentRepo.save).not.toHaveBeenCalled();
  });

  it('takes a new reference after the first one was marked as not received', async () => {
    paymentRepo.findByOrderId.mockResolvedValueOnce({ labId: 'lab-1', status: PaymentStatusEnum.FAILED, failureReason: 'Not on our bank statement' });

    await handler.execute(command);

    expect(paymentRepo.save).toHaveBeenCalledWith(
      expect.objectContaining({ status: PaymentStatusEnum.PENDING, providerPaymentId: '428190348122', failureReason: null }),
    );
  });
});
