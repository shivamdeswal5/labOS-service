import { Controller, Post, Param, Req, UseGuards, ParseUUIDPipe } from '@nestjs/common';
import { SuperAdminGuard, type AdminRequest } from 'src/modules/shared/guards/super-admin.guard';
import { AdminImpersonateTenantHandler, AdminImpersonateResult } from './admin-impersonate-tenant.handler';
import { AdminImpersonateTenantCommand } from './admin-impersonate-tenant.command';

@Controller('billing/admin/tenants')
@UseGuards(SuperAdminGuard)
export class AdminImpersonateTenantController {
  constructor(private readonly handler: AdminImpersonateTenantHandler) {}

  @Post(':id/impersonate')
  async impersonate(
    @Param('id', ParseUUIDPipe) labId: string,
    @Req() { user }: AdminRequest,
  ): Promise<AdminImpersonateResult> {
    return this.handler.execute(new AdminImpersonateTenantCommand(labId, user.email));
  }
}
