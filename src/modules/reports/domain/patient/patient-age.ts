/** An age on a certain day, in completed years, in completed months and in days: "18 months" is { years: 1, months: 18 }. */
export interface PatientAge {
  years: number;
  months: number;
  days: number;
  /** As printed: days for a young baby, months up to 2 years, then years. */
  label: string;
}

/** What staff type when the date of birth is not known: "38 YRS", "5 MOS" or "12 DAYS". */
export const TYPED_AGE = /^(\d{1,3}) ?(YRS|MOS|DAYS)$/;

const DAY_MS = 24 * 60 * 60 * 1000;

/** Both dates as "2026-12-23". Null when the date of birth is not recorded. */
export function ageOn(birthDate: string | null | undefined, day: string): PatientAge | null {
  if (!birthDate) return null;
  const [birth, on] = [new Date(birthDate), new Date(day)];

  const startedMonths = (on.getUTCFullYear() - birth.getUTCFullYear()) * 12 + on.getUTCMonth() - birth.getUTCMonth();
  const months = Math.max(0, on.getUTCDate() < birth.getUTCDate() ? startedMonths - 1 : startedMonths);
  const years = Math.floor(months / 12);
  const days = Math.max(0, Math.round((on.getTime() - birth.getTime()) / DAY_MS));

  const label = years >= 2 ? `${years} yrs` : months >= 2 ? `${months} months` : days === 1 ? '1 day' : `${days} days`;
  return { years, months, days, label };
}

/** The date of birth that gives the typed age on `day`. Null when the text is not a typed age. */
export function estimateBirthDate(typedAge: string, day: string): string | null {
  const [, count, unit] = TYPED_AGE.exec(typedAge) ?? [];
  if (!count) return null;

  const birth = new Date(day);
  if (unit === 'DAYS') {
    birth.setUTCDate(birth.getUTCDate() - Number(count));
  } else {
    const dayOfMonth = birth.getUTCDate();
    birth.setUTCMonth(birth.getUTCMonth() - Number(count) * (unit === 'YRS' ? 12 : 1));
    // 31 March minus one month is the last day of February, not 3 March.
    if (birth.getUTCDate() !== dayOfMonth) birth.setUTCDate(0);
  }
  return birth.toISOString().slice(0, 10);
}
