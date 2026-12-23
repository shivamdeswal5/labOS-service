import { ageOn, estimateBirthDate } from './patient-age';

describe('ageOn', () => {
  it.each([
    ['2026-12-23', '2026-12-23', { years: 0, months: 0, days: 0, label: '0 days' }],
    ['2026-12-22', '2026-12-23', { years: 0, months: 0, days: 1, label: '1 day' }],
    ['2026-11-08', '2026-12-23', { years: 0, months: 1, days: 45, label: '45 days' }],
    ['2026-07-24', '2026-12-23', { years: 0, months: 4, days: 152, label: '4 months' }],
    ['2025-06-23', '2026-12-23', { years: 1, months: 18, days: 548, label: '18 months' }],
    ['2008-12-24', '2026-12-23', { years: 17, months: 215, days: 6573, label: '17 yrs' }],
    ['2008-12-23', '2026-12-23', { years: 18, months: 216, days: 6574, label: '18 yrs' }],
  ])('born %s, on %s', (birthDate, day, expected) => {
    expect(ageOn(birthDate, day)).toEqual(expected);
  });

  it('is unknown without a date of birth', () => {
    expect(ageOn(null, '2026-12-23')).toBeNull();
  });
});

describe('estimateBirthDate', () => {
  it.each([
    ['38 YRS', '2026-12-23', '1988-12-23'],
    ['5 MOS', '2026-12-23', '2026-07-23'],
    ['12 DAYS', '2026-12-23', '2026-12-11'],
    ['1 MOS', '2026-03-31', '2026-02-28'],
    ['1 YRS', '2028-02-29', '2027-02-28'],
    ['12 MOS', '2026-12-31', '2025-12-31'],
  ])('%s on %s is %s', (typed, day, expected) => {
    expect(estimateBirthDate(typed, day)).toBe(expected);
  });

  it('lets a baby registered at 20 days be a year older one year later', () => {
    const birthDate = estimateBirthDate('20 DAYS', '2026-12-23');
    expect(ageOn(birthDate, '2027-12-23')).toMatchObject({ months: 12, label: '12 months' });
  });

  it.each(['38', 'old', ''])('does not guess what "%s" means', (typed) => {
    expect(estimateBirthDate(typed, '2026-12-23')).toBeNull();
  });
});
