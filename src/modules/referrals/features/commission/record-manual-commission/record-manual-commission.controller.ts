import { Controller, Post, Body } from '@nestjs/common';
import { LAB_OWNER } from 'src/modules/labs/domain/profile/staff-access';
import { Roles } from 'src/modules/shared/decorators/roles.decorator';
import { CurrentUser, type AuthenticatedUser } from 'src/modules/shared/decorators/current-user.decorator';
import { RecordManualCommissionHandler } from './record-manual-commission.handler';
import { RecordManualCommissionCommand } from './record-manual-commission.command';
import { RecordManualCommissionDto } from './record-manual-commission.dto';

@Controller('referrals/commission')
export class RecordManualCommissionController {
  constructor(private readonly handler: RecordManualCommissionHandler) {}

  @Roles(...LAB_OWNER)
  @Post('manual')
  async record(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: RecordManualCommissionDto,
  ) {
    return this.handler.execute(
      new RecordManualCommissionCommand(user.labId, dto),
    );
  }
}
