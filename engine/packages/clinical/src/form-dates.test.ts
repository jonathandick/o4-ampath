import { describe, expect, test } from 'vitest';
import { addToDate, wholeDifference } from './form-dates.js';
import { bodySurfaceArea, gravida } from './form-sums.js';

const d = (year: number, month: number, day: number) => ({ year, month, day });

describe('dates as form rules ask for them', () => {
  test('adds by the calendar, ending on a month’s last day where the day is past it', () => {
    expect(addToDate(d(2026, 12, 1), 280, 'days')).toEqual(d(2027, 9, 7));
    expect(addToDate(d(2028, 2, 29), -1, 'years')).toEqual(d(2027, 2, 28));
    expect(addToDate(d(2026, 1, 31), 1, 'months')).toEqual(d(2026, 2, 28));
  });
  test('whole units, cut toward zero', () => {
    expect(wholeDifference(d(2027, 1, 3), d(2026, 12, 21), 'weeks')).toBe(1);
    expect(wholeDifference(d(2026, 12, 8), d(2026, 12, 21), 'weeks')).toBe(-1);
    expect(wholeDifference(d(2027, 2, 27), d(2026, 12, 28), 'months')).toBe(1);
    expect(wholeDifference(d(2025, 12, 22), d(2026, 12, 21), 'years')).toBe(0);
  });
});

describe('the two sums', () => {
  test('body surface area: nothing without both', () => {
    expect(bodySurfaceArea(160, 60)).toBe(1.63);
    expect(bodySurfaceArea(0, 60)).toBeNull();
    expect(bodySurfaceArea(null, 60)).toBeNull();
  });
  test('gravida: one less when both are given; a part that is not whole is left out', () => {
    expect(gravida(2, 1)).toBe(4);
    expect(gravida(2.5, 1)).toBe(2);
    expect(gravida(null, null)).toBeNull();
  });
});
