// Two checks for what sprint 2's planted faults 8 and 15 showed the checks did not look at
// (harness/planted-bugs.md, rows 120 and 127). Written by the checks session 2F-2 from the
// amendment (specs/o4-forms-s2-amendment.md: case 2.4 "one decimal, half up", part 9's "half up
// at the boundary, e.g. 23.45", and S2-19) and the stated interface
// (the design note, section 12); the engine's code was not read. Every
// patient and answer is made up.
import { describe, expect, test } from 'vitest';
import { allQuestions, marks, type FormModel, type Question } from '../support/forms.js';
import {
  CASE_FILES,
  WOMAN_OF_27,
  api,
  calculated,
  clinical,
  date,
  holdAndWork,
  q,
  readCase,
  triage,
  type FormState,
  type Patient,
  type Value,
} from '../support/state.js';

// ---- (a) BMI where the second decimal is 5 or more: one decimal, a half going up.

const bmiOf = (heightCm: number, weightKg: number): number | null => {
  const r = clinical.bodyMassIndex(heightCm, weightKg);
  return r.ok ? r.value : null;
};

/** The woman's vital signs of case 2 (step 2.3), so the form's BMI is worked from these alone. */
const WOMAN_VITALS: Record<string, Value> = {
  temperature: 38.6,
  pulseRate: 96,
  respRate: 18,
  diasBP: 64,
  oxygenSat: 95,
  sysBP: 120,
};

describe('S2-7, BMI at the rounding boundary', () => {
  test(
    's2-7-bmi-half-up: a BMI whose second decimal is 5 or more goes up (23.45 gives 23.5; 180 cm and 80 kg, 24.69, give 24.7), in @o4/clinical and on triage',
    marks('s2-7-bmi-half-up'),
    () => {
      // The interface's own example of the rounding.
      expect(clinical.roundHalfUpToOneDecimal(23.45)).toBe(23.5);
      // Exactly a half: 23.45 kg over 1 m squared.
      expect(bmiOf(100, 23.45)).toBe(23.5);
      // Second decimal 9: 80 / 1.8² = 24.691…
      expect(bmiOf(180, 80)).toBe(24.7);
      // Second decimal below 5 stays (70 / 1.7² = 24.221…); second decimal 5 goes up (75.5 / 1.75² = 24.653…).
      expect(bmiOf(170, 70)).toBe(24.2);
      expect(bmiOf(175, 75.5)).toBe(24.7);

      // The same through the form: triage's bmi, worked by the engine.
      for (const [height, weight, expected] of [
        [180, 80, 24.7],
        [175, 75.5, 24.7],
      ] as [number, number, number][]) {
        const s = api.workOut(triage, {
          patient: WOMAN_OF_27,
          encounterDate: date('2026-12-21'),
          answers: { ...WOMAN_VITALS, heightForBMI: height, weightForBMI: weight },
        });
        expect(
          calculated(s, 'bmi')?.outcome,
          `bmi of ${String(height)} cm, ${String(weight)} kg`,
        ).toBe('value');
        expect(q(s, 'bmi').value, `bmi of ${String(height)} cm, ${String(weight)} kg`).toBe(
          expected,
        );
      }
    },
  );
});

// ---- (b) S2-19: the order of working out is the graph's, not the page's.

/** Triage with every page, section, and question (inside groups too) put in reverse order. */
function reversed(model: FormModel): FormModel {
  const copy = structuredClone(model);
  const flip = (qs: Question[]): void => {
    qs.reverse();
    for (const x of qs) flip(x.questions);
  };
  copy.pages.reverse();
  for (const page of copy.pages) {
    page.sections.reverse();
    for (const section of page.sections) flip(section.questions);
  }
  return copy;
}

/** A state with the lists that follow the form's order put in one order, so two orders compare. */
function byAddress(state: FormState): unknown {
  const sortText = (xs: unknown[]): string[] => xs.map((x) => JSON.stringify(x)).sort();
  return {
    questions: [...state.questions]
      .sort((a, b) => (a.address < b.address ? -1 : a.address > b.address ? 1 : 0))
      .map((x) => ({ ...x, refused: sortText(x.refused) })),
    rules: sortText(state.rules),
    differences: sortText(state.differences),
    findings: sortText(
      (state.findings as { kind?: unknown; concept?: unknown; questions?: unknown }[]).map((f) => ({
        kind: f.kind,
        concept: f.concept,
        questions: Array.isArray(f.questions) ? [...(f.questions as string[])].sort() : f.questions,
      })),
    ),
    canSave: state.canSave,
  };
}

const position = (model: FormModel): Map<string, number> =>
  new Map(allQuestions(model).map((x, i) => [x.id, i]));

describe('S2-19, the order of working out', () => {
  test(
    "s2-19-page-order: with triage's questions in reverse order, so rules name questions further down the page (bmi above its weight and height), every step of every case gives the same state as in the written order",
    marks('s2-19-page-order'),
    () => {
      const flipped = reversed(triage);
      // The check means something only if a rule now names a question below it.
      const at = position(flipped);
      for (const below of ['weightForBMI', 'heightForBMI'])
        expect(at.get('bmi') ?? Infinity, `bmi above ${below}`).toBeLessThan(at.get(below) ?? -1);
      expect(at.get('bmiCategorization') ?? Infinity).toBeLessThan(at.get('bmi') ?? -1);

      for (const file of Object.values(CASE_FILES)) {
        const c = readCase(file);
        const patient: Patient = {
          sex: c.patient.sex,
          birthDate: c.patient.birthDate === null ? null : date(c.patient.birthDate),
        };
        const written = holdAndWork(triage, patient, c.steps, date(c.encounterDate));
        const reordered = holdAndWork(flipped, patient, c.steps, date(c.encounterDate));
        written.forEach((w, i) => {
          const r = reordered[i];
          expect(r?.name).toBe(w.name);
          expect(byAddress(r?.state as FormState), `${file}, ${w.name}`).toEqual(
            byAddress(w.state),
          );
        });
      }
    },
  );
});
