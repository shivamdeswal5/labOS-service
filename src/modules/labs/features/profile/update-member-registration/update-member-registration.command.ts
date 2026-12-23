import { UpdateMemberRegistrationDto } from './update-member-registration.dto';

export class UpdateMemberRegistrationCommand {
  constructor(
    public readonly memberId: string,
    public readonly labId: string,
    public readonly dto: UpdateMemberRegistrationDto,
  ) {}
}
