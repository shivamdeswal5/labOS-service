import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CollectionRequest } from 'src/modules/collections/domain/collection/collection-request.entity';
import {
  ICollectionRequestRepository,
  type FindCollectionsFilter,
} from 'src/modules/collections/domain/collection/interfaces/collection-request-repository.interface';
import { VisitDayEnum } from 'src/modules/collections/domain/collection/enums/visit-day.enum';
import type { Page, PageRequest } from 'src/modules/shared/domain/common/page';
import { containing, fetchPage } from 'src/modules/shared/infrastructure/database/queries/list-queries';

/** Status 4 is "at the lab", 5 "cancelled". An earlier visit stays under today until its sample is registered. */
const ON_DAY: Record<VisitDayEnum, string> = {
  [VisitDayEnum.TODAY]: '(cr.preferred_date = CAST(:today AS date) OR (cr.preferred_date < CAST(:today AS date) AND (cr.status < 4 OR (cr.status = 4 AND cr.report_id IS NULL))))',
  [VisitDayEnum.TOMORROW]: 'cr.preferred_date = CAST(:today AS date) + 1',
  [VisitDayEnum.LATER]: 'cr.preferred_date > CAST(:today AS date) + 1',
};

@Injectable()
export class CollectionRequestRepository
  implements ICollectionRequestRepository {
  constructor(
    @InjectRepository(CollectionRequest)
    private readonly repo: Repository<CollectionRequest>,
  ) { }

  async findById(id: string, labId: string): Promise<CollectionRequest | null> {
    return this.repo.findOne({
      where: { id, labId },
      relations: { samples: true },
    });
  }

  async findPage(labId: string, { search, day }: FindCollectionsFilter, today: string, page: PageRequest): Promise<Page<CollectionRequest>> {
    const query = this.repo
      .createQueryBuilder('cr')
      .leftJoinAndSelect('cr.samples', 'samples')
      .where('cr.lab_id = :labId', { labId })
      .orderBy('cr.preferredDate', search ? 'DESC' : 'ASC')
      .addOrderBy('cr.timeSlot')
      .addOrderBy('cr.createdAt');

    if (search) {
      query.andWhere(
        `(cr.request_number ILIKE :search OR cr.patient_name ILIKE :search OR cr.patient_phone ILIKE :search
          OR cr.address ILIKE :search OR cr.assigned_phlebotomist_name ILIKE :search)`,
        { search: containing(search) },
      );
    } else {
      query.andWhere(ON_DAY[day], { today });
    }
    return fetchPage(query, page);
  }

  async countByDay(labId: string, today: string): Promise<Record<VisitDayEnum, number>> {
    const query = this.repo
      .createQueryBuilder('cr')
      .select([])
      .where('cr.lab_id = :labId AND cr.status <> 5', { labId })
      .setParameters({ today });
    for (const day of Object.values(VisitDayEnum)) query.addSelect(`COUNT(*) FILTER (WHERE ${ON_DAY[day]})::int`, day);
    return (await query.getRawOne<Record<VisitDayEnum, number>>())!;
  }

  async save(collection: CollectionRequest): Promise<CollectionRequest> {
    return this.repo.save(collection);
  }

  async create(
    data: Partial<CollectionRequest>,
  ): Promise<CollectionRequest> {
    const entity = this.repo.create(data);
    return this.repo.save(entity);
  }

  async generateRequestNumber(labId: string): Promise<string> {
    const year = new Date().getFullYear();
    const count = await this.repo
      .createQueryBuilder('cr')
      .where('cr.lab_id = :labId', { labId })
      .getCount();

    return `COL-${year}-${String(count + 1).padStart(4, '0')}`;
  }

  async softDelete(id: string, labId: string): Promise<boolean> {
    const result = await this.repo.softDelete({ id, labId });
    return (result.affected ?? 0) > 0;
  }
}
