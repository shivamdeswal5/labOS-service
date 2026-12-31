/** Every lab is in India today. When Pathiq sells elsewhere, this becomes a setting of the lab. */
export const LAB_TIME_ZONE = 'Asia/Kolkata';

/** The calendar date at the lab, as "2026-12-23". The server itself runs in UTC. */
export function labDate(now: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: LAB_TIME_ZONE }).format(now);
}

/** The moment the lab's current day began (its midnight). India has no daylight saving, so the offset is fixed. */
export function startOfLabDay(now: Date): Date {
  return new Date(`${labDate(now)}T00:00:00+05:30`);
}

/** The moment a calendar month began at the lab: this month, or `monthsAgo` before it. */
export function startOfLabMonth(now: Date, monthsAgo = 0): Date {
  const [year, month] = labDate(now).split('-').map(Number);
  const first = new Date(Date.UTC(year, month - 1 - monthsAgo, 1)).toISOString().slice(0, 10);
  return new Date(`${first}T00:00:00+05:30`);
}
