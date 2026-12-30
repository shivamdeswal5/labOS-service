import { UpdateMemberDto } from './update-member.dto';

export class UpdateMemberCommand {
  constructor(
    public readonly memberId: string,
    public readonly labId: string,
    public readonly dto: UpdateMemberDto,
  ) {}
}
