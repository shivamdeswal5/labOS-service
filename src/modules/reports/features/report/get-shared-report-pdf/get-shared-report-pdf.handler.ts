import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GetSharedReportPdfQuery } from './get-shared-report-pdf.query';
import {
  IReportRepository,
  REPORT_REPOSITORY_TOKEN,
} from 'src/modules/reports/domain/report/interfaces/report.repository.interface';
import {
  ILabRepository,
  LAB_REPOSITORY_TOKEN,
} from 'src/modules/labs/domain/lab/interfaces/lab.repository.interface';
import {
  IDoctorRepository,
  DOCTOR_REPOSITORY_TOKEN,
} from 'src/modules/referrals/domain/doctor/interfaces/doctor-repository.interface';
import {
  IOutsourcedTestRepository,
  OUTSOURCED_TEST_REPOSITORY_TOKEN,
} from 'src/modules/referrals/domain/outsourced/interfaces/outsourced-test-repository.interface';
import { ReportPdfGeneratorService } from 'src/modules/reports/infrastructure/pdf/report-pdf-generator.service';
import { EntityNotFoundException } from 'src/modules/shared/domain/exceptions/entity-not-found.exception';
import { buildPublicReportUrl } from 'src/modules/reports/domain/report/public-report-url';
import { getRequiredConfig } from 'src/modules/shared/config/required-config';
import { GeneratedPdfResult } from '../get-report-pdf/get-report-pdf.handler';

@Injectable()
export class GetSharedReportPdfHandler {
  constructor(
    @Inject(REPORT_REPOSITORY_TOKEN)
    private readonly reportRepository: IReportRepository,
    @Inject(LAB_REPOSITORY_TOKEN)
    private readonly labRepository: ILabRepository,
    @Inject(DOCTOR_REPOSITORY_TOKEN)
    private readonly doctorRepository: IDoctorRepository,
    @Inject(OUTSOURCED_TEST_REPOSITORY_TOKEN)
    private readonly outsourcedTestRepository: IOutsourcedTestRepository,
    private readonly pdfGenerator: ReportPdfGeneratorService,
    private readonly configService: ConfigService,
  ) {}

  async execute(query: GetSharedReportPdfQuery): Promise<GeneratedPdfResult> {
    const { token } = query;

    const report = await this.reportRepository.findByShareToken(token);
    if (!report) {
      throw new EntityNotFoundException('Report');
    }

    report.ensureReadableByPatient(new Date());

    const lab = await this.labRepository.findById(report.labId);
    if (!lab) {
      throw new EntityNotFoundException('Lab', report.labId);
    }

    let referringDoctor = null;
    if (report.refByDoctorId) {
      referringDoctor = await this.doctorRepository.findById(
        report.refByDoctorId,
        report.labId,
      );
    }

    // Only the person who actually signed; unsigned (draft) and legacy reports print no signer.
    const pathologist = report.signer ?? null;
    const publicReportUrl = buildPublicReportUrl(
      getRequiredConfig(this.configService, 'APP_PUBLIC_URL'),
      report.shareToken,
    );

    const buffer = await this.pdfGenerator.generatePdf({
      report,
      lab,
      pathologist,
      referringDoctor,
      outsourcedTests: await this.outsourcedTestRepository.findPrintable(report.labId, report.id),
      publicReportUrl,
    });

    return {
      buffer,
      reportNumber: report.reportNumber,
    };
  }
}
