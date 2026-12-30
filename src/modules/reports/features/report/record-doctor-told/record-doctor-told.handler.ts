import { Inject, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { IReportRepository, REPORT_REPOSITORY_TOKEN } from 'src/modules/reports/domain/report/interfaces/report.repository.interface';
import { ReportChangedEvent } from 'src/modules/reports/events/report-changed.event';
import { EntityNotFoundException } from 'src/modules/shared/domain/exceptions/entity-not-found.exception';
import { RecordDoctorToldCommand } from './record-doctor-told.command';
import type { RecordDoctorToldResponse } from './record-doctor-told.response';

@Injectable()
export class RecordDoctorToldHandler {
  constructor(
    @Inject(REPORT_REPOSITORY_TOKEN)
    private readonly reportRepository: IReportRepository,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async execute({ reportId, labId, caller }: RecordDoctorToldCommand): Promise<RecordDoctorToldResponse> {
    const report = await this.reportRepository.findById(reportId, labId);
    if (!report) {
      throw new EntityNotFoundException('Report', reportId);
    }

    const answer = report.recordDoctorTold(caller, new Date());
    await this.reportRepository.save(report);
    this.eventEmitter.emit(ReportChangedEvent.eventName, new ReportChangedEvent(reportId, labId));
    return answer;
  }
}
