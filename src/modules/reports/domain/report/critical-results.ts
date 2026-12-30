import { NormalRange, RangeVerdictEnum } from 'src/modules/panels/domain/panel/value-objects/normal-range.value-object';
import type { Report } from './report.entity';

export interface CriticalResult {
  parameterName: string;
  value: string;
  unit: string | null;
}

const CRITICAL_VERDICTS = [RangeVerdictEnum.CRITICAL_LOW, RangeVerdictEnum.CRITICAL_HIGH];

/** Every critical result among `entered`, judged by the ranges printed on this report. */
export function findCriticalResults(report: Report, entered: { parameterId: string; value: string }[]): CriticalResult[] {
  const { sex } = report.printedPatient();
  return entered
    .map(({ parameterId, value }) => ({ parameter: report.parameterOf(parameterId), value: value.trim() }))
    .filter(({ parameter, value }) => CRITICAL_VERDICTS.includes(NormalRange.evaluate(parameter.normalRange, value, sex)))
    .map(({ parameter, value }) => ({ parameterName: parameter.name, value, unit: parameter.unit ?? null }));
}
