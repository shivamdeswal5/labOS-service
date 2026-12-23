import { Module } from '@nestjs/common';
import { NotificationsDatabaseModule } from 'src/modules/notifications/infrastructure/database/notifications-database.module';
import { ReportsDatabaseModule } from 'src/modules/reports/infrastructure/database/reports-database.module';
import { RecordWhatsAppOpenedController } from './record-whatsapp-opened.controller';
import { RecordWhatsAppOpenedHandler } from './record-whatsapp-opened.handler';

@Module({
  imports: [NotificationsDatabaseModule, ReportsDatabaseModule],
  controllers: [RecordWhatsAppOpenedController],
  providers: [RecordWhatsAppOpenedHandler],
})
export class RecordWhatsAppOpenedModule {}
