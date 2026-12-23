import { Body, Controller, Param, ParseUUIDPipe, Put } from '@nestjs/common';
import { Profile } from 'src/modules/labs/domain/profile/profile.entity';
import { LAB_OWNER } from 'src/modules/labs/domain/profile/staff-access';
import { CurrentUser, type AuthenticatedUser } from 'src/modules/shared/decorators/current-user.decorator';
import { Roles } from 'src/modules/shared/decorators/roles.decorator';
import { UpdateMemberRegistrationCommand } from './update-member-registration.command';
import { UpdateMemberRegistrationDto } from './update-member-registration.dto';
import { UpdateMemberRegistrationHandler } from './update-member-registration.handler';

@Controller('labs')
export class UpdateMemberRegistrationController {
  constructor(private readonly handler: UpdateMemberRegistrationHandler) {}

  @Roles(...LAB_OWNER)
  @Put('members/:id/registration')
  async execute(
    @Param('id', ParseUUIDPipe) memberId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateMemberRegistrationDto,
  ): Promise<Profile> {
    return this.handler.execute(new UpdateMemberRegistrationCommand(memberId, user.labId, dto));
  }
}
