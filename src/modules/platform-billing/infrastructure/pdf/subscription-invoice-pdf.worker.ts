import { Inject, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import {
  PgBossService,
  QUEUE_NAMES,
} from 'src/modules/shared/infrastructure/queue/pg-boss.service';
import {
  IPaymentRepository,
  PAYMENT_REPOSITORY_TOKEN,
} from '../../domain/payment/interfaces/payment-repository.interface';
import {
  ISubscriptionRepository,
  SUBSCRIPTION_REPOSITORY_TOKEN,
} from '../../domain/subscription/interfaces/subscription-repository.interface';
import { ILabRepository, LAB_REPOSITORY_TOKEN } from 'src/modules/labs/domain/lab/interfaces/lab.repository.interface';
import { SubscriptionInvoicePdfGeneratorService } from './subscription-invoice-pdf-generator.service';
import { SupabaseService } from 'src/modules/shared/infrastructure/supabase/supabase.service';
import { SUBSCRIPTION_INVOICE_BUCKET, subscriptionInvoicePath } from './subscription-invoice-storage';

export interface SubscriptionInvoicePdfJobData {
  invoiceId: string;
  labId: string;
}

@Injectable()
export class SubscriptionInvoicePdfWorker implements OnModuleInit {
  private readonly logger = new Logger(SubscriptionInvoicePdfWorker.name);

  constructor(
    private readonly queueService: PgBossService,
    @Inject(PAYMENT_REPOSITORY_TOKEN)
    private readonly paymentRepo: IPaymentRepository,
    @Inject(SUBSCRIPTION_REPOSITORY_TOKEN)
    private readonly subRepo: ISubscriptionRepository,
    @Inject(LAB_REPOSITORY_TOKEN)
    private readonly labRepo: ILabRepository,
    private readonly generator: SubscriptionInvoicePdfGeneratorService,
    private readonly supabaseService: SupabaseService,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.queueService.registerWorker<SubscriptionInvoicePdfJobData>(
      QUEUE_NAMES.GENERATE_SUBSCRIPTION_INVOICE_PDF,
      async ({ id, data }) => {
        const start = Date.now();
        this.logger.log(
          `[pg-boss] Processing invoice PDF generation for Invoice ID [${data.invoiceId}] (Job ${id})`,
        );

        try {
          const invoice = await this.paymentRepo.findInvoiceById(data.invoiceId);
          if (!invoice) {
            this.logger.warn(`[pg-boss] Invoice not found: ${data.invoiceId}`);
            return;
          }

          const subscription = await this.subRepo.findByLabId(data.labId);

          const lab = await this.labRepo.findById(data.labId);
          if (!lab || !subscription?.plan) {
            // A tax invoice must name the real customer and plan, so fail (and retry) rather than print a guess.
            throw new Error(`Lab or plan not found for invoice ${data.invoiceId}`);
          }

          const pdfBuffer = await this.generator.generatePdf({
            invoice,
            labName: lab.name,
            labAddress: lab.address,
            planName: subscription.plan.name,
            billingCycle: subscription.billingCycle,
          });

          const pdfPath = subscriptionInvoicePath(invoice.labId, invoice.invoiceNumber);
          await this.supabaseService.uploadPrivateFile(
            SUBSCRIPTION_INVOICE_BUCKET,
            pdfPath,
            pdfBuffer,
            'application/pdf',
          );
          invoice.pdfPath = pdfPath;
          await this.paymentRepo.saveInvoice(invoice);

          const duration = Date.now() - start;
          this.logger.log(
            `[pg-boss] Successfully generated invoice PDF [${invoice.invoiceNumber}] in ${duration}ms`,
          );
        } catch (error: any) {
          this.logger.error(
            `[pg-boss] Failed to generate invoice PDF for [${data.invoiceId}]: ${error.message}`,
            error.stack,
          );
          throw error;
        }
      },
    );
  }
}
