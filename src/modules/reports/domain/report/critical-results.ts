import { NormalRange, RangeVerdictEnum } from 'src/modules/panels/domain/panel/value-objects/normal-range.value-object';
import type { SexEnum } from 'src/modules/shared/domain/enums/sex.enum';
import type { Report } from './report.entity';

export interface CriticalResult {
  parameterName: string;
  value: string;
}

const CRITICAL_VERDICTS = [RangeVerdictEnum.CRITICAL_LOW, RangeVerdictEnum.CRITICAL_HIGH];

/**
 * The critical results in `entered` that the lab was not told about yet: saving the same value again finds nothing.
 * Call it before `report.values` is replaced, because it compares with the results saved until now.
 */
export function findNewCriticalResults(
  report: Report,
  entered: { parameterId: string; value: string }[],
  sex: SexEnum,
): CriticalResult[] {
  const savedValues = new Map((report.values ?? []).map(({ parameterId, value }) => [parameterId, value.trim()]));

  return entered
    .filter(({ parameterId, value }) => savedValues.get(parameterId) !== value.trim())
    .map(({ parameterId, value }) => ({ parameter: report.parameterOf(parameterId), value: value.trim() }))
    .filter(({ parameter, value }) => CRITICAL_VERDICTS.includes(NormalRange.evaluate(parameter.normalRange, value, sex)))
    .map(({ parameter, value }) => ({ parameterName: parameter.name, value }));
}
