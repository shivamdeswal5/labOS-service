import { Inject, Injectable } from '@nestjs/common';
import { NotificationChannelEnum } from 'src/modules/notifications/domain/notification/enums/notification-channel.enum';
import { NotificationStatusEnum } from 'src/modules/notifications/domain/notification/enums/notification-status.enum';
import { NotificationTypeEnum } from 'src/modules/notifications/domain/notification/enums/notification-type.enum';
import { RecipientTypeEnum } from 'src/modules/notifications/domain/notification/enums/recipient-type.enum';
import {
  INotificationLogRepository,
  NOTIFICATION_LOG_REPOSITORY,
} from 'src/modules/notifications/domain/notification/interfaces/notification-log-repository.interface';
import { NotificationLog } from 'src/modules/notifications/domain/notification/notification-log.entity';
import {
  IReportRepository,
  REPORT_REPOSITORY_TOKEN,
} from 'src/modules/reports/domain/report/interfaces/report.repository.interface';
import { EntityNotFoundException } from 'src/modules/shared/domain/exceptions/entity-not-found.exception';
import { RecordWhatsAppOpenedCommand } from './record-whatsapp-opened.command';

/** Records that staff opened WhatsApp with a report message. Sends nothing: the staff member does that in WhatsApp. */
@Injectable()
export class RecordWhatsAppOpenedHandler {
  constructor(
    @Inject(REPORT_REPOSITORY_TOKEN)
    private readonly reportRepository: IReportRepository,
    @Inject(NOTIFICATION_LOG_REPOSITORY)
    private readonly notificationLogRepository: INotificationLogRepository,
  ) {}

  async execute({ labId, dto }: RecordWhatsAppOpenedCommand): Promise<NotificationLog> {
    const report = await this.reportRepository.findById(dto.reportId, labId);
    if (!report) {
      throw new EntityNotFoundException('Report', dto.reportId);
    }
    report.ensureReadableByPatient(new Date());

    return this.notificationLogRepository.save(
      Object.assign(new NotificationLog(), {
        labId,
        recipientType: RecipientTypeEnum.PATIENT,
        recipientName: report.patient.name,
        destination: dto.destination,
        channel: NotificationChannelEnum.WHATSAPP,
        notificationType: NotificationTypeEnum.REPORT_READY,
        status: NotificationStatusEnum.OPENED_IN_WHATSAPP,
        messageContent: dto.message,
        payload: { reportId: report.id, reportNumber: report.reportNumber, shareToken: report.shareToken },
        provider: 'manual',
      }),
    );
  }
}
