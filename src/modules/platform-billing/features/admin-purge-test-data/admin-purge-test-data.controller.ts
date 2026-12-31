import { Controller, Post, Param, Body, Req, UseGuards, ParseUUIDPipe } from '@nestjs/common';
import { SuperAdminGuard, type AdminRequest } from 'src/modules/shared/guards/super-admin.guard';
import { AdminPurgeTestDataHandler, AdminPurgeTestDataResult } from './admin-purge-test-data.handler';
import { AdminPurgeTestDataDto } from './admin-purge-test-data.dto';
import { AdminPurgeTestDataCommand } from './admin-purge-test-data.command';

@Controller('billing/admin/tenants')
@UseGuards(SuperAdminGuard)
export class AdminPurgeTestDataController {
  constructor(private readonly handler: AdminPurgeTestDataHandler) {}

  @Post(':id/purge-test-data')
  async purgeTestData(
    @Param('id', ParseUUIDPipe) labId: string,
    @Body() { confirmation }: AdminPurgeTestDataDto,
    @Req() { user }: AdminRequest,
  ): Promise<AdminPurgeTestDataResult> {
    return this.handler.execute(new AdminPurgeTestDataCommand(labId, confirmation, user.email));
  }
}
