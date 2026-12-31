import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { PaymentStatusEnum, PaymentStatusEnumMapper } from 'src/modules/billing/domain/invoice/enums/payment-status.enum';
import { CollectionStatusEnum, CollectionStatusEnumMapper } from 'src/modules/collections/domain/collection/enums/collection-status.enum';
import { OutsourcedTestStatusEnum, OutsourcedTestStatusEnumMapper } from 'src/modules/referrals/domain/outsourced/enums/outsourced-test-status.enum';
import { ReportStatusEnum, ReportStatusEnumMapper } from 'src/modules/reports/domain/report/enums/report-status.enum';
import { labDate, startOfLabDay } from 'src/modules/shared/domain/lab-day';

export interface DaySummary {
  /** Money given back is taken off. */
  receivedToday: number;
  /** Left to pay where the report is signed; before that an unpaid bill is normal. */
  toCollect: number;
  patientsToday: number;
  /** Visits of today, and older ones, whose sample is not taken yet. */
  visitsLeft: number;
  /** Sent to another lab, result not here yet. */
  sentOutWaiting: number;
}

/** One line for the owner. Each number follows the same rule as the page it opens. */
@Injectable()
export class DaySummaryQuery {
  constructor(private readonly dataSource: DataSource) {}

  async find(labId: string, now: Date): Promise<DaySummary> {
    const [summary] = await this.dataSource.query<DaySummary[]>(
      `SELECT
         (SELECT COALESCE(sum(amount), 0)::float FROM invoice_payments WHERE lab_id = $1 AND paid_at >= $2) AS "receivedToday",
         (SELECT COALESCE(sum(i.total_amount - i.paid_amount), 0)::float
            FROM invoices i LEFT JOIN reports r ON r.id = i.report_id AND r.deleted_at IS NULL
           WHERE i.lab_id = $1 AND i.deleted_at IS NULL AND i.payment_status = ANY($3)
             AND (i.report_id IS NULL OR r.status = $4)) AS "toCollect",
         (SELECT count(DISTINCT patient_id)::int FROM reports WHERE lab_id = $1 AND deleted_at IS NULL AND created_at >= $2) AS "patientsToday",
         (SELECT count(*)::int FROM collection_requests
           WHERE lab_id = $1 AND deleted_at IS NULL AND preferred_date <= $5::date AND status = ANY($6)) AS "visitsLeft",
         (SELECT count(*)::int FROM outsourced_tests WHERE lab_id = $1 AND deleted_at IS NULL AND status = $7) AS "sentOutWaiting"`,
      [
        labId,
        startOfLabDay(now),
        [PaymentStatusEnum.UNPAID, PaymentStatusEnum.PARTIALLY_PAID].map((status) => PaymentStatusEnumMapper[status]),
        ReportStatusEnumMapper[ReportStatusEnum.FINALIZED],
        labDate(now),
        [CollectionStatusEnum.REQUESTED, CollectionStatusEnum.ASSIGNED, CollectionStatusEnum.IN_TRANSIT].map((status) => CollectionStatusEnumMapper[status]),
        OutsourcedTestStatusEnumMapper[OutsourcedTestStatusEnum.SENT],
      ],
    );
    return summary;
  }
}
