import type { CriticalResult } from 'src/modules/reports/domain/report/critical-results';

/** Results that may need action at once were saved. */
export class CriticalResultsFoundEvent {
  static readonly eventName = 'report.critical_results_found';

  constructor(
    public readonly reportId: string,
    public readonly labId: string,
    public readonly patientName: string,
    public readonly results: CriticalResult[],
  ) {}
}
