import type { Page, PageRequest } from 'src/modules/shared/domain/common/page';
import { CollectionRequest } from '../collection-request.entity';
import { VisitDayEnum } from '../enums/visit-day.enum';

export interface FindCollectionsFilter {
  /** Booking number, patient, phone, address or who goes, on any day. */
  search?: string;
  day: VisitDayEnum;
}

export interface ICollectionRequestRepository {
  save(collection: CollectionRequest): Promise<CollectionRequest>;
  create(data: Partial<CollectionRequest>): Promise<CollectionRequest>;
  findById(id: string, labId: string): Promise<CollectionRequest | null>;
  /** In the order of the visits; a search shows the latest day first. `today` is the date at the lab. */
  findPage(labId: string, filter: FindCollectionsFilter, today: string, page: PageRequest): Promise<Page<CollectionRequest>>;
  countByDay(labId: string, today: string): Promise<Record<VisitDayEnum, number>>;
  generateRequestNumber(labId: string): Promise<string>;
  softDelete(id: string, labId: string): Promise<boolean>;
}

export const COLLECTION_REQUEST_REPOSITORY = Symbol(
  'ICollectionRequestRepository',
);
