// Row S10-Ra (the design note, section 22j, item 2): a question inside a group
// that the form's rule hides is hidden with its group, and is treated in every way as a question
// hidden by a rule of its own is treated today. So each made-up form here has both side by side: one
// question hidden by its own rule, and one inside what is hidden by the same rule. Written from the
// row's words; the engine's code was not read. Every person is made up.
import { describe, expect, test } from 'vitest';
import { marks, numberQuestion, read, type FormModel } from '../support/forms.js';
import {
  DAY,
  ENC,
  PLACE,
  PROVIDER,
  edited,
  held6,
  type Answers,
  type Work,
} from '../support/s6.js';
import type { PlannedObservation } from '../support/save.js';
import {
  FP_GROUP,
  TB_PROPHY_GROUP,
  edit7,
  fill7,
  groupOf,
  opened,
  plan7,
  planned7,
  seven,
  statesOf,
  type Json,
} from '../support/s7.js';
import { GROUP_HOLD, heldFile, heldFor } from '../support/holds.js';
import { eight, hiddenWhen } from '../support/s8.js';
import { oneOf } from '../support/s9.js';

const HIDE = hiddenWhen('isEmpty(show)');
const required = (id: string): Json => ({ ...numberQuestion(id), required: 'true' });
const group = (id: string, questions: Json[], rendering = 'group'): Json =>
  groupOf(id, `Group ${id}`, FP_GROUP, questions, rendering);
/** `own` is hidden by its own rule, and `inside` stands in what the same rule hides. */
const beside = (hidden: Json): Json =>
  seven([numberQuestion('show'), { ...required('own'), ...HIDE }, hidden]);
/**
 * What is sent is asked of a plain group alone: an answer in a group inside a plain group is in no plan
 * today, shown or hidden (e2e/forms/README.md, "Sprint 10's checks 1"), which is not this row's.
 */
const PLAIN = 'a group';
const GROUPS: Record<string, Json> = {
  [PLAIN]: beside({ ...group('g', [required('inside')]), ...HIDE }),
  'a group inside a hidden group': beside({
    ...group('outer', [groupOf('inner', 'Group inner', TB_PROPHY_GROUP, [required('inside')])]),
    ...HIDE,
  }),
};
/**
 * The model of one of the two: the plain group's form opens; the group in a group's is held for that
 * alone (docs/forms/nested-groups-finding.md, section 8), and is asked the same of the model it gives.
 */
const modelOf = (what: string, form: Json): FormModel =>
  what === PLAIN ? opened(form).model : heldFor(GROUP_HOLD, read(form), what).model;
const SHOWN: Answers = { ...ENC, show: 15 };
/** How the state speaks of a question, but for its name and what hides it. */
const treated = (w: Work, id: string): unknown => {
  const [x] = statesOf(w, id);
  return x && { shown: x.shown, value: x.value, refused: x.refused };
};
/** Every planned observation, a group's members to any depth. */
const within = (list: PlannedObservation[]): PlannedObservation[] =>
  list.flatMap((o) => [o, ...within(o.members ?? [])]);
const planOfAnswers = (w: Work): unknown[] =>
  within(planned7(w).observations)
    .filter((o) => ['own', 'inside', 'show'].includes(o.question))
    .map((o) => [o.question, o.value]);

describe('S10-Ra: a question inside a group that the form’s rule hides', () => {
  test(
    's10-Ra-not-required: in a hidden group, and in a group inside one, it is not shown, not required, and does not hold Save, as the question beside it that its own rule hides',
    marks('s10-Ra-not-required'),
    () => {
      for (const [what, form] of Object.entries(GROUPS)) {
        const w = fill7(modelOf(what, form), [ENC]);
        expect(treated(w, 'own'), what).toEqual({ shown: false, value: null, refused: [] });
        expect(treated(w, 'inside'), what).toEqual(treated(w, 'own'));
        const plan = plan7(w);
        expect(plan.planned ? [] : plan.stops, what).toEqual([]);
      }
    },
  );
  test(
    's10-Ra-again: when the rule shows the group, the question is shown and required, and Save is held for it until it is answered',
    marks('s10-Ra-again'),
    () => {
      for (const [what, form] of Object.entries(GROUPS)) {
        const model = modelOf(what, form);
        const w = fill7(model, [ENC, SHOWN]);
        for (const id of ['own', 'inside']) {
          const [x] = statesOf(w, id);
          expect([x?.shown, x?.refused.map((r) => r.kind)], what).toEqual([true, ['required']]);
        }
        const plan = plan7(w);
        const held = plan.planned ? [] : plan.stops.map((s) => s.question);
        expect(held.sort(), what).toEqual(['inside', 'own']);
        const whole = fill7(model, [SHOWN, { own: 20, inside: 30 }]);
        expect(plan7(whole).planned, what).toBe(true);
        if (what !== PLAIN) continue;
        expect(planOfAnswers(whole), what).toEqual([
          ['show', 15],
          ['own', 20],
          ['inside', 30],
        ]);
      }
    },
  );
  test(
    's10-Ra-answer: an answer it held goes the way of the one beside it when both are hidden: dropped, not sent, and still gone when both are shown again',
    marks('s10-Ra-answer'),
    () => {
      for (const [what, form] of Object.entries(GROUPS)) {
        const model = modelOf(what, form);
        const both = { own: 20, inside: 30 };
        const hidden = fill7(model, [SHOWN, both, { show: null }]);
        expect(Object.keys(hidden.answers).sort(), what).toEqual(Object.keys(ENC).sort());
        expect(planOfAnswers(hidden), what).toEqual([]);
        const again = fill7(model, [SHOWN, both, { show: null }, { show: 15 }]);
        expect(treated(again, 'own'), what).toMatchObject({ value: null });
        expect(treated(again, 'inside'), what).toMatchObject({ value: null });
      }
    },
  );
  test(
    's10-Ra-edit: a saved form opened to edit, and the group hidden: the answer inside is struck out as the one beside it is',
    marks('s10-Ra-edit'),
    () => {
      const { model } = opened(GROUPS[PLAIN] ?? {});
      const held = held6(planned7(fill7(model, [SHOWN, { own: 20, inside: 30 }])));
      const struck = JSON.stringify(edited(edit7(model, held, [{ show: null }])).void);
      const of = (value: number): string =>
        held.observations.find((o) => o.value === value)?.uuid ?? 'not held';
      for (const value of [20, 30]) expect(struck, String(value)).toContain(of(value));
    },
  );
  test(
    's10-Ra-section: the same in a section the rule hides, and in a group in it',
    marks('s10-Ra-section'),
    () => {
      const { model } = opened(
        eight([
          { label: 'Asks', questions: [numberQuestion('show')] },
          {
            label: 'Hidden',
            questions: [required('own'), group('g', [required('inside')])],
            ...HIDE,
          },
        ]),
      );
      const w = fill7(model, [ENC]);
      expect(treated(w, 'own')).toEqual({ shown: false, value: null, refused: [] });
      expect(treated(w, 'inside')).toEqual(treated(w, 'own'));
      expect(plan7(w).planned).toBe(true);
      const shown = plan7(fill7(model, [SHOWN]));
      const held = shown.planned ? [] : shown.stops.map((s) => s.question);
      expect(held.sort()).toEqual(['inside', 'own']);
    },
  );
  test(
    's10-Ra-rows: in a hidden group that repeats, with a row begun, it is not shown and does not hold Save',
    marks('s10-Ra-rows'),
    () => {
      const { model } = opened(
        beside({
          ...group('g', [required('inside'), numberQuestion('other')], 'repeating'),
          ...HIDE,
        }),
      );
      const w = fill7(model, [SHOWN, { own: 20, 'inside#0': 30, 'other#0': 40 }, { show: null }]);
      expect(statesOf(w, 'inside').filter((x) => x.shown)).toEqual([]);
      expect(planOfAnswers(w)).toEqual([]);
    },
  );
  test(
    's10-Ra-pnc: PNC initial v1.0, "TB Treatment plan:": with its group hidden, though its own rule would show it, it is not shown and not required; with the group shown it is both',
    marks('s10-Ra-pnc'),
    () => {
      const { model } = heldFile('poc pnc initial visit form v1.0.json', GROUP_HOLD);
      const POSITIVE = 'a896f3a6-1350-11df-a1f1-0026b9348838';
      // Known positive before this visit: the group's own rule asks only for the result of today.
      const start = { encDate: DAY, provider: PROVIDER, location: PLACE };
      const plan = (answers: Answers): unknown[] =>
        statesOf(fill7(model, [{ ...start, ...answers }]), 'tbTreatmentPlan').map((x) => [
          x.shown,
          x.refused.map((r) => r.kind),
        ]);
      expect(plan({ priorHivStatus: POSITIVE })).toEqual([[false, []]]);
      // The group is shown to a mother found positive now: the result is worked out from three tests.
      const file = 'poc pnc initial visit form v1.0.json';
      const pick = (id: string, label: string): string => {
        const { answers } = oneOf(file, id)['questionOptions'] as {
          answers: { concept: string; label: string }[];
        };
        return answers.find((a) => a.label.trim() === label)?.concept ?? `no ${label}`;
      };
      const tests = {
        priorHivStatus: pick('priorHivStatus', 'Unknown'),
        hivTestDone: pick('hivTestDone', 'Yes'),
        currHivStatus: pick('currHivStatus', 'Initial'),
        testResults: POSITIVE,
        kitNameB: pick('kitNameB', 'One step'),
        testResultsB: POSITIVE,
        kitNameC: pick('kitNameC', 'First Response'),
        testResultsC: POSITIVE,
      };
      expect(plan(tests)).toEqual([[true, ['required']]]);
    },
  );
});
