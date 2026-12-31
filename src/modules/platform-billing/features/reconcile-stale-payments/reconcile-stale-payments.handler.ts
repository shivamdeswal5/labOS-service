import { Inject, Injectable, Logger } from '@nestjs/common';
import { ReconcileStalePaymentsCommand } from './reconcile-stale-payments.command';
import {
  IPaymentRepository,
  PAYMENT_REPOSITORY_TOKEN,
} from '../../domain/payment/interfaces/payment-repository.interface';
import { RazorpayGatewayAdapter } from '../../infrastructure/adapters/razorpay.adapter';
import { HandleRazorpayWebhookHandler } from '../handle-razorpay-webhook/handle-razorpay-webhook.handler';
import { MANUAL_UTR, PaymentStatusEnum } from '../../domain/enums/platform-billing.enums';
import { PgBossService, QUEUE_NAMES } from 'src/modules/shared/infrastructure/queue/pg-boss.service';

@Injectable()
export class ReconcileStalePaymentsHandler {
  private readonly logger = new Logger(ReconcileStalePaymentsHandler.name);

  constructor(
    @Inject(PAYMENT_REPOSITORY_TOKEN)
    private readonly paymentRepo: IPaymentRepository,
    private readonly razorpayAdapter: RazorpayGatewayAdapter,
    private readonly webhookHandler: HandleRazorpayWebhookHandler,
    private readonly queueService: PgBossService,
  ) {}

  async execute(_command?: ReconcileStalePaymentsCommand): Promise<{ reconciledCount: number }> {
    const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000);
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const stalePayments = await this.paymentRepo.findStalePending(
      fifteenMinutesAgo,
      twentyFourHoursAgo,
    );

    let reconciledCount = 0;

    for (const payment of stalePayments) {
      if (!payment.providerOrderId) {
        continue;
      }

      try {
        const gatewayStatus = await this.razorpayAdapter.fetchPaymentStatus(
          payment.providerOrderId,
        );

        if (gatewayStatus && gatewayStatus.status === PaymentStatusEnum.SUCCESS) {
          this.logger.log(
            `Safety-Net Cron: Self-healing activation for stale order ${payment.providerOrderId}`,
          );
          await this.webhookHandler.activateSubscriptionFromPayment({
            providerOrderId: payment.providerOrderId,
            providerPaymentId: gatewayStatus.providerPaymentId,
            amountInPaise: gatewayStatus.amountInPaise,
            paymentMethod: gatewayStatus.paymentMethod,
          });
          reconciledCount++;
        } else if (gatewayStatus?.status === PaymentStatusEnum.FAILED && payment.paymentMethod !== MANUAL_UTR) {
          // A lab whose online payment failed may have paid by bank transfer instead: that one waits for our check.
          payment.status = PaymentStatusEnum.EXPIRED;
          await this.paymentRepo.save(payment);
        }
      } catch (err: any) {
        this.logger.warn(
          `Safety-Net Cron error checking payment ${payment.providerOrderId}: ${err.message}`,
        );
      }
    }

    // Recover missing invoice PDFs (failed post-commit jobs)
    try {
      const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
      const invoicesMissingPdf = await this.paymentRepo.findInvoicesMissingPdf(
        fiveMinutesAgo,
        twentyFourHoursAgo,
      );

      for (const inv of invoicesMissingPdf) {
        try {
          await this.queueService.sendJob(QUEUE_NAMES.GENERATE_SUBSCRIPTION_INVOICE_PDF, {
            invoiceId: inv.id,
            labId: inv.labId,
          });
          this.logger.log(
            `Safety-Net Cron: Recovered missing invoice PDF job for invoice ${inv.invoiceNumber}`,
          );
        } catch (err: any) {
          this.logger.warn(
            `Safety-Net Cron error recovering invoice PDF for ${inv.invoiceNumber}: ${err.message}`,
          );
        }
      }
    } catch (invErr: any) {
      this.logger.warn(
        `Safety-Net Cron error querying invoices missing PDF: ${invErr.message}`,
      );
    }

    return { reconciledCount };
  }
}
