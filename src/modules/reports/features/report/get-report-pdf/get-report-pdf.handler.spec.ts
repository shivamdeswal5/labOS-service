import type { ConfigService } from '@nestjs/config';
import type { ILabRepository } from 'src/modules/labs/domain/lab/interfaces/lab.repository.interface';
import { Profile } from 'src/modules/labs/domain/profile/profile.entity';
import type { IDoctorRepository } from 'src/modules/referrals/domain/doctor/interfaces/doctor-repository.interface';
import type { IOutsourcedTestRepository } from 'src/modules/referrals/domain/outsourced/interfaces/outsourced-test-repository.interface';
import type { IReportRepository } from 'src/modules/reports/domain/report/interfaces/report.repository.interface';
import { Report } from 'src/modules/reports/domain/report/report.entity';
import type { ReportPdfGeneratorService } from 'src/modules/reports/infrastructure/pdf/report-pdf-generator.service';
import { GetReportPdfHandler } from './get-report-pdf.handler';
import { GetReportPdfQuery } from './get-report-pdf.query';

describe('GetReportPdfHandler', () => {
  const reportRepository = { findById: vi.fn() };
  const labRepository = { findById: vi.fn().mockResolvedValue({ id: 'lab-1' }) };
  const doctorRepository = { findById: vi.fn() };
  const outsourcedTestRepository = { findPrintable: vi.fn().mockResolvedValue([]) };
  const pdfGenerator = { generatePdf: vi.fn().mockResolvedValue(Buffer.from('pdf')) };
  const config = { get: () => 'https://app.example.test' } as unknown as ConfigService;
  const handler = new GetReportPdfHandler(
    reportRepository as unknown as IReportRepository,
    labRepository as unknown as ILabRepository,
    doctorRepository as unknown as IDoctorRepository,
    outsourcedTestRepository as unknown as IOutsourcedTestRepository,
    pdfGenerator as unknown as ReportPdfGeneratorService,
    config,
  );

  const aReport = (signer: Profile | null) =>
    Object.assign(new Report(), { id: 'report-1', labId: 'lab-1', reportNumber: 'R-1', shareToken: 'tok', refByDoctorId: null, signer });

  beforeEach(() => vi.clearAllMocks());

  it('prints the person who signed the report', async () => {
    const signer = Object.assign(new Profile(), { id: 'signer-1', fullName: 'Dr. Sen' });
    reportRepository.findById.mockResolvedValue(aReport(signer));

    await handler.execute(new GetReportPdfQuery('lab-1', 'report-1'));

    expect(pdfGenerator.generatePdf).toHaveBeenCalledWith(expect.objectContaining({ pathologist: signer }));
  });

  it('prints no signer when none was recorded, instead of guessing one from the staff list', async () => {
    reportRepository.findById.mockResolvedValue(aReport(null));

    await handler.execute(new GetReportPdfQuery('lab-1', 'report-1'));

    expect(pdfGenerator.generatePdf).toHaveBeenCalledWith(expect.objectContaining({ pathologist: null }));
  });
});
