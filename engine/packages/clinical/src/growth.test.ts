import { describe, expect, it } from 'vitest';
import {
  bmiForAgeZscore,
  heightForAgeZscore,
  weightForHeightZscore,
  zscoreBand,
  type Child,
} from './growth.js';
import { WHO_SOURCE_SUMS } from './who-tables.js';

// The children of specs/o4-forms-s2-amendment.md, part 2. All made up. Expected z are part 3's,
// worked there from WHO's own L, M and S files by the published formula.
const boyOf5: Child = { sex: 'M', ageDays: 1887, ageMonths: 62 };
const boyOf4: Child = { sex: 'M', ageDays: 1644, ageMonths: 54 };
const girlOf12: Child = { sex: 'F', ageDays: 4383, ageMonths: 144 };

function z(result: ReturnType<typeof heightForAgeZscore>): number {
  if (!result.ok) throw new Error(result.because);
  return result.z;
}

describe('the three growth z-scores', () => {
  it('give the amendment’s values within 0.01', () => {
    expect(z(bmiForAgeZscore(boyOf5, 108, 17.5))).toBeCloseTo(-0.2, 1);
    expect(Math.abs(z(bmiForAgeZscore(boyOf5, 108, 17.5)) - -0.2)).toBeLessThan(0.01);
    expect(Math.abs(z(heightForAgeZscore(boyOf5, 108)) - -0.61)).toBeLessThan(0.01);
    expect(Math.abs(z(weightForHeightZscore(boyOf4, 102, 14)) - -1.59)).toBeLessThan(0.01);
    expect(Math.abs(z(heightForAgeZscore(boyOf4, 102)) - -1.06)).toBeLessThan(0.01);
    expect(Math.abs(z(bmiForAgeZscore(girlOf12, 145, 32)) - -1.44)).toBeLessThan(0.01);
    expect(Math.abs(z(heightForAgeZscore(girlOf12, 145)) - -0.91)).toBeLessThan(0.01);
  });

  it('give a girl a different z from a boy for the same measures', () => {
    const asGirl: Child = { ...boyOf4, sex: 'F' };
    expect(z(weightForHeightZscore(asGirl, 102, 14))).not.toBeCloseTo(
      z(weightForHeightZscore(boyOf4, 102, 14)),
      2,
    );
    expect(z(heightForAgeZscore(asGirl, 102))).not.toBeCloseTo(
      z(heightForAgeZscore(boyOf4, 102)),
      2,
    );
  });

  it('read the 2006 tables by the day up to day 1,826 and the 2007 tables by month after', () => {
    // WHO's median length at birth is 49.8842 cm for boys (L = 1), so a length of 49.8842 is z 0.
    expect(
      Math.abs(z(heightForAgeZscore({ sex: 'M', ageDays: 0, ageMonths: 0 }, 49.8842))),
    ).toBeLessThan(1e-9);
    const lastDay = z(heightForAgeZscore({ sex: 'M', ageDays: 1826, ageMonths: 59 }, 110));
    const firstMonths = z(heightForAgeZscore({ sex: 'M', ageDays: 1827, ageMonths: 60 }, 110));
    expect(Math.abs(lastDay - firstMonths)).toBeLessThan(0.6);
  });

  it('use the length table under 24 months and the height table from 24', () => {
    const baby: Child = { sex: 'M', ageDays: 500, ageMonths: 16 };
    expect(z(weightForHeightZscore(baby, 80, 10.4475))).toBeCloseTo(0, 5);
    // 45 cm is in the length table only; 120 cm in the height table only.
    expect(weightForHeightZscore(baby, 45, 2.441).ok).toBe(true);
    expect(weightForHeightZscore(baby, 120, 20).ok).toBe(false);
    expect(weightForHeightZscore(boyOf4, 45, 2.4).ok).toBe(false);
    expect(weightForHeightZscore(boyOf4, 120, 22.353).ok).toBe(true);
  });

  it('say "outside" for a height with no row, and why for a bad number', () => {
    const tall = weightForHeightZscore(boyOf4, 125, 14);
    expect(tall.ok).toBe(false);
    if (!tall.ok) {
      expect(tall.reason).toBe('outsideTable');
      expect(tall.because).toContain('outside');
    }
    const none = weightForHeightZscore(boyOf4, 0, 14);
    expect(none.ok || none.reason).toBe('heightNotAboveZero');
    const noWeight = weightForHeightZscore(boyOf4, 102, 0);
    expect(noWeight.ok || noWeight.reason).toBe('weightNotAboveZero');
    expect(heightForAgeZscore(boyOf4, Number.NaN).ok).toBe(false);
    expect(heightForAgeZscore({ sex: 'M', ageDays: 9000, ageMonths: 300 }, 170).ok).toBe(false);
  });

  it('count beyond 3 in units of the gap between the 2 and 3 SD lines', () => {
    // A weight far above the table: z passes 3 and is still a finite number rising with weight.
    const a = z(weightForHeightZscore(boyOf4, 102, 24));
    const b = z(weightForHeightZscore(boyOf4, 102, 28));
    expect(a).toBeGreaterThan(3);
    expect(b).toBeGreaterThan(a);
    const thin = z(weightForHeightZscore(boyOf4, 102, 8));
    expect(thin).toBeLessThan(-3);
  });

  it('is made from the six pinned WHO files', () => {
    expect(WHO_SOURCE_SUMS).toHaveLength(6);
    expect(WHO_SOURCE_SUMS.join('\n')).toContain(
      '0050d31041c2f7d4f8a34f27e8066fd73a24806835b9e4a0de1a7ee46d54d582',
    );
  });
});

describe('the band', () => {
  it('is the floor, below -3 giving -4, from 3 up giving 3', () => {
    const bands = [-3.01, -3, -2.99, -0.01, 0, 2.99, 3, 4.2, -9].map(zscoreBand);
    expect(bands).toEqual([-4, -3, -3, -1, 0, 2, 3, 3, -4]);
    expect(zscoreBand(Number.NaN)).toBeNull();
  });
});
