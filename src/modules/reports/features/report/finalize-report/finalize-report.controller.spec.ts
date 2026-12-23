import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { RoleEnum } from 'src/modules/labs/domain/profile/enums/role.enum';
import { Report } from 'src/modules/reports/domain/report/report.entity';
import { EntityNotFoundException } from 'src/modules/shared/domain/exceptions/entity-not-found.exception';
import { DomainForbiddenException } from 'src/modules/shared/domain/exceptions/domain-forbidden.exception';
import { anAuthenticatedUser, TEST_LAB_ID } from 'test/support/authenticated-user.builder';
import { createControllerTestApp } from 'test/support/create-controller-test-app';
import { FinalizeReportCommand } from './finalize-report.command';
import { FinalizeReportController } from './finalize-report.controller';
import { FinalizeReportHandler } from './finalize-report.handler';

const REPORT_ID = '33333333-3333-4333-8333-333333333333';

describe('POST /reports/:id/finalize', () => {
  let app: INestApplication;
  const handler = { execute: vi.fn() };

  const signedInUser = (role: RoleEnum) => anAuthenticatedUser({ role });

  async function startApp(role: RoleEnum = RoleEnum.PATHOLOGIST) {
    app = await createControllerTestApp({
      controllers: [FinalizeReportController],
      providers: [{ provide: FinalizeReportHandler, useValue: handler }],
      user: signedInUser(role),
    });
  }

  afterEach(async () => {
    vi.clearAllMocks();
    await app.close();
  });

  it('finalizes the report in the user\'s lab and returns it with 201', async () => {
    await startApp();
    const finalized = Object.assign(new Report(), { id: REPORT_ID, labId: TEST_LAB_ID, reportNumber: 'R-0001' });
    handler.execute.mockResolvedValue(finalized);

    const response = await request(app.getHttpServer()).post(`/reports/${REPORT_ID}/finalize`).expect(201);

    expect(response.body).toEqual({ id: REPORT_ID, labId: TEST_LAB_ID, reportNumber: 'R-0001' });
    expect(handler.execute).toHaveBeenCalledWith(
      new FinalizeReportCommand(REPORT_ID, TEST_LAB_ID, signedInUser(RoleEnum.PATHOLOGIST).profile),
    );
  });

  it('returns 404 when the report does not exist in the user\'s lab', async () => {
    await startApp();
    handler.execute.mockRejectedValue(new EntityNotFoundException('Report', REPORT_ID));

    const response = await request(app.getHttpServer()).post(`/reports/${REPORT_ID}/finalize`).expect(404);

    expect(response.body).toMatchObject({
      statusCode: 404,
      error: 'EntityNotFoundException',
      message: `Report with identifier '${REPORT_ID}' was not found`,
    });
  });

  it('returns 403 when the report is already finalized', async () => {
    await startApp();
    handler.execute.mockRejectedValue(new DomainForbiddenException('Report is already finalized'));

    await request(app.getHttpServer()).post(`/reports/${REPORT_ID}/finalize`).expect(403);
  });

  it('lets the owner finalize (the registration-number check is in the handler)', async () => {
    await startApp(RoleEnum.OWNER);
    handler.execute.mockResolvedValue(Object.assign(new Report(), { id: REPORT_ID }));

    await request(app.getHttpServer()).post(`/reports/${REPORT_ID}/finalize`).expect(201);
  });

  it.each([RoleEnum.TECHNICIAN, RoleEnum.PHLEBOTOMIST])('refuses a %s with 403 without calling the handler', async (role) => {
    await startApp(role);

    await request(app.getHttpServer()).post(`/reports/${REPORT_ID}/finalize`).expect(403);
    expect(handler.execute).not.toHaveBeenCalled();
  });
});
