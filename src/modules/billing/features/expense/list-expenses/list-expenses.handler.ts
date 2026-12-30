import { Inject, Injectable } from '@nestjs/common';
import { ListExpensesQuery } from './list-expenses.query';
import { Expense } from 'src/modules/billing/domain/expense/expense.entity';
import {
  IExpenseRepository,
  EXPENSE_REPOSITORY_TOKEN,
} from 'src/modules/billing/domain/expense/interfaces/expense-repository.interface';
import type { Page } from 'src/modules/shared/domain/common/page';

@Injectable()
export class ListExpensesHandler {
  constructor(
    @Inject(EXPENSE_REPOSITORY_TOKEN)
    private readonly expenseRepository: IExpenseRepository,
  ) { }

  async execute({ labId, dto }: ListExpensesQuery): Promise<Page<Expense>> {
    return this.expenseRepository.findPage(labId, dto, dto);
  }
}
