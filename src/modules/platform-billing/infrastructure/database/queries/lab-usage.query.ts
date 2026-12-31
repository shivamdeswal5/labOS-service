import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { LAB_TIME_ZONE } from 'src/modules/shared/domain/lab-day';

export interface LabUsage {
  samplesThisMonth: number;
  samplesTotal: number;
  lastSampleAt: Date | null;
}

interface LabUsageRow {
  lab_id: string;
  this_month: number;
  total: number;
  last_at: Date;
}

/** How much each lab works with Pathiq, counted by the database in one go. A lab without samples is not in the map. */
@Injectable()
export class LabUsageQuery {
  constructor(private readonly dataSource: DataSource) {}

  async findAll(): Promise<Map<string, LabUsage>> {
    const rows = await this.dataSource.query<LabUsageRow[]>(
      `SELECT lab_id,
              count(*) FILTER (WHERE created_at >= date_trunc('month', now() AT TIME ZONE $1) AT TIME ZONE $1)::int AS this_month,
              count(*)::int AS total,
              max(created_at) AS last_at
       FROM reports
       WHERE deleted_at IS NULL
       GROUP BY lab_id`,
      [LAB_TIME_ZONE],
    );
    return new Map(
      rows.map((row) => [row.lab_id, { samplesThisMonth: row.this_month, samplesTotal: row.total, lastSampleAt: row.last_at }]),
    );
  }
}
