import { Inject, Injectable } from '@nestjs/common';
import { EntityConflictException } from 'src/modules/shared/domain/exceptions/entity-conflict.exception';
import { EntityNotFoundException } from 'src/modules/shared/domain/exceptions/entity-not-found.exception';
import {
  ADMIN_ACTION_REPOSITORY_TOKEN,
  type IAdminActionRepository,
} from '../../domain/admin-action/interfaces/admin-action-repository.interface';
import { AdminActionEnum } from '../../domain/enums/admin-action.enum';
import { MANUAL_UTR, PaymentStatusEnum } from '../../domain/enums/platform-billing.enums';
import { PAYMENT_REPOSITORY_TOKEN, type IPaymentRepository } from '../../domain/payment/interfaces/payment-repository.interface';
import { AdminRefusePaymentCommand } from './admin-refuse-payment.command';

/** The bank transfer a lab reported did not reach us. The lab can then report it again, with the right reference. */
@Injectable()
export class AdminRefusePaymentHandler {
  constructor(
    @Inject(PAYMENT_REPOSITORY_TOKEN) private readonly paymentRepo: IPaymentRepository,
    @Inject(ADMIN_ACTION_REPOSITORY_TOKEN) private readonly adminActions: IAdminActionRepository,
  ) {}

  async execute({ paymentId, reason, adminEmail }: AdminRefusePaymentCommand): Promise<void> {
    const payment = await this.paymentRepo.findById(paymentId);
    if (!payment) throw new EntityNotFoundException('Payment', paymentId);
    if (payment.status !== PaymentStatusEnum.PENDING || payment.paymentMethod !== MANUAL_UTR) {
      throw new EntityConflictException('Only a bank transfer that still waits to be checked can be marked as not received.');
    }

    const reference = payment.providerPaymentId;
    payment.status = PaymentStatusEnum.FAILED;
    payment.failureReason = reason;
    // A reference counts as used while it stands here; the real transfer may still arrive under it.
    payment.providerPaymentId = null;
    payment.paymentDetails = {
      ...payment.paymentDetails,
      offlineStatus: 'NOT_RECEIVED',
      refusedBy: adminEmail,
      refusedAt: new Date().toISOString(),
    };
    await this.paymentRepo.save(payment);
    await this.adminActions.record({
      action: AdminActionEnum.PAYMENT_REFUSED,
      labId: payment.labId,
      adminEmail,
      detail: `₹${payment.amountInPaise / 100}, bank reference ${reference}. ${reason}`,
    });
  }
}
