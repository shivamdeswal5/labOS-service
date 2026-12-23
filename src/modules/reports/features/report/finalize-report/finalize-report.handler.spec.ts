import { EventEmitter2 } from '@nestjs/event-emitter';
import { NormalRangeTypeEnum } from 'src/modules/panels/domain/panel/enums/normal-range-type.enum';
import { TestPanel } from 'src/modules/panels/domain/panel/test-panel.entity';
import { Patient } from 'src/modules/reports/domain/patient/patient.entity';
import { SexEnum } from 'src/modules/shared/domain/enums/sex.enum';
import { RoleEnum } from 'src/modules/labs/domain/profile/enums/role.enum';
import { Profile } from 'src/modules/labs/domain/profile/profile.entity';
import { ReportStatusEnum } from 'src/modules/reports/domain/report/enums/report-status.enum';
import { SampleStatusEnum } from 'src/modules/reports/domain/report/enums/sample-status.enum';
import { ReportSignOffNotAllowedException } from 'src/modules/reports/domain/report/exceptions/report-sign-off-not-allowed.exception';
import type { IReportRepository } from 'src/modules/reports/domain/report/interfaces/report.repository.interface';
import { ReportValue } from 'src/modules/reports/domain/report/report-value.entity';
import { Report } from 'src/modules/reports/domain/report/report.entity';
import { EntityConflictException } from 'src/modules/shared/domain/exceptions/entity-conflict.exception';
import { DomainValidationException } from 'src/modules/shared/domain/exceptions/domain-validation.exception';
import { EntityNotFoundException } from 'src/modules/shared/domain/exceptions/entity-not-found.exception';
import { FinalizeReportCommand } from './finalize-report.command';
import { FinalizeReportHandler } from './finalize-report.handler';

const LAB_ID = 'lab-1';
const REPORT_ID = 'report-1';

function aSigner(role = RoleEnum.PATHOLOGIST, councilRegistrationNumber: string | null = 'DMC/R/12345'): Profile {
  return Object.assign(new Profile(), { id: 'profile-1', labId: LAB_ID, role, councilRegistrationNumber });
}

function aPanel(lowestNormal: number): TestPanel {
  return Object.assign(new TestPanel(), {
    id: 'cbc',
    name: 'CBC',
    price: 100,
    sections: [
      {
        id: 'section-1',
        name: 'Haemogram',
        sortOrder: 1,
        parameters: [
          {
            id: 'hb',
            name: 'Haemoglobin',
            unit: 'g/dL',
            sortOrder: 1,
            normalRange: { type: NormalRangeTypeEnum.NUMERIC, min: lowestNormal, max: 17 },
          },
        ],
      },
    ],
  });
}

function aDraftReportWithResults(): Report {
  return Object.assign(new Report(), {
    id: REPORT_ID,
    labId: LAB_ID,
    patientId: 'patient-1',
    refByDoctorId: null,
    reportNumber: 'R-0001',
    status: ReportStatusEnum.DRAFT,
    sampleStatus: SampleStatusEnum.PROCESSING,
    sampleCollectedAt: new Date('2026-12-23T06:00:00Z'),
    patient: Object.assign(new Patient(), { name: 'Asha', patientNumber: 'P-1', sex: SexEnum.MALE, dateOfBirth: '2026-07-23' }),
    values: [Object.assign(new ReportValue(), { parameterId: 'hb', value: '12', isOutOfRange: false })],
    reportPanels: [{ panel: aPanel(13) }],
  });
}

describe('FinalizeReportHandler', () => {
  const reportRepository = { findById: vi.fn(), save: vi.fn() };
  const eventEmitter = { emit: vi.fn() };
  const handler = new FinalizeReportHandler(
    reportRepository as unknown as IReportRepository,
    eventEmitter as unknown as EventEmitter2,
  );

  beforeEach(() => {
    vi.clearAllMocks();
    reportRepository.save.mockImplementation(async (report: Report) => report);
  });

  it('finalizes a draft with results, marks the sample completed and announces it', async () => {
    reportRepository.findById.mockResolvedValue(aDraftReportWithResults());

    const finalized = await handler.execute(new FinalizeReportCommand(REPORT_ID, LAB_ID, aSigner()));

    expect(finalized.status).toBe(ReportStatusEnum.FINALIZED);
    expect(finalized.sampleStatus).toBe(SampleStatusEnum.COMPLETED);
    expect(finalized.finalizedAt).toBeInstanceOf(Date);
    expect(finalized.finalizedBy).toBe('profile-1');
    expect(finalized.shareExpiresAt!.getTime() - finalized.finalizedAt!.getTime()).toBe(90 * 24 * 60 * 60 * 1000);
    expect(eventEmitter.emit).toHaveBeenCalledWith('report.finalized', expect.objectContaining({ finalizedByUserId: 'profile-1' }));
  });

  it('keeps the signed names, units and ranges when the panel is edited later', async () => {
    const report = aDraftReportWithResults();
    reportRepository.findById.mockResolvedValue(report);

    const signed = await handler.execute(new FinalizeReportCommand(REPORT_ID, LAB_ID, aSigner()));
    report.reportPanels[0].panel = aPanel(5);

    expect(signed.parameterOf('hb')).toMatchObject({ name: 'Haemoglobin', unit: 'g/dL', normalRange: { min: 13 } });
  });

  it('keeps the signed patient details when the patient is edited later', async () => {
    const report = aDraftReportWithResults();
    reportRepository.findById.mockResolvedValue(report);

    const signed = await handler.execute(new FinalizeReportCommand(REPORT_ID, LAB_ID, aSigner()));
    Object.assign(report.patient, { name: 'Someone else', sex: SexEnum.FEMALE, dateOfBirth: '1990-01-01' });

    const asSigned = { name: 'Asha', patientNumber: 'P-1', sex: SexEnum.MALE, age: expect.objectContaining({ label: '5 months' }) };
    expect(signed.printedPatient()).toEqual(asSigned);
    expect(signed.toJSON().patient).toMatchObject(asSigned);
  });

  it('flags results by the range that is signed, not the one in force when they were typed', async () => {
    reportRepository.findById.mockResolvedValue(aDraftReportWithResults());

    const signed = await handler.execute(new FinalizeReportCommand(REPORT_ID, LAB_ID, aSigner()));

    expect(signed.values[0].isOutOfRange).toBe(true);
  });

  it('has no parameter for a test that is not on the report', () => {
    expect(() => aDraftReportWithResults().parameterOf('someone-elses')).toThrow(DomainValidationException);
  });

  it.each([
    ['a technician', aSigner(RoleEnum.TECHNICIAN)],
    ['a phlebotomist', aSigner(RoleEnum.PHLEBOTOMIST)],
    ['a pathologist without a registration number', aSigner(RoleEnum.PATHOLOGIST, null)],
  ])('refuses %s before touching the report', async (_who, signer) => {
    await expect(handler.execute(new FinalizeReportCommand(REPORT_ID, LAB_ID, signer))).rejects.toBeInstanceOf(
      ReportSignOffNotAllowedException,
    );
    expect(reportRepository.findById).not.toHaveBeenCalled();
    expect(reportRepository.save).not.toHaveBeenCalled();
  });

  it('fails with not found when the report is not in the lab', async () => {
    reportRepository.findById.mockResolvedValue(null);

    await expect(handler.execute(new FinalizeReportCommand(REPORT_ID, LAB_ID, aSigner()))).rejects.toBeInstanceOf(
      EntityNotFoundException,
    );
  });

  it('refuses to finalize twice', async () => {
    reportRepository.findById.mockResolvedValue(Object.assign(aDraftReportWithResults(), { status: ReportStatusEnum.FINALIZED }));

    await expect(handler.execute(new FinalizeReportCommand(REPORT_ID, LAB_ID, aSigner()))).rejects.toBeInstanceOf(
      EntityConflictException,
    );
    expect(reportRepository.save).not.toHaveBeenCalled();
  });

  it('refuses a report with no results', async () => {
    reportRepository.findById.mockResolvedValue(Object.assign(aDraftReportWithResults(), { values: [] }));

    await expect(handler.execute(new FinalizeReportCommand(REPORT_ID, LAB_ID, aSigner()))).rejects.toBeInstanceOf(
      DomainValidationException,
    );
  });
});
