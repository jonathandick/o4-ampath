// Weight-for-length for a child under 24 months, against WHO's own values (Review 2, item 3:
// the design note, section 13). Written by the checks session 3C from the
// amendment (specs/o4-forms-s2-amendment.md, part 0 item 4 and part 3: "the length table under 24
// completed months, the height table from 24; outside the table's own range, Not calculated") and
// the stated interface (section 12, "As built": `weightForHeightZscore(child, heightCm, weightKg)`,
// a `Child` is `{ sex, ageDays, ageMonths }`, and the band). The engine's code was not read.
//
// WHO's values. L, M and S below are rows of WHO's own files, fetched by this session from
// WorldHealthOrganization/anthro at b776d8a12b1c97369c748b561159fd2ec4f4db58, folder
// data-raw/growthstandards/, each file's sha256 matched against
// harness/forms-dictionary/who-growth-tables.md: wflanthro.txt (lying length, "L") and
// wfhanthro.txt (standing height, "H"). z = ((y / M)^L - 1) / (L * S), WHO's formula, as part 3.
// WHO's printed tables on who.int could not be reached (the network does not allow it), so, as in
// part 3, "WHO's published value" is WHO's own data file worked by WHO's formula.
//
// Every patient and measure is made up.
import { describe, expect, test } from 'vitest';
import { marks } from '../support/forms.js';
import {
  ENCOUNTER,
  api,
  calculated,
  clinical,
  date,
  q,
  triage,
  type FormState,
  type Patient,
  type Value,
} from '../support/state.js';

type ZscoreResult = { ok: true; z: number } | { ok: false; reason: string; because?: string };
interface Child {
  sex: 'M' | 'F';
  ageDays: number;
  ageMonths: number;
}
const growth = clinical as unknown as {
  weightForHeightZscore(child: Child, heightCm: number, weightKg: number): ZscoreResult;
};

interface Row {
  who: string;
  table: 'length' | 'height';
  sex: 'M' | 'F';
  cm: number;
  L: number;
  M: number;
  S: number;
}
// WHO's rows (sex 1 boys, 2 girls), copied from the files named above.
const BOYS_80_LENGTH: Row = {
  who: 'wflanthro, boys, 80.0 cm (L)',
  table: 'length',
  sex: 'M',
  cm: 80,
  L: -0.3521,
  M: 10.4475,
  S: 0.08308,
};
const BOYS_80_HEIGHT: Row = {
  who: 'wfhanthro, boys, 80.0 cm (H)',
  table: 'height',
  sex: 'M',
  cm: 80,
  L: -0.3521,
  M: 10.5781,
  S: 0.08298,
};
const GIRLS_62_LENGTH: Row = {
  who: 'wflanthro, girls, 62.0 cm (L)',
  table: 'length',
  sex: 'F',
  cm: 62,
  L: -0.3833,
  M: 6.3738,
  S: 0.09135,
};
const BOYS_86_LENGTH: Row = {
  who: 'wflanthro, boys, 86.0 cm (L)',
  table: 'length',
  sex: 'M',
  cm: 86,
  L: -0.3521,
  M: 11.7444,
  S: 0.08145,
};
const BOYS_86_HEIGHT: Row = {
  who: 'wfhanthro, boys, 86.0 cm (H)',
  table: 'height',
  sex: 'M',
  cm: 86,
  L: -0.3521,
  M: 11.9173,
  S: 0.08121,
};

const lms = (r: Row, y: number): number => ((y / r.M) ** r.L - 1) / (r.L * r.S);
const band = (z: number): number => (z < -3 ? -4 : Math.min(3, Math.floor(z)));

// ---- The made-up children. The encounter is 21 Dec 2026 (part 2); ages fall on whole months.
const BOY_OF_18_MONTHS: Patient = { sex: 'M', birthDate: date('2025-06-21') }; // 548 days, age 1
const GIRL_OF_9_MONTHS: Patient = { sex: 'F', birthDate: date('2026-03-21') }; // 275 days, age 0
const BOY_18: Child = { sex: 'M', ageDays: 548, ageMonths: 18 };
const GIRL_9: Child = { sex: 'F', ageDays: 275, ageMonths: 9 };
const BOY_23: Child = { sex: 'M', ageDays: 699, ageMonths: 23 }; // born 21 Jan 2025
const BOY_24: Child = { sex: 'M', ageDays: 730, ageMonths: 24 }; // born 21 Dec 2024

const work = (patient: Patient, answers: Record<string, Value>): FormState =>
  api.workOut(triage, { patient, encounterDate: ENCOUNTER, answers });

const zOf = (child: Child, cm: number, kg: number): number | null => {
  const r = growth.weightForHeightZscore(child, cm, kg);
  return r.ok ? r.z : null;
};

describe("Weight-for-length under 24 months, against WHO's values (Review 2, item 3)", () => {
  test(
    "s3-wfl-who-values: WHO's rows worked by WHO's formula; the two tables give the boy of 18 months different bands, and the girl's 62 cm has no row in the height table",
    marks('s3-wfl-who-values'),
    () => {
      // The boy of 18 months, 80.0 cm lying, 9.7 kg: -0.91 on the length table (band -1); the
      // height table would give -1.06 (band -2).
      expect(lms(BOYS_80_LENGTH, 9.7)).toBeCloseTo(-0.905, 2);
      expect(lms(BOYS_80_HEIGHT, 9.7)).toBeCloseTo(-1.06, 2);
      expect(band(lms(BOYS_80_LENGTH, 9.7))).toBe(-1);
      expect(band(lms(BOYS_80_HEIGHT, 9.7))).toBe(-2);
      // The girl of 9 months, 62.0 cm lying, 6.0 kg: -0.67 (band -1). WHO's height table starts at
      // 65.0 cm (who-growth-tables.md), so it has no row for her.
      expect(lms(GIRLS_62_LENGTH, 6.0)).toBeCloseTo(-0.669, 2);
      expect(band(lms(GIRLS_62_LENGTH, 6.0))).toBe(-1);
      // 86.0 cm, 11.1 kg: -0.70 on the length table, -0.89 on the height table.
      expect(lms(BOYS_86_LENGTH, 11.1)).toBeCloseTo(-0.7, 2);
      expect(lms(BOYS_86_HEIGHT, 11.1)).toBeCloseTo(-0.886, 2);
    },
  );

  test(
    "s3-wfl-clinical: @o4/clinical's weight-for-height under 24 completed months is within 0.01 of WHO's length table, and from 24 of WHO's height table",
    marks('s3-wfl-clinical'),
    () => {
      const cases: [string, Child, number, number, number][] = [
        ['boy of 18 months, 80.0 cm, 9.7 kg', BOY_18, 80, 9.7, lms(BOYS_80_LENGTH, 9.7)],
        ['girl of 9 months, 62.0 cm, 6.0 kg', GIRL_9, 62, 6.0, lms(GIRLS_62_LENGTH, 6.0)],
        ['boy of 23 months, 86.0 cm, 11.1 kg', BOY_23, 86, 11.1, lms(BOYS_86_LENGTH, 11.1)],
        ['boy of 24 months, 86.0 cm, 11.1 kg', BOY_24, 86, 11.1, lms(BOYS_86_HEIGHT, 11.1)],
      ];
      for (const [who, child, cm, kg, z] of cases) {
        const got = zOf(child, cm, kg);
        expect(got, who).not.toBeNull();
        expect(Math.abs((got ?? Infinity) - z), who).toBeLessThan(0.01);
      }
    },
  );

  test(
    "s3-wfl-band: triage's weight-for-height question holds the band of WHO's length table for the boy of 18 months and the girl of 9 months",
    marks('s3-wfl-band'),
    () => {
      const boy = work(BOY_OF_18_MONTHS, { height: 80, weight: 9.7 });
      expect(q(boy, 'WeightheightScore').shown).toBe(true);
      expect(calculated(boy, 'WeightheightScore')?.outcome).toBe('value');
      expect(q(boy, 'WeightheightScore').value).toBe(band(lms(BOYS_80_LENGTH, 9.7)));
      const girl = work(GIRL_OF_9_MONTHS, { height: 62, weight: 6.0 });
      expect(q(girl, 'WeightheightScore').shown).toBe(true);
      expect(calculated(girl, 'WeightheightScore')?.outcome).toBe('value');
      expect(q(girl, 'WeightheightScore').value).toBe(band(lms(GIRLS_62_LENGTH, 6.0)));
    },
  );

  test(
    's3-wfl-outside: under 24 months a length past WHO\'s length table (45 to 110 cm) is "Not calculated", outside the table',
    marks('s3-wfl-outside'),
    () => {
      expect(growth.weightForHeightZscore(BOY_18, 112, 12).ok).toBe(false);
      const s = work(BOY_OF_18_MONTHS, { height: 112, weight: 12 });
      expect(calculated(s, 'WeightheightScore')?.outcome).toBe('notCalculated');
      expect(calculated(s, 'WeightheightScore')?.because ?? '').toContain('outside');
      expect(q(s, 'WeightheightScore').value).toBeNull();
    },
  );
});
