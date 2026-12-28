import { describe, expect, test } from 'vitest';
import { rangeAlert, rangeMark } from './range.js';

const pulse = { lowNormal: 60, hiNormal: 100, lowCritical: 45, hiCritical: 110 };
describe('rangeAlert', () => {
  test('inside and at the ends: none', () => {
    for (const v of [60, 80, 100]) expect(rangeAlert(v, pulse)).toBeNull();
  });
  test('just outside: normal; far outside: critical', () => {
    expect(rangeAlert(101, pulse)?.kind).toBe('normal');
    expect(rangeAlert(59, pulse)?.kind).toBe('normal');
    expect(rangeAlert(128, pulse)).toMatchObject({ kind: 'critical', low: 45, high: 110 });
    expect(rangeAlert(40, pulse)?.kind).toBe('critical');
  });
  test('one side alone, and no range', () => {
    expect(rangeAlert(108, { hiNormal: 100 })?.kind).toBe('normal');
    expect(rangeAlert(30, { hiNormal: 100 })).toBeNull();
    expect(rangeAlert(40, { lowCritical: 45 })?.kind).toBe('critical');
    expect(rangeAlert(39, null)).toBeNull();
    expect(rangeAlert(39, {})).toBeNull();
  });
});

// The builder's own small test of the mark a range gives. The numbers are made up.
describe('rangeMark', () => {
  const range = { lowCritical: 59, lowNormal: 74, hiNormal: 111, hiCritical: 123 };
  test('names the side that was left, the critical limits themselves critical', () => {
    expect([59, 60, 73, 74, 111, 112, 122, 123].map((value) => rangeMark(value, range))).toEqual([
      'critically low',
      'low',
      'low',
      'normal',
      'normal',
      'high',
      'high',
      'critically high',
    ]);
  });
  test('checks one side alone', () => {
    expect(rangeMark(5, { lowNormal: 10 })).toBe('low');
    expect(rangeMark(5, { hiCritical: 5 })).toBe('critically high');
    expect(rangeMark(5, {})).toBe('normal');
  });
});
