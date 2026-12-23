import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { Lab } from 'src/modules/labs/domain/lab/lab.entity';
import { LAB_REPOSITORY_TOKEN } from 'src/modules/labs/domain/lab/interfaces/lab.repository.interface';
import { RoleEnum } from 'src/modules/labs/domain/profile/enums/role.enum';
import { Profile } from 'src/modules/labs/domain/profile/profile.entity';
import { DOCTOR_REPOSITORY_TOKEN } from 'src/modules/referrals/domain/doctor/interfaces/doctor-repository.interface';
import { Patient } from 'src/modules/reports/domain/patient/patient.entity';
import { ReportStatusEnum } from 'src/modules/reports/domain/report/enums/report-status.enum';
import { OUTSOURCED_TEST_REPOSITORY_TOKEN } from 'src/modules/referrals/domain/outsourced/interfaces/outsourced-test-repository.interface';
import { REPORT_REPOSITORY_TOKEN } from 'src/modules/reports/domain/report/interfaces/report.repository.interface';
import { Report } from 'src/modules/reports/domain/report/report.entity';
import { anAuthenticatedUser } from 'test/support/authenticated-user.builder';
import { createControllerTestApp } from 'test/support/create-controller-test-app';
import { GetSharedReportController } from './get-shared-report.controller';
import { GetSharedReportHandler } from './get-shared-report.handler';

const TOKEN = 'share-token';

describe('GET /reports/share/:token (public)', () => {
  let app: INestApplication;
  const reportRepository = { findByShareToken: vi.fn() };
  const labRepository = { findById: vi.fn() };
  const doctorRepository = { findById: vi.fn() };
  const outsourcedTestRepository = { findPrintable: vi.fn() };

  const aSignedReport = (overrides: Partial<Report> = {}) =>
    Object.assign(new Report(), {
      id: 'report-id',
      labId: 'lab-id',
      patientId: 'patient-id',
      reportNumber: 'R-1',
      status: ReportStatusEnum.FINALIZED,
      shareToken: TOKEN,
      shareExpiresAt: null,
      refByDoctorId: 'doctor-id',
      sampleCollectedAt: new Date('2026-12-23T06:00:00Z'),
      patient: Object.assign(new Patient(), {
        id: 'patient-id',
        name: 'Asha',
        patientNumber: 'P-1',
        phone: 'PRIVATE-PHONE',
        address: 'PRIVATE-ADDRESS',
        dateOfBirth: '1986-01-15',
      }),
      signer: Object.assign(new Profile(), { id: 'PRIVATE-STAFF-ID', labId: 'lab-id', fullName: 'Dr. Sen' }),
      reportPanels: [
        {
          panelId: 'panel-id',
          panel: {
            id: 'panel-id',
            labId: 'lab-id',
            name: 'Glucose',
            category: 'BIOCHEMISTRY',
            price: 'PRIVATE-PRICE',
            sections: [{ id: 'section-id', name: 'Main', parameters: [{ id: 'parameter-id', name: 'FBS', unit: 'mg/dL' }] }],
          },
        },
      ],
      values: [{ id: 'value-id', parameterId: 'parameter-id', value: '90', isOutOfRange: false, remarks: null }],
      ...overrides,
    });

  beforeEach(async () => {
    vi.clearAllMocks();
    reportRepository.findByShareToken.mockResolvedValue(aSignedReport());
    labRepository.findById.mockResolvedValue(
      Object.assign(new Lab(), { id: 'lab-id', name: 'City Lab', address: '1 Main Road', phoneNumbers: ['123'] }),
    );
    doctorRepository.findById.mockResolvedValue({ id: 'doctor-id', name: 'Dr. Rao', phone: 'PRIVATE-DOCTOR-PHONE' });
    outsourcedTestRepository.findPrintable.mockResolvedValue([
      {
        id: 'send-out-id',
        labId: 'lab-id',
        testName: 'Vitamin D',
        referenceLabName: 'Big Lab',
        resultSummary: '14 ng/mL',
        cost: 'PRIVATE-COST',
        notes: 'PRIVATE-NOTES',
        courierName: 'PRIVATE-COURIER',
      },
    ]);
    app = await createControllerTestApp({
      controllers: [GetSharedReportController],
      providers: [
        GetSharedReportHandler,
        { provide: REPORT_REPOSITORY_TOKEN, useValue: reportRepository },
        { provide: LAB_REPOSITORY_TOKEN, useValue: labRepository },
        { provide: DOCTOR_REPOSITORY_TOKEN, useValue: doctorRepository },
        { provide: OUTSOURCED_TEST_REPOSITORY_TOKEN, useValue: outsourcedTestRepository },
      ],
      user: anAuthenticatedUser({ role: RoleEnum.OWNER }),
    });
  });

  afterEach(() => app.close());

  it('names the lab that issued the report, the referring doctor and the signer', async () => {
    const { body } = await request(app.getHttpServer()).get(`/reports/share/${TOKEN}`).expect(200);

    expect(body.lab).toMatchObject({ name: 'City Lab', address: '1 Main Road', phoneNumbers: ['123'] });
    expect(body.refByDoctor).toEqual({ name: 'Dr. Rao' });
    expect(body.signer.fullName).toBe('Dr. Sen');
    expect(body.values).toEqual([{ parameterId: 'parameter-id', value: '90', isOutOfRange: false, remarks: null }]);
  });

  it('includes results from a referral laboratory, under its name', async () => {
    const { body } = await request(app.getHttpServer()).get(`/reports/share/${TOKEN}`).expect(200);

    expect(body.outsourcedTests).toEqual([
      { id: 'send-out-id', testName: 'Vitamin D', referenceLabName: 'Big Lab', resultSummary: '14 ng/mL' },
    ]);
  });

  it('never exposes private patient details, prices, or lab, patient and staff ids', async () => {
    const { text } = await request(app.getHttpServer()).get(`/reports/share/${TOKEN}`).expect(200);

    expect(text).not.toContain('PRIVATE');
    expect(text).not.toContain('1986-01-15');
    expect(JSON.parse(text).patient).toEqual({ name: 'Asha', patientNumber: 'P-1', age: '40 yrs' });
    expect(text).not.toContain('lab-id');
    expect(text).not.toContain('patient-id');
    expect(text).not.toContain('doctor-id');
  });

  it('refuses a report nobody has signed', async () => {
    reportRepository.findByShareToken.mockResolvedValue(aSignedReport({ status: ReportStatusEnum.DRAFT }));

    const { body } = await request(app.getHttpServer()).get(`/reports/share/${TOKEN}`).expect(403);

    expect(body.error).toBe('ReportNotSignedYetException');
  });

  it('refuses an expired link', async () => {
    reportRepository.findByShareToken.mockResolvedValue(aSignedReport({ shareExpiresAt: new Date('2020-01-01') }));

    const { body } = await request(app.getHttpServer()).get(`/reports/share/${TOKEN}`).expect(403);

    expect(body.error).toBe('ReportShareLinkExpiredException');
  });

  it('returns 404 for an unknown link without repeating the token', async () => {
    reportRepository.findByShareToken.mockResolvedValue(null);

    const { body } = await request(app.getHttpServer()).get(`/reports/share/${TOKEN}`).expect(404);

    expect(body.message).toBe('Report was not found');
  });
});
