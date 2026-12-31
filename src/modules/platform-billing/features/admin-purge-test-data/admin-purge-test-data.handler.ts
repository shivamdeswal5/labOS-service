import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { EntityNotFoundException } from 'src/modules/shared/domain/exceptions/entity-not-found.exception';
import { DataSource, type EntityManager } from 'typeorm';
import {
  ADMIN_ACTION_REPOSITORY_TOKEN,
  type IAdminActionRepository,
} from '../../domain/admin-action/interfaces/admin-action-repository.interface';
import { AdminActionEnum } from '../../domain/enums/admin-action.enum';
import { AdminPurgeTestDataCommand } from './admin-purge-test-data.command';

export interface AdminPurgeTestDataResult {
  deletedCounts: {
    reports: number;
    invoices: number;
    patients: number;
    collections: number;
  };
}

/** Everything a lab wrote while practising. Bills and reports come before the patients they belong to; their own lines go with them. */
const RECORD_TABLES = [
  'doctor_commission_ledger',
  'notification_logs',
  'reports',
  'invoices',
  'collection_requests',
  'patients',
  'expenses',
  'cash_counts',
] as const;

/** Clears a lab's practice records before it starts for real. Tests, prices, doctors, staff and the plan stay. */
@Injectable()
export class AdminPurgeTestDataHandler {
  constructor(
    private readonly dataSource: DataSource,
    @Inject(ADMIN_ACTION_REPOSITORY_TOKEN) private readonly adminActions: IAdminActionRepository,
  ) {}

  async execute({ labId, confirmation, adminEmail }: AdminPurgeTestDataCommand): Promise<AdminPurgeTestDataResult> {
    return this.dataSource.transaction(async (manager) => {
      const [lab] = await manager.query<{ name: string }[]>('SELECT name FROM labs WHERE id = $1', [labId]);
      if (!lab) throw new EntityNotFoundException('Lab', labId);
      // The name and not a fixed word, so the records of the wrong lab cannot be deleted out of habit.
      if (confirmation.trim() !== lab.name.trim()) {
        throw new BadRequestException('The name you typed is not the name of this lab. Nothing was deleted.');
      }

      const deleted = await deleteRecords(manager, labId);
      const deletedCounts = {
        reports: deleted.reports,
        invoices: deleted.invoices,
        patients: deleted.patients,
        collections: deleted.collection_requests,
      };
      // Inside the transaction: if this line cannot be written, nothing is deleted.
      await this.adminActions.record({
        action: AdminActionEnum.RECORDS_DELETED,
        labId,
        adminEmail,
        detail: `${deletedCounts.patients} patients, ${deletedCounts.reports} reports, ${deletedCounts.invoices} bills, ${deletedCounts.collections} home visits`,
      });
      return { deletedCounts };
    });
  }
}

async function deleteRecords(manager: EntityManager, labId: string): Promise<Record<(typeof RECORD_TABLES)[number], number>> {
  const counts = {} as Record<(typeof RECORD_TABLES)[number], number>;
  for (const table of RECORD_TABLES) {
    const [, count] = await manager.query<[unknown[], number]>(`DELETE FROM ${table} WHERE lab_id = $1`, [labId]);
    counts[table] = count;
  }
  return counts;
}
