import { Body, Controller, Param, ParseUUIDPipe, Patch } from '@nestjs/common';
import { Profile } from 'src/modules/labs/domain/profile/profile.entity';
import { LAB_OWNER } from 'src/modules/labs/domain/profile/staff-access';
import { CurrentUser, type AuthenticatedUser } from 'src/modules/shared/decorators/current-user.decorator';
import { Roles } from 'src/modules/shared/decorators/roles.decorator';
import { UpdateMemberCommand } from './update-member.command';
import { UpdateMemberDto } from './update-member.dto';
import { UpdateMemberHandler } from './update-member.handler';

@Controller('labs')
export class UpdateMemberController {
  constructor(private readonly handler: UpdateMemberHandler) {}

  @Roles(...LAB_OWNER)
  @Patch('members/:id')
  async execute(
    @Param('id', ParseUUIDPipe) memberId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateMemberDto,
  ): Promise<Profile> {
    return this.handler.execute(new UpdateMemberCommand(memberId, user.labId, dto));
  }
}
