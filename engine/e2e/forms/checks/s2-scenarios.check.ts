// Sprint 2's scenarios S2-1 to S2-16 and S2-19 to S2-21 (specs/o4-forms-s2-amendment.md, part 6),
// through the stated interface (the design note, section 12, as changed by
// sitting 2C-2). Refusals are looked at by `kind`, and by `message` only for "check" (item 13).
// The machine-made answers and rules of S2-17, S2-18 and S2-19's fixed point are in
// s2-generated.check.ts; S2-22 in s2-features.check.ts. Written by the checks session 2D; the
// slice's code was not read. Every patient is made up.
import { describe, expect, test, vi } from 'vitest';
import { V14, allQuestions, marks, read, readFile } from '../support/forms.js';
import {
  BOY_OF_4,
  BOY_OF_5,
  C,
  CALCULATED_NOT_MARKED,
  CASE_FILES,
  ENCOUNTER,
  GIRL_OF_12,
  MARKED_READ_ONLY,
  SHOWN_AT_START,
  WOMAN_OF_27,
  api,
  at,
  calculated,
  caseCommand,
  clinical,
  date,
  differenceIds,
  hideText,
  holdAndWork,
  lower,
  q,
  refusalKinds,
  refusing,
  shownOutsideRows,
  triage,
  triageJson,
  triageReport,
  workCase,
  type FormState,
  type Patient,
  type Value,
  type Worked,
} from '../support/state.js';

const ALL_CASES: string[] = Object.values(CASE_FILES);
const cases = new Map(ALL_CASES.map((file) => [file, workCase(file)]));
const everyState = (): { where: string; state: FormState }[] =>
  [...cases.entries()].flatMap(([file, steps]) =>
    [...steps.values()].map((w) => ({ where: `${file}, ${w.name}`, state: w.state })),
  );
const stepsOf = (file: string): Map<string, Worked> => cases.get(file) ?? new Map<string, Worked>();
const boy = stepsOf(CASE_FILES.boyOf5);
const woman = stepsOf(CASE_FILES.womanOf27);
const girl = stepsOf(CASE_FILES.girlOf12);

const work = (patient: Patient, answers: Record<string, Value>): FormState =>
  api.workOut(triage, { patient, encounterDate: ENCOUNTER, answers });

/** The woman's answers up to step 2.4 (case 2), for scenarios that start there. */
const WOMAN_AT_2_4: Record<string, Value> = {
  temperature: 38.6,
  pulseRate: 96,
  respRate: 18,
  diasBP: 64,
  oxygenSat: 95,
  satMode: C.roomAir,
  mobilityAdult: C.withHelp,
  traumaInjury: C.no,
  avpuLevelAdult: [C.voice],
  sysBP: 120,
  weightForBMI: 60,
  heightForBMI: 160,
  waistCircumference: 85,
};

describe('S2-1, what shows', () => {
  test(
    "s2-1-shown: at step 0 each patient's shown questions are exactly part 4's list; every hidden question, in every case's every step, names its own hide rule and that rule said yes",
    marks('s2-1-shown'),
    () => {
      expect([...shownOutsideRows(at(boy, '1.0'))].sort()).toEqual([...SHOWN_AT_START.boy].sort());
      expect([...shownOutsideRows(at(woman, '2.0'))].sort()).toEqual(
        [...SHOWN_AT_START.woman].sort(),
      );
      expect([...shownOutsideRows(at(girl, '3.0'))].sort()).toEqual(
        [...SHOWN_AT_START.girl].sort(),
      );
      const boy4 = work(BOY_OF_4, {});
      expect([...shownOutsideRows(boy4)].sort()).toEqual([...SHOWN_AT_START.boy4].sort());
      for (const { where, state } of everyState()) {
        for (const x of state.questions) {
          const hideRule = state.rules.find(
            (r) =>
              r.site === 'R1' &&
              r.where.question === x.id &&
              (r.row ?? null) === (x.row ?? null) &&
              (r.where.key ?? '').endsWith('hide.hideWhenExpression'),
          );
          if (x.shown) {
            if (hideRule) expect(hideRule.outcome, `${where}: ${x.address}`).not.toBe('yes');
          } else {
            expect(x.hiddenBy, `${where}: ${x.address}`).toBe(hideText(x.id));
            expect(hideRule?.outcome, `${where}: ${x.address}`).toBe('yes');
          }
        }
      }
    },
  );
});

describe('S2-2, a hidden answer is emptied and does not come back', () => {
  test(
    's2-2-hidden-empty-to-rules: through workOut alone, an answer given for a hidden question is empty in the state and to every rule',
    marks('s2-2-hidden-empty-to-rules'),
    () => {
      const s = work(WOMAN_OF_27, { ...WOMAN_AT_2_4, mobilityAdult: C.stretcher });
      for (const id of ['weightForBMI', 'heightForBMI', 'bmi']) {
        expect(q(s, id).shown, id).toBe(false);
        expect(q(s, id).value, id).toBeNull();
      }
      expect(calculated(s, 'bmi')?.outcome).toBe('notCalculated');
      expect(calculated(s, 'bmi')?.because ?? '').toContain('is empty');
      expect(q(s, 'bmiCategorization').shown).toBe(false);
    },
  );
  test(
    's2-2-tempMode: temperature shows tempMode; cleared, tempMode is hidden and its answer gone; entered again, tempMode shows empty',
    marks('s2-2-tempMode'),
    () => {
      const [first, cleared, again] = holdAndWork(triage, BOY_OF_5, [
        { name: 'a', set: { temperature: 37, tempMode: C.oral } },
        { name: 'b', set: { temperature: null } },
        { name: 'c', set: { temperature: 37 } },
      ]);
      expect(q(first?.state as FormState, 'tempMode').shown).toBe(true);
      expect(lower(q(first?.state as FormState, 'tempMode').value)).toBe(C.oral);
      expect(q(cleared?.state as FormState, 'tempMode').shown).toBe(false);
      expect(q(cleared?.state as FormState, 'tempMode').value).toBeNull();
      expect(Object.keys(cleared?.answers ?? {})).not.toContain('tempMode');
      expect(q(again?.state as FormState, 'tempMode').shown).toBe(true);
      expect(q(again?.state as FormState, 'tempMode').value).toBeNull();
    },
  );
});

describe('S2-3, limits refuse', () => {
  test(
    's2-3-limits: temperature 52 and dose 4 refused for their limits; 37.2 and 2 accepted',
    marks('s2-3-limits'),
    () => {
      expect(refusalKinds(at(boy, '1.1'), 'temperature')).toEqual(['limits']);
      expect(refusalKinds(at(boy, '1.2'), 'temperature')).toEqual([]);
      expect(refusalKinds(at(girl, '3.4a'), 'doseGiven')).toEqual(['limits']);
      expect(refusalKinds(at(girl, '3.4b'), 'doseGiven')).toEqual([]);
      // the form's own bounds are inside the limits
      expect(refusalKinds(work(BOY_OF_5, { temperature: 25 }), 'temperature')).toEqual([]);
      expect(refusalKinds(work(BOY_OF_5, { temperature: 43 }), 'temperature')).toEqual([]);
      expect(refusalKinds(work(BOY_OF_5, { temperature: 24.9 }), 'temperature')).toEqual([
        'limits',
      ]);
    },
  );
  test(
    "s2-3-tighter: the limits are the tighter of the form's and the dictionary's: height 250 is inside the form's 10 to 272 and outside the dictionary's 10 to 228, so refused",
    marks('s2-3-tighter'),
    () => {
      expect(refusalKinds(work(BOY_OF_5, { height: 250 }), 'height')).toEqual(['limits']);
      expect(refusalKinds(work(BOY_OF_5, { height: 228 }), 'height')).toEqual([]);
    },
  );
  test(
    "s2-3-C3: the one named exception: muac takes the form's limits (0 to 80), not the dictionary's, and C3 is reported",
    marks('s2-3-C3'),
    () => {
      expect(refusalKinds(at(girl, '3.5a'), 'muac')).toEqual([]);
      expect(refusalKinds(at(girl, '3.5b'), 'muac')).toEqual(['limits']);
      expect(refusalKinds(at(girl, '3.5c'), 'muac')).toEqual([]);
      expect(differenceIds(at(girl, '3.5a'), 'muac')).toContain('C3');
    },
  );
});

describe('S2-4, required refuses', () => {
  test(
    "s2-4-required: the boy's six required questions refuse a save; the woman's empty systolic is refused with the form's message; the boy's is not (age 5)",
    marks('s2-4-required'),
    () => {
      const start = refusing(at(boy, '1.0'));
      expect(Object.keys(start).sort()).toEqual(
        ['encDate', 'encLocation', 'encProvider', 'pulseRate', 'respRate', 'temperature'].sort(),
      );
      for (const kinds of Object.values(start)) expect(kinds).toEqual(['required']);
      const sys = q(at(woman, '2.2'), 'sysBP').refused;
      expect(sys.map((r) => r.kind)).toEqual(['check']);
      expect(sys[0]?.message).toBe(
        'Systolic blood pressure is required. Patients is older than 10 years.',
      );
      expect(refusalKinds(at(boy, '1.3'), 'sysBP')).toEqual([]);
      expect(refusalKinds(work(BOY_OF_5, { temperature: 37 }), 'sysBP')).toEqual([]);
      expect(at(boy, '1.0').canSave).toBe(false);
    },
  );
});

describe('S2-5, date checks', () => {
  test(
    "s2-5-dates: an LMP after the encounter's date is refused; the encounter's own date and an earlier one are accepted; an empty one is not refused",
    marks('s2-5-dates'),
    () => {
      const lmp = (value: Value): string[] =>
        refusalKinds(work(WOMAN_OF_27, { lmpDate: value }), 'lmpDate');
      expect(lmp('2027-01-05')).toEqual(['futureDate']);
      expect(lmp('2026-12-22')).toEqual(['futureDate']);
      expect(lmp('2026-12-21')).toEqual([]);
      expect(lmp('2026-12-01')).toEqual([]);
      expect(lmp(null)).toEqual([]);
      const vaccine = work(GIRL_OF_12, { clientHpvVaccinated: C.yes, vaccineDate: '2027-02-01' });
      expect(refusalKinds(vaccine, 'vaccineDate')).toEqual(['futureDate']);
    },
  );
});

describe('S2-6, whole numbers', () => {
  test(
    's2-6-whole-number: pulse 96.5 is refused (the dictionary says whole numbers); 96 is not',
    marks('s2-6-whole-number'),
    () => {
      expect(refusalKinds(work(BOY_OF_5, { pulseRate: 96.5 }), 'pulseRate')).toEqual([
        'wholeNumber',
      ]);
      expect(refusalKinds(work(BOY_OF_5, { pulseRate: 96 }), 'pulseRate')).toEqual([]);
      expect(refusalKinds(work(BOY_OF_5, { temperature: 37.2 }), 'temperature')).toEqual([]);
    },
  );
});

describe('S2-7, calculations', () => {
  test(
    's2-7-bmi: BMI 23.4 and Normal; with the weight cleared, "Not calculated: weightForBMI is empty"; half up at the boundary',
    marks('s2-7-bmi'),
    () => {
      expect(q(at(woman, '2.4'), 'bmi').value).toBe(23.4);
      expect(lower(q(at(woman, '2.4'), 'bmiCategorization').value)).toBe(C.normal);
      expect(calculated(at(woman, '2.6'), 'bmi')?.outcome).toBe('notCalculated');
      expect(calculated(at(woman, '2.6'), 'bmi')?.because ?? '').toContain('weightForBMI is empty');
      expect(q(at(woman, '2.6'), 'bmi').value).toBeNull();
      expect(clinicalBmi(160, 60)).toBe(23.4);
      expect(clinicalBmi(145, 32)).toBe(15.2);
    },
  );
  test(
    's2-7-tews-sums: each TEWS score of part 4 equals its sum worked part by part',
    marks('s2-7-tews-sums'),
    () => {
      const sums: [FormState, number[]][] = [
        [at(boy, '1.3'), [2, 1, 1, 0, 0, 0, 0]],
        [at(woman, '2.3'), [1, 0, 0, 2, 1, 1, 0]],
        [at(woman, '2.7a'), [1, 0, 0, 2, 1, 2, 0]],
        [at(girl, '3.3'), [1, 0, 0, 0, 0, 0, 1]],
      ];
      for (const [state, parts] of sums)
        expect(q(state, 'tewsScore').value).toBe(parts.reduce((a, b) => a + b, 0));
    },
  );
});

function clinicalBmi(heightCm: number, weightKg: number): number | null {
  const r = clinical.bodyMassIndex(heightCm, weightKg);
  return r.ok ? r.value : null;
}

describe('S2-8, growth z-scores', () => {
  // The amendment's part 3: WHO's L, M and S for each row, the measure y, and z.
  const ROWS = [
    { who: 'boy of 5, BMI-for-age', L: -0.7621, M: 15.2616, S: 0.08414, y: 15.0034, z: -0.2 },
    { who: 'boy of 5, height-for-age', L: 1, M: 110.8006, S: 0.04172, y: 108.0, z: -0.61 },
    { who: 'boy of 4, weight-for-height', L: -0.3521, M: 15.932, S: 0.08328, y: 14.0, z: -1.59 },
    { who: 'boy of 4, height-for-age', L: 1, M: 106.6736, S: 0.04139, y: 102.0, z: -1.06 },
    { who: 'girl, BMI-for-age', L: -1.4006, M: 17.9966, S: 0.13129, y: 15.22, z: -1.44 },
    { who: 'girl, height-for-age', L: 1, M: 151.2327, S: 0.04523, y: 145.0, z: -0.91 },
  ];
  const lms = (r: (typeof ROWS)[number]): number => ((r.y / r.M) ** r.L - 1) / (r.L * r.S);
  const band = (z: number): number => (z < -3 ? -4 : Math.min(3, Math.floor(z)));

  test(
    "s2-8-z-from-lms: each z of part 3, worked here from WHO's L, M and S, is within 0.01 of the amendment's, and its band is the floor",
    marks('s2-8-z-from-lms'),
    () => {
      for (const r of ROWS) expect(Math.abs(lms(r) - r.z), r.who).toBeLessThan(0.01);
      expect(ROWS.map((r) => band(lms(r)))).toEqual([-1, -1, -2, -2, -2, -1]);
      // the band at its edges: below -3 gives -4; from 3 up gives 3
      expect([band(-3.01), band(-3), band(-0.01), band(0), band(2.99), band(3), band(4.2)]).toEqual(
        [-4, -3, -1, 0, 2, 3, 3],
      );
    },
  );
  test(
    "s2-8-bands: each question holds the band of part 3's z, worked out by the engine from the patient and the answers",
    marks('s2-8-bands'),
    () => {
      const [boyBmi, boyHfa, boy4Wfh, boy4Hfa, girlBmi, girlHfa] = ROWS.map((r) => band(lms(r)));
      expect(q(at(boy, '1.4'), 'bmiScore').value).toBe(boyBmi);
      expect(q(at(boy, '1.4'), 'heightLengthScore').value).toBe(boyHfa);
      const b4 = work(BOY_OF_4, { weight: 14, height: 102 });
      expect(q(b4, 'WeightheightScore').value).toBe(boy4Wfh);
      expect(q(b4, 'heightLengthScore').value).toBe(boy4Hfa);
      expect(q(at(girl, '3.1'), 'bmiScore').value).toBe(girlBmi);
      expect(q(at(girl, '3.1'), 'heightLengthScore').value).toBe(girlHfa);
    },
  );
  test(
    's2-8-outside-table: the boy of 4 at 125 cm: weight-for-height "Not calculated", height outside the table; its diagnosis hidden',
    marks('s2-8-outside-table'),
    () => {
      const s = work(BOY_OF_4, { weight: 14, height: 125 });
      expect(calculated(s, 'WeightheightScore')?.outcome).toBe('notCalculated');
      expect(calculated(s, 'WeightheightScore')?.because ?? '').toContain('outside');
      expect(q(s, 'WeightheightScore').value).toBeNull();
      expect(q(s, 'weightHeightDiagnosis').shown).toBe(false);
      expect(q(s, 'heightLengthScore').value).toBe(3);
    },
  );
  test(
    's2-8-height-for-age-without-weight: the boy of 5 with a height and no weight: height-for-age is -1',
    marks('s2-8-height-for-age-without-weight'),
    () => {
      const s = work(BOY_OF_5, { height: 108 });
      expect(q(s, 'heightLengthScore').value).toBe(-1);
      expect(calculated(s, 'bmiScore')?.because ?? '').toContain('weight is empty');
    },
  );
});

describe('S2-9, the consciousness score counts', () => {
  test(
    's2-9-consciousness: Reacts to Voice in the tick-box list scores 1: TEWS 5, Very Urgent; O1 reported at the score',
    marks('s2-9-consciousness'),
    () => {
      const s = at(woman, '2.3');
      expect(q(s, 'tewsScore').value).toBe(5);
      expect(lower(q(s, 'tewsCategory').value)).toBe(C.veryUrgent);
      expect(differenceIds(s, 'tewsScore')).toContain('O1');
      const empty = work(WOMAN_OF_27, { ...WOMAN_AT_2_4, avpuLevelAdult: null });
      expect(q(empty, 'tewsScore').value).toBe(4);
    },
  );
});

describe('S2-10, a missing name cannot be said, and nothing fails', () => {
  test(
    's2-10-missing-name: tempMode hidden by isEmpty(cxrResult) shows whatever is entered; a calculation naming cxrResult says it is not in this form',
    marks('s2-10-missing-name'),
    () => {
      const copy = JSON.parse(JSON.stringify(triageJson)) as Record<string, unknown>;
      copy['name'] = 'Made-up copy of triage v1.2 for the forms checks: cxrResult';
      const pages = copy['pages'] as {
        sections: {
          questions: {
            id: string;
            hide?: { hideWhenExpression: string };
            questionOptions: { calculate?: { calculateExpression: string } };
          }[];
        }[];
      }[];
      for (const page of pages)
        for (const section of page.sections)
          for (const question of section.questions) {
            if (question.id === 'tempMode')
              question.hide = { hideWhenExpression: 'isEmpty(cxrResult)' };
            if (question.id === 'bmi')
              question.questionOptions.calculate = {
                calculateExpression: 'calcBMI(heightForBMI,cxrResult)',
              };
          }
      const { model } = read(copy);
      expect(model).not.toBeNull();
      if (!model) return;
      for (const answers of [{}, { temperature: 37 }, { temperature: 37, tempMode: C.oral }]) {
        const s = api.workOut(model, { patient: WOMAN_OF_27, encounterDate: ENCOUNTER, answers });
        expect(q(s, 'tempMode').shown).toBe(true);
        const rule = s.rules.find((r) => r.site === 'R1' && r.where.question === 'tempMode');
        expect(rule?.outcome).toBe('cannotBeSaid');
        expect(rule?.because ?? '').toContain('cxrResult');
      }
      const s = api.workOut(model, {
        patient: WOMAN_OF_27,
        encounterDate: ENCOUNTER,
        answers: { heightForBMI: 160, weightForBMI: 60, mobilityAdult: C.withHelp },
      });
      expect(calculated(s, 'bmi')?.outcome).toBe('notCalculated');
      expect(calculated(s, 'bmi')?.because ?? '').toContain('cxrResult is not in this form');
    },
  );
});

describe('S2-11, a patient with no birth date', () => {
  test(
    "s2-11-no-birth-date: nothing is hidden by age; the z-scores say no birth date; systolic's check does not refuse; each rule naming age says why",
    marks('s2-11-no-birth-date'),
    () => {
      const s = work({ sex: 'F', birthDate: null }, { temperature: 37 });
      for (const id of [
        'mobilityAdult',
        'mobilityChild',
        'avpuLevel',
        'avpuLevelAdult',
        'weight',
        'height',
        'weightForBMI',
        'heightForBMI',
        'headCircumference',
        'waistCircumference',
      ])
        expect(q(s, id).shown, id).toBe(true);
      for (const id of ['WeightheightScore', 'bmiScore', 'heightLengthScore']) {
        expect(calculated(s, id)?.outcome, id).toBe('notCalculated');
        expect(calculated(s, id)?.because ?? '', id).toContain('no birth date');
      }
      expect(refusalKinds(s, 'sysBP')).toEqual([]);
      for (const id of ['mobilityAdult', 'mobilityChild', 'avpuLevel', 'headCircumference']) {
        const rule = s.rules.find((r) => r.site === 'R1' && r.where.question === id);
        expect(rule?.outcome, id).toBe('cannotBeSaid');
        expect(rule?.because ?? '', id).toContain('no birth date');
      }
    },
  );
  test(
    "s2-11-birth-after-encounter: a birth date after the encounter's date gives no age, as no birth date does",
    marks('s2-11-birth-after-encounter'),
    () => {
      const s = work({ sex: 'F', birthDate: date('2027-03-01') }, {});
      expect(q(s, 'mobilityAdult').shown).toBe(true);
      expect(q(s, 'mobilityChild').shown).toBe(true);
    },
  );
});

describe('S2-12, repeats', () => {
  test(
    "s2-12-repeats: two complaint rows, each rule reads its own row; clearing row 2's answers removes the row",
    marks('s2-12-repeats'),
    () => {
      const [two, one] = holdAndWork(triage, WOMAN_OF_27, [
        {
          name: 'two rows',
          set: {
            'cOmplaIntField#0': C.abdominalPain,
            'cOmplaIntField#1': C.otherComplaint,
            'OtherSpecificComplaints#1': 'Back pain',
          },
        },
        {
          name: 'row 2 removed',
          set: { 'cOmplaIntField#1': null, 'OtherSpecificComplaints#1': null },
        },
      ]);
      const s2 = two?.state as FormState;
      const outcomes = s2.rules
        .filter((r) => r.where.question === 'OtherSpecificComplaints')
        .map((r) => [r.row, r.outcome]);
      expect(outcomes).toEqual([
        [0, 'yes'],
        [1, 'no'],
      ]);
      expect(q(s2, 'OtherSpecificComplaints#0').shown).toBe(false);
      expect(q(s2, 'OtherSpecificComplaints#1').value).toBe('Back pain');
      const s1 = one?.state as FormState;
      expect(s1.questions.filter((x) => x.address.endsWith('#1'))).toEqual([]);
      expect(lower(q(s1, 'cOmplaIntField#0').value)).toBe(C.abdominalPain);
    },
  );
});

describe('S2-13, read-only', () => {
  test(
    's2-13-read-only: the twelve calculated questions are not enterable; an answer offered to one is refused and the calculated value stays',
    marks('s2-13-read-only'),
    () => {
      for (const s of [at(woman, '2.4'), at(boy, '1.4'), at(girl, '3.0')])
        for (const id of [...MARKED_READ_ONLY, ...CALCULATED_NOT_MARKED])
          expect(q(s, id).enterable, id).toBe(false);
      const offered = work(WOMAN_OF_27, { ...WOMAN_AT_2_4, bmi: 30, tewsScore: 1 });
      expect(refusalKinds(offered, 'bmi')).toEqual(['notEnterable']);
      expect(q(offered, 'bmi').value).toBe(23.4);
      expect(refusalKinds(offered, 'tewsScore')).toEqual(['notEnterable']);
      expect(q(offered, 'tewsScore').value).toBe(5);
      expect(offered.canSave).toBe(false);
      expect(q(at(woman, '2.4'), 'temperature').enterable).toBe(true);
    },
  );
  test(
    "s2-13-read-only-boy: the boy's BMI-for-age, offered an answer, refuses it and keeps -1",
    marks('s2-13-read-only-boy'),
    () => {
      const offered = work(BOY_OF_5, { weight: 17.5, height: 108, bmiScore: 2 });
      expect(refusalKinds(offered, 'bmiScore')).toEqual(['notEnterable']);
      expect(q(offered, 'bmiScore').value).toBe(-1);
    },
  );
  test(
    "s2-13-reported: on every state, 'calculatedNotEnterable' is reported once for each of the five the form did not mark, and 'readOnly' once for each of the seven it did",
    marks('s2-13-reported'),
    () => {
      for (const { where, state } of everyState()) {
        const of = (id: string): string[] =>
          state.differences.filter((d) => d.id === id).map((d) => d.where.question ?? '');
        expect([...of('calculatedNotEnterable')].sort(), where).toEqual(
          [...CALCULATED_NOT_MARKED].sort(),
        );
        expect([...of('readOnly')].sort(), where).toEqual([...MARKED_READ_ONLY].sort());
      }
    },
  );
});

describe('S2-14, not acted on stays not acted on', () => {
  test(
    "s2-14-not-acted-on: tewsCategory's disableExpression disables nothing in any state, and the form report gives P3 once",
    marks('s2-14-not-acted-on'),
    () => {
      for (const { where, state } of everyState()) {
        const disabling = state.rules.filter(
          (r) => r.where.question === 'tewsCategory' && r.site === 'R2',
        );
        expect(disabling, where).toEqual([]);
      }
      expect(lower(q(at(woman, '2.3'), 'tewsCategory').value)).toBe(C.veryUrgent);
      const p3 = triageReport.reported.filter((f) => f.cause === 'P3');
      expect(p3.length).toBe(1);
      expect(p3[0]?.where.question).toBe('tewsCategory');
    },
  );
});

describe('S2-15, two questions, one concept, both shown', () => {
  test(
    "s2-15-one-concept: the girl's two mobility questions, both shown, are a finding in the state; the woman's are not",
    marks('s2-15-one-concept'),
    () => {
      const girlFindings = JSON.stringify(at(girl, '3.0').findings).toLowerCase();
      expect(girlFindings).toContain('mobilityadult');
      expect(girlFindings).toContain('mobilitychild');
      expect(JSON.stringify(at(woman, '2.0').findings).toLowerCase()).not.toContain(
        'mobilitychild',
      );
    },
  );
});

describe('S2-16, the same inputs, the same state', () => {
  test(
    's2-16-same-state: each case worked twice gives the same state byte for byte, under two clocks; the command prints the same text twice',
    marks('s2-16-same-state'),
    () => {
      try {
        vi.useFakeTimers();
        for (const file of ALL_CASES) {
          vi.setSystemTime(new Date('2031-07-04T03:00:00Z'));
          const a = JSON.stringify([...workCase(file).values()].map((w) => w.state));
          vi.setSystemTime(new Date('2019-01-01T23:59:00Z'));
          const b = JSON.stringify([...workCase(file).values()].map((w) => w.state));
          expect(a, file).toBe(b);
          const printed = [...workCase(file).values()].map((w) => api.printState(w.state, triage));
          expect(printed.every((p) => p.endsWith('\n'))).toBe(true);
        }
      } finally {
        vi.useRealTimers();
      }
      for (const file of ALL_CASES) expect(caseCommand(file, false)).toBe(caseCommand(file, false));
    },
  );
});

describe('S2-19, order', () => {
  test(
    "s2-19-order: clearing the woman's weight empties BMI and hides its categorization in the same change",
    marks('s2-19-order'),
    () => {
      expect(q(at(woman, '2.4'), 'bmiCategorization').shown).toBe(true);
      const s = at(woman, '2.6');
      expect(q(s, 'bmi').value).toBeNull();
      expect(q(s, 'bmiCategorization').shown).toBe(false);
      expect(q(s, 'bmiCategorization').value).toBeNull();
    },
  );
  test(
    "s2-19-order-z: a diagnosis is never worked from a stale score: clearing the boy's weight empties BMI-for-age and hides its diagnosis in the same change",
    marks('s2-19-order-z'),
    () => {
      expect(q(at(boy, '1.4'), 'bmiZScoreDiagnosis').shown).toBe(true);
      const s = at(boy, '1.5');
      expect(q(s, 'bmiScore').value).toBeNull();
      expect(q(s, 'bmiZScoreDiagnosis').shown).toBe(false);
    },
  );
});

describe('S2-20, speed', () => {
  test(
    's2-20-speed: one change on clinical encounter v1.4 is worked out in under 100 ms (median of 50); printed beside it, its rules worked out and passed over as not built',
    marks('s2-20-speed'),
    () => {
      const { model } = readFile(V14);
      expect(model, 'v1.4 has no model').not.toBeNull();
      if (!model) return;
      const changes: [string, Value][] = [];
      for (const x of allQuestions(model)) {
        if (changes.length >= 50) break;
        const first = x.answers[0];
        if (x.kind === 'number') changes.push([x.id, 1]);
        else if (first && (x.kind === 'select' || x.kind === 'radio'))
          changes.push([x.id, first.concept]);
        else if (x.kind === 'date') changes.push([x.id, '2026-12-01']);
      }
      expect(changes.length).toBe(50);
      const answers: Record<string, Value> = {};
      api.workOut(model, { patient: WOMAN_OF_27, encounterDate: ENCOUNTER, answers: {} });
      const times: number[] = [];
      let last: FormState | null = null;
      for (const [address, value] of changes) {
        answers[address] = value;
        const t0 = performance.now();
        last = api.workOut(model, {
          patient: WOMAN_OF_27,
          encounterDate: ENCOUNTER,
          answers: { ...answers },
        });
        times.push(performance.now() - t0);
      }
      // Review 2, item 2 (decision 11): the slowest of the 50 changes is printed beside the
      // median, with the question changed. Printed only; no limit is set on it yet.
      const slowestAt = times.indexOf(Math.max(...times));
      const slowest = times[slowestAt] ?? 0;
      const slowestChange = changes[slowestAt]?.[0] ?? '';
      times.sort((a, b) => a - b);
      const median = ((times[24] ?? 0) + (times[25] ?? 0)) / 2;
      const rules = last?.rules ?? [];
      const passedOver = rules.filter((r) => (r.because ?? '').includes('not built')).length;
      console.log(
        `s2-20: v1.4, median of 50 changes ${median.toFixed(2)} ms; slowest ${slowest.toFixed(2)} ms (change ${String(slowestAt + 1)} of 50, ${slowestChange}); rules worked out ${String(rules.length - passedOver)}, passed over as not built ${String(passedOver)}`,
      );
      expect(median).toBeLessThan(100);
      expect(rules.length - passedOver).toBeGreaterThan(0);
    },
  );
});

describe('S2-21, every difference is reported', () => {
  test(
    's2-21-O1: O1 is reported where the tick-box list holds the answer it is compared with (case 2.3)',
    marks('s2-21-O1'),
    () => {
      expect(differenceIds(at(woman, '2.3'), 'tewsScore')).toContain('O1');
      const o1 = at(woman, '2.3').differences.find((d) => d.id === 'O1');
      expect(o1?.what.length ?? 0).toBeGreaterThan(0);
    },
  );
  test(
    's2-21-differences: O2 (1b.2), O4 (1.5), C1 (1.4, 1b.1, 3.1) and C3 (3.5) are each reported at their question',
    marks('s2-21-differences'),
    () => {
      const boy4 = stepsOf(CASE_FILES.boyOf4);
      expect(differenceIds(at(boy4, '1b.2'), 'WeightheightScore')).toContain('O2');
      expect(differenceIds(at(boy, '1.5'), 'heightLengthScore')).toContain('O4');
      for (const s of [at(boy, '1.4'), at(boy4, '1b.1'), at(girl, '3.1')])
        expect(differenceIds(s, 'HeightLengthDiagnosis')).toContain('C1');
      expect(differenceIds(at(girl, '3.5a'), 'muac')).toContain('C3');
      // nothing entered: nothing differs but the read-only marks
      expect(
        at(woman, '2.0').differences.filter(
          (d) => d.id !== 'readOnly' && d.id !== 'calculatedNotEnterable',
        ),
      ).toEqual([]);
    },
  );
  test(
    's2-21-corrections: TRIAGE_CORRECTIONS holds C1 (HeightLengthDiagnosis) and C3 (muac), each in full; given none, height-for-age reads as written',
    marks('s2-21-corrections'),
    () => {
      const list = api.TRIAGE_CORRECTIONS ?? [];
      expect(list.map((c) => c.id).sort()).toEqual(['C1', 'C3']);
      expect(list.find((c) => c.id === 'C1')?.question).toBe('HeightLengthDiagnosis');
      expect(list.find((c) => c.id === 'C3')?.question).toBe('muac');
      for (const c of list) expect(c.what.length).toBeGreaterThan(20);
      const asWritten = api.workOut(triage, {
        patient: BOY_OF_5,
        encounterDate: ENCOUNTER,
        answers: { weight: 17.5, height: 108 },
        corrections: [],
      });
      expect(lower(q(asWritten, 'HeightLengthDiagnosis').value)).toBe(C.mildStunting);
      expect(differenceIds(asWritten, 'HeightLengthDiagnosis')).not.toContain('C1');
    },
  );
});
