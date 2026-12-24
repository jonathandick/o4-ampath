import { describe, expect, test } from 'vitest';
import { bodyMassIndex, roundHalfUpToOneDecimal } from './bmi.js';

describe('bodyMassIndex', () => {
  test('the worked values of the triage cases (specs/o4-forms-s2-amendment.md, part 4)', () => {
    // The woman of 27: 60 / 1.6^2 = 23.4375.
    expect(bodyMassIndex(160, 60)).toEqual({ ok: true, value: 23.4 });
    // The girl of 12: 32 / 1.45^2 = 15.2200.
    expect(bodyMassIndex(145, 32)).toEqual({ ok: true, value: 15.2 });
    // The boy of 5: 17.5 / 1.08^2 = 15.0034.
    expect(bodyMassIndex(108, 17.5)).toEqual({ ok: true, value: 15 });
  });

  test('a half goes up, where plain rounding of the stored number would go down', () => {
    // At 100 cm the BMI is the weight: 23.45 is held as 23.449999...
    expect(bodyMassIndex(100, 23.45)).toEqual({ ok: true, value: 23.5 });
    expect(bodyMassIndex(100, 23.44)).toEqual({ ok: true, value: 23.4 });
    expect(bodyMassIndex(100, 18.55)).toEqual({ ok: true, value: 18.6 });
  });

  test('height is in centimetres', () => {
    expect(bodyMassIndex(200, 80)).toEqual({ ok: true, value: 20 });
  });

  test('no BMI without a height and a weight above zero, and the result says which', () => {
    expect(bodyMassIndex(0, 60)).toEqual({ ok: false, reason: 'heightNotAboveZero' });
    expect(bodyMassIndex(-160, 60)).toEqual({ ok: false, reason: 'heightNotAboveZero' });
    expect(bodyMassIndex(160, 0)).toEqual({ ok: false, reason: 'weightNotAboveZero' });
    expect(bodyMassIndex(160, -1)).toEqual({ ok: false, reason: 'weightNotAboveZero' });
    expect(bodyMassIndex(Number.NaN, 60)).toEqual({ ok: false, reason: 'heightNotAboveZero' });
    expect(bodyMassIndex(160, Number.POSITIVE_INFINITY)).toEqual({
      ok: false,
      reason: 'weightNotAboveZero',
    });
    expect(bodyMassIndex(0, 0)).toEqual({ ok: false, reason: 'heightNotAboveZero' });
  });
});

describe('roundHalfUpToOneDecimal', () => {
  test('halves go up, either side of zero', () => {
    expect(roundHalfUpToOneDecimal(0.25)).toBe(0.3);
    expect(roundHalfUpToOneDecimal(-0.25)).toBe(-0.2);
    expect(roundHalfUpToOneDecimal(15.0034)).toBe(15);
    expect(roundHalfUpToOneDecimal(23.4375)).toBe(23.4);
  });
});
