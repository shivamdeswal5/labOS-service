import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, type EntityTarget, type ObjectLiteral } from 'typeorm';
import { Expense } from 'src/modules/billing/domain/expense/expense.entity';
import { Invoice } from 'src/modules/billing/domain/invoice/invoice.entity';
import {
  IExpenseRepository,
  FindExpensesFilter,
  IFinancialSummary,
} from 'src/modules/billing/domain/expense/interfaces/expense-repository.interface';
import { ExpenseCategoryEnumMapper } from 'src/modules/billing/domain/expense/enums/expense-category.enum';
import { InvoicePayment } from 'src/modules/billing/domain/invoice/invoice-payment.entity';
import { PaymentMethodEnumMapper } from 'src/modules/billing/domain/invoice/enums/payment-method.enum';
import { PaymentStatusEnum, PaymentStatusEnumMapper } from 'src/modules/billing/domain/invoice/enums/payment-status.enum';
import type { Page, PageRequest } from 'src/modules/shared/domain/common/page';
import { containing, fetchPage } from 'src/modules/shared/infrastructure/database/queries/list-queries';

/** The sum of one stored enum value, as Postgres returns it. */
interface GroupSum {
  key: number;
  amount: string;
}

/** Added in paise, so the total has no stray decimals. */
const sum = (amounts: (string | number)[]): number => amounts.reduce<number>((total, amount) => total + Math.round(Number(amount) * 100), 0) / 100;

/** `{ CASH: 500, UPI: 350 }` from rows that hold the stored number of the enum. */
const byName = (rows: GroupSum[], mapper: Record<string, number>): Record<string, number> =>
  Object.fromEntries(rows.map(({ key, amount }) => [Object.keys(mapper).find((name) => mapper[name] === key), Number(amount)]));

@Injectable()
export class ExpenseRepository implements IExpenseRepository {
  constructor(
    @InjectRepository(Expense)
    private readonly expenseRepo: Repository<Expense>,
    private readonly dataSource: DataSource,
  ) { }

  async findById(id: string, labId: string): Promise<Expense | null> {
    return this.expenseRepo.findOne({
      where: { id, labId },
    });
  }

  async findPage(labId: string, { search, category, startDate, endDate }: FindExpensesFilter, page: PageRequest): Promise<Page<Expense>> {
    const query = this.expenseRepo
      .createQueryBuilder('expense')
      .where('expense.lab_id = :labId', { labId })
      .orderBy('expense.expenseDate', 'DESC')
      .addOrderBy('expense.createdAt', 'DESC');

    if (category) query.andWhere('expense.category = :category', { category: ExpenseCategoryEnumMapper[category] });
    if (startDate) query.andWhere('expense.expense_date >= :startDate', { startDate });
    if (endDate) query.andWhere('expense.expense_date <= :endDate', { endDate });
    if (search) query.andWhere('(expense.title ILIKE :search OR expense.vendor ILIKE :search)', { search: containing(search) });

    return fetchPage(query, page);
  }

  async getFinancialSummary(labId: string, startDate?: string, endDate?: string): Promise<IFinancialSummary> {
    const inPeriod = <T extends ObjectLiteral>(entity: EntityTarget<T>, dateColumn: string) => {
      const query = this.dataSource.getRepository(entity).createQueryBuilder('entry').where('entry.lab_id = :labId', { labId });
      if (startDate) query.andWhere(`entry.${dateColumn} >= :startDate`, { startDate });
      if (endDate) query.andWhere(`entry.${dateColumn} <= :endDate`, { endDate });
      return query;
    };

    const [bills, payments, expenses] = await Promise.all([
      inPeriod(Invoice, 'created_at')
        .select('COALESCE(SUM(entry.total_amount), 0)', 'billed')
        .addSelect('COALESCE(SUM(entry.total_amount - entry.paid_amount) FILTER (WHERE entry.payment_status <> :refunded), 0)', 'unpaid')
        .addSelect('COUNT(*)', 'count')
        .setParameter('refunded', PaymentStatusEnumMapper[PaymentStatusEnum.REFUNDED])
        .getRawOne<{ billed: string; unpaid: string; count: string }>(),
      // By the day the money came in, so an advance counts on its own day and the rest on another.
      inPeriod(InvoicePayment, 'paid_at')
        .select('entry.payment_method', 'key')
        .addSelect('SUM(entry.amount)', 'amount')
        .groupBy('entry.payment_method')
        .getRawMany<GroupSum>(),
      inPeriod(Expense, 'expense_date')
        .select('entry.category', 'key')
        .addSelect('SUM(entry.amount)', 'amount')
        .addSelect('COUNT(*)', 'count')
        .groupBy('entry.category')
        .getRawMany<GroupSum & { count: string }>(),
    ]);

    const totalPaid = sum(payments.map(({ amount }) => amount));
    const totalExpenses = sum(expenses.map(({ amount }) => amount));
    return {
      totalRevenue: Number(bills?.billed),
      totalPaid,
      totalPending: Number(bills?.unpaid),
      collectionsByMethod: byName(payments, PaymentMethodEnumMapper),
      totalExpenses,
      expensesByCategory: byName(expenses, ExpenseCategoryEnumMapper),
      netCashFlow: sum([totalPaid, -totalExpenses]),
      invoicesCount: Number(bills?.count),
      expensesCount: sum(expenses.map(({ count }) => count)),
    };
  }

  async save(expense: Expense): Promise<Expense> {
    return this.expenseRepo.save(expense);
  }

  async create(data: Partial<Expense>): Promise<Expense> {
    const expense = this.expenseRepo.create(data);
    return this.expenseRepo.save(expense);
  }

  async softDelete(id: string, labId: string): Promise<boolean> {
    const result = await this.expenseRepo.softDelete({ id, labId });
    return (result.affected ?? 0) > 0;
  }
}
