import { Inject, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { DataSource } from 'typeorm';
import { EnterResultsCommand } from './enter-results.command';
import { Report } from 'src/modules/reports/domain/report/report.entity';
import { ReportValue } from 'src/modules/reports/domain/report/report-value.entity';
import {
  IReportRepository,
  REPORT_REPOSITORY_TOKEN,
} from 'src/modules/reports/domain/report/interfaces/report.repository.interface';
import { EntityNotFoundException } from 'src/modules/shared/domain/exceptions/entity-not-found.exception';
import { DomainForbiddenException } from 'src/modules/shared/domain/exceptions/domain-forbidden.exception';
import { ReportStatusEnum } from 'src/modules/reports/domain/report/enums/report-status.enum';
import { SampleStatusEnum } from 'src/modules/reports/domain/report/enums/sample-status.enum';
import { findCriticalResults } from 'src/modules/reports/domain/report/critical-results';
import { ReportChangedEvent } from 'src/modules/reports/events/report-changed.event';
import { CriticalResultsFoundEvent } from 'src/modules/reports/events/critical-results-found.event';
import { NormalRange } from 'src/modules/panels/domain/panel/value-objects/normal-range.value-object';

@Injectable()
export class EnterResultsHandler {
  constructor(
    @Inject(REPORT_REPOSITORY_TOKEN)
    private readonly reportRepository: IReportRepository,
    private readonly dataSource: DataSource,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async execute(command: EnterResultsCommand): Promise<Report> {
    const { reportId, labId, dto } = command;

    const report = await this.reportRepository.findById(reportId, labId);
    if (!report) {
      throw new EntityNotFoundException('Report', reportId);
    }

    if (report.status === ReportStatusEnum.FINALIZED) {
      throw new DomainForbiddenException('Cannot enter results on a finalized report');
    }

    const patient = report.printedPatient();
    const criticalResults = report.recordCriticalResults(findCriticalResults(report, dto.values));

    const saved = await this.dataSource.transaction(async (manager) => {
      await manager.delete(ReportValue, { reportId });

      const newValues: ReportValue[] = [];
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
        newValues.push(value);
      }

      await manager.save(ReportValue, newValues);

      if (dto.remarks !== undefined) {
        report.remarks = dto.remarks ?? null;
      }

      report.values = newValues;
      const hasResults = newValues.length > 0;
      report.sampleStatus = hasResults ? SampleStatusEnum.COMPLETED : SampleStatusEnum.COLLECTED;
      report.resultsEnteredAt = hasResults ? new Date() : null;
      await manager.save(Report, report);

      return manager.findOneOrFail(Report, {
        where: { id: reportId },
        relations: {
          patient: true,
          reportPanels: { panel: { sections: { parameters: true } } },
          values: { parameter: true },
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
