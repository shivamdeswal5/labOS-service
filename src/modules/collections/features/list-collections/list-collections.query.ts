import type { ListCollectionsDto } from './list-collections.dto';

export class ListCollectionsQuery {
  constructor(
    public readonly labId: string,
    public readonly dto: ListCollectionsDto,
  ) {}
}
