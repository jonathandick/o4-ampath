// Sprint 2's clinical cases (specs/o4-forms-s2-amendment.md, part 4), step by step, through
// `workOut` and a holder that drops hidden answers between changes, as section 12, item 8 of the
// design note says the command does. The case files are in harness/forms/cases/. Written by the
// checks session 2D from the amendment and the stated interface; the slice's code was not read.
// Every patient is made up.
import { describe, expect, test } from 'vitest';
import { marks } from '../support/forms.js';
import {
  C,
  CASE_FILES,
  MOBILITY_CONCEPT,
  at,
  calculated,
  caseCommand,
  differenceIds,
  hideText,
  lower,
  q,
  refusalKinds,
  refusing,
  shownOutsideRows,
  SHOWN_AT_START,
  workCase,
  type FormState,
} from '../support/state.js';

const boy = workCase(CASE_FILES.boyOf5);
const boy4 = workCase(CASE_FILES.boyOf4);
const woman = workCase(CASE_FILES.womanOf27);
const girl = workCase(CASE_FILES.girlOf12);

const sorted = (xs: string[]): string[] => [...xs].sort();
const REQUIRED_SIX = {
  encDate: ['required'],
  encProvider: ['required'],
  encLocation: ['required'],
  temperature: ['required'],
  pulseRate: ['required'],
  respRate: ['required'],
};

/** Shown exactly the list; every hidden question names its own hide rule, as the form writes it. */
function expectShown(state: FormState, shown: string[]): void {
  expect(sorted(shownOutsideRows(state))).toEqual(sorted(shown));
  for (const x of state.questions) {
    if (x.shown) continue;
    expect(x.hiddenBy, `${x.address} is hidden and names no rule`).toBe(hideText(x.id));
    expect(x.value, `${x.address} is hidden and holds a value`).toBeNull();
  }
}
function expectValue(state: FormState, address: string, value: number | string): void {
  const x = q(state, address);
  expect(x.shown, `${address} is not shown`).toBe(true);
  if (typeof value === 'string') expect(lower(x.value)).toBe(value.toLowerCase());
  else expect(x.value).toBe(value);
}
function expectNotCalculated(state: FormState, address: string, because: string): void {
  const calc = calculated(state, address);
  expect(calc?.outcome).toBe('notCalculated');
  expect(calc?.because ?? '').toContain(because);
  expect(q(state, address).value).toBeNull();
}

describe('case 1, the boy of 5', () => {
  test(
    's2-case-1.0: nothing entered: what shows, what is hidden and by which rule, what refuses a save',
    marks('s2-case-1.0'),
    () => {
      const s = at(boy, '1.0');
      expectShown(s, SHOWN_AT_START.boy);
      expect(refusing(s)).toEqual(REQUIRED_SIX);
      expect(s.canSave).toBe(false);
      expectNotCalculated(s, 'tewsScore', 'respRate is empty');
      expectNotCalculated(s, 'tewsCategory', 'tewsScore is empty');
      expectNotCalculated(s, 'bmiScore', 'height is empty');
      expectNotCalculated(s, 'heightLengthScore', 'height is empty');
    },
  );
  test(
    's2-case-1.1: temperature 52 is refused for its limits, and tempMode shows (a refused answer is what rules see)',
    marks('s2-case-1.1'),
    () => {
      const s = at(boy, '1.1');
      expect(refusalKinds(s, 'temperature')).toEqual(['limits']);
      expect(q(s, 'temperature').value).toBe(52);
      expect(q(s, 'tempMode').shown).toBe(true);
      expect(s.canSave).toBe(false);
    },
  );
  test(
    's2-case-1.2: temperature 37.2 is accepted; pulse 96.5 is refused, whole numbers only',
    marks('s2-case-1.2'),
    () => {
      const s = at(boy, '1.2');
      expect(refusalKinds(s, 'temperature')).toEqual([]);
      expect(refusalKinds(s, 'pulseRate')).toEqual(['wholeNumber']);
    },
  );
  test(
    's2-case-1.3: TEWS 4 (2 + 1 + 1 + 0 + 0 + 0 + 0), category Urgent, not enterable',
    marks('s2-case-1.3'),
    () => {
      const s = at(boy, '1.3');
      expectValue(s, 'tewsScore', 4);
      expect(calculated(s, 'tewsScore')?.outcome).toBe('value');
      expectValue(s, 'tewsCategory', C.urgent);
      expect(q(s, 'tewsCategory').enterable).toBe(false);
      expect(refusing(s)).toEqual({
        encDate: ['required'],
        encProvider: ['required'],
        encLocation: ['required'],
      });
    },
  );
  test(
    's2-case-1.4: weight 17.5, height 108.0: BMI-for-age band -1, Normal; height-for-age band -1, Normal under C1, C1 reported',
    marks('s2-case-1.4'),
    () => {
      const s = at(boy, '1.4');
      expectValue(s, 'bmiScore', -1);
      expectValue(s, 'bmiZScoreDiagnosis', C.normal);
      expectValue(s, 'heightLengthScore', -1);
      expectValue(s, 'HeightLengthDiagnosis', C.normal);
      expect(differenceIds(s, 'HeightLengthDiagnosis')).toContain('C1');
    },
  );
  test(
    's2-case-1.5: weight cleared: BMI-for-age not calculated, its diagnosis hidden; height-for-age still -1 without a weight (O4)',
    marks('s2-case-1.5'),
    () => {
      const s = at(boy, '1.5');
      expectNotCalculated(s, 'bmiScore', 'weight is empty');
      expect(q(s, 'bmiZScoreDiagnosis').shown).toBe(false);
      expectValue(s, 'heightLengthScore', -1);
      expect(differenceIds(s, 'heightLengthScore')).toContain('O4');
    },
  );
});

describe('case 1b, the boy of 4', () => {
  test(
    's2-case-1b.0: nothing entered: weight-for-height shows, BMI-for-age is hidden',
    marks('s2-case-1b.0'),
    () => {
      const s = at(boy4, '1b.0');
      expectShown(s, SHOWN_AT_START.boy4);
      expect(q(s, 'bmiZScoreDiagnosis').shown).toBe(false);
    },
  );
  test(
    's2-case-1b.1: weight 14.0, height 102.0: weight-for-height band -2, At risk; height-for-age band -2, Mild stunting under C1',
    marks('s2-case-1b.1'),
    () => {
      const s = at(boy4, '1b.1');
      expectValue(s, 'WeightheightScore', -2);
      expectValue(s, 'weightHeightDiagnosis', C.atRisk);
      expectValue(s, 'heightLengthScore', -2);
      expectValue(s, 'HeightLengthDiagnosis', C.mildStunting);
      expect(differenceIds(s, 'HeightLengthDiagnosis')).toContain('C1');
    },
  );
  test(
    's2-case-1b.2: height 125.0: weight-for-height not calculated, outside the table, its diagnosis hidden, O2 reported; height-for-age band 3, Normal',
    marks('s2-case-1b.2'),
    () => {
      const s = at(boy4, '1b.2');
      expectNotCalculated(s, 'WeightheightScore', 'outside');
      expect(q(s, 'weightHeightDiagnosis').shown).toBe(false);
      expect(differenceIds(s, 'WeightheightScore')).toContain('O2');
      expectValue(s, 'heightLengthScore', 3);
      expectValue(s, 'HeightLengthDiagnosis', C.normal);
    },
  );
});

describe('case 2, the woman of 27', () => {
  test(
    's2-case-2.0: nothing entered: what shows, what is hidden and by which rule, what refuses a save',
    marks('s2-case-2.0'),
    () => {
      const s = at(woman, '2.0');
      expectShown(s, SHOWN_AT_START.woman);
      expect(refusing(s)).toEqual({ ...REQUIRED_SIX, sysBP: ['check'], diasBP: ['check'] });
      expectNotCalculated(s, 'bmi', 'is empty');
    },
  );
  test(
    "s2-case-2.1: two complaints: row 1's specify hidden, row 2's shown with Back pain",
    marks('s2-case-2.1'),
    () => {
      const s = at(woman, '2.1');
      expect(q(s, 'OtherSpecificComplaints#0').shown).toBe(false);
      expect(q(s, 'OtherSpecificComplaints#1').shown).toBe(true);
      expect(q(s, 'OtherSpecificComplaints#1').value).toBe('Back pain');
      expect(q(s, 'OtherSpecificComplaints#1').row).toBe(1);
    },
  );
  test(
    "s2-case-2.2: systolic left empty: refused with the form's message; TEWS and its category not calculated, naming the cause",
    marks('s2-case-2.2'),
    () => {
      const s = at(woman, '2.2');
      expect(refusing(s)).toEqual({
        encDate: ['required'],
        encProvider: ['required'],
        encLocation: ['required'],
        sysBP: ['check'],
      });
      expect(q(s, 'sysBP').refused[0]?.message).toBe(
        'Systolic blood pressure is required. Patients is older than 10 years.',
      );
      expectNotCalculated(s, 'tewsScore', 'sysBP is empty');
      expectNotCalculated(s, 'tewsCategory', 'tewsScore is empty');
    },
  );
  test(
    's2-case-2.3: systolic 120: TEWS 5 (1 + 0 + 0 + 2 + 1 + 1 + 0), Very Urgent; O1 reported',
    marks('s2-case-2.3'),
    () => {
      const s = at(woman, '2.3');
      expectValue(s, 'tewsScore', 5);
      expectValue(s, 'tewsCategory', C.veryUrgent);
      expect(differenceIds(s, 'tewsScore')).toContain('O1');
    },
  );
  test(
    's2-case-2.4: BMI 23.4, Normal; waist 85, Increased risk; neither can be typed into',
    marks('s2-case-2.4'),
    () => {
      const s = at(woman, '2.4');
      expectValue(s, 'bmi', 23.4);
      expectValue(s, 'bmiCategorization', C.normal);
      expectValue(s, 'waistCicumDiagnosisFemale', C.increasedRisk);
      expect(q(s, 'waistCicumDiagnosisMale').shown).toBe(false);
      expect(q(s, 'bmi').enterable).toBe(false);
      expect(q(s, 'waistCicumDiagnosisFemale').enterable).toBe(false);
    },
  );
  test(
    "s2-case-2.5: LMP after the encounter's date refused; 1 Dec 2026 accepted; empty not refused",
    marks('s2-case-2.5'),
    () => {
      expect(refusalKinds(at(woman, '2.5a'), 'lmpDate')).toEqual(['futureDate']);
      expect(refusalKinds(at(woman, '2.5b'), 'lmpDate')).toEqual([]);
      expect(refusalKinds(at(woman, '2.5c'), 'lmpDate')).toEqual([]);
      expect(q(at(woman, '2.5c'), 'lmpDate').value).toBeNull();
    },
  );
  test(
    's2-case-2.6: weight cleared: BMI not calculated, naming weightForBMI, empty and not 0; categorization hidden',
    marks('s2-case-2.6'),
    () => {
      const s = at(woman, '2.6');
      expectNotCalculated(s, 'bmi', 'weightForBMI is empty');
      expect(q(s, 'bmiCategorization').shown).toBe(false);
    },
  );
  test(
    's2-case-2.7: Stretcher hides weight, height and BMI and empties them; TEWS 6; back to With Help, they show empty',
    marks('s2-case-2.7'),
    () => {
      const s = at(woman, '2.7a');
      for (const id of ['weightForBMI', 'heightForBMI', 'bmi', 'bmiCategorization']) {
        expect(q(s, id).shown, id).toBe(false);
        expect(q(s, id).value, id).toBeNull();
      }
      const held = woman.get('2.7a')?.answers ?? {};
      expect(Object.keys(held)).not.toContain('weightForBMI');
      expect(Object.keys(held)).not.toContain('heightForBMI');
      expectValue(s, 'tewsScore', 6);
      expectValue(s, 'tewsCategory', C.veryUrgent);
      const back = at(woman, '2.7b');
      for (const id of ['weightForBMI', 'heightForBMI']) {
        expect(q(back, id).shown, id).toBe(true);
        expect(q(back, id).value, id).toBeNull();
      }
    },
  );
});

describe('case 3, the girl of exactly 12', () => {
  test(
    's2-case-3.0: nothing entered: both mobility questions show; what is hidden and by which rule; what refuses a save',
    marks('s2-case-3.0'),
    () => {
      const s = at(girl, '3.0');
      expectShown(s, SHOWN_AT_START.girl);
      expect(refusing(s)).toEqual({ ...REQUIRED_SIX, sysBP: ['check'], diasBP: ['check'] });
    },
  );
  test(
    's2-case-3.0-finding: two questions that both show save to one concept: a finding in the state',
    marks('s2-case-3.0-finding'),
    () => {
      const findings = JSON.stringify(at(girl, '3.0').findings).toLowerCase();
      expect(findings).toContain('mobilityadult');
      expect(findings).toContain('mobilitychild');
      expect(findings).toContain(MOBILITY_CONCEPT);
      expect(at(boy, '1.0').findings).toEqual([]);
    },
  );
  test(
    's2-case-3.1-bmi: weight 32, height 145, mobility filled: BMI shows, 15.2',
    marks('s2-case-3.1-bmi'),
    () => {
      expectValue(at(girl, '3.1'), 'bmi', 15.2);
    },
  );
  test(
    's2-case-3.1-z: BMI-for-age band -2, Mild acute malnutrition; height-for-age band -1, Normal under C1',
    marks('s2-case-3.1-z'),
    () => {
      const s = at(girl, '3.1');
      expectValue(s, 'bmiScore', -2);
      expectValue(s, 'bmiZScoreDiagnosis', C.mildAcuteMalnutrition);
      expectValue(s, 'heightLengthScore', -1);
      expectValue(s, 'HeightLengthDiagnosis', C.normal);
      expect(differenceIds(s, 'HeightLengthDiagnosis')).toContain('C1');
    },
  );
  test(
    's2-case-3.2-bmi: mobility (adult) cleared: BMI hidden, so empty',
    marks('s2-case-3.2-bmi'),
    () => {
      const s = at(girl, '3.2');
      expect(q(s, 'bmi').shown).toBe(false);
      expect(q(s, 'bmi').value).toBeNull();
      expect(q(s, 'weightForBMI').shown).toBe(true);
      expect(q(s, 'heightForBMI').shown).toBe(true);
    },
  );
  test(
    's2-case-3.2-z: BMI-for-age is unchanged at -2 (it reads the weight and height, still shown)',
    marks('s2-case-3.2-z'),
    () => {
      expectValue(at(girl, '3.2'), 'bmiScore', -2);
    },
  );
  test('s2-case-3.3: TEWS 2 (1 + 0 + 0 + 0 + 0 + 0 + 1), Routine', marks('s2-case-3.3'), () => {
    const s = at(girl, '3.3');
    expectValue(s, 'tewsScore', 2);
    expectValue(s, 'tewsCategory', C.routine);
  });
  test(
    's2-case-3.4: HPV Yes shows dose and date; dose 4 refused for its limits; dose 2 and 10 Mar 2026 accepted',
    marks('s2-case-3.4'),
    () => {
      const a = at(girl, '3.4a');
      expect(q(a, 'doseGiven').shown).toBe(true);
      expect(q(a, 'vaccineDate').shown).toBe(true);
      expect(refusalKinds(a, 'doseGiven')).toEqual(['limits']);
      const b = at(girl, '3.4b');
      expect(refusalKinds(b, 'doseGiven')).toEqual([]);
      expect(q(b, 'doseGiven').value).toBe(2);
      expect(refusalKinds(b, 'vaccineDate')).toEqual([]);
      expect(q(b, 'vaccineDate').value).toBe('2026-03-10');
    },
  );
  test(
    "s2-case-3.5: MUAC 20 accepted as entered; 95 refused for the form's limits; 20.5 accepted",
    marks('s2-case-3.5'),
    () => {
      const a = at(girl, '3.5a');
      expect(refusalKinds(a, 'muac')).toEqual([]);
      expect(q(a, 'muac').value).toBe(20);
      expect(refusalKinds(at(girl, '3.5b'), 'muac')).toEqual(['limits']);
      const c = at(girl, '3.5c');
      expect(refusalKinds(c, 'muac')).toEqual([]);
      expect(q(c, 'muac').value).toBe(20.5);
    },
  );
  test(
    's2-case-3.5-C3: MUAC: correction C3 is reported, in the words of the amendment',
    marks('s2-case-3.5-C3'),
    () => {
      const c3 = at(girl, '3.5a').differences.filter((d) => d.id === 'C3');
      expect(c3.length).toBe(1);
      expect(c3[0]?.where.question).toBe('muac');
      expect(c3[0]?.what).toContain('a site must settle the unit before real use');
    },
  );
});

describe('the case command', () => {
  test(
    "s2-case-command: `forms:case --json` gives, for each case file, the holder's states over workOut, step by step",
    marks('s2-case-command'),
    () => {
      for (const [file, worked] of [
        [CASE_FILES.boyOf5, boy],
        [CASE_FILES.boyOf4, boy4],
        [CASE_FILES.womanOf27, woman],
        [CASE_FILES.girlOf12, girl],
      ] as const) {
        const printed = JSON.parse(caseCommand(file, true)) as { name: string; state: unknown }[];
        expect(printed.map((p) => p.name)).toEqual([...worked.values()].map((w) => w.name));
        printed.forEach((p, i) => {
          expect(JSON.stringify(p.state), `${file}, step ${String(i)}`).toBe(
            JSON.stringify([...worked.values()][i]?.state),
          );
        });
      }
    },
  );
});
