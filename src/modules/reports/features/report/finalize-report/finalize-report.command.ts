import type { Profile } from 'src/modules/labs/domain/profile/profile.entity';

/** `signer` is the signed-in user's profile; only someone who may sign reports can finalize. */
export class FinalizeReportCommand {
  constructor(
    public readonly reportId: string,
    public readonly labId: string,
    public readonly signer: Profile,
  ) {}
}
