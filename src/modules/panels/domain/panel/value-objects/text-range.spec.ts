import { matchesTextRange } from './text-range';

describe('matchesTextRange', () => {
  it.each([
    ['0-5 /HPF', '2-4'],
    ['0-5 /HPF', '3'],
    ['0-5 /HPF', '2-4 /hpf'],
    ['Occasional (2-5) /HPF', '0-1'],
    ['Occasional (2-5) /HPF', 'Occasional'],
    ['Occasional (2-5) /HPF', 'Occasional (2-5) /HPF'],
    ['Nil / Negative', 'nil'],
    ['Nil /HPF', 'Absent'],
    ['Negative (Non-Reactive)', 'Negative'],
    ['< 1:80 (Negative)', '< 1:80 (Negative)'],
  ])('range "%s" accepts "%s"', (range, value) => {
    expect(matchesTextRange(range, value)).toBe(true);
  });

  it.each([
    ['0-5 /HPF', '8-10'],
    ['0-5 /HPF', '4-6'],
    ['0-5 /HPF', 'Plenty'],
    ['Nil / Negative', '1+ (30 mg/dL)'],
    ['Nil /HPF', '1-2'],
    ['Negative (Non-Reactive)', 'Positive (Reactive)'],
    ['Non-Reactive', 'Reactive'],
    ['< 1:80 (Negative)', '1:160 (Positive)'],
    ['Clear', 'Turbid'],
  ])('range "%s" flags "%s"', (range, value) => {
    expect(matchesTextRange(range, value)).toBe(false);
  });
});
