import { Controller, Patch, Param, Body, Req, UseGuards, ParseUUIDPipe } from '@nestjs/common';
import { SuperAdminGuard, type AdminRequest } from 'src/modules/shared/guards/super-admin.guard';
import { AdminUpdatePlanHandler } from './admin-update-plan.handler';
import { AdminUpdatePlanDto } from './admin-update-plan.dto';
import { AdminUpdatePlanCommand } from './admin-update-plan.command';
import { PlatformPlan } from '../../domain/entities/platform-plan.entity';

@Controller('billing/admin/plans')
@UseGuards(SuperAdminGuard)
export class AdminUpdatePlanController {
  constructor(private readonly handler: AdminUpdatePlanHandler) {}

  @Patch(':id')
  async updatePlan(
    @Param('id', ParseUUIDPipe) planId: string,
    @Body() dto: AdminUpdatePlanDto,
    @Req() { user }: AdminRequest,
  ): Promise<PlatformPlan> {
    return this.handler.execute(new AdminUpdatePlanCommand(planId, dto, user.email));
  }
}
