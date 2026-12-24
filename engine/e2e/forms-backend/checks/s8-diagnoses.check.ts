// Several diagnoses of one question, in the order entered, on the Docker backend
// (specs/o4-forms-s8-amendment.md, S8-Ga to Ge; the design note, section 22b, 1
// and 3): where a question holds more than one after the save, the data layer gives each new one a
// version 7 UUID in the order entered, which the server keeps; one that ends alone at its place is sent
// with no id, as before. Every one is at the question's own place. That a question that ends with one
// is sent with no id is held, for a form with one such question, by `s6-1-backend-saved` and, for an
// edit, by `s6-Di` (s6-diagnosis.check.ts); neither is repeated here. The checks read the server with
// their own requests; every patient is made up and removed.
import { describe, expect, test } from 'vitest';
import { marks } from '../../forms/support/forms.js';
import {
  ANAEMIA,
  HYPERTENSION,
  MALARIA,
  SEVERE_MALARIA,
  fourJson,
  rawIn,
  type Json,
} from '../../forms/support/s6.js';
import { create, diagnosesOf, restOk } from '../../forms/support/s6-backend.js';
import { groupOf } from '../../forms/support/s7.js';
import {
  openedOnServer,
  planEdit7,
  planOf7,
  saveAndTake,
  sendEdit7,
  withSeven,
  type Visit7,
} from '../../forms/support/s7-backend.js';
import {
  VERSION_7,
  eightOf,
  madeAt,
  num,
  timeOf,
  twinOf,
  twinPlace,
} from '../../forms/support/s8.js';
import { PROBLEM_CONCEPT } from '../../forms/support/s8-values.js';

const ciel = (n: number): string => `${String(n)}${'A'.repeat(36 - String(n).length)}`;
const PULSE_CIEL = ciel(5087);
/** A made-up number on a concept the backend has; pulse unless another is given. */
const asked = (id: string, concept = PULSE_CIEL, extra: Json = {}): Json =>
  num(id, { questionOptions: { rendering: 'number', concept }, ...extra });
const VITALS = ciel(1114);

const LIST = 'finalDiagnosisId';
const COUGH = PROBLEM_CONCEPT[1] ?? '';
const FOUR_OF_THEM = [HYPERTENSION, ANAEMIA, MALARIA, COUGH];
const diagnosing = (): Json => eightOf(asked('q0'), rawIn(fourJson, LIST));
const names = (held: { concept: string | null; uuid: string }[]): Map<string | null, string> =>
  new Map(held.map((d) => [d.concept, d.uuid]));
/**
 * The list in other orders, one a turn: the server's own order is not the one entered, but one list
 * may happen to agree with it.
 */
const inTurn = (turn: number, list = FOUR_OF_THEM): string[] => {
  const turned = list.map((_, i) => list[(i + turn) % list.length] ?? '');
  return turn % 2 === 0 ? turned : turned.reverse();
};
const TURNS = [0, 1, 2, 3, 4, 5];
/** The new diagnoses of a request, in the order sent: place, concept, and the id given, if any. */
interface SentNew {
  path: string;
  concept: string;
  uuid: string | undefined;
}
const newIn = (sent: { body?: unknown }): SentNew[] =>
  ((sent.body as { diagnoses?: Record<string, unknown>[] } | undefined)?.diagnoses ?? []).flatMap(
    (d) =>
      d['voided'] === true
        ? []
        : [
            {
              path: String(d['formFieldPath']),
              concept: (d['diagnosis'] as { coded: string }).coded,
              uuid: d['uuid'] as string | undefined,
            },
          ],
  );
/** Each has an id of version 7, and each id sorts after the one before it. */
const inOrderById = (sent: SentNew[]): void => {
  const ids = sent.map((d) => d.uuid ?? 'no id');
  for (const id of ids) expect(id).toMatch(VERSION_7);
  expect(new Set(ids).size).toBe(ids.length);
  expect([...ids].sort()).toEqual(ids);
};
/** The question's list as an edit opens it. */
const listOpened = async (v: Visit7, uuid: string): Promise<unknown> =>
  (await planEdit7(v, uuid, [])).opened[LIST];

describe('diagnoses in the order entered', () => {
  test(
    's8-Ga: four entered, saved, opened to edit: in the order entered, six times of six; the record has each at the question’s one place and rank, confirmed, under an id of version 7',
    marks('s8-Ga'),
    async () =>
      withSeven(await openedOnServer(diagnosing()), async (v) => {
        for (const turn of TURNS) {
          const entered = inTurn(turn);
          const { uuid, sent } = await saveAndTake(await planOf7(v, [{ [LIST]: entered }]));
          expect(newIn(sent).map((d) => d.concept)).toEqual(entered);
          inOrderById(newIn(sent));
          expect(await listOpened(v, uuid), `turn ${String(turn + 1)}`).toEqual(entered);
          const held = await diagnosesOf(uuid);
          expect(held.map((d) => [d.path, d.rank, d.certainty])).toEqual(
            entered.map(() => [`o4-forms-${LIST}`, 2, 'CONFIRMED']),
          );
          for (const d of held) expect(d.uuid).toMatch(VERSION_7);
        }
      }),
  );
  test(
    's8-Gb: the second removed and a fifth added: first, third, fourth, fifth; the three kept are not in the request and keep their identities; rank and certainty as before',
    marks('s8-Gb'),
    async () =>
      withSeven(await openedOnServer(diagnosing()), async (v) => {
        for (const turn of TURNS) {
          const entered = inTurn(turn);
          const [first = '', removed = '', third = '', fourth = ''] = entered;
          const { uuid } = await saveAndTake(await planOf7(v, [{ [LIST]: entered }]));
          const before = names(await diagnosesOf(uuid));
          const now = [first, third, fourth, SEVERE_MALARIA];
          const { sent } = await sendEdit7(v, uuid, [{ [LIST]: now }]);
          const body = JSON.stringify(sent.body);
          for (const kept of now.slice(0, 3))
            expect(body).not.toContain(before.get(kept) ?? 'none');
          expect(body).toContain(before.get(removed) ?? 'none held');
          const held = await diagnosesOf(uuid);
          const after = names(held);
          expect(after.size).toBe(4);
          for (const kept of now.slice(0, 3)) expect(after.get(kept)).toBe(before.get(kept));
          expect(held.map((d) => [d.rank, d.certainty])).toEqual(now.map(() => [2, 'CONFIRMED']));
          expect(await listOpened(v, uuid), `turn ${String(turn + 1)}`).toEqual(now);
          // And once more: the first and the last removed, one added.
          const again = [third, fourth, removed];
          await sendEdit7(v, uuid, [{ [LIST]: again }]);
          expect(await listOpened(v, uuid), `turn ${String(turn + 1)}, again`).toEqual(again);
        }
      }),
  );
  test(
    's8-Gb-one: two entered and the first removed: the request strikes it out and sends nothing else; the one left keeps its identity; one more added is last; both removed and one entered: sent with no id',
    marks('s8-Gb-one'),
    async () =>
      withSeven(await openedOnServer(diagnosing()), async (v) => {
        for (const turn of TURNS) {
          const [first = '', second = '', third = '', fourth = ''] = inTurn(turn);
          const { uuid } = await saveAndTake(await planOf7(v, [{ [LIST]: [first, second] }]));
          const before = names(await diagnosesOf(uuid));
          const less = await sendEdit7(v, uuid, [{ [LIST]: [second] }]);
          expect((less.sent.body as { diagnoses: unknown }).diagnoses).toEqual([
            { uuid: before.get(first), voided: true },
          ]);
          expect(names(await diagnosesOf(uuid))).toEqual(new Map([[second, before.get(second)]]));
          expect((await planEdit7(v, uuid, [])).result).toEqual({ nothingChanged: true });
          const more = await sendEdit7(v, uuid, [{ [LIST]: [second, third] }]);
          expect(newIn(more.sent).map((d) => d.concept)).toEqual([third]);
          inOrderById(newIn(more.sent));
          expect(await listOpened(v, uuid), `turn ${String(turn + 1)}`).toEqual([second, third]);
          const other = await sendEdit7(v, uuid, [{ [LIST]: [fourth] }]);
          expect(newIn(other.sent)).toEqual([
            { path: `o4-forms-${LIST}`, concept: fourth, uuid: undefined },
          ]);
          expect(await listOpened(v, uuid)).toEqual([fourth]);
        }
      }),
  );
  test(
    's8-Gb-ahead: the ones held were made by a computer whose clock is a minute ahead: one added now is still last, its time later than theirs',
    marks('s8-Gb-ahead'),
    async () =>
      withSeven(await openedOnServer(diagnosing()), async (v) => {
        const entered = FOUR_OF_THEM.slice(0, 3);
        const { sent } = await create(await planOf7(v, [{ [LIST]: entered }]));
        const body = structuredClone(sent.body) as { diagnoses: Json[] };
        const ahead = Date.now() + 60_000;
        body.diagnoses.forEach((d, i) => (d['uuid'] = madeAt(ahead + i)));
        const { uuid } = await restOk<{ uuid: string }>('POST', '/encounter', body);
        const now = [...entered, COUGH];
        const edit = await sendEdit7(v, uuid, [{ [LIST]: now }]);
        const [added] = newIn(edit.sent);
        expect(timeOf(added?.uuid ?? '')).toBeGreaterThan(ahead + 2);
        expect(await listOpened(v, uuid)).toEqual(now);
      }),
  );
  test(
    's8-Gd: diagnoses saved before, under the server’s own ids: each shown once, in the server’s order; none struck out or sent again; a new one last, now and at the next opening',
    marks('s8-Gd'),
    async () =>
      withSeven(await openedOnServer(diagnosing()), async (v) => {
        for (const turn of TURNS) {
          const [last = '', ...entered] = inTurn(turn);
          // As a form saved before the sprint: the same request, with no id for any of them.
          const { sent } = await create(await planOf7(v, [{ [LIST]: entered }]));
          const body = structuredClone(sent.body) as { diagnoses: Json[] };
          for (const d of body.diagnoses) delete d['uuid'];
          const { uuid } = await restOk<{ uuid: string }>('POST', '/encounter', body);
          const before = await diagnosesOf(uuid);
          const server = before.map((d) => d.concept);
          expect(await listOpened(v, uuid)).toEqual(server);
          expect((await planEdit7(v, uuid, [])).result).toEqual({ nothingChanged: true });
          const other = await sendEdit7(v, uuid, [{ q0: 80 }]);
          expect(other.sent.body).not.toHaveProperty('diagnoses');
          const now = [...server, last] as string[];
          const edit = await sendEdit7(v, uuid, [{ [LIST]: now }]);
          for (const d of before) expect(JSON.stringify(edit.sent.body)).not.toContain(d.uuid);
          expect(await listOpened(v, uuid)).toEqual(now);
          const after = names(await diagnosesOf(uuid));
          for (const d of before) expect(after.get(d.concept)).toBe(d.uuid);
        }
      }),
  );
  test(
    's8-Gd-second-saved: one saved alone, with no id, and a second added later, then a third: the first keeps the server’s own id and is not sent again; the later ones have ids of version 7; read back in the order entered, six times of six',
    marks('s8-Gd-second-saved'),
    async () =>
      withSeven(await openedOnServer(diagnosing()), async (v) => {
        for (const turn of TURNS) {
          const [first = '', second = '', third = ''] = inTurn(turn);
          const { uuid } = await saveAndTake(await planOf7(v, [{ [LIST]: [first] }]));
          const own = names(await diagnosesOf(uuid)).get(first) ?? 'none held';
          expect(own).not.toMatch(VERSION_7);
          for (const now of [
            [first, second],
            [first, second, third],
          ]) {
            const { sent } = await sendEdit7(v, uuid, [{ [LIST]: now }]);
            expect(newIn(sent).map((d) => d.concept)).toEqual(now.slice(-1));
            inOrderById(newIn(sent));
            expect(JSON.stringify(sent.body)).not.toContain(own);
            expect(await listOpened(v, uuid), `turn ${String(turn + 1)}`).toEqual(now);
          }
          const ids = names(await diagnosesOf(uuid));
          expect(ids.get(first)).toBe(own);
          expect(String(ids.get(second)) < String(ids.get(third))).toBe(true);
        }
      }),
  );
  test(
    's8-Ga-by-place: more than one is counted at each place, not in the encounter: a twin that ends with one, and a row that ends with one, are sent with no id, beside a twin and a row with two, whose ids are of version 7, in order',
    marks('s8-Ga-by-place'),
    async () => {
      const diagnosis = rawIn(fourJson, LIST) as Json;
      const twins = {
        [LIST]: [HYPERTENSION],
        [twinOf(LIST)]: [MALARIA, HYPERTENSION],
      };
      await withSeven(await openedOnServer(eightOf(diagnosis, diagnosis)), async (v) => {
        const { sent } = await saveAndTake(await planOf7(v, [twins]));
        const [one, ...two] = newIn(sent);
        expect(one).toEqual({ path: `o4-forms-${LIST}`, concept: HYPERTENSION, uuid: undefined });
        expect(two.map((d) => [d.path, d.concept])).toEqual([
          [twinPlace(LIST), MALARIA],
          [twinPlace(LIST), HYPERTENSION],
        ]);
        inOrderById(two);
      });
      const inside = { ...diagnosis, id: 'inRow' };
      const form = eightOf(groupOf('g1', 'Group g1', VITALS, [asked('q0'), inside], 'repeating'));
      await withSeven(await openedOnServer(form), async (v) => {
        const rows = {
          'q0#0': 61,
          'inRow#0': [ANAEMIA],
          'q0#1': 62,
          'inRow#1': [MALARIA, ANAEMIA],
        };
        const { uuid, sent } = await saveAndTake(await planOf7(v, [rows]));
        const [one, ...two] = newIn(sent);
        expect(one).toEqual({ path: 'o4-forms-inRow-0', concept: ANAEMIA, uuid: undefined });
        expect(two.map((d) => [d.path, d.concept])).toEqual([
          ['o4-forms-inRow-1', MALARIA],
          ['o4-forms-inRow-1', ANAEMIA],
        ]);
        inOrderById(two);
        // The row with one gains a second: that one alone is sent, with an id.
        const more = await sendEdit7(v, uuid, [{ 'inRow#0': [ANAEMIA, COUGH] }]);
        expect(newIn(more.sent).map((d) => [d.path, d.concept])).toEqual([
          ['o4-forms-inRow-0', COUGH],
        ]);
        inOrderById(newIn(more.sent));
        expect((await planEdit7(v, uuid, [])).opened).toMatchObject({
          ...rows,
          'inRow#0': [ANAEMIA, COUGH],
        });
      });
    },
  );
  test(
    's8-Ga-twins-saved: two diagnosis questions side by side with one id: all of the second one’s are held at `:2`, and each reads its own back in its own order',
    marks('s8-Ga-twins-saved'),
    async () => {
      const diagnosis = rawIn(fourJson, LIST);
      const answers = {
        [LIST]: [HYPERTENSION, ANAEMIA, MALARIA],
        [twinOf(LIST)]: [MALARIA, COUGH, HYPERTENSION],
      };
      await withSeven(await openedOnServer(eightOf(diagnosis, diagnosis)), async (v) => {
        const { uuid } = await saveAndTake(await planOf7(v, [answers]));
        const [first, second] = [`o4-forms-${LIST}`, twinPlace(LIST)];
        expect((await diagnosesOf(uuid)).map((d) => d.path).sort()).toEqual(
          [first, first, first, second, second, second].sort(),
        );
        const again = await planEdit7(v, uuid, []);
        expect(again.opened).toMatchObject(answers);
        expect(again.result).toEqual({ nothingChanged: true });
      });
    },
  );
  test(
    's8-Ge-saved: a diagnosis question in a group that repeats: each row reads its own back in its own order',
    marks('s8-Ge-saved'),
    async () => {
      const inside = { ...(rawIn(fourJson, LIST) as Json), id: 'inRow' };
      const form = eightOf(groupOf('g1', 'Group g1', VITALS, [asked('q0'), inside], 'repeating'));
      await withSeven(await openedOnServer(form), async (v) => {
        for (const turn of TURNS) {
          const answers = {
            'q0#0': 61,
            'inRow#0': inTurn(turn, [HYPERTENSION, ANAEMIA]),
            'q0#1': 62,
            'inRow#1': inTurn(turn, [COUGH, MALARIA, ANAEMIA]),
          };
          const { uuid } = await saveAndTake(await planOf7(v, [answers]));
          const again = await planEdit7(v, uuid, []);
          expect(again.opened).toMatchObject(answers);
          expect(again.result).toEqual({ nothingChanged: true });
        }
      });
    },
  );
});
