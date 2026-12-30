import type { SearchPageQueryDto } from 'src/modules/shared/http/page-query.dto';

export class ListPatientsQuery {
  constructor(
    public readonly labId: string,
    public readonly dto: SearchPageQueryDto,
  ) {}
}
