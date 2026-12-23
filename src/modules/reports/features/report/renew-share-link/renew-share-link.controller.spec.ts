import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { RoleEnum } from 'src/modules/labs/domain/profile/enums/role.enum';
import { ReportStatusEnum } from 'src/modules/reports/domain/report/enums/report-status.enum';
import { REPORT_REPOSITORY_TOKEN } from 'src/modules/reports/domain/report/interfaces/report.repository.interface';
import { Report } from 'src/modules/reports/domain/report/report.entity';
import { anAuthenticatedUser, TEST_LAB_ID } from 'test/support/authenticated-user.builder';
import { createControllerTestApp } from 'test/support/create-controller-test-app';
import { RenewShareLinkController } from './renew-share-link.controller';
import { RenewShareLinkHandler } from './renew-share-link.handler';

const REPORT_ID = '33333333-3333-4333-8333-333333333333';
const NINETY_DAYS_MS = 90 * 24 * 60 * 60 * 1000;

describe('POST /reports/:id/renew-share-link', () => {
  let app: INestApplication;
  const reportRepository = { findById: vi.fn(), save: vi.fn() };

  const aReportWithExpiredLink = (status: ReportStatusEnum) =>
    Object.assign(new Report(), { id: REPORT_ID, status, shareToken: 'tok', shareExpiresAt: new Date('2020-01-01') });

  async function startApp(role = RoleEnum.TECHNICIAN) {
    app = await createControllerTestApp({
      controllers: [RenewShareLinkController],
      providers: [RenewShareLinkHandler, { provide: REPORT_REPOSITORY_TOKEN, useValue: reportRepository }],
      user: anAuthenticatedUser({ role }),
    });
  }

  beforeEach(() => vi.clearAllMocks());
  afterEach(() => app.close());

  it('makes the same link work for another 90 days', async () => {
    await startApp();
    const report = aReportWithExpiredLink(ReportStatusEnum.FINALIZED);
    reportRepository.findById.mockResolvedValue(report);
    const before = Date.now();

    const { body } = await request(app.getHttpServer()).post(`/reports/${REPORT_ID}/renew-share-link`).expect(201);

    expect(new Date(body.shareExpiresAt).getTime()).toBeGreaterThanOrEqual(before + NINETY_DAYS_MS);
    expect(reportRepository.findById).toHaveBeenCalledWith(REPORT_ID, TEST_LAB_ID);
    expect(reportRepository.save).toHaveBeenCalledWith(report);
    expect(report.shareToken).toBe('tok');
    expect(() => report.ensureReadableByPatient(new Date())).not.toThrow();
  });

  it('refuses an unsigned report', async () => {
    await startApp();
    reportRepository.findById.mockResolvedValue(aReportWithExpiredLink(ReportStatusEnum.DRAFT));

    await request(app.getHttpServer()).post(`/reports/${REPORT_ID}/renew-share-link`).expect(403);

    expect(reportRepository.save).not.toHaveBeenCalled();
  });

  it('returns 404 for a report of another lab', async () => {
    await startApp();
    reportRepository.findById.mockResolvedValue(null);

    await request(app.getHttpServer()).post(`/reports/${REPORT_ID}/renew-share-link`).expect(404);
  });

  it('refuses a phlebotomist', async () => {
    await startApp(RoleEnum.PHLEBOTOMIST);

    await request(app.getHttpServer()).post(`/reports/${REPORT_ID}/renew-share-link`).expect(403);
  });
});
