import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Invoice } from 'src/modules/billing/domain/invoice/invoice.entity';
import { InvoiceItem } from 'src/modules/billing/domain/invoice/invoice-item.entity';
import { InvoicePayment } from 'src/modules/billing/domain/invoice/invoice-payment.entity';
import { Expense } from 'src/modules/billing/domain/expense/expense.entity';
import { INVOICE_REPOSITORY_TOKEN } from 'src/modules/billing/domain/invoice/interfaces/invoice-repository.interface';
import { EXPENSE_REPOSITORY_TOKEN } from 'src/modules/billing/domain/expense/interfaces/expense-repository.interface';
import { CashCount } from 'src/modules/billing/domain/cash-count/cash-count.entity';
import { CASH_COUNT_REPOSITORY_TOKEN } from 'src/modules/billing/domain/cash-count/interfaces/cash-count-repository.interface';
import { CashCountRepository } from './repositories/cash-count.repository';
import { InvoiceRepository } from './repositories/invoice.repository';
import { DaySummaryQuery } from './queries/day-summary.query';
import { ExpenseRepository } from './repositories/expense.repository';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Invoice,
      InvoiceItem,
      InvoicePayment,
      Expense,
      CashCount,
    ]),
  ],
  providers: [
    {
      provide: INVOICE_REPOSITORY_TOKEN,
      useClass: InvoiceRepository,
    },
    {
      provide: EXPENSE_REPOSITORY_TOKEN,
      useClass: ExpenseRepository,
    },
    {
      provide: CASH_COUNT_REPOSITORY_TOKEN,
      useClass: CashCountRepository,
    },
    DaySummaryQuery,
  ],
  exports: [INVOICE_REPOSITORY_TOKEN, EXPENSE_REPOSITORY_TOKEN, CASH_COUNT_REPOSITORY_TOKEN, DaySummaryQuery],
})
export class BillingDatabaseModule {}
