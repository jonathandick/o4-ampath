// Rows in rows on the Docker backend (docs/forms/nested-groups-finding.md, at the top of the
// repository, section 13, item 12 of "For a checks sitting to write first"). One made-up form, saved
// with two outer rows and rows in each, then each line of the edit's table. After every save the
// server is asked by the check's own requests what it lists, three deep: the data layer's reading is
// asked too, and the two must agree. Written from that section; neither the engine's code nor the
// data layer's was read. Every patient and every answer is made up, and removed.
import { describe, expect, test } from 'vitest';
import { obsById, obsOf, restOk } from '../../forms/support/backend.js';
import { marks, numberQuestion as num } from '../../forms/support/forms.js';
import type { HeldObservation, SaveDifference } from '../../forms/support/save.js';
import { engine, type Answers, type Held6, type Plan6 } from '../../forms/support/s6.js';
import { differences7, opened, seven } from '../../forms/support/s7.js';
import {
  planEdit7,
  planOf7,
  saveAndTake,
  sendEdit7,
  withSeven,
  type Visit7,
} from '../../forms/support/s7-backend.js';
import { T, inner, outer, treesOf, type Tree } from '../../forms/support/rows-in-rows.js';

const SAVED: Answers = {
  'direct#0': 20,
  'deep#0#0': 30,
  'other#0#0': 40,
  'deep#0#1': 31,
  'direct#1': 21,
  'deep#1#0': 30,
  'other#1#0': 41,
};
const form = (): Visit7['model'] =>
  opened(seven([outer([num('direct'), inner([num('deep'), num('other')])])])).model;

interface Wire {
  uuid: string;
  value: unknown;
  voided?: boolean;
  formFieldPath?: string | null;
  groupMembers?: Wire[] | null;
}
const OBS = 'uuid,value,voided,formFieldPath';
const THREE_DEEP = `custom:(obs:(${OBS},groupMembers:(${OBS},groupMembers:(${OBS}))))`;
/** What the server lists for an encounter, each group with what it holds, by path. */
async function onServer(encounter: string): Promise<{ trees: Tree[]; ids: Map<string, string> }> {
  const { obs } = await restOk<{ obs: Wire[] }>('GET', `/encounter/${encounter}?v=${THREE_DEEP}`);
  const ids = new Map<string, string>();
  const treeOf = (o: Wire): Tree => {
    const path = (o.formFieldPath ?? '(no path)').replace(/^o4-forms-/, '');
    expect(ids.has(path), `two observations are held at ${path}`).toBe(false);
    ids.set(path, o.uuid);
    const members = (o.groupMembers ?? []).filter((m) => m.voided !== true);
    return [path, members.length > 0 ? T(...members.map(treeOf)) : (o.value as number | null)];
  };
  return { trees: T(...obs.filter((o) => o.voided !== true).map(treeOf)), ids };
}
const idAt = (held: Held6, path: string): string =>
  held.observations.find((o: HeldObservation) => o.path === `o4-forms-${path}`)?.uuid ?? path;
/** What the engine finds otherwise than planned, but for the time: the fresh plan was made later. */
const differencesIn = (want: Plan6, held: Held6): SaveDifference[] =>
  differences7(want, held).filter((d) => d.field !== 'date');
/** The answers opened again, without the encounter's own three. */
const openedOf = (v: Visit7, held: Held6): Answers => engine.readAnswers(v.model, held);

describe('rows in rows, on the server', () => {
  test(
    'rows-in-rows-server-saved: two outer rows with rows in each: the server holds each inner row in its own outer row’s group; read back, every answer is at its own address, and nothing is to be sent',
    marks('rows-in-rows-server-saved'),
    () =>
      withSeven(form(), async (v) => {
        const plan = await planOf7(v, [SAVED]);
        const { uuid, held } = await saveAndTake(plan);
        expect((await onServer(uuid)).trees).toEqual(treesOf(plan.observations));
        expect(openedOf(v, held)).toEqual(SAVED);
        expect((await planEdit7(v, uuid, [{}])).result).toEqual({ nothingChanged: true });
      }),
  );
  test(
    'rows-in-rows-server-edited: each line of the edit’s table sent, one after another: what the server then holds is all that the answers say, each in its own row; what is taken away is struck out, and what is not touched keeps its identity',
    marks('rows-in-rows-server-edited'),
    () =>
      withSeven(form(), async (v) => {
        const { uuid } = await saveAndTake(await planOf7(v, [SAVED]));
        let answers = SAVED;
        const lines: { what: string; change: Answers; gone: string[] }[] = [
          { what: 'an inner answer changed', change: { 'deep#1#0': 35 }, gone: ['deep-1-0'] }, // prettier-ignore
          { what: 'an answer added to an inner row', change: { 'other#0#1': 42 }, gone: [] }, // prettier-ignore
          { what: 'an inner row added', change: { 'deep#1#1': 36 }, gone: [] },
          { what: 'an outer row added', change: { 'direct#2': 22, 'deep#2#0': 37, 'deep#2#1': 38 }, gone: [] }, // prettier-ignore
          { what: 'an answer cleared', change: { 'other#0#0': null }, gone: ['other-0-0'] }, // prettier-ignore
          { what: 'an inner row removed', change: { 'deep#0#1': null, 'other#0#1': null }, gone: ['inner-0-1', 'deep-0-1', 'other-0-1'] }, // prettier-ignore
          { what: 'an outer row removed', change: { 'direct#1': null, 'deep#1#0': null, 'other#1#0': null, 'deep#1#1': null }, gone: ['outer-1', 'direct-1', 'inner-1-0', 'deep-1-0', 'other-1-0', 'inner-1-1', 'deep-1-1'] }, // prettier-ignore
        ];
        for (const { what, change, gone } of lines) {
          answers = Object.fromEntries(
            Object.entries({ ...answers, ...change }).filter(([, value]) => value !== null),
          );
          const { before, after } = await sendEdit7(v, uuid, [change]);
          const want = await planOf7(v, [answers]);
          const { trees, ids } = await onServer(uuid);
          expect(trees, what).toEqual(treesOf(want.observations));
          expect(differencesIn(want, after), what).toEqual([]);
          expect(openedOf(v, after), what).toEqual(answers);
          const live = (await obsOf(v.patient)).map((o) => o.uuid).sort();
          expect(live, `${what}: what the server lists for the patient`).toEqual(
            [...ids.values()].sort(),
          );
          for (const path of gone)
            expect((await obsById(idAt(before, path))).voided, `${what}: ${path}`).toBe(true);
          const answered = before.observations.filter((o) => o.value !== null);
          for (const o of answered) {
            const path = (o.path ?? '').replace(/^o4-forms-/, '');
            if (!gone.includes(path)) expect(ids.get(path), `${what}: ${path} is kept`).toBe(o.uuid); // prettier-ignore
          }
        }
        expect((await planEdit7(v, uuid, [{}])).result).toEqual({ nothingChanged: true });
      }),
  );
});
