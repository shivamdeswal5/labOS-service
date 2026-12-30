import { Inject, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { DataSource } from 'typeorm';
import { AmendReportCommand } from './amend-report.command';
import { Report } from 'src/modules/reports/domain/report/report.entity';
import { ReportValue } from 'src/modules/reports/domain/report/report-value.entity';
import { ReportAmendment } from 'src/modules/reports/domain/report/report-amendment.entity';
import {
  IReportRepository,
  REPORT_REPOSITORY_TOKEN,
} from 'src/modules/reports/domain/report/interfaces/report.repository.interface';
import { EntityNotFoundException } from 'src/modules/shared/domain/exceptions/entity-not-found.exception';
import { DomainValidationException } from 'src/modules/shared/domain/exceptions/domain-validation.exception';
import { ReportStatusEnum } from 'src/modules/reports/domain/report/enums/report-status.enum';
import { findCriticalResults } from 'src/modules/reports/domain/report/critical-results';
import { ReportChangedEvent } from 'src/modules/reports/events/report-changed.event';
import { CriticalResultsFoundEvent } from 'src/modules/reports/events/critical-results-found.event';
import { NormalRange } from 'src/modules/panels/domain/panel/value-objects/normal-range.value-object';
import { ReportSignOffNotAllowedException } from 'src/modules/reports/domain/report/exceptions/report-sign-off-not-allowed.exception';

@Injectable()
export class AmendReportHandler {
  constructor(
    @Inject(REPORT_REPOSITORY_TOKEN)
    private readonly reportRepository: IReportRepository,
    private readonly dataSource: DataSource,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async execute(command: AmendReportCommand): Promise<Report> {
    const { reportId, labId, signer, dto } = command;

    if (!signer.canSignReports()) {
      throw new ReportSignOffNotAllowedException();
    }

    const report = await this.reportRepository.findById(reportId, labId);
    if (!report) {
      throw new EntityNotFoundException('Report', reportId);
    }

    if (report.status !== ReportStatusEnum.FINALIZED) {
      throw new DomainValidationException('Only finalized reports can be amended');
    }

    const patient = report.printedPatient();
    const criticalResults = report.recordCriticalResults(findCriticalResults(report, dto.values));

    const saved = await this.dataSource.transaction(async (manager) => {
      const previousData = (report.values ?? []).map((v) => ({
        parameterId: v.parameterId,
        value: v.value,
        isOutOfRange: v.isOutOfRange,
        remarks: v.remarks,
      }));

      const amendment = manager.create(ReportAmendment, {
        reportId,
        amendedBy: signer.id,
        reason: dto.reason,
        previousData,
      });
      await manager.save(amendment);

      // The amender signs the corrected report; the original signer stays on record in the amendment history.
      // The patient must be able to open the correction, so the link's period starts again.
      await manager.update(
        Report,
        { id: reportId },
        {
          finalizedBy: signer.id,
          shareExpiresAt: report.renewShareLink(new Date()),
          criticalResults: report.criticalResults,
          criticalToldAt: report.criticalToldAt,
          criticalToldBy: report.criticalToldBy,
        },
      );

      await manager.delete(ReportValue, { reportId });

      for (const v of dto.values) {
        const parameter = report.parameterOf(v.parameterId);

        const isOutOfRange = NormalRange.isOutOfRange(
          parameter.normalRange,
          v.value,
          patient.sex,
        );

        const value = manager.create(ReportValue, {
          reportId,
          parameterId: v.parameterId,
          value: v.value,
          isOutOfRange,
          remarks: v.remarks ?? null,
        });
        await manager.save(value);
      }

      return manager.findOneOrFail(Report, {
        where: { id: reportId },
        relations: {
          patient: true,
          reportPanels: { panel: { sections: { parameters: true } } },
          values: { parameter: true },
          amendments: true,
          signer: true,
        },
      });
    });

    this.eventEmitter.emit(ReportChangedEvent.eventName, new ReportChangedEvent(reportId, labId));
    // Only after the results are really stored: an alert must never announce a result that was rolled back.
    if (criticalResults.length > 0) {
      this.eventEmitter.emit(
        CriticalResultsFoundEvent.eventName,
        new CriticalResultsFoundEvent(reportId, labId, patient.name, criticalResults),
      );
    }
    return saved;
  }
}
