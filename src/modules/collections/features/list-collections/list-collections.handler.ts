import { Inject, Injectable } from '@nestjs/common';
import { ListCollectionsQuery } from './list-collections.query';
import {
  ICollectionRequestRepository,
  COLLECTION_REQUEST_REPOSITORY,
} from '../../domain/collection/interfaces/collection-request-repository.interface';
import { CollectionRequest } from '../../domain/collection/collection-request.entity';
import { VisitDayEnum } from '../../domain/collection/enums/visit-day.enum';
import { labDate } from 'src/modules/shared/domain/lab-day';
import type { Page } from 'src/modules/shared/domain/common/page';

export interface ListCollectionsResponse extends Page<CollectionRequest> {
  /** Without cancelled visits. */
  countByDay: Record<VisitDayEnum, number>;
}

@Injectable()
export class ListCollectionsHandler {
  constructor(
    @Inject(COLLECTION_REQUEST_REPOSITORY)
    private readonly repo: ICollectionRequestRepository,
  ) {}

  async execute({ labId, dto }: ListCollectionsQuery): Promise<ListCollectionsResponse> {
    const today = labDate(new Date());
    const [page, countByDay] = await Promise.all([this.repo.findPage(labId, dto, today, dto), this.repo.countByDay(labId, today)]);
    return { ...page, countByDay };
  }
}
