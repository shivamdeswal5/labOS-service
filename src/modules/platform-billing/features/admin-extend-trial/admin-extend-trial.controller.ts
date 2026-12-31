import { Controller, Post, Param, Body, Req, UseGuards, ParseUUIDPipe } from '@nestjs/common';
import { SuperAdminGuard, type AdminRequest } from 'src/modules/shared/guards/super-admin.guard';
import { AdminExtendTrialHandler, AdminExtendTrialResult } from './admin-extend-trial.handler';
import { AdminExtendTrialDto } from './admin-extend-trial.dto';
import { AdminExtendTrialCommand } from './admin-extend-trial.command';

@Controller('billing/admin/tenants')
@UseGuards(SuperAdminGuard)
export class AdminExtendTrialController {
  constructor(private readonly handler: AdminExtendTrialHandler) {}

  @Post(':id/extend-trial')
  async extendTrial(
    @Param('id', ParseUUIDPipe) labId: string,
    @Body() dto: AdminExtendTrialDto,
    @Req() { user }: AdminRequest,
  ): Promise<AdminExtendTrialResult> {
    return this.handler.execute(new AdminExtendTrialCommand(labId, dto, user.email));
  }
}
