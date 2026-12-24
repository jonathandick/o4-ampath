// Growth z-scores from WHO's tables. the design note, decision 13 and section 12;
// specs/o4-forms-s2-amendment.md, part 3. Pure: a child's sex and age and a measure in, a z-score or
// a reason out. z = ((y / M)^L - 1) / (L * S); for weight-for-height and BMI-for-age, beyond 3 either
// way the distance is counted in units of the gap between the 2 and 3 SD lines, as WHO does.
import {
  bmiForAgeDays,
  bmiForAgeMonths,
  heightForAgeMonths,
  lengthForAgeDays,
  weightForHeight,
  weightForLength,
  type LmsTable,
} from './who-tables.js';

export type Sex = 'M' | 'F';

/** A child as the tables see one: sex, whole days lived, whole months completed. */
export interface Child {
  sex: Sex;
  ageDays: number;
  ageMonths: number;
}

export type ZscoreResult =
  | { ok: true; z: number }
  | {
      ok: false;
      reason: 'heightNotAboveZero' | 'weightNotAboveZero' | 'outsideTable';
      /** In words: what the table covers and what was given. */
      because: string;
    };

/** WHO's 2006 tables run by the day to this day; the 2007 tables by completed month after it. */
export const LAST_DAY_OF_2006_TABLES = 1826;
/** From this many completed months, weight-for-height uses the height table, not the length table. */
export const HEIGHT_TABLE_FROM_MONTHS = 24;

interface Lms {
  l: number;
  m: number;
  s: number;
}
const parsed = new WeakMap<LmsTable, { M?: Lms[]; F?: Lms[] }>();

function row(table: LmsTable, sex: Sex, key: number): Lms | null {
  const index = Math.round((key - table.first) / table.step);
  const held = parsed.get(table) ?? {};
  parsed.set(table, held);
  let rows = held[sex];
  if (!rows) {
    rows = (sex === 'M' ? table.boys : table.girls).split(';').map((triple) => {
      const [l, m, s] = triple.split(' ').map(Number);
      return { l: l ?? NaN, m: m ?? NaN, s: s ?? NaN };
    });
    held[sex] = rows;
  }
  return rows[index] ?? null;
}

/** The measure on the SD line `k`: M (1 + L S k)^(1/L). */
const line = ({ l, m, s }: Lms, k: number): number => m * Math.pow(1 + l * s * k, 1 / l);

function zscore({ l, m, s }: Lms, y: number, extremes: boolean): number {
  const z = (Math.pow(y / m, l) - 1) / (l * s);
  if (!extremes || Math.abs(z) <= 3) return z;
  const lms = { l, m, s };
  if (z > 3) return 3 + (y - line(lms, 3)) / (line(lms, 3) - line(lms, 2));
  return -3 + (y - line(lms, -3)) / (line(lms, -2) - line(lms, -3));
}

const outside = (what: string, given: number): ZscoreResult => ({
  ok: false,
  reason: 'outsideTable',
  because: `${what} ${String(given)} is outside WHO's table`,
});

/** Height or length for age. Needs no weight. Not corrected beyond 3 (WHO's method). */
export function heightForAgeZscore(child: Child, heightCm: number): ZscoreResult {
  if (!Number.isFinite(heightCm) || heightCm <= 0)
    return {
      ok: false,
      reason: 'heightNotAboveZero',
      because: 'height must be above 0',
    };
  const found =
    child.ageDays <= LAST_DAY_OF_2006_TABLES
      ? row(lengthForAgeDays, child.sex, child.ageDays)
      : row(heightForAgeMonths, child.sex, child.ageMonths);
  if (!found) return outside('the age', child.ageMonths);
  return { ok: true, z: zscore(found, heightCm, false) };
}

/** BMI for age, from height in centimetres and weight in kilograms. */
export function bmiForAgeZscore(child: Child, heightCm: number, weightKg: number): ZscoreResult {
  const bad = heightAndWeight(heightCm, weightKg);
  if (bad) return bad;
  const metres = heightCm / 100;
  const bmi = weightKg / (metres * metres);
  const found =
    child.ageDays <= LAST_DAY_OF_2006_TABLES
      ? row(bmiForAgeDays, child.sex, child.ageDays)
      : row(bmiForAgeMonths, child.sex, child.ageMonths);
  if (!found) return outside('the age', child.ageMonths);
  return { ok: true, z: zscore(found, bmi, true) };
}

/**
 * Weight for height or length: the length table (45 to 110 cm) under 24 completed months, the height
 * table (65 to 120 cm) from 24. A measure with no row in its table is "outside".
 */
export function weightForHeightZscore(
  child: Child,
  heightCm: number,
  weightKg: number,
): ZscoreResult {
  const bad = heightAndWeight(heightCm, weightKg);
  if (bad) return bad;
  const lying = child.ageMonths < HEIGHT_TABLE_FROM_MONTHS;
  const table = lying ? weightForLength : weightForHeight;
  const range = lying ? WEIGHT_FOR_HEIGHT_RANGES.length : WEIGHT_FOR_HEIGHT_RANGES.height;
  const found =
    heightCm < range.from - 0.05 || heightCm > range.to + 0.05
      ? null
      : row(table, child.sex, heightCm);
  if (!found)
    return {
      ok: false,
      reason: 'outsideTable',
      because: `height ${String(heightCm)} is outside WHO's table (${String(range.from)} to ${String(range.to)} cm)`,
    };
  return { ok: true, z: zscore(found, weightKg, true) };
}

function heightAndWeight(heightCm: number, weightKg: number): ZscoreResult | null {
  if (!Number.isFinite(heightCm) || heightCm <= 0)
    return { ok: false, reason: 'heightNotAboveZero', because: 'height must be above 0' };
  if (!Number.isFinite(weightKg) || weightKg <= 0)
    return { ok: false, reason: 'weightNotAboveZero', because: 'weight must be above 0' };
  return null;
}

/**
 * The band a form holds: the floor of z, with anything below -3 given as -4 and anything from 3 up as 3
 * (specs/o4-forms-s2-amendment.md, part 3). A z that is not a number has no band.
 */
export function zscoreBand(z: number): number | null {
  if (!Number.isFinite(z)) return null;
  return Math.min(3, Math.max(-4, Math.floor(z)));
}

/** The range of each table the weight-for-height z-score reads, in centimetres. */
export const WEIGHT_FOR_HEIGHT_RANGES = {
  length: { from: 45, to: 110 },
  height: { from: 65, to: 120 },
} as const;
