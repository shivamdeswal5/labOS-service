import type { EventEmitter2 } from '@nestjs/event-emitter';
import type { DataSource, EntityManager } from 'typeorm';
import { RoleEnum } from 'src/modules/labs/domain/profile/enums/role.enum';
import { Profile } from 'src/modules/labs/domain/profile/profile.entity';
import { ReportStatusEnum } from 'src/modules/reports/domain/report/enums/report-status.enum';
import { ReportSignOffNotAllowedException } from 'src/modules/reports/domain/report/exceptions/report-sign-off-not-allowed.exception';
import type { IReportRepository } from 'src/modules/reports/domain/report/interfaces/report.repository.interface';
import { Report } from 'src/modules/reports/domain/report/report.entity';
import { DomainValidationException } from 'src/modules/shared/domain/exceptions/domain-validation.exception';
import { SexEnum } from 'src/modules/shared/domain/enums/sex.enum';
import { AmendReportCommand } from './amend-report.command';
import { AmendReportHandler } from './amend-report.handler';

const LAB_ID = 'lab-1';
const REPORT_ID = 'report-1';
const AMENDMENT = { reason: 'Transcription error in haemoglobin', values: [{ parameterId: 'param-1', value: '13.2' }] };

const SIGNED_PANELS = [
  { id: 'cbc', name: 'CBC', sections: [{ id: 's', name: 'Main', parameters: [{ id: 'param-1', name: 'Haemoglobin', normalRange: null }] }] },
];

function aSigner(role = RoleEnum.PATHOLOGIST, councilRegistrationNumber: string | null = 'DMC/R/12345'): Profile {
  return Object.assign(new Profile(), { id: 'amender-1', labId: LAB_ID, role, councilRegistrationNumber });
}

describe('AmendReportHandler', () => {
  const reportRepository = { findById: vi.fn() };
  const manager = {
    create: vi.fn((_entity: unknown, data: object) => data),
    save: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    findOneOrFail: vi.fn(),
  };
  const dataSource = { transaction: vi.fn((work: (m: EntityManager) => unknown) => work(manager as unknown as EntityManager)) };
  const eventEmitter = { emit: vi.fn() };
  const handler = new AmendReportHandler(
    reportRepository as unknown as IReportRepository,
    dataSource as unknown as DataSource,
    eventEmitter as unknown as EventEmitter2,
  );

  beforeEach(() => {
    vi.clearAllMocks();
    reportRepository.findById.mockResolvedValue(
      Object.assign(new Report(), { id: REPORT_ID, labId: LAB_ID, signedPatient: { name: 'Asha', sex: SexEnum.FEMALE }, status: ReportStatusEnum.FINALIZED, values: [], signedPanels: SIGNED_PANELS }),
    );
  });

  it.each([
    ['a technician', aSigner(RoleEnum.TECHNICIAN)],
    ['a pathologist without a registration number', aSigner(RoleEnum.PATHOLOGIST, null)],
  ])('refuses %s before touching the report', async (_who, signer) => {
    await expect(handler.execute(new AmendReportCommand(REPORT_ID, LAB_ID, signer, AMENDMENT))).rejects.toBeInstanceOf(
      ReportSignOffNotAllowedException,
    );
    expect(reportRepository.findById).not.toHaveBeenCalled();
    expect(dataSource.transaction).not.toHaveBeenCalled();
  });

  it('records the amendment by the signer and makes them the signer of the corrected report', async () => {
    await handler.execute(new AmendReportCommand(REPORT_ID, LAB_ID, aSigner(), AMENDMENT));

    expect(manager.save).toHaveBeenCalledWith(expect.objectContaining({ reportId: REPORT_ID, amendedBy: 'amender-1' }));
    expect(manager.update).toHaveBeenCalledWith(Report, { id: REPORT_ID }, { finalizedBy: 'amender-1', shareExpiresAt: expect.any(Date), criticalResults: null, criticalToldAt: null, criticalToldBy: null });
  });

  it('refuses a result for a test that is not on the report', async () => {
    const amendment = { ...AMENDMENT, values: [{ parameterId: 'someone-elses', value: '1' }] };

    await expect(handler.execute(new AmendReportCommand(REPORT_ID, LAB_ID, aSigner(), amendment))).rejects.toBeInstanceOf(
      DomainValidationException,
    );
  });

  it('only amends finalized reports', async () => {
    reportRepository.findById.mockResolvedValue(Object.assign(new Report(), { id: REPORT_ID, status: ReportStatusEnum.DRAFT }));

    await expect(handler.execute(new AmendReportCommand(REPORT_ID, LAB_ID, aSigner(), AMENDMENT))).rejects.toBeInstanceOf(
      DomainValidationException,
    );
  });
});
