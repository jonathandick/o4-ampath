// The day a return-date button gives (specs/o4-forms-s7-amendment.md, S7-Kf, by the rule of
// the design note, section 20d). Written from that rule and the function's
// type alone; the function was not read. The rule names two families of lists: days (every number a
// multiple of 15, the smallest 15 or more) and weeks (the smallest 4 or less, the largest 60 or
// less); the numbers below are theirs. Which family a list is, and that any other list is neither,
// is `returnDateUnit`'s to decide, tested below; e2e/forms holds the same on the engine's side
// (`s7-Kf-days`, `s7-Kf-weeks`, `s7-Kf-neither`, `s8-Xc`). Every date is made up.
import { afterEach, describe, expect, test, vi } from 'vitest';
import type { CalendarDate } from './calendar-date.js';
import * as returnDates from './return-date.js';

const { returnDate } = returnDates;

const on = (year: number, month: number, day: number): CalendarDate => ({ year, month, day });
const VISIT = on(2026, 12, 22);
/** Whole days from one calendar date to another, by the test's own reckoning. */
const daysBetween = (from: CalendarDate, to: CalendarDate): number =>
  (Date.UTC(to.year, to.month - 1, to.day) - Date.UTC(from.year, from.month - 1, from.day)) /
  86_400_000;

const DAYS = [15, 30, 45, 60, 90, 120, 150, 180, 360, 720];
const WEEKS = [1, 2, 4, 8, 12, 16, 24, 36, 60];

describe('returnDate', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  test('a list of days: each number is that many days after the visit', () => {
    expect(returnDate(VISIT, 15, 'days')).toEqual(on(2027, 1, 6));
    expect(returnDate(VISIT, 30, 'days')).toEqual(on(2027, 1, 21));
    expect(returnDate(VISIT, 360, 'days')).toEqual(on(2027, 12, 17));
    expect(DAYS.map((n) => daysBetween(VISIT, returnDate(VISIT, n, 'days')))).toEqual(DAYS);
  });

  test('a list of weeks: each number is seven times that many days after the visit', () => {
    expect(returnDate(VISIT, 2, 'weeks')).toEqual(on(2027, 1, 5));
    expect(returnDate(VISIT, 8, 'weeks')).toEqual(on(2027, 2, 16));
    expect(WEEKS.map((n) => daysBetween(VISIT, returnDate(VISIT, n, 'weeks')))).toEqual(
      WEEKS.map((n) => n * 7),
    );
  });

  test('over the end of a month, a year and a February with and without its 29th', () => {
    expect(returnDate(on(2026, 4, 30), 15, 'days')).toEqual(on(2026, 5, 15));
    expect(returnDate(on(2026, 12, 31), 15, 'days')).toEqual(on(2027, 1, 15));
    expect(returnDate(on(2028, 2, 14), 15, 'days')).toEqual(on(2028, 2, 29));
    expect(returnDate(on(2027, 2, 14), 15, 'days')).toEqual(on(2027, 3, 1));
    expect(returnDate(on(2028, 2, 29), 4, 'weeks')).toEqual(on(2028, 3, 28));
  });

  test('from every day of two years: the same count, whatever clocks change on the way', () => {
    for (let i = 0; i < 731; i++) {
      const d = new Date(Date.UTC(2027, 0, 1 + i));
      const visit = on(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
      expect(daysBetween(visit, returnDate(visit, 90, 'days'))).toBe(90);
      expect(daysBetween(visit, returnDate(visit, 12, 'weeks'))).toBe(84);
    }
  });

  test('counted from the visit’s date, not today’s: last month’s visit gives the same day whenever it is asked', () => {
    vi.useFakeTimers();
    for (const today of ['2026-12-22T09:30:00Z', '2027-01-25T23:30:00Z']) {
      vi.setSystemTime(new Date(today));
      expect(returnDate(VISIT, 30, 'days')).toEqual(on(2027, 1, 21));
      expect(returnDate(VISIT, 4, 'weeks')).toEqual(on(2027, 1, 19));
    }
  });

  test('the visit’s own date is left as it was', () => {
    const visit = on(2026, 12, 22);
    returnDate(visit, 30, 'days');
    expect(visit).toEqual(on(2026, 12, 22));
  });
});

// ---- `returnDateUnit`, written before it is built (specs/o4-forms-s8-amendment.md, S8-Xc;
// the design note, section 22, item 4, 5), from its rule: every number a multiple
// of 15 and the smallest 15 or more: days; the smallest 4 or less and the largest 60 or less: weeks;
// anything else: neither. That long lists are days and short ones weeks is not a checked fact
// (the decisions record, 22 Dec 2026).
//
// Left out only while there is no such function. That there is one is held by `s8-Xc` (e2e/forms,
// pending until it is built): once that check runs, a missing function is red there.

const { returnDateUnit } = returnDates as {
  returnDateUnit?: (numbers: number[]) => 'days' | 'weeks' | null;
};

describe.skipIf(returnDateUnit === undefined)('returnDateUnit', () => {
  const unitOf = (numbers: number[]): 'days' | 'weeks' | null | undefined =>
    returnDateUnit?.(numbers);

  test('every number a multiple of 15 and the smallest 15 or more: days', () => {
    expect(unitOf([15, 30, 45, 60, 90, 120, 150, 180, 360])).toBe('days');
    expect(unitOf([15, 30, 45, 60, 90, 180, 360, 720])).toBe('days');
    expect(unitOf([15])).toBe('days');
    expect(unitOf([30, 60])).toBe('days');
    expect(unitOf([720])).toBe('days');
  });

  test('the smallest 4 or less and the largest 60 or less: weeks', () => {
    expect(unitOf([2, 4, 8, 12, 16, 20, 24, 28, 32, 36])).toBe('weeks');
    expect(unitOf([1, 2, 4])).toBe('weeks');
    expect(unitOf([4])).toBe('weeks');
    expect(unitOf([4, 60])).toBe('weeks');
    // Weeks may themselves be multiples of 15, beside a small one.
    expect(unitOf([4, 15, 30, 60])).toBe('weeks');
  });

  test('at each edge of the rule, one step over is neither', () => {
    // One number that is no multiple of 15, first, among the others or last.
    expect(unitOf([16, 30, 45])).toBeNull();
    expect(unitOf([15, 31, 45])).toBeNull();
    expect(unitOf([15, 30, 46])).toBeNull();
    // The smallest 5: too large for weeks, and not days.
    expect(unitOf([5, 10, 20])).toBeNull();
    // The largest 61, or 90, with a small one: too long for weeks.
    expect(unitOf([4, 61])).toBeNull();
    expect(unitOf([2, 4, 8, 90])).toBeNull();
    expect(unitOf([4, 15, 30, 75])).toBeNull();
    // Between the two families.
    expect(unitOf([7, 14, 28])).toBeNull();
    expect(unitOf([10, 15, 30])).toBeNull();
  });

  test('the order the numbers are written in changes nothing, and the list is left as it was', () => {
    expect(unitOf([360, 15, 90])).toBe('days');
    expect(unitOf([60, 12, 4])).toBe('weeks');
    expect(unitOf([61, 4])).toBeNull();
    const written = [24, 2, 12];
    unitOf(written);
    expect(written).toEqual([24, 2, 12]);
  });
});
