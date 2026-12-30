/** A sample was registered, or its results were saved, corrected or deleted. Signing has its own event. */
export class ReportChangedEvent {
  static readonly eventName = 'report.changed';

  constructor(
    public readonly reportId: string,
    public readonly labId: string,
  ) {}
}
