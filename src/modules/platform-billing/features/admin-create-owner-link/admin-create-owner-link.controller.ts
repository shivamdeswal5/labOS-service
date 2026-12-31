import { Controller, Param, ParseUUIDPipe, Post, Req, UseGuards } from '@nestjs/common';
import { SuperAdminGuard, type AdminRequest } from 'src/modules/shared/guards/super-admin.guard';
import { AdminCreateOwnerLinkCommand } from './admin-create-owner-link.command';
import { AdminCreateOwnerLinkHandler } from './admin-create-owner-link.handler';

@Controller('billing/admin/tenants')
@UseGuards(SuperAdminGuard)
export class AdminCreateOwnerLinkController {
  constructor(private readonly handler: AdminCreateOwnerLinkHandler) {}

  @Post(':id/owner-link')
  async createOwnerLink(
    @Param('id', ParseUUIDPipe) labId: string,
    @Req() { user }: AdminRequest,
  ): Promise<{ inviteLink: string }> {
    return this.handler.execute(new AdminCreateOwnerLinkCommand(labId, user.email));
  }
}
