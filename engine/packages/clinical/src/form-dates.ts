// Calendar arithmetic as form rules ask for it (specs/o4-forms-s5-amendment.md, table 3a). Pure.
import {
  daysBetween,
  daysInMonth,
  isValidCalendarDate,
  type CalendarDate,
} from './calendar-date.js';
import { completedMonths } from './age.js';

export type DateUnit = 'days' | 'weeks' | 'months' | 'years';

const UNITS: Record<string, DateUnit> = {
  d: 'days',
  day: 'days',
  days: 'days',
  w: 'weeks',
  week: 'weeks',
  weeks: 'weeks',
  M: 'months',
  month: 'months',
  months: 'months',
  y: 'years',
  year: 'years',
  years: 'years',
};
export const dateUnit = (name: string): DateUnit | null =>
  Object.hasOwn(UNITS, name) ? (UNITS[name] ?? null) : null;

const fromUtc = (ms: number): CalendarDate => {
  const d = new Date(ms);
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
};

/** Whole units added (negative: taken away). A day past a month's end is its last (29 Feb less a year is 28 Feb). */
export function addToDate(date: CalendarDate, amount: number, unit: DateUnit): CalendarDate | null {
  const n = Math.round(amount);
  let out: CalendarDate;
  if (unit === 'days' || unit === 'weeks') {
    out = fromUtc(
      Date.UTC(date.year, date.month - 1, date.day) + n * (unit === 'weeks' ? 7 : 1) * 86_400_000,
    );
  } else {
    const months = date.year * 12 + (date.month - 1) + n * (unit === 'years' ? 12 : 1);
    const year = Math.floor(months / 12);
    const month = months - year * 12 + 1;
    out = { year, month, day: Math.min(date.day, daysInMonth(year, month)) };
  }
  return isValidCalendarDate(out) ? out : null;
}

/** `later` minus `earlier` in whole units, cut toward zero. */
export function wholeDifference(
  later: CalendarDate,
  earlier: CalendarDate,
  unit: DateUnit,
): number {
  const days = daysBetween(earlier, later);
  if (unit === 'days') return days;
  if (unit === 'weeks') return Math.trunc(days / 7) + 0;
  const months = days >= 0 ? completedMonths(earlier, later) : -completedMonths(later, earlier);
  return (unit === 'months' ? months : Math.trunc(months / 12)) + 0;
}
