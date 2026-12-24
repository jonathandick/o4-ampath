// Sprint 5's rows worked out on whole forms, with no screen and no backend
// (specs/o4-forms-s5-amendment.md, part 4; the design note, section 18).
// Written by session 5D from those two alone; the slice's code was not read. The forms: the
// newborn and infant review ("the second form") and triage v1.1, as AMPATH wrote them; the slice's
// made-up form (section 18, item 4); and made-up ones. Every patient is made up. What section 18
// says is built must pass; the rest is on pending.json with its reason.
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import {
  ANSWER_A,
  ANSWER_B,
  CODED,
  allQuestions,
  causesOf,
  codedQuestion,
  formText,
  madeUp,
  marks,
  numberQuestion,
  read,
  readFile,
  TRIAGE,
  type FormModel,
} from '../support/forms.js';
import {
  BOY_OF_5,
  C,
  WOMAN_OF_27,
  api,
  date,
  holdAndWork,
  q,
  refusalKinds,
  shownOutsideRows,
  triage,
  type FormState,
  type Patient,
  type Value,
} from '../support/state.js';
import {
  CASE_DAY,
  conceptOf,
  heldFrom,
  hold,
  named,
  plan,
  planned,
  save,
  stepsTo,
} from '../support/save.js';
import {
  ADULT_INITIAL,
  SECOND,
  TRIAGE_1_1,
  answerOf,
  greyed,
  hiddenIn,
  lifted,
  messages,
  openModel,
  sliceForm,
  work,
  type Json,
} from '../support/s5.js';

const FIELDS = { patient: 'patient-made-up-1', form: 'form-made-up-1', providerRole: 'role-1' };
const NOW = { day: CASE_DAY, instant: `${CASE_DAY}T09:30:15.250+03:00` };
const ENC = {
  encDate: CASE_DAY,
  encLocation: 'location-made-up-1',
  encProvider: 'provider-made-up-1',
};
/** Triage's own date, provider and place, so that a made-up form can be planned. */
const encounterQuestions = ['encDate', 'encProvider', 'encLocation'].map((id) =>
  lifted(TRIAGE, id),
);
function plannedPaths(
  model: FormModel,
  state: FormState,
  answers: Record<string, Value>,
): string[] {
  const result = save.planSave(model, state, answers, FIELDS, NOW);
  return planned(result).observations.map((o) => o.path);
}

// ---- The second form.

const second = openModel(JSON.parse(formText(SECOND))).model;
const GIRL_OF_10_DAYS: Patient = { sex: 'F', birthDate: date('2026-12-11') };
const T = (label: string): string => answerOf(SECOND, 'postpartumTiming', label);
const DAYS = T('3-14 days');
const WEEKS = T('4-6 weeks');
const MONTHS = T('4-6 months');
const chest = (label: string): string => answerOf(SECOND, 'chestExaminationFindings', label);
const NONE = chest('None');
const FINDINGS = [chest('Asymmetry'), chest('Chest indrawing'), chest('Difficulty breathing')];
const CHEST = 'chestExaminationFindings';
const babies = (answers: Record<string, Value>, day = CASE_DAY): FormState =>
  work(second, GIRL_OF_10_DAYS, { ...ENC, encDate: day, ...answers }, { encounterDate: date(day) });

describe('scenario 4: dates, on the second form', () => {
  const NEXT = 'Next visit date must be on or after the review date.';
  test(
    "s5-4a-next-visit: next visit 20 Dec 2026 against a review of 21 Dec is refused with the form's words, and nothing is planned; 21 Dec and 4 Jan 2027 are not refused (4b); empty is not (4c)",
    marks('s5-4a-next-visit'),
    () => {
      const at = (nextVisitDate: Value): FormState =>
        babies({ postpartumTiming: DAYS, nextVisitDate });
      expect(q(at('2026-12-20'), 'nextVisitDate').refused).toEqual([
        { kind: 'check', message: NEXT },
      ]);
      const answers = { ...ENC, postpartumTiming: DAYS, nextVisitDate: '2026-12-20' };
      const stopped = save.planSave(second, at('2026-12-20'), answers, FIELDS, NOW);
      expect(stopped.planned).toBe(false);
      if (!stopped.planned) expect(stopped.stops.map((s) => s.question)).toEqual(['nextVisitDate']);
      for (const ok of ['2026-12-21', '2027-01-04', null])
        expect(q(at(ok), 'nextVisitDate').refused, String(ok)).toEqual([]);
    },
  );
  test(
    's5-4d-review-moved: next visit 4 Jan 2027, then the review date moved to 5 Jan: the next visit is refused, and the review date, in the future, stops the plan',
    marks('s5-4d-review-moved'),
    () => {
      const answers = { postpartumTiming: DAYS, nextVisitDate: '2027-01-04' };
      expect(messages(babies(answers), 'nextVisitDate')).toEqual([]);
      const moved = babies(answers, '2027-01-05');
      expect(messages(moved, 'nextVisitDate')).toEqual([NEXT]);
      const result = save.planSave(
        second,
        moved,
        { ...ENC, ...answers, encDate: '2027-01-05' },
        FIELDS,
        NOW,
      );
      expect(result.planned).toBe(false);
      if (result.planned) return;
      const stop = result.stops.find((x) => x.kind === 'encounterField');
      expect(stop?.message, JSON.stringify(result.stops)).toMatch(/2027-01-05.* after today/);
    },
  );
  test(
    "s5-4g-own-date: an answer's own date: required with its answer; refused after the encounter's day and before birth, always; with no answer, hidden and gone",
    marks('s5-4g-own-date'),
    () => {
      const { model } = openModel(
        madeUp('own date', [
          numberQuestion('q1', {
            questionOptions: {
              rendering: 'number',
              concept: conceptOf('height'),
              showDate: 'true',
              shownDateOptions: {
                hide: { hideWhenExpression: 'isEmpty(q1)' },
                validators: [
                  {
                    type: 'js_expression',
                    failsWhenExpression: '!isEmpty(q1) && isEmpty(myValue)',
                    message: 'Made-up: the date is required.',
                  },
                ],
              },
            },
          }),
        ]),
      );
      const at = (answers: Record<string, Value>): FormState => work(model, WOMAN_OF_27, answers);
      expect(messages(at({ q1: 160 }), 'date_q1')).toEqual(['Made-up: the date is required.']);
      expect(q(at({ q1: 160, date_q1: '2026-12-21' }), 'date_q1').refused).toEqual([]);
      expect(q(at({ q1: 160, date_q1: '2026-12-22' }), 'date_q1').refused).toHaveLength(1);
      expect(q(at({ q1: 160, date_q1: '1999-06-15' }), 'date_q1').refused).toEqual([]);
      expect(q(at({ q1: 160, date_q1: '1999-06-14' }), 'date_q1').refused).toHaveLength(1);
      const none = at({ date_q1: '2026-12-01' });
      expect(q(none, 'date_q1').shown).toBe(false);
      expect(api.dropHidden({ date_q1: '2026-12-01' }, none)).toEqual({});
    },
  );
});

describe('scenario 5: alerts', () => {
  const triage11 = openModel(JSON.parse(formText(TRIAGE_1_1))).model;
  const ALERT = 'Temperature is out of range (Normal range 35-37)';
  test(
    's5-5a-rule-alert: triage v1.1: temperature 37.4 no alert, 37.5 its words, empty none; an alert is no refusal',
    marks('s5-5a-rule-alert'),
    () => {
      const at = (temperature: Value) =>
        q(work(triage11, BOY_OF_5, { temperature }), 'temperature');
      expect(JSON.stringify(at(37.5))).toContain(ALERT);
      expect(at(37.5).refused).toEqual([]);
      for (const value of [37.4, 35, null])
        expect(JSON.stringify(at(value)), String(value)).not.toContain(ALERT);
      expect(JSON.stringify(at(34.9))).toContain(ALERT);
    },
  );
  test(
    's5-5c-absent-alert: an alert whose rule names a question that is not there never shows, and is reported',
    marks('s5-5c-absent-alert'),
    () => {
      const { model, report } = openModel(
        madeUp('alert', [
          numberQuestion('q1', {
            alert: { alertWhenExpression: 'isEmpty(x9)', message: 'Made-up alert' },
          }),
          numberQuestion('q3', {
            alert: { alertWhenExpression: 'myValue > 50', message: 'Made-up alert that shows' },
          }),
        ]),
      );
      const s = work(model, WOMAN_OF_27, { q1: 60, q3: 60 });
      expect(JSON.stringify(q(s, 'q3'))).toContain('Made-up alert that shows');
      expect(JSON.stringify(q(s, 'q1'))).not.toContain('Made-up alert');
      const p1 = report.reported.filter((f) => f.cause === 'P1');
      expect(p1.map((f) => [f.where.question, f.what.includes('x9')])).toEqual([['q1', true]]);
    },
  );
  test(
    's5-5d-every-ranged-question: normal 60 to 100, critical 45 to 110, on each of the six ranged questions: 46 and 59 ordinary, 60 and 100 none, 101 and 109 ordinary, 110 and 45 critical (the two rules are unlike on purpose)',
    marks('s5-5d-every-ranged-question'),
    () => {
      for (const id of ['temperature', 'pulseRate', 'sysBP', 'diasBP', 'respRate', 'oxygenSat']) {
        const ranges = [
          {
            concept: conceptOf(id),
            lowNormal: 60,
            hiNormal: 100,
            lowCritical: 45,
            hiCritical: 110,
            lowAbsolute: null,
            hiAbsolute: null,
          },
        ];
        const kinds = [46, 59, 60, 100, 101, 109, 110, 45].map((value) => {
          const state = work(triage, BOY_OF_5, { [id]: value }, { ranges, lastVisit: null });
          return (q(state, id) as unknown as { alert?: { kind: string } | null }).alert?.kind;
        });
        expect([id, ...kinds]).toEqual([
          id,
          'normal',
          'normal',
          undefined,
          undefined,
          'normal',
          'normal',
          'critical',
          'critical',
        ]);
      }
    },
  );
  test(
    "s5-5i-edit-sends-no-range: the edit's plan, for a changed ranged value and for a changed date, holds no interpretation and no range",
    marks('s5-5i-edit-sends-no-range'),
    () => {
      const h = hold('1', stepsTo('1', '1.3'), ENC);
      const saved = heldFrom(planned(plan(h, FIELDS, NOW)));
      const ranges = [
        {
          concept: conceptOf('pulseRate'),
          lowNormal: 60,
          hiNormal: 100,
          lowCritical: 45,
          hiCritical: 110,
          lowAbsolute: null,
          hiAbsolute: null,
        },
      ];
      for (const change of [{ pulseRate: 128 }, { encDate: '2026-12-20' }]) {
        const answers = { ...h.answers, ...change };
        const state = work(triage, BOY_OF_5, answers, { ranges });
        const edit = named('planEdit')(triage, state, answers, saved, NOW);
        expect('planned' in edit && edit.planned, JSON.stringify(edit).slice(0, 300)).toBe(true);
        expect(JSON.stringify(edit)).not.toMatch(
          /interpretation|referenceRange|(low|hi)(Normal|Critical|Absolute)/i,
        );
      }
    },
  );
});

// ---- The slice's made-up form (section 18, item 4).

const slice = openModel(sliceForm).model;
const SUDDEN = 'a8a4751c-1350-11df-a1f1-0026b9348838';
const GRADUAL = '7d891556-2af6-4a79-bcc8-f653b74089ce';
const PAIN = C.abdominalPain;
const AGGRESSION = 'c89b50a6-f63f-4d42-8e9a-7231af702778';
const ANXIETY = 'a89cec02-1350-11df-a1f1-0026b9348838';
const onSlice = (answers: Record<string, Value>): FormState => work(slice, WOMAN_OF_27, answers);
interface Store {
  answers: () => Record<string, Value>;
  state: () => FormState;
  set: (address: string, value: Value) => void;
  lastCleared: () => { address: string; why: string; answer?: string; by?: string[] }[];
}
const uiName = '@o4/forms-ui';
const { createFormStore } = (await import(uiName)) as {
  createFormStore: (start: unknown) => Store;
};
const storeOf = (model: FormModel, patient: Patient, answers?: Record<string, Value>): Store =>
  createFormStore({ model, patient, today: CASE_DAY, ...(answers ? { answers } : {}) });

describe('scenario 6: answers that exclude each other', () => {
  test(
    's5-6f-both-held: a saved encounter that holds both: both kept and the question refused, kind "excluded", in section 18\'s words; the save stops; nothing unticked',
    marks('s5-6f-both-held'),
    () => {
      const both = { onset: SUDDEN, complaints: [PAIN, ANXIETY] };
      const s = onSlice(both);
      expect(q(s, 'complaints').shown).toBe(true);
      expect(q(s, 'complaints').value).toEqual([PAIN, ANXIETY]);
      expect(greyed(s, 'complaints')).toEqual([PAIN, AGGRESSION]);
      const label = allQuestions(slice).find((x) => x.id === 'complaints')?.label ?? '';
      expect(q(s, 'complaints').refused).toEqual([
        {
          kind: 'excluded',
          message: `${label}: "Abdominal pain" cannot be ticked with the other answers given`,
        },
      ]);
      expect(s.canSave).toBe(false);
      const two = onSlice({ onset: SUDDEN, complaints: [PAIN, AGGRESSION, ANXIETY] });
      expect(messages(two, 'complaints')).toEqual([
        `${label}: "Abdominal pain" and "Aggression" cannot be ticked with the other answers given`,
      ]);
      const stopped = save.planSave(slice, s, both, FIELDS, NOW);
      expect(stopped.planned).toBe(false);
      if (!stopped.planned)
        expect(stopped.stops.filter((x) => x.question === 'complaints').map((x) => x.kind)).toEqual(
          ['excluded'],
        );
      // The store opened on the saved answers unticks nothing.
      const store = storeOf(slice, WOMAN_OF_27, both);
      expect(store.answers()).toEqual(both);
      expect(store.lastCleared()).toEqual([]);
    },
  );
  test(
    's5-6-each-follows-its-own: only the complaints carry the rule, so "Anxiety" (which stands for "None") is never greyed; with it unticked nothing is, and the state has no `greyed`',
    marks('s5-6-each-follows-its-own'),
    () => {
      for (const complaints of [[PAIN], [PAIN, AGGRESSION], null]) {
        const s = onSlice({ onset: SUDDEN, complaints });
        expect('greyed' in q(s, 'complaints'), JSON.stringify(complaints)).toBe(false);
        expect(q(s, 'complaints').refused).toEqual([]);
      }
      expect(greyed(onSlice({ onset: SUDDEN, complaints: [ANXIETY] }), 'complaints')).toEqual([
        PAIN,
        AGGRESSION,
      ]);
    },
  );
  test(
    's5-6d-store: complaints ticked, then the answer they exclude: both unticked and greyed, each named with what cleared it; a tick on a greyed answer is not taken; only the last is in the answers',
    marks('s5-6d-store'),
    () => {
      const store = storeOf(slice, WOMAN_OF_27);
      store.set('onset', SUDDEN);
      store.set('complaints', [PAIN]);
      store.set('complaints', [PAIN, AGGRESSION]);
      expect(store.lastCleared()).toEqual([]);
      store.set('complaints', [PAIN, AGGRESSION, ANXIETY]);
      expect(store.answers()).toEqual({ onset: SUDDEN, complaints: [ANXIETY] });
      expect(store.lastCleared()).toEqual(
        [PAIN, AGGRESSION].map((answer) => ({
          address: 'complaints',
          answer,
          why: 'excluded',
          by: [ANXIETY],
        })),
      );
      expect(greyed(store.state(), 'complaints')).toEqual([PAIN, AGGRESSION]);
      store.set('complaints', [ANXIETY, AGGRESSION]);
      expect(store.answers()['complaints']).toEqual([ANXIETY]);
      expect(store.lastCleared()).toEqual([]);
      store.set('onset', GRADUAL);
      expect(store.answers()).toEqual({ onset: GRADUAL });
      expect(store.lastCleared()).toEqual([{ address: 'complaints', why: 'hidden' }]);
      store.set('onset', SUDDEN);
      expect(store.answers()).toEqual({ onset: SUDDEN });
    },
  );
  /** Ticks one at a time, in any order: never "None" with another, in the answers or the state. */
  function anyOrder(
    make: () => Store,
    address: string,
    none: string,
    others: string[],
    ready: (store: Store) => void,
  ): void {
    fc.assert(
      fc.property(fc.array(fc.constantFrom(none, ...others), { maxLength: 12 }), (presses) => {
        const store = make();
        ready(store);
        for (const press of presses) {
          const now = (store.answers()[address] as string[] | undefined) ?? [];
          const next = now.includes(press) ? now.filter((x) => x !== press) : [...now, press];
          store.set(address, next.length > 0 ? next : null);
          const held = (store.answers()[address] as string[] | undefined) ?? [];
          expect(held.includes(none) && held.length > 1, JSON.stringify(held)).toBe(false);
          expect(q(store.state(), address).value ?? []).toEqual(held);
          expect(refusalKinds(store.state(), address)).toEqual([]);
        }
      }),
      { seed: 20261221, numRuns: 300 },
    );
  }
  test(
    's5-6e-any-order: on the made-up form, any order of ticks never holds "Anxiety" with a complaint',
    marks('s5-6e-any-order'),
    () => {
      anyOrder(
        () => storeOf(slice, WOMAN_OF_27),
        'complaints',
        ANXIETY,
        [PAIN, AGGRESSION],
        (s) => {
          s.set('onset', SUDDEN);
        },
      );
    },
  );
  test(
    's5-6e-any-order-second: on the second form, any order of ticks never holds "None" with a finding',
    marks('s5-6e-any-order-second'),
    () => {
      anyOrder(
        () => storeOf(second, GIRL_OF_10_DAYS, { ...ENC }),
        CHEST,
        NONE,
        FINDINGS,
        (s) => {
          s.set('postpartumTiming', DAYS);
        },
      );
    },
  );
  test(
    's5-6a-second-greyed: the second form\'s chest findings: "None" greys the other three (6a); "Asymmetry" greys "None" alone (6b); nothing ticked greys nothing (6c); both, as saved, are refused with the form\'s words (6f)',
    marks('s5-6a-second-greyed'),
    () => {
      const at = (ticks: Value): FormState => babies({ postpartumTiming: DAYS, [CHEST]: ticks });
      expect(greyed(at([NONE]), CHEST)).toEqual(FINDINGS);
      expect(greyed(at(FINDINGS.slice(0, 1)), CHEST)).toEqual([NONE]);
      expect(greyed(at(FINDINGS), CHEST)).toEqual([NONE]);
      expect(greyed(at(null), CHEST)).toEqual([]);
      const both = at([NONE, FINDINGS[0] ?? '']);
      expect(q(both, CHEST).value).toEqual([NONE, FINDINGS[0]]);
      const written = lifted(SECOND, CHEST)['validators'] as { message: string }[];
      expect(messages(both, CHEST)).toContain(written[0]?.message);
    },
  );
  const dropDown = (rule: string): Json => ({
    ...codedQuestion('q1'),
    questionOptions: {
      rendering: 'select',
      concept: CODED,
      answers: [
        { concept: ANSWER_A, label: 'Made-up answer A' },
        { concept: ANSWER_B, label: 'Made-up answer B', disableWhenExpression: rule },
      ],
    },
  });
  test(
    "s5-6g-drop-down-pattern: a drop-down with myValue === '<another answer>' (Q6): no answer greyed, none refused; reported (P5)",
    marks('s5-6g-drop-down-pattern'),
    () => {
      const { model, report } = openModel(
        madeUp('drop-down', [dropDown(`myValue === '${ANSWER_A}'`)]),
      );
      for (const q1 of [ANSWER_A, ANSWER_B, null]) {
        const s = work(model, WOMAN_OF_27, { q1 });
        expect(greyed(s, 'q1')).toEqual([]);
        expect(q(s, 'q1').refused).toEqual([]);
      }
      expect(report.reported.filter((f) => f.cause === 'P5')).toHaveLength(1);
    },
  );
  test(
    "s5-6h-drop-down-sex-age: a drop-down's answer with sex !== 'F' is greyed for a man and not for a woman; with age < 15, for a boy of 5; one already chosen stays and is refused",
    marks('s5-6h-drop-down-sex-age'),
    () => {
      const man: Patient = { sex: 'M', birthDate: date('1986-10-21') };
      const bySex = openModel(madeUp('drop-down', [dropDown("sex !== 'F'")])).model;
      expect(greyed(work(bySex, man, {}), 'q1')).toEqual([ANSWER_B]);
      expect(greyed(work(bySex, WOMAN_OF_27, {}), 'q1')).toEqual([]);
      const byAge = openModel(madeUp('drop-down', [dropDown('age < 15')])).model;
      expect(greyed(work(byAge, BOY_OF_5, {}), 'q1')).toEqual([ANSWER_B]);
      expect(greyed(work(byAge, man, {}), 'q1')).toEqual([]);
      const chosen = work(bySex, man, { q1: ANSWER_B });
      expect(q(chosen, 'q1').value).toBe(ANSWER_B);
      expect(refusalKinds(chosen, 'q1')).toEqual(['excluded']);
      expect(q(work(bySex, man, { q1: ANSWER_A }), 'q1').refused).toEqual([]);
    },
  );
});

describe('pages and sections that do not apply', () => {
  const sectionsShown = (model: FormModel, state: FormState): string[] =>
    model.pages.flatMap((p) =>
      p.sections.filter((s) => s.questions.some((x) => q(state, x.id).shown)).map((s) => s.label),
    );
  /** How many questions show on each page. */
  const byPage = (state: FormState): number[] => {
    const shown = new Set(shownOutsideRows(state));
    return second.pages.map(
      (p) => p.sections.flatMap((s) => s.questions).filter((x) => shown.has(x.id)).length,
    );
  };
  test(
    's5-Ha-to-Hc-counts: the second form shows 4 questions when opened; 29 at "3-14 days" (4, 19, 6), at "4-6 weeks" (4, 19, 6) and at "4-6 months" (4, 18, 7); "Birth injuries" and "Developmental milestones" each at their own timing',
    marks('s5-Ha-to-Hc-counts'),
    () => {
      const at = (postpartumTiming: Value): FormState => babies({ postpartumTiming });
      expect(byPage(at(null))).toEqual([4, 0, 0]);
      for (const [timing, counts, injuries, milestones] of [
        [DAYS, [4, 19, 6], true, false],
        [WEEKS, [4, 19, 6], false, true],
        [MONTHS, [4, 18, 7], false, true],
      ] as const) {
        const s = at(timing);
        expect(byPage(s)).toEqual(counts);
        const sections = sectionsShown(second, s);
        expect([
          sections.includes('Birth injuries'),
          sections.includes('Developmental milestones'),
        ]).toEqual([injuries, milestones]);
      }
    },
  );
  test(
    "s5-Ha-how-hidden: each question of a hidden page or section says so: `hiddenIn` and the rule as the form writes it; the page's rule first; one hidden by its own rule alone has no `hiddenIn`",
    marks('s5-Ha-how-hidden'),
    () => {
      const empty = babies({});
      for (const id of ['birthInjuries', 'headCircumference', 'nextVisitDate']) {
        expect([id, hiddenIn(empty, id)]).toEqual([id, 'page']);
        expect(q(empty, id).hiddenBy).toBe('isEmpty(postpartumTiming)');
      }
      const weeks = babies({ postpartumTiming: WEEKS });
      expect(hiddenIn(weeks, 'birthInjuries')).toBe('section');
      expect(q(weeks, 'birthInjuries').hiddenBy).toBe(`!(postpartumTiming === '${DAYS}')`);
      expect(q(weeks, 'earsAbnormalFindings').shown).toBe(false);
      expect(hiddenIn(weeks, 'earsAbnormalFindings')).toBeUndefined();
      expect(hiddenIn(weeks, 'headCircumference')).toBeUndefined();
      const none = onSlice({});
      expect([hiddenIn(none, 'complaints'), hiddenIn(none, 'injury')]).toEqual([
        'section',
        'section',
      ]);
      expect(q(none, 'injury').hiddenBy).toBe(`!(onset === '${SUDDEN}')`);
      expect([hiddenIn(none, 'mobility'), q(none, 'mobility').hiddenBy]).toEqual([
        'page',
        'isEmpty(onset)',
      ]);
    },
  );
  test(
    's5-Hd-emptied: at "3-14 days" a birth injury ticked and described, then "4-6 weeks": both gone from the answers, told once each as hidden, and not planned; back at "3-14 days" the section is empty',
    marks('s5-Hd-emptied'),
    () => {
      const injury = answerOf(SECOND, 'birthInjuries', 'Fractures');
      const store = storeOf(second, GIRL_OF_10_DAYS, { ...ENC });
      store.set('postpartumTiming', DAYS);
      store.set('birthInjuries', [injury]);
      store.set('birthInjuryFindings', 'Left clavicle, made up');
      expect(store.answers()['birthInjuries']).toEqual([injury]);
      store.set('postpartumTiming', WEEKS);
      expect(store.answers()).toEqual({ ...ENC, postpartumTiming: WEEKS });
      expect(
        store
          .lastCleared()
          .map((x) => [x.address, x.why])
          .sort(),
      ).toEqual([
        ['birthInjuries', 'hidden'],
        ['birthInjuryFindings', 'hidden'],
      ]);
      expect(q(store.state(), 'birthInjuries').value).toBeNull();
      expect(plannedPaths(second, store.state(), store.answers())).toEqual([
        'o4-forms-postpartumTiming',
      ]);
      // And through the plan alone, given answers nobody dropped.
      const raw = { ...ENC, postpartumTiming: WEEKS, birthInjuries: [injury] };
      expect(
        plannedPaths(second, babies({ postpartumTiming: WEEKS, birthInjuries: [injury] }), raw),
      ).toEqual(['o4-forms-postpartumTiming']);
      store.set('postpartumTiming', DAYS);
      expect(q(store.state(), 'birthInjuries').shown).toBe(true);
      expect(store.answers()).toEqual({ ...ENC, postpartumTiming: DAYS });
    },
  );
  test(
    's5-He-hidden-stops-nothing: a required question, and a value its limits refuse, inside a hidden section or page do not stop the save; shown, they do',
    marks('s5-He-hidden-stops-nothing'),
    () => {
      const inside = [
        numberQuestion('needed', { required: 'true' }),
        numberQuestion('limited', {
          questionOptions: { rendering: 'number', concept: conceptOf('height'), max: '100' },
        }),
      ];
      const hide = { hide: { hideWhenExpression: 'isEmpty(q0)' } };
      const first = { label: 'First', questions: [...encounterQuestions, numberQuestion('q0')] };
      const answers = { ...ENC, limited: 150 };
      for (const [where, pages] of [
        [
          'section',
          [{ label: 'P', sections: [first, { label: 'S', questions: inside, ...hide }] }],
        ],
        [
          'page',
          [
            { label: 'P', sections: [first] },
            { label: 'H', sections: [{ label: 'S', questions: inside }], ...hide },
          ],
        ],
      ] as const) {
        const { model } = openModel(madeUp(`hidden ${where}`, [], { pages }));
        const gone = work(model, WOMAN_OF_27, answers);
        expect(gone.canSave, where).toBe(true);
        expect(q(gone, 'needed').refused).toEqual([]);
        expect(q(gone, 'limited').refused).toEqual([]);
        expect(plannedPaths(model, gone, answers)).toEqual([]);
        const there = work(model, WOMAN_OF_27, { ...answers, q0: 60 });
        expect(refusalKinds(there, 'needed')).toEqual(['required']);
        expect(refusalKinds(there, 'limited')).toEqual(['limits']);
        expect(there.canSave).toBe(false);
      }
    },
  );
  const inside = (where: 'section' | 'page', rule: string): unknown => {
    const hide = { hide: { hideWhenExpression: rule } };
    const section = { label: 'Made-up section', questions: [numberQuestion('q1')] };
    return madeUp('names itself', [], {
      pages: [
        { label: 'First', sections: [{ label: 'S', questions: [numberQuestion('q0')] }] },
        {
          label: 'Made-up page',
          sections: [where === 'section' ? { ...section, ...hide } : section],
          ...(where === 'page' ? hide : {}),
        },
      ],
    });
  };
  test(
    "s5-0a-names-inside-held: a section, or a page, whose rule names a question inside itself: the form is held for that alone (H6 or H7), with the place, the question's name and what to do",
    marks('s5-0a-names-inside-held'),
    () => {
      for (const where of ['section', 'page'] as const)
        for (const rule of ['q1 > 100', 'isEmpty(q0) || q1 > 100']) {
          const { report } = read(inside(where, rule));
          expect(report.state, `${where}: ${rule}`).toBe('held');
          const causes = causesOf(report.held);
          expect(causes).toHaveLength(1);
          expect(['H6', 'H7']).toContain(causes[0]);
          for (const line of report.held) {
            expect(line.where[where]).toBe(`Made-up ${where}`);
            expect(line.what).toContain('q1');
            expect(line.toDo).toBeTruthy();
          }
        }
      // AMPATH's own: pre-exposure v1.0's section "Medical Assessment" names medicalEligible, in it.
      const own = readFile('poc pre exposure encounter form v1.0.json').report.held.filter(
        (f) => f.where.section === 'Medical Assessment' && ['H6', 'H7'].includes(f.cause),
      );
      expect(own.map((f) => f.what.includes('medicalEligible'))).toContain(true);
    },
  );
  test(
    's5-0a-names-outside-open: a section\'s or page\'s rule that names a question outside it, or one inside it in a part that folds away ("&& (false)", as clinical encounter v1.4 has), is not held for it',
    marks('s5-0a-names-outside-open'),
    () => {
      for (const where of ['section', 'page'] as const)
        for (const rule of ['q0 > 100', 'q1 > 100 && (false)'])
          expect(read(inside(where, rule)).report.held, `${where}: ${rule}`).toEqual([]);
    },
  );
});

describe('scenario 9: decimals', () => {
  test(
    's5-9-decimals: decimalPlace 1: 12.34 refused "at most 1 decimal place", 12.3 and 12 not (9a); decimalPlace 2: 12.345 refused "places", 12.34, 12.5 and 12 not (9c, Q10)',
    marks('s5-9-decimals'),
    () => {
      const at = (decimalPlace: number, q1: number): string[] =>
        messages(
          work(
            openModel(
              madeUp('decimals', [
                numberQuestion('q1', { validators: [{ type: 'decimal', decimalPlace }] }),
              ]),
            ).model,
            WOMAN_OF_27,
            { q1 },
          ),
          'q1',
        );
      expect(at(1, 12.34)).toEqual(['Value must have at most 1 decimal place']);
      expect([at(1, 12.3), at(1, 12)]).toEqual([[], []]);
      expect(at(2, 12.345)).toEqual(['Value must have at most 2 decimal places']);
      expect([at(2, 12.34), at(2, 12.5), at(2, 12)]).toEqual([[], [], []]);
    },
  );
});

describe('scenario 11: a question that is not there never starts acting', () => {
  const ABSENT = ['x9 > 3', '!(x9 > 3)', 'isEmpty(x9)', '!isEmpty(x9)', 'q2 > 100 || isEmpty(x9)'];
  test(
    's5-11a-hide-check: in a hide, a check and a short hide: never hidden, never refused, whatever is entered; each reported (P1) with its question and the name',
    marks('s5-11a-hide-check'),
    () => {
      for (const rule of ABSENT) {
        const { model, report } = openModel(
          madeUp('absent', [
            numberQuestion('q1', { hide: { hideWhenExpression: rule } }),
            numberQuestion('q2'),
            numberQuestion('q3', {
              validators: [
                { type: 'js_expression', failsWhenExpression: rule, message: 'Made-up check' },
              ],
            }),
            numberQuestion('q4', { hide: { field: 'x9', value: [ANSWER_A] } }),
          ]),
        );
        for (const answers of [{}, { q2: 60, q3: 60 }]) {
          const s = work(model, WOMAN_OF_27, answers);
          expect([q(s, 'q1').shown, q(s, 'q4').shown], rule).toEqual([true, true]);
          expect(q(s, 'q3').refused, rule).toEqual([]);
        }
        const p1 = report.reported.filter((f) => f.cause === 'P1');
        expect(p1.map((f) => f.where.question).sort()).toEqual(['q1', 'q3', 'q4']);
        for (const line of p1) expect(line.what).toContain('x9');
      }
    },
  );
  test(
    "s5-11a-section-answer: in a section's hide, a page's hide and a tick-box answer's rule: nothing hidden, nothing greyed; each reported with its place and the name",
    marks('s5-11a-section-answer'),
    () => {
      for (const rule of ABSENT) {
        const hide = { hide: { hideWhenExpression: rule } };
        const ticks = {
          ...codedQuestion('q1', 'multiCheckbox'),
          questionOptions: {
            rendering: 'multiCheckbox',
            concept: CODED,
            answers: [
              { concept: ANSWER_A, label: 'A' },
              { concept: ANSWER_B, label: 'B', disableWhenExpression: rule },
            ],
          },
        };
        const { model, report } = openModel(
          madeUp('absent', [], {
            pages: [
              { label: 'P0', sections: [{ label: 'S0', questions: [numberQuestion('q2')] }] },
              { label: 'P1', sections: [{ label: 'S1', questions: [ticks], ...hide }], ...hide },
            ],
          }),
        );
        for (const answers of [{}, { q2: 60, q1: [ANSWER_A] }, { q1: [ANSWER_B] }]) {
          const s = work(model, WOMAN_OF_27, answers);
          expect(q(s, 'q1').shown, rule).toBe(true);
          expect(greyed(s, 'q1'), rule).toEqual([]);
          expect(q(s, 'q1').refused).toEqual([]);
        }
        const p1 = report.reported.filter((f) => f.cause === 'P1');
        expect(p1.filter((f) => f.where.question === 'q1')).toHaveLength(1);
        expect(p1.filter((f) => f.where.section === 'S1' && !f.where.question)).toHaveLength(1);
        expect(p1.filter((f) => f.where.page === 'P1' && !f.where.section)).toHaveLength(1);
        for (const line of p1) expect(line.what).toContain('x9');
      }
    },
  );
  test(
    "s5-11a-fill-reported: in a fill's condition: the form is not held, and the rule is reported with its question and the name",
    marks('s5-11a-fill-reported'),
    () => {
      const { report } = openModel(
        madeUp('absent', [
          numberQuestion('q1', {
            historicalPrepopulate: 'true',
            historicalPrepopulateCondition: 'isEmpty(x9)',
            historicalExpression: `HD.getObject('prevEnc').getValue('${conceptOf('height')}')`,
          }),
        ]),
      );
      const p1 = report.reported.filter((f) => f.cause === 'P1');
      expect(p1.map((f) => [f.where.question, f.what.includes('x9')])).toEqual([['q1', true]]);
    },
  );
});

describe('scenarios 17 and 18: single answers, and the short hide', () => {
  test(
    's5-17-start-date: adult initial v1.8\'s two questions, word for word, a woman of 27: "3-year implant" makes the start date required (17a); "Undecided" hides it, the form not refused for it (17b), as an empty answer does (17c); the combined pill, which neither rule names, shows it, not required (17d)',
    marks('s5-17-start-date'),
    () => {
      const method = lifted(ADULT_INITIAL, 'fpMethod');
      const start = lifted(ADULT_INITIAL, 'appStartDate');
      const { model } = read(madeUp('family planning', [method, start]));
      if (!model) throw new Error('no model');
      // The rule asks the visit's type; an ordinary one (made up) is any but the one it names.
      const at = (label: string | null): FormState =>
        work(
          model,
          WOMAN_OF_27,
          label === null ? {} : { fpMethod: answerOf(ADULT_INITIAL, 'fpMethod', label) },
          { visitTypeUuid: '00000000-0000-4000-8000-00000000f1f1' },
        );
      expect(messages(at('3-year implant'), 'appStartDate')).toEqual(['Start date is required.']);
      for (const label of ['Undecided', null]) {
        expect(q(at(label), 'appStartDate').shown, String(label)).toBe(false);
        expect(q(at(label), 'appStartDate').refused).toEqual([]);
      }
      const pill = at('Combined hormone oral contraceptive pills');
      expect(q(pill, 'appStartDate').shown).toBe(true);
      expect(q(pill, 'appStartDate').refused).toEqual([]);
    },
  );
  const DOSE = '__EtoxCKpwt';
  const NAMED = 'a899f51a-1350-11df-a1f1-0026b9348838';
  const UNNAMED = 'a899e19c-1350-11df-a1f1-0026b9348838';
  const regimen = (): FormModel => {
    const tb = lifted(ADULT_INITIAL, 'tb_current');
    delete tb['hide'];
    return openModel(madeUp('short hide', [...encounterQuestions, tb, lifted(ADULT_INITIAL, DOSE)]))
      .model;
  };
  test(
    's5-18a-short-hide: hide: {field, value: [ids]}, word for word: shown when the answer is among the ids; hidden when it is not, and when it is empty',
    marks('s5-18a-short-hide'),
    () => {
      const model = regimen();
      const shown = (tb_current: Value): boolean =>
        q(work(model, WOMAN_OF_27, { tb_current }), DOSE).shown;
      expect([shown(NAMED), shown(UNNAMED), shown(null)]).toEqual([true, false, false]);
      // A tick list: every tick must be among the ids (table 3b).
      const list = openModel(
        madeUp('short hide', [
          codedQuestion('q2', 'multiCheckbox'),
          numberQuestion('q1', { hide: { field: 'q2', value: [ANSWER_A] } }),
        ]),
      ).model;
      const byTicks = (q2: Value): boolean => q(work(list, WOMAN_OF_27, { q2 }), 'q1').shown;
      expect([byTicks([ANSWER_A]), byTicks([ANSWER_A, ANSWER_B]), byTicks(null)]).toEqual([
        true,
        false,
        false,
      ]);
    },
  );
  test(
    's5-18b-dose-not-planned: a dose typed, then the regimen changed to one not among the ids: the dose is not in the plan',
    marks('s5-18b-dose-not-planned'),
    () => {
      const model = regimen();
      const worked = holdAndWork(model, WOMAN_OF_27, [
        { name: 'dose', set: { ...ENC, tb_current: NAMED, [DOSE]: 3 } },
        { name: 'changed', set: { tb_current: UNNAMED } },
      ]);
      const [before, after] = worked;
      if (!before || !after) throw new Error('two steps');
      expect(plannedPaths(model, before.state, before.answers)).toContain(`o4-forms-${DOSE}`);
      expect(plannedPaths(model, after.state, after.answers)).toEqual(['o4-forms-tb_current']);
    },
  );
  const refers = { referenceQuestionId: 'q2', referenceQuestionAnswers: [ANSWER_A] };
  const pair = (q1: Json): FormModel =>
    openModel(madeUp('refers', [numberQuestion('q1', q1), codedQuestion('q2')])).model;
  test(
    's5-18c-conditional-required: required when the other answer is named; not when it is another, or empty',
    marks('s5-18c-conditional-required'),
    () => {
      const model = pair({
        required: { type: 'conditionalRequired', message: 'Made-up: needed', ...refers },
      });
      const at = (answers: Record<string, Value>): string[] =>
        refusalKinds(work(model, WOMAN_OF_27, answers), 'q1');
      expect(at({ q2: ANSWER_A })).toEqual(['required']);
      expect(at({ q2: ANSWER_A, q1: 60 })).toEqual([]);
      expect([at({ q2: ANSWER_B }), at({})]).toEqual([[], []]);
    },
  );
  test(
    's5-18c-conditional-answered: refused when answered while the other is empty or not named; not when it is named, nor when itself empty',
    marks('s5-18c-conditional-answered'),
    () => {
      const model = pair({
        validators: [{ type: 'conditionalAnswered', message: 'Made-up: not for these', ...refers }],
      });
      const at = (answers: Record<string, Value>): string[] =>
        messages(work(model, WOMAN_OF_27, answers), 'q1');
      expect(at({ q1: 60 })).toEqual(['Made-up: not for these']);
      expect(at({ q1: 60, q2: ANSWER_B })).toEqual(['Made-up: not for these']);
      expect(at({ q1: 60, q2: ANSWER_A })).toEqual([]);
      expect([at({}), at({ q2: ANSWER_B })]).toEqual([[], []]);
    },
  );
});

describe('scenario 20: a question disabled by a rule', () => {
  const steps = (resetValueOnDisable: unknown) => {
    const { model } = openModel(
      madeUp('disabled', [
        ...encounterQuestions,
        // Any text is a rule (part 2's table, from the old engine); "true" alone waits (P4).
        numberQuestion('q1', { disable: 'q2 > 100', resetValueOnDisable }),
        numberQuestion('q2'),
      ]),
    );
    const worked = holdAndWork(model, WOMAN_OF_27, [
      { name: 'answered', set: { ...ENC, q1: 60 } },
      { name: 'disabled', set: { q2: 150 } },
      { name: 'enabled again', set: { q2: 50 } },
    ]);
    return worked.map((w) => ({
      value: q(w.state, 'q1').value,
      shown: q(w.state, 'q1').shown,
      enterable: q(w.state, 'q1').enterable,
      planned: plannedPaths(model, w.state, w.answers).includes('o4-forms-q1'),
    }));
  };
  test(
    's5-20a-disabled-emptied: with resetValueOnDisable true, or absent (Q7): still shown, not to be typed in, emptied and not planned; enabled again, empty',
    marks('s5-20a-disabled-emptied'),
    () => {
      for (const reset of ['true', true, undefined])
        expect(steps(reset), String(reset)).toEqual([
          { value: 60, shown: true, enterable: true, planned: true },
          { value: null, shown: true, enterable: false, planned: false },
          { value: null, shown: true, enterable: true, planned: false },
        ]);
    },
  );
  test(
    's5-20b-disabled-kept: with false: not to be typed in, keeps its answer, not refused, and it is planned',
    marks('s5-20b-disabled-kept'),
    () => {
      for (const reset of ['false', false])
        expect(steps(reset), String(reset)).toEqual([
          { value: 60, shown: true, enterable: true, planned: true },
          { value: 60, shown: true, enterable: false, planned: true },
          { value: 60, shown: true, enterable: true, planned: true },
        ]);
    },
  );
});

test(
  's5-Q9-medication-frequency: treatment sheet v1.0 has medicationFrequency on two questions, and no rule, check or setting of the form names it: the correction of part 3c may go in',
  marks('s5-Q9-medication-frequency'),
  () => {
    const places: string[] = [];
    const walk = (value: unknown, key: string): void => {
      if (Array.isArray(value)) for (const inner of value) walk(inner, key);
      else if (value !== null && typeof value === 'object')
        for (const [k, inner] of Object.entries(value)) walk(inner, k);
      else if (String(value).includes('medicationFrequency')) places.push(key);
    };
    walk(JSON.parse(formText('poc treatment sheet v1.0.json')), '');
    expect(places).toEqual(['id', 'id']);
  },
);
