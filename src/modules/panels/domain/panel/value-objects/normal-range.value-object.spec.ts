import { SexEnum } from 'src/modules/shared/domain/enums/sex.enum';
import { describe, expect, it } from 'vitest';
import { NormalRangeTypeEnum } from '../enums/normal-range-type.enum';
import { NormalRange } from './normal-range.value-object';

const WHITE_CELLS = { type: NormalRangeTypeEnum.NUMERIC, min: 4000, max: 11000, panicLow: 2000, panicHigh: 30000 };
const HAEMOGLOBIN = {
  type: NormalRangeTypeEnum.GENDER_SPECIFIC,
  male: { min: 13, max: 17 },
  female: { min: 12, max: 15 },
  panicLow: 7,
  panicHigh: 20,
};

describe('NormalRange.isOutOfRange', () => {
  it.each([
    ['7,500', false],
    ['12,500', true],
    ['3,000', true],
    ['4000', false],
    ['11000', false],
  ])('white cells %s: %s', (value, expected) => {
    expect(NormalRange.isOutOfRange(WHITE_CELLS, value)).toBe(expected);
  });

  it('flags a high result with a comma when there is only an upper limit', () => {
    expect(NormalRange.isOutOfRange({ type: NormalRangeTypeEnum.NUMERIC, max: 150 }, '1,250')).toBe(true);
  });

  it('uses the range for the patient', () => {
    expect(NormalRange.isOutOfRange(HAEMOGLOBIN, '12.5', SexEnum.FEMALE)).toBe(false);
    expect(NormalRange.isOutOfRange(HAEMOGLOBIN, '12.5', SexEnum.MALE)).toBe(true);
  });

  it('flags a critical result when no range fits the patient', () => {
    expect(NormalRange.isOutOfRange(HAEMOGLOBIN, '5', SexEnum.OTHER)).toBe(true);
    expect(NormalRange.isOutOfRange(HAEMOGLOBIN, '12.5', SexEnum.OTHER)).toBe(false);
  });
});

describe('NormalRange.evaluate', () => {
  it.each([
    ['7,500', WHITE_CELLS, SexEnum.MALE, 'NORMAL'],
    ['3,000', WHITE_CELLS, SexEnum.MALE, 'LOW'],
    ['12,500', WHITE_CELLS, SexEnum.MALE, 'HIGH'],
    ['2000', WHITE_CELLS, SexEnum.MALE, 'CRITICAL_LOW'],
    ['35,000', WHITE_CELLS, SexEnum.MALE, 'CRITICAL_HIGH'],
    ['haemolysed', WHITE_CELLS, SexEnum.MALE, 'NOT_CHECKED'],
    ['7500', null, SexEnum.MALE, 'NOT_CHECKED'],
    ['12.5', HAEMOGLOBIN, SexEnum.OTHER, 'NOT_CHECKED'],
    ['Negative', { type: NormalRangeTypeEnum.TEXT, text: 'Negative' }, SexEnum.MALE, 'NORMAL'],
    ['Positive', { type: NormalRangeTypeEnum.TEXT, text: 'Negative' }, SexEnum.MALE, 'ABNORMAL'],
  ])('"%s" (%#)', (value, range, sex, expected) => {
    expect(NormalRange.evaluate(range, value, sex)).toBe(expected);
  });
});
