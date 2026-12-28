// A changed answer as it is sent: by its held identity with its new value, apart from the diagnoses and
// the test orders (docs/forms/nested-groups-finding.md, at the top of the repository, section 19, parts
// (1) to (3), check 23; docs/forms/three-requests-trial.md, on the branch three-requests-trial). Written
// from those pages before the requests were built. Each edit is planned by the engine, parted by it into
// requests and sent by the data layer to a made-up server that takes everything, and what is looked at is
// the requests. Everything is made up.
import path from 'node:path';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { changedIn, inRequests, isNew, isStruck, namedIn, neverBeside } from '../support/changed-answer.js'; // prettier-ignore
import { ANSWER_A, ANSWER_B, codedQuestion, marks, numberQuestion as num, repoRoot } from '../support/forms.js'; // prettier-ignore
import { INNER, OUTER } from '../support/refused-edit.js';
import { at, editOfSaved } from '../support/rows-in-rows.js';
import { CD4, DETECTED, ENC, HYPERTENSION, MALARIA, NOT_DETECTED, VIRAL_LOAD, fourJson, rawIn, type Answers, type Edit6, type Held6, type Json, type Plan6 } from '../support/s6.js'; // prettier-ignore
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
async function sent(change: Answers): Promise<{ held: Held6; bodies: Json[] }> {
  const { held, edit } = editOfSaved(model, SAVED, change);
  const bodies: Json[] = [];
  for (const each of inRequests(edit, held))
    bodies.push(...(await written(() => editEncounter(held.uuid, each, SERVER))));
  for (const body of bodies) neverBeside(body, held);
  return { held, bodies };
}
const holdsOnly = (body: Json | undefined): string[] => Object.keys(body ?? {}).sort();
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
const byIdentity = (list: Json[]): Json[] =>
  [...list].sort((a, b) => String(a['uuid']).localeCompare(String(b['uuid'])));

/**
 * The request changes what is held at these questions, each by its identity, to the value (and the own
 * date) a create would send there, and no other; nothing in it is struck out or new.
 */
async function changesInPlace(
  body: Json | undefined,
  held: Held6,
  change: Answers,
  ids: string[],
): Promise<void> {
  const created = await asCreated(change, ...ids);
  const meant = ids.map((id, n) => {
    const { value, obsDatetime } = created[n] ?? {};
    return { uuid: at(id), value, ...(obsDatetime === undefined ? {} : { obsDatetime }) };
  });
  const changed = changedIn(body, held).map(({ entry }) => entry);
  expect(byIdentity(changed)).toEqual(byIdentity(meant));
  const named = namedIn(body);
  const others = named.filter((n) => isNew(n) || isStruck(n)).map(({ entry }) => entry);
  expect(others, 'struck out or new').toEqual([]);
}
/** And names nothing else, but the groups that what is changed is in. */
function namesNothingElse(body: Json | undefined, held: Held6): void {
  const changed = changedIn(body, held).map(({ entry }) => entry);
  const rest = namedIn(body).filter(({ entry }) => !changed.includes(entry));
  for (const { entry } of rest) expect(holdsOnly(entry)).toEqual(['groupMembers', 'uuid']);
}
/** The request holds the diagnosis replaced and the test swapped, and nothing else at all. */
function holdsBesideAlone(body: Json | undefined): void {
  expect(holdsOnly(body)).toEqual(['diagnoses', 'orders']);
  expect(body?.['diagnoses']).toHaveLength(2);
  expect(body?.['orders']).toHaveLength(2);
}

describe('check 23: a changed answer is sent by its identity, apart from the diagnoses and the tests', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });
  test(
    'changed-23-alone: a number, a choice, a text and an answer with a date of its own changed, beside a diagnosis replaced and a test swapped: two requests; the first holds each changed answer by its held identity with the new value (and its own date), nothing struck out, nothing new, no answer that did not change, and no diagnosis or order; the second the diagnoses and the orders, and no observation. The faults: all goes in one request, which the server refuses; the diagnoses and tests go first; or the answers are struck out and added, and lose the range they were judged by',
    marks('changed-23-alone'),
    async () => {
      const change = { pulse: 90, choice: ANSWER_B, words: 'Other synthetic words', [RESULT]: NOT_DETECTED }; // prettier-ignore
      const { held, bodies } = await sent({ ...change, ...BESIDE });
      expect(bodies).toHaveLength(2);
      const [first, second] = bodies;
      expect(holdsOnly(first)).toEqual(['obs']);
      await changesInPlace(first, held, change, ['pulse', 'choice', 'words', RESULT]);
      namesNothingElse(first, held);
      expect(namedIn(first).every(({ within }) => within.length === 0)).toBe(true);
      holdsBesideAlone(second);
    },
  );
  const members = {
    'a member of a group': ['one', [at('outer')]],
    'a member of a group inside it': ['deep', [at('outer'), at('inner')]],
    'a member of the second row of a repeating group': ['tablets#1', [at('drugs-1')]],
  } as const;
  test(
    'changed-23-member: a number changed in a held group, in a group inside it, and in one row of a repeating group, each beside a diagnosis replaced and a test swapped: two requests; in the first the member is sent by its identity with its new value inside its own group, that group inside the one it is in, and the groups are neither struck out nor changed; the second holds no observation. Every member of a group changed, with nothing beside: one request. The faults: the member is sent outside its group, or in another row; the whole group is sent again; or it goes in one request with the diagnoses and tests',
    marks('changed-23-member'),
    async () => {
      for (const [what, [address, groups]] of Object.entries(members)) {
        const change = { [address]: 45 };
        const { held, bodies } = await sent({ ...change, ...BESIDE });
        expect(bodies, what).toHaveLength(2);
        const [first, second] = bodies;
        expect(holdsOnly(first), what).toEqual(['obs']);
        await changesInPlace(first, held, change, [address.replace('#', '-')]);
        namesNothingElse(first, held);
        const [changed] = changedIn(first, held);
        expect(changed?.within, what).toEqual(groups);
        holdsBesideAlone(second);
      }
      const every = { deep: 45, beside: 46 };
      const { held, bodies } = await sent(every);
      expect(bodies).toHaveLength(1);
      await changesInPlace(bodies[0], held, every, ['deep', 'beside']);
      namesNothingElse(bodies[0], held);
    },
  );
  test(
    'changed-23-date: the date changed with a number, a member of a group, a diagnosis and a test: three requests: the observations, in which the two changed answers alone have a new value, by their identities, and any other sent again has the value and the date it is held with; then the diagnoses and orders and no observation; then the date and nothing else. The faults: a changed answer goes beside a diagnosis, a test or the date; the date goes before the diagnoses and orders; or an answer that did not change is altered by being sent again',
    marks('changed-23-date'),
    async () => {
      const change = { pulse: 90, deep: 45 };
      const { held, bodies } = await sent({ ...change, ...BESIDE, encDate: NEW_DAY });
      expect(bodies).toHaveLength(3);
      const [first, second, third] = bodies;
      expect(holdsOnly(first)).toEqual(['obs']);
      await changesInPlace(first, held, change, ['pulse', 'deep']);
      holdsBesideAlone(second);
      expect(third).toEqual({ encounterDatetime: NEW_DAY });
    },
  );
  test(
    'changed-23-date-alone: the date changed and nothing else, on a form that holds an answer with a date of its own: one request, which holds the date and names no answer. The fault: because of that one date every answer is sent again with its value, by its identity or struck out and added, beside the date',
    marks('changed-23-date-alone'),
    async () => {
      expect((await sent({ encDate: NEW_DAY })).bodies).toEqual([{ encounterDatetime: NEW_DAY }]);
    },
  );
});
