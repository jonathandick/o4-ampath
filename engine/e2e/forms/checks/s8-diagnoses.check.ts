// Several diagnoses of one question, in the order entered, at the core (specs/o4-forms-s8-amendment.md,
// S8-Ga to Ge; the design note, section 22b, 1 and 3): every one is at the
// question's own place, and the order is carried by the id the data layer gives each, a version 7 UUID,
// where the question holds more than one; one alone has no id of O4's, so the server's own.
// Read back, those whose id is of another kind come first, in the order given, then those of version 7
// by id. The same rows against the Docker backend are in e2e/forms-backend/checks/s8-diagnoses.check.ts.
// Everyone is made up.
import { describe, expect, test } from 'vitest';
import { marks } from '../support/forms.js';
import {
  ANAEMIA,
  ENC,
  HYPERTENSION,
  MALARIA,
  SEVERE_MALARIA,
  edited,
  engine,
  fourJson,
  heldDiagnosis,
  openForm,
  rawIn,
  type Held6,
  type Plan6,
} from '../support/s6.js';
import {
  edit7,
  fill7,
  held6,
  openedAgain,
  planned7,
  type Answers,
  type Json,
} from '../support/s7.js';
import { allLifted, bare, eightOf, madeAt, num, twinOf, twinPlace } from '../support/s8.js';
import { PROBLEM_CONCEPT } from '../support/s8-values.js';

const LIST = 'finalDiagnosisId';
const AT = `o4-forms-${LIST}`;
const COUGH = PROBLEM_CONCEPT[1] ?? '';
const FOUR_OF_THEM = [HYPERTENSION, ANAEMIA, MALARIA, COUGH];
const diagnosing = (): ReturnType<typeof openForm> =>
  openForm('EIGHT, a list of diagnoses', eightOf(num('q0'), rawIn(fourJson, LIST)));
const NOW_MS = Date.parse('2026-12-22T09:30:00Z');
/** What the server holds for a plan whose diagnoses the data layer gave ids of version 7, in turn. */
const heldInTurn = (plan: Plan6): Held6 => {
  const held = held6(plan);
  held.diagnoses?.forEach((d, i) => (d.uuid = madeAt(NOW_MS + i)));
  return held;
};
/** What the server holds after an edit's diagnoses: the struck out gone, the added there, made later. */
const afterEdit = (held: Held6, edit: ReturnType<typeof edited>): Held6 => {
  const gone = new Set(edit.diagnoses?.void.map((d) => d.uuid));
  return {
    ...held,
    diagnoses: [
      ...(edit.diagnoses?.add ?? []).map((d, i) => ({
        ...heldDiagnosis(d),
        uuid: madeAt(NOW_MS + 60_000 + i),
      })),
      ...(held.diagnoses ?? []).filter((d) => !gone.has(d.uuid)),
    ],
  };
};
const listIn = (held: Held6, address = LIST): unknown =>
  engine.readAnswers(diagnosing(), held)[address];
/** Every order of the numbers 0 to n - 1. */
const orders = (n: number): number[][] =>
  n === 0
    ? [[]]
    : orders(n - 1).flatMap((o) =>
        Array.from({ length: n }, (_, i) => [...o.slice(0, i), n - 1, ...o.slice(i)]),
      );
const diagnosesPlan = (chosen: string[]): Plan6 =>
  planned7(fill7(diagnosing(), [{ ...ENC, [LIST]: chosen }]));

/** The held diagnoses in another order of the server's answer. */
const answeredAs = (held: Held6, order: number[]): Held6 => ({
  ...held,
  diagnoses: order.flatMap((i) => held.diagnoses?.[i] ?? []),
});

describe('diagnoses in the order entered', () => {
  test(
    's8-Ga-core: four in one question, their ids of version 7: read by id, in the order entered, in every order a server could answer in; all four at the question’s one place, and no id in the plan',
    marks('s8-Ga-core'),
    () => {
      const plan = diagnosesPlan(FOUR_OF_THEM);
      expect(plan.diagnoses).toEqual(
        FOUR_OF_THEM.map((concept) => ({
          question: LIST,
          path: AT,
          concept,
          rank: 2,
          certainty: 'CONFIRMED',
        })),
      );
      const held = heldInTurn(plan);
      const all = orders(4);
      expect(all).toHaveLength(24);
      for (const order of all) {
        const answered = answeredAs(held, order);
        expect(listIn(answered), order.join()).toEqual(FOUR_OF_THEM);
        expect(engine.compareSaved(plan, answered), order.join()).toEqual({ same: true });
        expect(edit7(diagnosing(), answered, []).result, order.join()).toEqual({
          nothingChanged: true,
        });
      }
    },
  );
  test(
    's8-Ga-none: a list with no id of version 7 is read back exactly as given, whatever its ids',
    marks('s8-Ga-none'),
    () => {
      const held = held6(diagnosesPlan(FOUR_OF_THEM));
      // Version 4, as the server makes them; one with a 7 elsewhere; CIEL's own form; version 1.
      const ids = [
        'f1b2c3d4-0000-4000-8000-000000000007',
        '77777777-7777-4777-8777-777777777777',
        `5087${'A'.repeat(32)}`,
        '0a8e0ac4-1350-11df-a1f1-0026b9348838',
      ];
      held.diagnoses?.forEach((d, i) => (d.uuid = ids[i] ?? ''));
      for (const order of orders(4))
        expect(listIn(answeredAs(held, order)), order.join()).toEqual(
          order.map((i) => FOUR_OF_THEM[i]),
        );
    },
  );
  test(
    's8-Gb-core: one removed and a fifth added: the fifth is last at the next opening; the three kept are not in the edit',
    marks('s8-Gb-core'),
    () => {
      for (const removed of [0, 1, 2, 3]) {
        const held = heldInTurn(diagnosesPlan(FOUR_OF_THEM));
        const now = [...FOUR_OF_THEM.filter((_, i) => i !== removed), SEVERE_MALARIA];
        const edit = edited(edit7(diagnosing(), held, [{ [LIST]: now }]));
        expect(edit.diagnoses?.void.map((d) => d.uuid)).toEqual([held.diagnoses?.[removed]?.uuid]);
        expect(edit.diagnoses?.add.map((d) => [d.path, d.concept])).toEqual([[AT, SEVERE_MALARIA]]);
        const after = afterEdit(held, edit);
        for (const order of orders(4))
          expect(listIn(answeredAs(after, order)), `${String(removed)} removed`).toEqual(now);
        expect(edit7(diagnosing(), after, []).result).toEqual({ nothingChanged: true });
      }
    },
  );
  test(
    's8-Gd-core: those saved before, whose ids are not of version 7, come first in the order given, and the new ones after them by id; an edit elsewhere sends nothing for them',
    marks('s8-Gd-core'),
    () => {
      const old = held6(diagnosesPlan([MALARIA, HYPERTENSION, ANAEMIA]));
      const given = [MALARIA, HYPERTENSION, ANAEMIA];
      expect(listIn(old)).toEqual(given);
      expect(edit7(diagnosing(), old, []).result).toEqual({ nothingChanged: true });
      expect(edited(edit7(diagnosing(), old, [{ q0: 50 }])).diagnoses ?? null).toBeNull();
      const now = [...given, COUGH, SEVERE_MALARIA];
      const edit = edited(edit7(diagnosing(), old, [{ [LIST]: now }]));
      expect(edit.diagnoses?.void).toEqual([]);
      expect(edit.diagnoses?.add.map((d) => d.concept)).toEqual([COUGH, SEVERE_MALARIA]);
      const after = afterEdit(old, edit);
      const concepts = (after.diagnoses ?? []).map((d) => d.concept);
      const olds = given.map((concept) => concepts.indexOf(concept));
      for (const order of orders(5)) {
        // The three old ones as the server gave them this time, then the two new ones by id.
        const oldNow = order.filter((i) => olds.includes(i)).map((i) => concepts[i]);
        expect(listIn(answeredAs(after, order)), order.join()).toEqual([
          ...oldNow,
          COUGH,
          SEVERE_MALARIA,
        ]);
      }
      expect(edit7(diagnosing(), after, []).result).toEqual({ nothingChanged: true });
    },
  );
  test(
    's8-Gd-second: one saved alone, under an id of the server’s own, and a second added later under one of version 7: the first is first, whatever its id and whatever the order given; the second alone is in the edit, with no id; the first removed, the second is left and is not sent again',
    marks('s8-Gd-second'),
    () => {
      // The server's own ids: ones that sort before and after any of version 7, and CIEL's form.
      for (const own of [
        '00000000-0000-4000-8000-000000000001',
        'ffffffff-ffff-4fff-bfff-ffffffffffff',
        `5087${'A'.repeat(32)}`,
      ]) {
        const alone = held6(diagnosesPlan([MALARIA]));
        alone.diagnoses?.forEach((d) => (d.uuid = own));
        expect(listIn(alone)).toEqual([MALARIA]);
        const edit = edited(edit7(diagnosing(), alone, [{ [LIST]: [MALARIA, ANAEMIA] }]));
        expect(edit.diagnoses).toEqual({
          void: [],
          add: [{ question: LIST, path: AT, concept: ANAEMIA, rank: 2, certainty: 'CONFIRMED' }],
        });
        const both = afterEdit(alone, edit);
        for (const order of orders(2)) {
          const answered = answeredAs(both, order);
          expect(listIn(answered), `${own}, ${order.join()}`).toEqual([MALARIA, ANAEMIA]);
          expect(edit7(diagnosing(), answered, []).result).toEqual({ nothingChanged: true });
        }
        const less = edited(edit7(diagnosing(), both, [{ [LIST]: [ANAEMIA] }]));
        expect(less.diagnoses?.void.map((d) => d.uuid)).toEqual([own]);
        expect(less.diagnoses?.add).toEqual([]);
        const left = afterEdit(both, less);
        expect(listIn(left)).toEqual([ANAEMIA]);
        expect(edit7(diagnosing(), left, []).result).toEqual({ nothingChanged: true });
      }
    },
  );
  test(
    's8-Ga-twins: two diagnosis questions side by side with one id: all of the second one’s are at `:2`; each reads its own back, by id',
    marks('s8-Ga-twins'),
    () => {
      const twin = rawIn(fourJson, LIST);
      const model = openForm('EIGHT, two lists with one id', eightOf(twin, twin));
      const lists = {
        [LIST]: [HYPERTENSION, ANAEMIA, MALARIA],
        [twinOf(LIST)]: [MALARIA, COUGH, HYPERTENSION],
      };
      const plan = planned7(fill7(model, [{ ...ENC, ...lists }]));
      expect(plan.diagnoses?.map((d) => [d.path, d.concept])).toEqual([
        [AT, HYPERTENSION],
        [AT, ANAEMIA],
        [AT, MALARIA],
        [twinPlace(LIST), MALARIA],
        [twinPlace(LIST), COUGH],
        [twinPlace(LIST), HYPERTENSION],
      ]);
      const held = heldInTurn(plan);
      held.diagnoses?.reverse();
      expect(openedAgain(model, held)).toMatchObject(lists);
      const edit = edited(edit7(model, held, [{ [twinOf(LIST)]: [COUGH, HYPERTENSION] }]));
      expect(edit.diagnoses?.void.map((d) => [d.path, d.concept])).toEqual([
        [twinPlace(LIST), MALARIA],
      ]);
      expect(edit.diagnoses?.add).toEqual([]);
    },
  );
  test(
    's8-Ge: a diagnosis question in a group that repeats: the order is within each row, and rows are not mixed',
    marks('s8-Ge'),
    () => {
      const [group] = allLifted('poc orthopedic clnic form v1.0.json', 'rangeAssessment');
      const many: Json = { ...rawIn(fourJson, LIST), id: 'inRow' };
      const model = openForm(
        'EIGHT, diagnoses in rows',
        eightOf({ ...bare(group ?? {}), questions: [num('q0'), many] }),
      );
      const rows: Answers = {
        ...ENC,
        'q0#0': 51,
        'inRow#0': [HYPERTENSION, ANAEMIA],
        'q0#1': 52,
        'inRow#1': [ANAEMIA, MALARIA, COUGH],
      };
      const plan = planned7(fill7(model, [rows]));
      expect(plan.diagnoses?.map((d) => [d.path, d.concept])).toEqual([
        ['o4-forms-inRow-0', HYPERTENSION],
        ['o4-forms-inRow-0', ANAEMIA],
        ['o4-forms-inRow-1', ANAEMIA],
        ['o4-forms-inRow-1', MALARIA],
        ['o4-forms-inRow-1', COUGH],
      ]);
      const held = heldInTurn(plan);
      held.diagnoses?.reverse();
      expect(openedAgain(model, held)).toEqual(rows);
      const edit = edited(edit7(model, held, [{ 'inRow#0': [ANAEMIA] }]));
      expect(edit.diagnoses?.void.map((d) => [d.path, d.concept])).toEqual([
        ['o4-forms-inRow-0', HYPERTENSION],
      ]);
      expect(edit.diagnoses?.add).toEqual([]);
    },
  );
});
