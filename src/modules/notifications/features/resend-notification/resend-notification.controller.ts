import {
  Controller,
  Post,
  Param,
  Body,
  ParseUUIDPipe,
} from '@nestjs/common';
import { CLINICAL_STAFF } from 'src/modules/labs/domain/profile/staff-access';
import { Roles } from 'src/modules/shared/decorators/roles.decorator';
import {
  CurrentUser,
  type AuthenticatedUser,
} from 'src/modules/shared/decorators/current-user.decorator';
import { ResendNotificationHandler } from './resend-notification.handler';
import { ResendNotificationCommand } from './resend-notification.command';
import { ResendNotificationDto } from './resend-notification.dto';

@Controller('notifications')
export class ResendNotificationController {
  constructor(private readonly handler: ResendNotificationHandler) { }

  @Roles(...CLINICAL_STAFF)
  @Post(':id/resend')
  async resend(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ResendNotificationDto,
  ) {
    return this.handler.execute(
      new ResendNotificationCommand(user.labId, id, dto),
    );
  }
}
