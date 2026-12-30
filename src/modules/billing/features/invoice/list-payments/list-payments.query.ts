import type { ListPaymentsDto } from './list-payments.dto';

export class ListPaymentsQuery {
  constructor(
    public readonly labId: string,
    public readonly dto: ListPaymentsDto,
  ) {}
}
