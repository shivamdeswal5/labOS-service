import { Module } from '@nestjs/common';
import { CreateInvoiceModule } from './create-invoice/create-invoice.module';
import { GetInvoiceModule } from './get-invoice/get-invoice.module';
import { ListInvoicesModule } from './list-invoices/list-invoices.module';
import { RecordPaymentModule } from './record-payment/record-payment.module';
import { GiveMoneyBackModule } from './give-money-back/give-money-back.module';
import { ListPaymentsModule } from './list-payments/list-payments.module';

@Module({
  imports: [
    CreateInvoiceModule,
    GetInvoiceModule,
    ListInvoicesModule,
    RecordPaymentModule,
    GiveMoneyBackModule,
    ListPaymentsModule,
  ],
  exports: [
    CreateInvoiceModule,
    GetInvoiceModule,
    ListInvoicesModule,
    RecordPaymentModule,
    GiveMoneyBackModule,
    ListPaymentsModule,
  ],
})
export class InvoiceFeatureModule {}
