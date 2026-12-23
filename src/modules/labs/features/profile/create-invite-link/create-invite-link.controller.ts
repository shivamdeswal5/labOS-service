import { Controller, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { LAB_OWNER } from 'src/modules/labs/domain/profile/staff-access';
import { Roles } from 'src/modules/shared/decorators/roles.decorator';
import { CurrentUser, type AuthenticatedUser } from 'src/modules/shared/decorators/current-user.decorator';
import { CreateInviteLinkCommand } from './create-invite-link.command';
import { CreateInviteLinkHandler } from './create-invite-link.handler';

@Controller('labs')
export class CreateInviteLinkController {
  constructor(private readonly handler: CreateInviteLinkHandler) {}

  @Roles(...LAB_OWNER)
  @Post('members/:id/invite-link')
  async createInviteLink(
    @Param('id', ParseUUIDPipe) memberId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<{ inviteLink: string }> {
    return this.handler.execute(new CreateInviteLinkCommand(memberId, user.labId));
  }
}
