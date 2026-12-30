import type { ListInvoicesDto } from './list-invoices.dto';

export class ListInvoicesQuery {
  constructor(
    public readonly labId: string,
    public readonly dto: ListInvoicesDto,
  ) {}
}
