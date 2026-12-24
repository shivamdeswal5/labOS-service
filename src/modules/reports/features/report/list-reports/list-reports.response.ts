import type { Invoice } from 'src/modules/billing/domain/invoice/invoice.entity';
import type { ReferringDoctor } from 'src/modules/referrals/domain/doctor/referring-doctor.entity';
import type { Report } from 'src/modules/reports/domain/report/report.entity';

/** A report in a list, with what staff need to choose the next one. */
export type ListedReport = Report & {
  invoice: Invoice | null;
  refByDoctor: ReferringDoctor | null;
  /** How many results the ordered tests need. Together with `values` it gives "11 of 16 entered". */
  expectedResultCount: number;
};
