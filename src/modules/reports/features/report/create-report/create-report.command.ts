import { CreateReportDto } from './create-report.dto';

export class CreateReportCommand {
  constructor(
    public readonly labId: string,
    /** Who registers the sample, and takes the money when the patient pays now. */
    public readonly userId: string,
    public readonly dto: CreateReportDto,
  ) {}
}
