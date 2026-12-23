import { describe, expect, it } from 'vitest';
import { defaultTemplates } from 'src/modules/panels/infrastructure/database/seeders/panel-templates.seed';
import { ageOn } from 'src/modules/reports/domain/patient/patient-age';
import { SexEnum } from 'src/modules/shared/domain/enums/sex.enum';
import { NormalRangeTypeEnum } from '../enums/normal-range-type.enum';
import { type AgeRange, findAgeRangeProblem, forAdultsOnly, rangeForPatient } from './age-range';
import { NormalRange } from './normal-range.value-object';

const { BY_AGE, NUMERIC, GENDER_SPECIFIC, TEXT } = NormalRangeTypeEnum;
const DAY = '2026-12-23';
const patient = (dateOfBirth: string | null, sex = SexEnum.MALE) => ({ sex, age: ageOn(dateOfBirth, DAY) });

/** Invented numbers, only to tell the groups apart. */
const AGES: AgeRange[] = [
  { to: { value: 28, unit: 'days' }, min: 1, max: 2 },
  { from: { value: 28, unit: 'days' }, to: { value: 6, unit: 'months' }, min: 3, max: 4 },
  { sex: SexEnum.MALE, from: { value: 18, unit: 'years' }, min: 50, max: 60, panicLow: 10 },
  { sex: SexEnum.FEMALE, from: { value: 18, unit: 'years' }, min: 40, max: 55, panicLow: 10 },
];
const RANGE = { type: BY_AGE, ages: AGES };

describe('rangeForPatient', () => {
  it.each([
    ['a newborn', '2026-12-23', 1],
    ['27 days', '2026-11-26', 1],
    ['28 days: the next range starts', '2026-11-25', 3],
    ['one day before 6 months', '2026-06-24', 3],
    ['18th birthday', '2008-12-23', 50],
  ])('%s', (_, dateOfBirth, min) => {
    expect(rangeForPatient(RANGE, patient(dateOfBirth))).toMatchObject({ type: NUMERIC, min });
  });

  it.each([
    ['6 months', '2026-06-23'],
    ['one day before 18 years', '2008-12-24'],
  ])('uses no other range in a gap: %s', (_, dateOfBirth) => {
    const range = rangeForPatient(RANGE, patient(dateOfBirth));
    expect(NormalRange.evaluate(range, '1')).toBe('NOT_CHECKED');
    expect(NormalRange.evaluate(range, '55')).toBe('NOT_CHECKED');
  });

  it('uses the range for the sex of the patient', () => {
    expect(rangeForPatient(RANGE, patient('1980-01-01', SexEnum.FEMALE))).toMatchObject({ min: 40, max: 55 });
  });

  it('still finds a critical result when the age or sex is not known, if all ranges agree on it', () => {
    const other = rangeForPatient(RANGE, patient('1980-01-01', SexEnum.OTHER));
    expect(other).toMatchObject({ male: { min: 50, max: 60 }, female: { min: 40, max: 55 } }); // both are printed
    expect(NormalRange.evaluate(other, '9')).toBe('CRITICAL_LOW');
    expect(NormalRange.evaluate(other, '45')).toBe('NOT_CHECKED');
    expect(NormalRange.evaluate(rangeForPatient(RANGE, patient(null)), '9')).toBe('NOT_CHECKED');
    expect(NormalRange.evaluate(rangeForPatient({ type: BY_AGE, ages: AGES.slice(2) }, patient(null)), '9')).toBe('CRITICAL_LOW');
  });

  it('leaves ranges for all ages as they are', () => {
    const range = { type: NUMERIC, min: 1, max: 2 };
    expect(rangeForPatient(range, patient('2026-12-01'))).toBe(range);
    expect(rangeForPatient(null, patient('2026-12-01'))).toBeNull();
  });
});

describe('forAdultsOnly', () => {
  const haemoglobin = forAdultsOnly({ type: GENDER_SPECIFIC, male: { min: 13, max: 17 }, female: { min: 12, max: 15.5 }, panicLow: 7 });

  it('keeps the values for adults and has none for children', () => {
    expect(NormalRange.evaluate(rangeForPatient(haemoglobin, patient('1980-01-01')), '12.5')).toBe('LOW');
    expect(NormalRange.evaluate(rangeForPatient(haemoglobin, patient('1980-01-01', SexEnum.FEMALE)), '12.5')).toBe('NORMAL');
    expect(NormalRange.evaluate(rangeForPatient(haemoglobin, patient('2025-01-01')), '6')).toBe('NOT_CHECKED');
  });

  it('keeps text ranges for every age', () => {
    expect(forAdultsOnly({ type: TEXT, text: 'Negative' })).toEqual({ type: TEXT, text: 'Negative' });
  });

  it('is applied to every number in the built-in tests, and all of them can be saved', () => {
    const ranges = defaultTemplates.flatMap(({ templateData }) => templateData.sections.flatMap(({ parameters }) => parameters.map(({ normalRange }) => normalRange)));
    const byAge = ranges.filter((range) => range?.type === BY_AGE);
    expect(byAge.length).toBeGreaterThan(50);
    expect(ranges.every((range) => !range || range.type === BY_AGE || range.type === TEXT)).toBe(true);
    expect(byAge.map((range) => findAgeRangeProblem(range?.ages ?? [])).filter(Boolean)).toEqual([]);
  });
});

describe('findAgeRangeProblem', () => {
  const year = (value: number) => ({ value, unit: 'years' as const });

  it('accepts ranges that touch, and gaps', () => {
    expect(findAgeRangeProblem(AGES)).toBeNull();
    expect(findAgeRangeProblem([{ to: year(1), min: 1 }, { from: { value: 12, unit: 'months' }, min: 2 }])).toBeNull();
  });

  it.each<[string, AgeRange[]]>([
    ['overlap', [{ to: year(12), min: 1 }, { from: year(10), min: 2 }]],
    ['overlap', [{ min: 1 }, { sex: SexEnum.MALE, from: year(18), min: 2 }]],
    ['ends before it starts', [{ from: year(2), to: { value: 24, unit: 'months' }, min: 1 }]],
    ['has no limits', [{ from: year(2) }]],
    ['lowest value above', [{ min: 5, max: 4 }]],
    ['critical low inside', [{ min: 5, panicLow: 6 }]],
    ['critical high inside', [{ max: 5, panicHigh: 4 }]],
    ['critical low above', [{ panicLow: 5, panicHigh: 5 }]],
  ])('refuses: %s', (problem, ages) => {
    expect(findAgeRangeProblem(ages)).toContain(problem);
  });
});
