import type { ListExpensesDto } from './list-expenses.dto';

export class ListExpensesQuery {
  constructor(
    public readonly labId: string,
    public readonly dto: ListExpensesDto,
  ) {}
}
