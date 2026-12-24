// The date a return-date button gives: a number of days or weeks after the visit's own date
// (specs/o4-forms-s7-amendment.md, S7-Kf).
import type { CalendarDate } from './calendar-date.js';

export function returnDate(visit: CalendarDate, n: number, unit: 'days' | 'weeks'): CalendarDate {
  const days = unit === 'weeks' ? n * 7 : n;
  const at = new Date(Date.UTC(visit.year, visit.month - 1, visit.day + days));
  return { year: at.getUTCFullYear(), month: at.getUTCMonth() + 1, day: at.getUTCDate() };
}

/**
 * Whether a form's list of return-date numbers is of days or of weeks: every number a multiple of
 * 15 and the smallest 15 or more: days; the smallest 4 or less and the largest 60 or less: weeks;
 * anything else, neither (null). It is a recollection and not a checked fact (the decisions record).
 */
export function returnDateUnit(numbers: readonly number[]): 'days' | 'weeks' | null {
  if (numbers.length === 0) return null;
  const [low, high] = [Math.min(...numbers), Math.max(...numbers)];
  if (low >= 15 && numbers.every((n) => n % 15 === 0)) return 'days';
  return low <= 4 && high <= 60 ? 'weeks' : null;
}
