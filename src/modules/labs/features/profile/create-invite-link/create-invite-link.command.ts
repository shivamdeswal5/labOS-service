export class CreateInviteLinkCommand {
  constructor(
    public readonly memberId: string,
    public readonly labId: string,
  ) {}
}
