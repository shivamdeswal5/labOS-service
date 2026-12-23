import { labDate, startOfLabDay } from './lab-day';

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
