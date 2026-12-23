import type { Profile } from 'src/modules/labs/domain/profile/profile.entity';
import { AmendReportDto } from './amend-report.dto';

export class AmendReportCommand {
  constructor(
    public readonly reportId: string,
    public readonly labId: string,
    /** The signed-in user's profile; only someone who may sign reports can amend one. */
    public readonly signer: Profile,
    public readonly dto: AmendReportDto,
  ) {}
}
