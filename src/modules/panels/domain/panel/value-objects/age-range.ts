import type { PatientAge } from 'src/modules/reports/domain/patient/patient-age';
import { SexEnum } from 'src/modules/shared/domain/enums/sex.enum';
import { NormalRangeTypeEnum } from '../enums/normal-range-type.enum';
import type { GenderRange, StructuredNormalRange } from './normal-range.value-object';

/** An age as the lab writes it: "28 days", "6 months", "18 years". */
export interface AgeLimit {
  value: number;
  unit: 'days' | 'months' | 'years';
}

/** The limits for patients of one age group, and of one sex when `sex` is set. */
export interface AgeRange {
  /** Missing: both sexes. */
  sex?: SexEnum.MALE | SexEnum.FEMALE;
  /** From this age, included. Missing: from birth. */
  from?: AgeLimit;
  /** Up to this age, not included. Missing: no end. */
  to?: AgeLimit;
  min?: number;
  max?: number;
  panicLow?: number;
  panicHigh?: number;
}

export interface RangePatient {
  sex: SexEnum;
  age: PatientAge | null;
}

/** Compared with a result, it gives "not checked": no range fits this patient. */
const NO_RANGE: StructuredNormalRange = { type: NormalRangeTypeEnum.NUMERIC };

const covers = ({ from, to }: AgeRange, age: PatientAge): boolean =>
  (!from || age[from.unit] >= from.value) && (!to || age[to.unit] < to.value);

const toLimits = ({ min, max, panicLow, panicHigh }: AgeRange): StructuredNormalRange => ({
  type: NormalRangeTypeEnum.NUMERIC,
  min,
  max,
  panicLow,
  panicHigh,
});

const toInterval = (range?: AgeRange): GenderRange | null =>
  range?.min !== undefined && range.max !== undefined ? { min: range.min, max: range.max } : null;

/** Critical limits only when every range has the same ones, for a patient whose age or sex is not known exactly. */
function sharedCriticalLimits(ranges: AgeRange[]): Pick<AgeRange, 'panicLow' | 'panicHigh'> {
  const [first] = ranges;
  return {
    panicLow: ranges.every(({ panicLow }) => panicLow === first?.panicLow) ? first?.panicLow : undefined,
    panicHigh: ranges.every(({ panicHigh }) => panicHigh === first?.panicHigh) ? first?.panicHigh : undefined,
  };
}

/**
 * The one range that applies to this patient. A range for another age is never used instead: a child compared with adult
 * values would get wrong flags. Ranges that are not split by age are returned as they are.
 */
export function rangeForPatient(range: StructuredNormalRange | null, { sex, age }: RangePatient): StructuredNormalRange | null {
  if (range?.type !== NormalRangeTypeEnum.BY_AGE) return range;
  const ages = range.ages ?? [];
  if (!age) return { ...NO_RANGE, ...sharedCriticalLimits(ages) };

  const ofThisAge = ages.filter((candidate) => covers(candidate, age));
  const fitting = ofThisAge.find((candidate) => !candidate.sex || candidate.sex === sex);
  if (fitting) return toLimits(fitting);
  // The other sex has a range at this age, this one has none.
  if (sex !== SexEnum.OTHER) return NO_RANGE;

  // Both are printed for the doctor; neither is used for a flag.
  const [male, female] = [SexEnum.MALE, SexEnum.FEMALE].map((each) => toInterval(ofThisAge.find((candidate) => candidate.sex === each)));
  const type = male && female ? NormalRangeTypeEnum.GENDER_SPECIFIC : NormalRangeTypeEnum.NUMERIC;
  return { type, ...(male && female && { male, female }), ...sharedCriticalLimits(ofThisAge) };
}

const ADULT_FROM: AgeLimit = { value: 18, unit: 'years' };

/** Turns a range meant for adults into one that is used only from 18 years. Text ranges hold for every age. */
export function forAdultsOnly(range: StructuredNormalRange): StructuredNormalRange {
  const { type, min, max, male, female, panicLow, panicHigh } = range;
  if (type === NormalRangeTypeEnum.NUMERIC) {
    return { type: NormalRangeTypeEnum.BY_AGE, ages: [{ from: ADULT_FROM, min, max, panicLow, panicHigh }] };
  }
  if (type !== NormalRangeTypeEnum.GENDER_SPECIFIC) return range;
  return {
    type: NormalRangeTypeEnum.BY_AGE,
    ages: [
      { sex: SexEnum.MALE, from: ADULT_FROM, ...male, panicLow, panicHigh },
      { sex: SexEnum.FEMALE, from: ADULT_FROM, ...female, panicLow, panicHigh },
    ],
  };
}

const DAYS_IN: Record<AgeLimit['unit'], number> = { days: 1, months: 365.25 / 12, years: 365.25 };
const startOf = ({ from }: AgeRange) => (from ? from.value * DAYS_IN[from.unit] : 0);
const endOf = ({ to }: AgeRange) => (to ? to.value * DAYS_IN[to.unit] : Infinity);

const describeAges = ({ from, to }: AgeRange) =>
  `${from ? `${from.value} ${from.unit}` : 'birth'} to ${to ? `${to.value} ${to.unit}` : 'any age'}`;

/** Why these ranges cannot be saved, or null. Two ranges for one patient would make the flag depend on their order. */
export function findAgeRangeProblem(ages: AgeRange[]): string | null {
  for (const range of ages) {
    const { min, max, panicLow, panicHigh } = range;
    const name = `The range for ${describeAges(range)}`;
    if (startOf(range) >= endOf(range)) return `${name} ends before it starts`;
    if ([min, max, panicLow, panicHigh].every((limit) => limit === undefined)) return `${name} has no limits`;
    if (min !== undefined && max !== undefined && min > max) return `${name} has a lowest value above its highest`;
    if (panicLow !== undefined && min !== undefined && panicLow > min) return `${name} has a critical low inside the normal range`;
    if (panicHigh !== undefined && max !== undefined && panicHigh < max) return `${name} has a critical high inside the normal range`;
    if (panicLow !== undefined && panicHigh !== undefined && panicLow >= panicHigh) return `${name} has a critical low above its critical high`;
  }
  for (const [index, a] of ages.entries()) {
    const overlapping = ages
      .slice(index + 1)
      .find((b) => (!a.sex || !b.sex || a.sex === b.sex) && startOf(a) < endOf(b) && startOf(b) < endOf(a));
    if (overlapping) return `The ranges for ${describeAges(a)} and ${describeAges(overlapping)} overlap`;
  }
  return null;
}
