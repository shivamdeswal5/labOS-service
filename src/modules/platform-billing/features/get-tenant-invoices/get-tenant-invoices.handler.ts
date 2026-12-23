import { Inject, Injectable } from '@nestjs/common';
import { GetTenantInvoicesQuery } from './get-tenant-invoices.query';
import { TenantInvoiceDto } from './get-tenant-invoices.dto';
import {
  IPaymentRepository,
  PAYMENT_REPOSITORY_TOKEN,
} from '../../domain/payment/interfaces/payment-repository.interface';
import { SupabaseService } from 'src/modules/shared/infrastructure/supabase/supabase.service';
import {
  INVOICE_LINK_LIFETIME_SECONDS,
  SUBSCRIPTION_INVOICE_BUCKET,
} from '../../infrastructure/pdf/subscription-invoice-storage';

@Injectable()
export class GetTenantInvoicesHandler {
  constructor(
    @Inject(PAYMENT_REPOSITORY_TOKEN)
    private readonly paymentRepo: IPaymentRepository,
    private readonly supabaseService: SupabaseService,
  ) {}

  async execute(query: GetTenantInvoicesQuery): Promise<TenantInvoiceDto[]> {
    const invoices = await this.paymentRepo.findInvoicesByLabId(query.labId);

    return Promise.all(invoices.map(async (inv) => ({
      id: inv.id,
      invoiceNumber: inv.invoiceNumber,
      amountInr: Number(inv.amountInr),
      subtotalInr: Number(inv.subtotalInr),
      taxAmountInr: Number(inv.taxAmountInr),
      customerGstin: inv.customerGstin,
      billingPeriodStart: inv.billingPeriodStart ? new Date(inv.billingPeriodStart).toISOString() : '',
      billingPeriodEnd: inv.billingPeriodEnd ? new Date(inv.billingPeriodEnd).toISOString() : '',
      pdfUrl: inv.pdfPath
        ? await this.supabaseService.createDownloadUrl(
            SUBSCRIPTION_INVOICE_BUCKET,
            inv.pdfPath,
            INVOICE_LINK_LIFETIME_SECONDS,
          )
        : null,
      status: inv.status,
      createdAt: inv.createdAt ? new Date(inv.createdAt).toISOString() : new Date().toISOString(),
      paymentMethod: inv.payment?.paymentMethod || 'ONLINE_PAYMENT',
      providerPaymentId: inv.payment?.providerPaymentId || inv.payment?.providerOrderId,
    })));
  }
}
