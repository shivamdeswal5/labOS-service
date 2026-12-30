import { labDate, startOfLabDay, startOfLabMonth } from './lab-day';

describe('the lab day', () => {
  it.each([
    ['2026-12-23T03:00:00Z', '2026-12-23', '2026-12-22T18:30:00.000Z'],
    ['2026-12-22T19:00:00Z', '2026-12-23', '2026-12-22T18:30:00.000Z'],
    ['2026-12-22T18:29:59Z', '2026-12-22', '2026-12-21T18:30:00.000Z'],
  ])('at %s it is %s and began at %s', (now, date, start) => {
    expect(labDate(new Date(now))).toBe(date);
    expect(startOfLabDay(new Date(now)).toISOString()).toBe(start);
  });
});

describe('the lab month', () => {
  it.each([
    ['2026-12-24T03:00:00Z', 0, '2026-11-30T18:30:00.000Z'],
    ['2026-12-31T19:00:00Z', 0, '2026-12-31T18:30:00.000Z'],
    ['2027-01-10T03:00:00Z', 1, '2026-11-30T18:30:00.000Z'],
  ])('at %s, %s months ago began at %s', (now, monthsAgo, start) => {
    expect(startOfLabMonth(new Date(now), monthsAgo).toISOString()).toBe(start);
  });
});
