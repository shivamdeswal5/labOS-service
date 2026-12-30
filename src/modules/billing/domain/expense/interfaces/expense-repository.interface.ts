import { Expense } from '../expense.entity';
import type { Page, PageRequest } from 'src/modules/shared/domain/common/page';
import { ExpenseCategoryEnum } from '../enums/expense-category.enum';

export const EXPENSE_REPOSITORY_TOKEN = Symbol('IExpenseRepository');

export interface FindExpensesFilter {
  /** What it was for, or who was paid. */
  search?: string;
  category?: ExpenseCategoryEnum;
  startDate?: string;
  endDate?: string;
}

export interface IFinancialSummary {
  /** Bills raised in the period, after discounts. */
  totalRevenue: number;
  /** Money taken in the period, also for older bills. */
  totalPaid: number;
  /** Still to be paid on the bills raised in the period. */
  totalPending: number;
  /** `totalPaid` by how it was paid. */
  collectionsByMethod: Record<string, number>;
  totalExpenses: number;
  expensesByCategory: Record<string, number>;
  /** Money taken minus expenses. */
  netCashFlow: number;
  invoicesCount: number;
  expensesCount: number;
}

export interface IExpenseRepository {
  findById(id: string, labId: string): Promise<Expense | null>;
  /** Newest first. */
  findPage(labId: string, filter: FindExpensesFilter, page: PageRequest): Promise<Page<Expense>>;
  getFinancialSummary(
    labId: string,
    startDate?: string,
    endDate?: string,
  ): Promise<IFinancialSummary>;
  save(expense: Expense): Promise<Expense>;
  create(data: Partial<Expense>): Promise<Expense>;
  softDelete(id: string, labId: string): Promise<boolean>;
}
