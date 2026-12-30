import type { ListOutsourcedTestsDto } from './list-outsourced-tests.dto';

export class ListOutsourcedTestsQuery {
  constructor(
    public readonly labId: string,
    public readonly dto: ListOutsourcedTestsDto,
  ) {}
}
