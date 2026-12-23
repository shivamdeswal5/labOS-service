import { Controller, Post, Body } from '@nestjs/common';
import { CLINICAL_STAFF } from 'src/modules/labs/domain/profile/staff-access';
import { Roles } from 'src/modules/shared/decorators/roles.decorator';
import {
  CurrentUser,
  type AuthenticatedUser,
} from 'src/modules/shared/decorators/current-user.decorator';
import { SendNotificationHandler } from './send-notification.handler';
import { SendNotificationCommand } from './send-notification.command';
import { SendNotificationDto } from './send-notification.dto';

@Controller('notifications')
export class SendNotificationController {
  constructor(private readonly handler: SendNotificationHandler) {}

  @Roles(...CLINICAL_STAFF)
  @Post('send')
  async send(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: SendNotificationDto,
  ) {
    return this.handler.execute(new SendNotificationCommand(user.labId, dto));
  }
}
