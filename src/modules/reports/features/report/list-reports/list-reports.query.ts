import type { ListReportsDto } from './list-reports.dto';

export class ListReportsQuery {
  constructor(
    public readonly labId: string,
    public readonly dto: ListReportsDto,
  ) {}
}
