import { Controller, Get, Inject, Param, ParseUUIDPipe, UseGuards } from '@nestjs/common';
import { SuperAdminGuard } from 'src/modules/shared/guards/super-admin.guard';
import {
  ADMIN_ACTION_REPOSITORY_TOKEN,
  type IAdminActionRepository,
} from '../../domain/admin-action/interfaces/admin-action-repository.interface';
import type { AdminAction } from '../../domain/entities/admin-action.entity';

@Controller('billing/admin/tenants')
@UseGuards(SuperAdminGuard)
export class AdminGetTenantHistoryController {
  constructor(@Inject(ADMIN_ACTION_REPOSITORY_TOKEN) private readonly adminActions: IAdminActionRepository) {}

  @Get(':id/history')
  async execute(@Param('id', ParseUUIDPipe) labId: string): Promise<AdminAction[]> {
    return this.adminActions.findByLabId(labId);
  }
}
