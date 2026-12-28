// A changed answer as it is sent: the held observation struck out and a new one added
// (docs/forms/nested-groups-finding.md, at the top of the repository, section 18, parts (1) and (4),
// check 23; docs/forms/changed-answer-trial.md). Written from those pages before the mend was built.
// Each edit is planned by the engine and sent by the data layer to a made-up server that takes
// everything, and what is looked at is the request. Everything is made up.
import path from 'node:path';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { inRequests, isNew, isStruck, namedIn, noneChangedInPlace } from '../support/changed-answer.js'; // prettier-ignore
import { ANSWER_A, ANSWER_B, codedQuestion, marks, numberQuestion as num, repoRoot } from '../support/forms.js'; // prettier-ignore
import { INNER, OUTER } from '../support/refused-edit.js';
import { at, editOfSaved } from '../support/rows-in-rows.js';
import { CD4, DETECTED, ENC, HYPERTENSION, MALARIA, NOT_DETECTED, VIRAL_LOAD, fourJson, rawIn, type Answers, type Edit6, type Json, type Plan6 } from '../support/s6.js'; // prettier-ignore
import { fill7, groupOf, opened, planned7, seven } from '../support/s7.js';
import { textQuestion } from '../support/s9.js';

interface Data {
  createEncounter(plan: Plan6, backend: { base: string }): Promise<{ ok: boolean }>;
  editEncounter(uuid: string, edit: Edit6, backend: { base: string }): Promise<{ ok: boolean }>;
}
const layer = path.join(repoRoot, 'packages/core/src/data/encounters.ts');
const { createEncounter, editEncounter } = (await import(layer)) as Data;
const SERVER = { base: 'http://made-up' };
const NEW_DAY = '2026-12-15';
const OWN_DAY = '2026-12-12';

/** The bodies of the requests that write, made while `send` ran, on a server that takes everything. */
async function written(send: () => Promise<{ ok: boolean }>): Promise<Json[]> {
  const bodies: Json[] = [];
  vi.stubGlobal('fetch', (_: string, init?: RequestInit) => {
    if (init?.method === 'POST') bodies.push(JSON.parse(init.body as string) as Json);
    const answer = { uuid: 'made-up', patient: { uuid: 'made-up patient' }, diagnoses: [] };
    return Promise.resolve(Response.json(answer));
  });
  expect(await send()).toMatchObject({ ok: true });
  return bodies;
}

// ---- One made-up form: answers of several kinds, a group with a group inside it, rows of a third,
// a diagnosis and the tests; and what was saved with it.

const lifted = (id: string): Json => ({ ...structuredClone(rawIn(fourJson, id)), required: 'false' }); // prettier-ignore
const DIAGNOSIS = 'finalDiagnosisId';
const RESULT = 'genexpertResult';
const { model } = opened(
  seven([
    num('pulse'),
    num('other'),
    codedQuestion('choice'),
    textQuestion('words'),
    lifted(RESULT),
    groupOf('outer', 'Outer', OUTER, [
      num('one'),
      num('two'),
      groupOf('inner', 'Inner', INNER, [num('deep'), num('beside')]),
    ]),
    groupOf('drugs', 'Drugs', INNER, [num('tablets'), num('days')], 'repeating'),
    lifted(DIAGNOSIS),
    lifted('order1'),
  ]),
);
const SAVED: Answers = {
  pulse: 80,
  other: 70,
  choice: ANSWER_A,
  words: 'Synthetic words',
  [RESULT]: DETECTED,
  [`date_${RESULT}`]: OWN_DAY,
  one: 11,
  two: 12,
  deep: 13,
  beside: 14,
  'tablets#0': 21,
  'days#0': 31,
  'tablets#1': 22,
  'days#1': 32,
  [DIAGNOSIS]: [MALARIA],
  order1: [CD4],
};
/** A diagnosis replaced and one test ordered in place of another. */
const BESIDE: Answers = { [DIAGNOSIS]: [HYPERTENSION], order1: [VIRAL_LOAD] };

/** The saved form opened, changed and sent: the requests that write, in their order. */
async function sent(change: Answers): Promise<Json[]> {
  const { held, edit } = editOfSaved(model, SAVED, change);
  const bodies: Json[] = [];
  for (const each of inRequests(edit, held))
    bodies.push(...(await written(() => editEncounter(held.uuid, each, SERVER))));
  return bodies;
}
/** What a create sends for the answers at these questions: concept, place in the form, value, date. */
async function asCreated(answers: Answers, ...questions: string[]): Promise<Json[]> {
  const plan = planned7(fill7(model, [{ ...ENC, ...SAVED, ...answers }]));
  const [body] = await written(() => createEncounter(plan, SERVER));
  const all = namedIn(body).map(({ entry }) => entry);
  return questions.map((id) => {
    const found = all.find((o) => o['formFieldPath'] === `o4-forms-${id}`);
    if (!found) throw new Error(`a create sends nothing for ${id}`);
    return found;
  });
}
const place = (o: Json): string => String(o['formFieldPath']);
const inOrder = (list: Json[]): Json[] =>
  [...list].sort((a, b) => place(a).localeCompare(place(b)));

/** The request strikes out what is held at these questions, adds the new, and names nothing else. */
async function changesOnly(body: Json | undefined, change: Answers, ids: string[]): Promise<void> {
  noneChangedInPlace(body);
  const named = namedIn(body);
  expect(inOrder(named.filter(isNew).map(({ entry }) => entry))).toEqual(
    inOrder(await asCreated(change, ...ids)),
  );
  const struck = named.filter(isStruck).map(({ entry }) => entry);
  expect(struck.map((o) => o['uuid']).sort()).toEqual(ids.map((id) => at(id)).sort());
  // What is left names a group to hold what is changed in it: neither struck out nor given a value.
  const rest = named.filter((n) => !isNew(n) && !isStruck(n)).map(({ entry }) => entry);
  for (const group of rest) expect(Object.keys(group).sort()).toEqual(['groupMembers', 'uuid']);
}

describe('check 23: a changed answer is sent as one struck out and one added', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });
  test(
    'changed-23-alone: a number, a choice, a text and an answer with a date of its own changed, beside a diagnosis replaced and a test swapped: one request, in which each held answer is struck out and a new one stands beside it as a create sends it (its concept, its place in the form, its own date), none carries an identity and a value, and the answers that did not change are not in it. The faults: the server is asked to change a held observation in place, which it refuses beside a diagnosis or a test; or the new one has lost its place in the form or its date',
    marks('changed-23-alone'),
    async () => {
      const change = { pulse: 90, choice: ANSWER_B, words: 'Other synthetic words', [RESULT]: NOT_DETECTED }; // prettier-ignore
      const [body, ...more] = await sent({ ...change, ...BESIDE });
      expect(more).toEqual([]);
      await changesOnly(body, change, ['pulse', 'choice', 'words', RESULT]);
      expect(namedIn(body).every(({ within }) => within.length === 0)).toBe(true);
      expect(body?.['diagnoses']).toHaveLength(2);
      expect(body?.['orders']).toHaveLength(2);
    },
  );
  const members = {
    'a member of a group': ['one', [at('outer')]],
    'a member of a group inside it': ['deep', [at('outer'), at('inner')]],
    'a member of the second row of a repeating group': ['tablets#1', [at('drugs-1')]],
  } as const;
  test(
    'changed-23-member: a number changed in a held group, in a group inside it, and in one row of a repeating group: the new one is sent inside its own group, that group inside the one it is in, and the groups are neither struck out nor changed; the struck one is sent once, inside its group or at the top, for the trial found that both hold. The faults: the new one is sent outside its group, or in another row; or the whole group is sent again',
    marks('changed-23-member'),
    async () => {
      for (const [what, [address, groups]] of Object.entries(members)) {
        const id = address.replace('#', '-');
        const change = { [address]: 45 };
        const [body, ...more] = await sent({ ...change, ...BESIDE });
        expect(more, what).toEqual([]);
        await changesOnly(body, change, [id]);
        const [made] = namedIn(body).filter(isNew);
        expect(made?.within, what).toEqual(groups);
        const [struck] = namedIn(body).filter(isStruck);
        expect([[], groups], what).toContainEqual(struck?.within);
      }
      // Every member of a group: one by one, and the group stays.
      const every = { deep: 45, beside: 46 };
      const [body] = await sent(every);
      await changesOnly(body, every, ['deep', 'beside']);
    },
  );
  test(
    'changed-23-date: the date changed with a number, a member of a group, a diagnosis and a test: two requests; the first holds the changed answers alone, struck out and added, and no date, and no answer that did not change; the second the date and nothing else. The faults: the answers that did not change are sent as changes, by an identity with a value or struck out and added; or a changed answer goes beside the date, which the trial saw refused where the form holds a group',
    marks('changed-23-date'),
    async () => {
      const change = { pulse: 90, deep: 45 };
      const [first, second, ...more] = await sent({ ...change, ...BESIDE, encDate: NEW_DAY });
      expect(more).toEqual([]);
      expect(Object.keys(first ?? {}).sort()).toEqual(['diagnoses', 'obs', 'orders']);
      await changesOnly(first, change, ['pulse', 'deep']);
      expect(second).toEqual({ encounterDatetime: NEW_DAY });
    },
  );
  test(
    'changed-23-date-alone: the date changed and nothing else, on a form that holds an answer with a date of its own: one request, which holds the date and names no answer. The fault: because of that one date every answer is sent again with its value, by its identity or struck out and added, beside the date',
    marks('changed-23-date-alone'),
    async () => {
      expect(await sent({ encDate: NEW_DAY })).toEqual([{ encounterDatetime: NEW_DAY }]);
    },
  );
});
