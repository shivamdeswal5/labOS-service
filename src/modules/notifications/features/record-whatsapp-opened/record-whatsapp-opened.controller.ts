import { Body, Controller, Post } from '@nestjs/common';
import { CLINICAL_STAFF } from 'src/modules/labs/domain/profile/staff-access';
import type { NotificationLog } from 'src/modules/notifications/domain/notification/notification-log.entity';
import { CurrentUser, type AuthenticatedUser } from 'src/modules/shared/decorators/current-user.decorator';
import { Roles } from 'src/modules/shared/decorators/roles.decorator';
import { RecordWhatsAppOpenedCommand } from './record-whatsapp-opened.command';
import { RecordWhatsAppOpenedDto } from './record-whatsapp-opened.dto';
import { RecordWhatsAppOpenedHandler } from './record-whatsapp-opened.handler';

@Controller('notifications')
export class RecordWhatsAppOpenedController {
  constructor(private readonly handler: RecordWhatsAppOpenedHandler) {}

  @Roles(...CLINICAL_STAFF)
  @Post('whatsapp-opened')
  async recordWhatsAppOpened(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: RecordWhatsAppOpenedDto,
  ): Promise<NotificationLog> {
    return this.handler.execute(new RecordWhatsAppOpenedCommand(user.labId, dto));
  }
}
