import { Controller, Post, Body } from '@nestjs/common';
import { LAB_OWNER } from 'src/modules/labs/domain/profile/staff-access';
import { Roles } from 'src/modules/shared/decorators/roles.decorator';
import { CurrentUser, type AuthenticatedUser } from 'src/modules/shared/decorators/current-user.decorator';
import { AddMemberDto } from './add-member.dto';
import { AddMemberCommand } from './add-member.command';
import { AddMemberHandler, type AddMemberResult } from './add-member.handler';

@Controller('labs')
export class AddMemberController {
  constructor(private readonly handler: AddMemberHandler) {}

  @Roles(...LAB_OWNER)
  @Post('members')
  async addMember(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: AddMemberDto,
  ): Promise<AddMemberResult> {
    return this.handler.execute(new AddMemberCommand(user.labId, dto));
  }
}
