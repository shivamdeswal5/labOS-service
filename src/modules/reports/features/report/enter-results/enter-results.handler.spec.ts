import type { EventEmitter2 } from '@nestjs/event-emitter';
import type { DataSource, EntityManager } from 'typeorm';
import { NormalRangeTypeEnum } from 'src/modules/panels/domain/panel/enums/normal-range-type.enum';
import { ReportStatusEnum } from 'src/modules/reports/domain/report/enums/report-status.enum';
import type { IReportRepository } from 'src/modules/reports/domain/report/interfaces/report.repository.interface';
import type { PrintedPanel } from 'src/modules/reports/domain/report/printed-panel';
import { Report } from 'src/modules/reports/domain/report/report.entity';
import { CriticalResultsFoundEvent } from 'src/modules/reports/events/critical-results-found.event';
import { ReportChangedEvent } from 'src/modules/reports/events/report-changed.event';
import { SexEnum } from 'src/modules/shared/domain/enums/sex.enum';
import { EnterResultsCommand } from './enter-results.command';
import { EnterResultsHandler } from './enter-results.handler';

const POTASSIUM = {
  id: 'potassium',
  name: 'Potassium',
  unit: 'mmol/L',
  normalRange: { type: NormalRangeTypeEnum.NUMERIC, min: 3.5, max: 5.1, panicLow: 2.5, panicHigh: 6.5 },
};

/** Sent on every save, so other screens show it. */
const REFRESH = [ReportChangedEvent.eventName, new ReportChangedEvent('report-1', 'lab-1')];

describe('EnterResultsHandler: critical result alert', () => {
  const reportRepository = { findById: vi.fn() };
  const manager = {
    create: vi.fn((_entity: unknown, data: object) => data),
    save: vi.fn(),
    delete: vi.fn(),
    findOneOrFail: vi.fn(),
  };
  const dataSource = { transaction: vi.fn((work: (m: EntityManager) => unknown) => work(manager as unknown as EntityManager)) };
  const eventEmitter = { emit: vi.fn() };
  const handler = new EnterResultsHandler(
    reportRepository as unknown as IReportRepository,
    dataSource as unknown as DataSource,
    eventEmitter as unknown as EventEmitter2,
  );

  const enter = (value: string, savedValue?: string) => {
    const report = Object.assign(new Report(), {
      id: 'report-1',
      labId: 'lab-1',
      patient: { name: 'Asha', sex: SexEnum.FEMALE },
      status: ReportStatusEnum.DRAFT,
      values: savedValue ? [{ parameterId: POTASSIUM.id, value: savedValue }] : [],
      criticalResults: Number(savedValue) > 6.5 ? [{ parameterName: 'Potassium', value: savedValue, unit: 'mmol/L' }] : null,
    });
    vi.spyOn(report, 'printedPanels').mockReturnValue([{ sections: [{ parameters: [POTASSIUM] }] }] as unknown as PrintedPanel[]);
    reportRepository.findById.mockResolvedValue(report);
    return handler.execute(new EnterResultsCommand('report-1', 'lab-1', { values: [{ parameterId: POTASSIUM.id, value }] }));
  };

  beforeEach(() => {
    vi.clearAllMocks();
    manager.save.mockResolvedValue(undefined);
  });

  it.each([
    ['a first critical result', '7.1', undefined],
    ['a normal result that became critical', '7.1', '4.2'],
    ['a different critical result', '7.4', '7.1'],
  ])('alerts for %s', async (_case, value, savedValue) => {
    await enter(value, savedValue);

    expect(eventEmitter.emit.mock.calls).toEqual([
      REFRESH,
      [CriticalResultsFoundEvent.eventName, new CriticalResultsFoundEvent('report-1', 'lab-1', 'Asha', [{ parameterName: 'Potassium', value, unit: 'mmol/L' }])],
    ]);
  });

  it.each([
    ['the same critical result saved again', '7.1', '7.1'],
    ['a result that is high but not critical', '5.8', undefined],
    ['text that is not a number', 'haemolysed', undefined],
  ])('stays quiet for %s', async (_case, value, savedValue) => {
    await enter(value, savedValue);

    expect(eventEmitter.emit.mock.calls).toEqual([REFRESH]);
  });

  it('sends nothing when the results could not be stored', async () => {
    manager.save.mockRejectedValue(new Error('database down'));

    await expect(enter('7.1')).rejects.toThrow('database down');
    expect(eventEmitter.emit).not.toHaveBeenCalled();
  });
});
