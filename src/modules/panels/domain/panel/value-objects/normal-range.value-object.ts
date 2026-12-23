import { NormalRangeTypeEnum } from '../enums/normal-range-type.enum';
import type { AgeRange } from './age-range';
import { parseResultNumber } from './result-number';
import { matchesTextRange } from './text-range';
import { SexEnum } from 'src/modules/shared/domain/enums/sex.enum';

export interface GenderRange {
  min: number;
  max: number;
}

export interface StructuredNormalRange {
  type: NormalRangeTypeEnum;
  min?: number;
  max?: number;
  male?: GenderRange;
  female?: GenderRange;
  text?: string;
  /** Only for BY_AGE, which has its limits here and none of the others. */
  ages?: AgeRange[];
  panicLow?: number;
  panicHigh?: number;
}

/** What a result means against its range. NOT_CHECKED: nothing to compare with, so it must never be printed as normal. */
export enum RangeVerdictEnum {
  NORMAL = 'NORMAL',
  LOW = 'LOW',
  HIGH = 'HIGH',
  CRITICAL_LOW = 'CRITICAL_LOW',
  CRITICAL_HIGH = 'CRITICAL_HIGH',
  ABNORMAL = 'ABNORMAL',
  NOT_CHECKED = 'NOT_CHECKED',
}

type RangeCheck = (range: StructuredNormalRange, value: string, sex?: SexEnum) => RangeVerdictEnum;

const limitsFor = (range: StructuredNormalRange, sex?: SexEnum): { min?: number; max?: number } => {
  if (range.type === NormalRangeTypeEnum.NUMERIC) return range;
  if (sex === SexEnum.FEMALE) return range.female ?? {};
  return sex === SexEnum.MALE ? (range.male ?? {}) : {};
};

const checkNumber: RangeCheck = (range, value, sex) => {
  const measured = parseResultNumber(value);
  if (measured === null) return RangeVerdictEnum.NOT_CHECKED;

  // Critical limits come first and hold for every patient, also when no range fits their sex.
  if (range.panicLow !== undefined && measured <= range.panicLow) return RangeVerdictEnum.CRITICAL_LOW;
  if (range.panicHigh !== undefined && measured >= range.panicHigh) return RangeVerdictEnum.CRITICAL_HIGH;

  const { min, max } = limitsFor(range, sex);
  if (min === undefined && max === undefined) return RangeVerdictEnum.NOT_CHECKED;
  if (min !== undefined && measured < min) return RangeVerdictEnum.LOW;
  if (max !== undefined && measured > max) return RangeVerdictEnum.HIGH;
  return RangeVerdictEnum.NORMAL;
};

const checkText: RangeCheck = ({ text }, value) => {
  if (!text) return RangeVerdictEnum.NOT_CHECKED;
  return matchesTextRange(text, value) ? RangeVerdictEnum.NORMAL : RangeVerdictEnum.ABNORMAL;
};

/** One check per kind of range. The lab app shows the same verdicts while typing (labOS-app `lib/range-checker.ts`). */
const CHECKS: Record<NormalRangeTypeEnum, RangeCheck> = {
  [NormalRangeTypeEnum.NUMERIC]: checkNumber,
  [NormalRangeTypeEnum.GENDER_SPECIFIC]: checkNumber,
  [NormalRangeTypeEnum.TEXT]: checkText,
  // Nothing to compare with until the range for the patient is chosen; guessing one could be wrong for a child.
  [NormalRangeTypeEnum.BY_AGE]: () => RangeVerdictEnum.NOT_CHECKED,
};

export class NormalRange {
  static evaluate(normalRange: StructuredNormalRange | null | undefined, value: string, patientSex?: SexEnum): RangeVerdictEnum {
    const typed = value?.trim();
    if (!normalRange || !typed) return RangeVerdictEnum.NOT_CHECKED;
    return CHECKS[normalRange.type]?.(normalRange, typed, patientSex) ?? RangeVerdictEnum.NOT_CHECKED;
  }

  static isOutOfRange(normalRange: StructuredNormalRange | null | undefined, value: string, patientSex?: SexEnum): boolean {
    const verdict = NormalRange.evaluate(normalRange, value, patientSex);
    return verdict !== RangeVerdictEnum.NORMAL && verdict !== RangeVerdictEnum.NOT_CHECKED;
  }
}
