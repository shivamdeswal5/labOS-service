import { describe, it, expect, vi, afterEach } from 'vitest';
import { SimulatePaymentCaptureHandler } from './simulate-payment-capture.handler';
import { SimulatePaymentCaptureCommand } from './simulate-payment-capture.command';
import { SimulatePaymentActionEnum, SimulatePaymentCaptureDto } from './simulate-payment-capture.dto';
import {
  NonSimulatedOrderException,
  PaymentSimulatorDisabledException,
} from '../../domain/exceptions/platform-billing.exceptions';
import type { IPaymentRepository } from '../../domain/payment/interfaces/payment-repository.interface';
import type { ISubscriptionRepository } from '../../domain/subscription/interfaces/subscription-repository.interface';
import type { IPlanRepository } from '../../domain/plan/interfaces/plan-repository.interface';
import type { EventsGateway } from 'src/modules/websockets/infrastructure/gateways/events.gateway';
import type { PgBossService } from 'src/modules/shared/infrastructure/queue/pg-boss.service';

function buildHandler() {
  const paymentRepo = { findByOrderId: vi.fn(), save: vi.fn() };
  const handler = new SimulatePaymentCaptureHandler(
    paymentRepo as unknown as IPaymentRepository,
    {} as ISubscriptionRepository,
    {} as IPlanRepository,
    {} as EventsGateway,
    {} as PgBossService,
  );
  return { handler, paymentRepo };
}

function command(orderId: string) {
  const dto = Object.assign(new SimulatePaymentCaptureDto(), {
    orderId,
    action: SimulatePaymentActionEnum.SUCCESS,
  });
  return new SimulatePaymentCaptureCommand('lab-1', dto);
}

describe('SimulatePaymentCaptureHandler guard', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('rejects every order in production, before touching any payment', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    const { handler, paymentRepo } = buildHandler();

    await expect(handler.execute(command('order_sim_123_abcde'))).rejects.toBeInstanceOf(
      PaymentSimulatorDisabledException,
    );
    expect(paymentRepo.findByOrderId).not.toHaveBeenCalled();
  });

  it('rejects when NODE_ENV is unset (a container started without it)', async () => {
    vi.stubEnv('NODE_ENV', undefined);
    const { handler, paymentRepo } = buildHandler();

    await expect(handler.execute(command('order_sim_123_abcde'))).rejects.toBeInstanceOf(
      PaymentSimulatorDisabledException,
    );
    expect(paymentRepo.findByOrderId).not.toHaveBeenCalled();
  });

  it('rejects real gateway orders even in development', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    const { handler, paymentRepo } = buildHandler();

    await expect(handler.execute(command('order_NXk2realRazorpay'))).rejects.toBeInstanceOf(
      NonSimulatedOrderException,
    );
    expect(paymentRepo.findByOrderId).not.toHaveBeenCalled();
  });
});
