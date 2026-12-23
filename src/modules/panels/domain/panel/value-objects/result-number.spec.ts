import { describe, expect, it } from 'vitest';
import { parseResultNumber } from './result-number';

describe('parseResultNumber', () => {
  it.each([
    ['7.5', 7.5],
    [' 7500 ', 7500],
    ['7,500', 7500],
    ['1,50,000', 150000],
    ['150,000', 150000],
    ['12,34,567.5', 1234567.5],
    ['-2.5', -2.5],
    ['.5', 0.5],
    ['0', 0],
  ])('reads "%s"', (text, expected) => {
    expect(parseResultNumber(text)).toBe(expected);
  });

  it.each(['', 'haemolysed', '<0.01', '1,5', '0,500', '1,23,45', '7.5.2', '5-10', '1.5 lakh', '1,'])('does not guess at "%s"', (text) => {
    expect(parseResultNumber(text)).toBeNull();
  });
});
