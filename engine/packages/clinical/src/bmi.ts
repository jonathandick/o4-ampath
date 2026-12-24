// Body mass index. the design note, decision 13; specs/o4-forms-meanings.md,
// table 4.2. Pure: numbers in, a number or a reason out. Whether an answer is empty is not this
// function's matter; the forms vocabulary decides that before it calls.

export type BmiResult =
  { ok: true; value: number } | { ok: false; reason: 'heightNotAboveZero' | 'weightNotAboveZero' };

/** Rounds to one decimal, a half going up (23.45 gives 23.5, -0.25 gives -0.2). */
export function roundHalfUpToOneDecimal(value: number): number {
  // A value such as 23.45 is held a hair under its half (234.49999999999997 when multiplied by
  // ten); the 1e-9 puts it back. No real BMI is that close to a half without being one.
  return Math.floor(value * 10 + 0.5 + 1e-9) / 10;
}

/**
 * Weight in kilograms over the square of height in metres, to one decimal, a half going up.
 * Height is given in centimetres, as AMPATH's forms hold it. A height or weight that is zero,
 * negative or not a finite number has no BMI, and the result says which (height first).
 */
export function bodyMassIndex(heightCm: number, weightKg: number): BmiResult {
  if (!Number.isFinite(heightCm) || heightCm <= 0)
    return { ok: false, reason: 'heightNotAboveZero' };
  if (!Number.isFinite(weightKg) || weightKg <= 0)
    return { ok: false, reason: 'weightNotAboveZero' };
  const metres = heightCm / 100;
  return { ok: true, value: roundHalfUpToOneDecimal(weightKg / (metres * metres)) };
}
