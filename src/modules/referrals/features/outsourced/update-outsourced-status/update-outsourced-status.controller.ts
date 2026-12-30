import { Controller, Patch, Param, Body } from '@nestjs/common';
import { CLINICAL_STAFF } from 'src/modules/labs/domain/profile/staff-access';
import { Roles } from 'src/modules/shared/decorators/roles.decorator';
import { CurrentUser, type AuthenticatedUser } from 'src/modules/shared/decorators/current-user.decorator';
import { UpdateOutsourcedStatusHandler } from './update-outsourced-status.handler';
import { UpdateOutsourcedStatusCommand } from './update-outsourced-status.command';
import { UpdateOutsourcedStatusDto } from './update-outsourced-status.dto';

@Controller('referrals/outsourced')
export class UpdateOutsourcedStatusController {
  constructor(private readonly handler: UpdateOutsourcedStatusHandler) {}

  @Roles(...CLINICAL_STAFF)
  @Patch(':id/status')
  async updateStatus(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateOutsourcedStatusDto,
  ) {
    return this.handler.execute(
      new UpdateOutsourcedStatusCommand(id, user.labId, user.profile.id, dto),
    );
  }
}
