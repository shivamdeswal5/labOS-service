import { Inject, Injectable } from '@nestjs/common';
import { FinalizeReportCommand } from './finalize-report.command';
import { Report } from 'src/modules/reports/domain/report/report.entity';
import {
  IReportRepository,
  REPORT_REPOSITORY_TOKEN,
} from 'src/modules/reports/domain/report/interfaces/report.repository.interface';
import { EntityNotFoundException } from 'src/modules/shared/domain/exceptions/entity-not-found.exception';
import { EntityConflictException } from 'src/modules/shared/domain/exceptions/entity-conflict.exception';
import { DomainValidationException } from 'src/modules/shared/domain/exceptions/domain-validation.exception';
import { NormalRange } from 'src/modules/panels/domain/panel/value-objects/normal-range.value-object';
import { ReportStatusEnum } from 'src/modules/reports/domain/report/enums/report-status.enum';
import { SampleStatusEnum } from 'src/modules/reports/domain/report/enums/sample-status.enum';
import { ReportFinalizedEvent } from 'src/modules/reports/events/report-finalized.event';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { findCriticalResults } from 'src/modules/reports/domain/report/critical-results';
import { ReportSignOffNotAllowedException } from 'src/modules/reports/domain/report/exceptions/report-sign-off-not-allowed.exception';

@Injectable()
export class FinalizeReportHandler {
  constructor(
    @Inject(REPORT_REPOSITORY_TOKEN)
    private readonly reportRepository: IReportRepository,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async execute(command: FinalizeReportCommand): Promise<Report> {
    const { reportId, labId, signer } = command;

    if (!signer.canSignReports()) {
      throw new ReportSignOffNotAllowedException();
    }

    const report = await this.reportRepository.findById(reportId, labId);
    if (!report) {
      throw new EntityNotFoundException('Report', reportId);
    }

    if (report.status === ReportStatusEnum.FINALIZED) {
      throw new EntityConflictException('This report is already signed');
    }

    if (!report.values || report.values.length === 0) {
      throw new DomainValidationException('Cannot finalize a report with no results entered');
    }

    report.status = ReportStatusEnum.FINALIZED;
    report.sampleStatus = SampleStatusEnum.COMPLETED;
    report.finalizedAt = new Date();
    report.finalizedBy = signer.id;
    report.signer = signer;
    report.renewShareLink(report.finalizedAt);
    report.signedPanels = report.printedPanels();
    report.signedPatient = report.printedPatient();
    // A range edited after the results were typed must not leave an old high/low flag beside the new range.
    for (const value of report.values) {
      const { normalRange } = report.parameterOf(value.parameterId);
      value.isOutOfRange = NormalRange.isOutOfRange(normalRange, value.value, report.signedPatient.sex);
    }
    report.recordCriticalResults(findCriticalResults(report, report.values));

    const finalized = await this.reportRepository.save(report);

    const totalPrice = finalized.reportPanels?.reduce(
      (sum, rp) => sum + (Number(rp.panel?.price) || 0),
      0,
    ) ?? 0;

    this.eventEmitter.emit(
      'report.finalized',
      new ReportFinalizedEvent(
        finalized.id,
        finalized.labId,
        finalized.patientId,
        finalized.refByDoctorId,
        finalized.reportNumber,
        finalized.finalizedAt!,
        signer.id,
        totalPrice,
      ),
    );

    return finalized;
  }
}
