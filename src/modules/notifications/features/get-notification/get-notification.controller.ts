import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
} from '@nestjs/common';
import { CLINICAL_STAFF } from 'src/modules/labs/domain/profile/staff-access';
import { Roles } from 'src/modules/shared/decorators/roles.decorator';
import {
  CurrentUser,
  type AuthenticatedUser,
} from 'src/modules/shared/decorators/current-user.decorator';
import { GetNotificationHandler } from './get-notification.handler';
import { GetNotificationQuery } from './get-notification.query';

@Controller('notifications')
export class GetNotificationController {
  constructor(private readonly handler: GetNotificationHandler) { }

  @Roles(...CLINICAL_STAFF)
  @Get(':id')
  async get(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.handler.execute(new GetNotificationQuery(user.labId, id));
  }
}
