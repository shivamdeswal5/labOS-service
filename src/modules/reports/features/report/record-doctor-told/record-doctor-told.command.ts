import type { Profile } from 'src/modules/labs/domain/profile/profile.entity';

/** `caller` is the signed-in person who phoned. */
export class RecordDoctorToldCommand {
  constructor(
    public readonly reportId: string,
    public readonly labId: string,
    public readonly caller: Profile,
  ) {}
}
