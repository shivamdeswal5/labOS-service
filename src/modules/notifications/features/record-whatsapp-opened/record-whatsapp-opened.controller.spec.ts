import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { RoleEnum } from 'src/modules/labs/domain/profile/enums/role.enum';
import { NOTIFICATION_LOG_REPOSITORY } from 'src/modules/notifications/domain/notification/interfaces/notification-log-repository.interface';
import { ReportStatusEnum } from 'src/modules/reports/domain/report/enums/report-status.enum';
import { REPORT_REPOSITORY_TOKEN } from 'src/modules/reports/domain/report/interfaces/report.repository.interface';
import { Report } from 'src/modules/reports/domain/report/report.entity';
import { anAuthenticatedUser, TEST_LAB_ID } from 'test/support/authenticated-user.builder';
import { createControllerTestApp } from 'test/support/create-controller-test-app';
import { RecordWhatsAppOpenedController } from './record-whatsapp-opened.controller';
import { RecordWhatsAppOpenedHandler } from './record-whatsapp-opened.handler';

const BODY = { reportId: '33333333-3333-4333-8333-333333333333', destination: '+919812345678', message: 'Your report is ready' };

describe('POST /notifications/whatsapp-opened', () => {
  let app: INestApplication;
  const reportRepository = { findById: vi.fn() };
  const notificationLogRepository = { save: vi.fn(async (log: object) => log) };
  const aReport = (status: ReportStatusEnum) =>
    Object.assign(new Report(), { id: BODY.reportId, status, shareExpiresAt: null, patient: { name: 'Asha' } });

  beforeEach(async () => {
    vi.clearAllMocks();
    app = await createControllerTestApp({
      controllers: [RecordWhatsAppOpenedController],
      providers: [
        RecordWhatsAppOpenedHandler,
        { provide: REPORT_REPOSITORY_TOKEN, useValue: reportRepository },
        { provide: NOTIFICATION_LOG_REPOSITORY, useValue: notificationLogRepository },
      ],
      user: anAuthenticatedUser({ role: RoleEnum.TECHNICIAN }),
    });
  });
  afterEach(() => app.close());

  it('records it as opened, not as sent', async () => {
    reportRepository.findById.mockResolvedValue(aReport(ReportStatusEnum.FINALIZED));

    const { body } = await request(app.getHttpServer()).post('/notifications/whatsapp-opened').send(BODY).expect(201);

    expect(body).toMatchObject({ status: 'OPENED_IN_WHATSAPP', recipientName: 'Asha', labId: TEST_LAB_ID });
    expect(body.sentAt).toBeUndefined();
    expect(reportRepository.findById).toHaveBeenCalledWith(BODY.reportId, TEST_LAB_ID);
  });

  it('refuses an unsigned report', async () => {
    reportRepository.findById.mockResolvedValue(aReport(ReportStatusEnum.DRAFT));

    await request(app.getHttpServer()).post('/notifications/whatsapp-opened').send(BODY).expect(403);

    expect(notificationLogRepository.save).not.toHaveBeenCalled();
  });
});
