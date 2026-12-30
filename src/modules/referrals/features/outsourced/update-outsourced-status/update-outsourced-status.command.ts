import { UpdateOutsourcedStatusDto } from './update-outsourced-status.dto';

export class UpdateOutsourcedStatusCommand {
  constructor(
    public readonly testId: string,
    public readonly labId: string,
    /** Profile of the person saving it. */
    public readonly savedBy: string,
    public readonly dto: UpdateOutsourcedStatusDto,
  ) {}
}
