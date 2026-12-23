import { Controller, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { CLINICAL_STAFF } from 'src/modules/labs/domain/profile/staff-access';
import { CurrentUser, type AuthenticatedUser } from 'src/modules/shared/decorators/current-user.decorator';
import { Roles } from 'src/modules/shared/decorators/roles.decorator';
import { RenewShareLinkCommand } from './renew-share-link.command';
import { RenewShareLinkHandler } from './renew-share-link.handler';
import type { RenewShareLinkResponse } from './renew-share-link.response';

@Controller('reports')
export class RenewShareLinkController {
  constructor(private readonly handler: RenewShareLinkHandler) {}

  @Roles(...CLINICAL_STAFF)
  @Post(':id/renew-share-link')
  async renewShareLink(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) reportId: string,
  ): Promise<RenewShareLinkResponse> {
    return this.handler.execute(new RenewShareLinkCommand(reportId, user.labId));
  }
}
