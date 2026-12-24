import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Lab } from 'src/modules/labs/domain/lab/lab.entity';
import type { CleanFault } from '../../../domain/app-fault/clean-fault';
import { AppFault } from '../../../domain/app-fault/app-fault.entity';
import { FaultSourceEnumMapper } from '../../../domain/app-fault/enums/fault-source.enum';
import type { IAppFaultRepository, ListedFault } from '../../../domain/app-fault/interfaces/app-fault.repository.interface';

const LISTED = 200;

@Injectable()
export class AppFaultRepository implements IAppFaultRepository {
  constructor(@InjectRepository(AppFault) private readonly faults: Repository<AppFault>) {}

  async record(fault: CleanFault): Promise<boolean> {
    // One statement, so two people hitting the same fault at once are both counted. `before` still sees the old row.
    const [{ is_news: isNews }] = await this.faults.query<{ is_news: boolean }[]>(
      `WITH before AS (SELECT resolved_at FROM app_faults WHERE fingerprint = $1)
       INSERT INTO app_faults (fingerprint, source, message, stack, path, browser, lab_id, last_seen_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, now())
       ON CONFLICT (fingerprint) DO UPDATE SET
         path = excluded.path, browser = excluded.browser, lab_id = excluded.lab_id, last_seen_at = now(),
         times_seen = app_faults.times_seen + 1, resolved_at = NULL, updated_at = now()
       RETURNING NOT EXISTS (SELECT 1 FROM before WHERE resolved_at IS NULL) AS is_news`,
      [
        fault.fingerprint,
        FaultSourceEnumMapper[fault.source],
        fault.message,
        fault.stack,
        fault.path,
        fault.browser ?? null,
        fault.labId ?? null,
      ],
    );
    return isNews;
  }

  async findLatest(): Promise<ListedFault[]> {
    const { entities, raw } = await this.faults
      .createQueryBuilder('fault')
      .leftJoin(Lab, 'lab', 'lab.id = fault.labId')
      .addSelect('lab.name', 'lab_name')
      .orderBy('fault.resolvedAt IS NOT NULL')
      .addOrderBy('fault.lastSeenAt', 'DESC')
      .limit(LISTED)
      .getRawAndEntities<{ lab_name: string | null }>();
    return entities.map((fault, index) => Object.assign(fault, { labName: raw[index].lab_name }));
  }

  async resolve(id: string): Promise<boolean> {
    const { affected } = await this.faults.update(id, { resolvedAt: new Date() });
    return affected === 1;
  }
}
