// What sprint 9's form checks on the Docker backend need (specs/o4-forms-s9-amendment.md, parts 1
// and 5; the design note, section 22e, items 4 and 5): test data that a check
// makes in its set-up and removes after, and an encounter saved, read and edited with the server's
// own ids handed. Written from those; the data layer's code was not read. Every patient, note and
// concept is made up, or an existing concept of AMPATH's dictionary under its own id.
import './requests.js';
import { encountersOf, listed, nowForBackend, rest, restOk, type RawEncounter } from './backend.js';
import { BACKEND, create, data6, fixtures6, okOf, readBack, recorded } from './s6-backend.js';
import type { DataResult } from './backend.js';
import type { Sent } from './requests.js';
import type { EditResult6, Held6, Plan6 } from './s6.js';
import type { Visit7 } from './s7-backend.js';
import type { Answers } from './s7.js';
import { ADDENDUM, byIds, editByIds, type ConceptIds, type Entry, type NoteGiven } from './s9.js';

// ---- Test data, made and removed.

export interface Wanted {
  concepts?: {
    uuid: string;
    name: string;
    datatype: 'Text' | 'Time' | 'Coded' | 'N/A';
    answers?: string[];
  }[];
  encounterTypes?: { uuid: string; name: string }[];
}
/** Lists an encounter's answers, and remembers them and it, to be removed when the check ends. */
export type Keep = (encounter: string) => Promise<RawEncounter>;

const idsByName = async (route: string): Promise<Map<string, string>> => {
  const { results } = await restOk<{ results: { uuid: string; display: string }[] }>(
    'GET',
    `${route}?v=custom:(uuid,display)&limit=100`,
  );
  return new Map(results.map((r) => [r.display, r.uuid]));
};
const isThere = async (route: string): Promise<boolean> =>
  (await rest('GET', route)).status === 200;

/**
 * Runs `fn` with the concepts and the kinds of encounter asked for on the server. What was not there
 * is made, and removed after for good, with every answer and encounter that was kept: the server
 * removes no concept and no kind that a record still names, a struck-out one among them.
 */
export async function withTestData<T>(wanted: Wanted, fn: (keep: Keep) => Promise<T>): Promise<T> {
  const made: string[] = [];
  const answers: string[] = [];
  const encounters: string[] = [];
  const keep: Keep = async (encounter) => {
    const e = await listed(encounter);
    if (!encounters.includes(encounter)) encounters.push(encounter);
    for (const o of e.obs) if (!answers.includes(o.uuid)) answers.push(o.uuid);
    return e;
  };
  const remove = async (): Promise<string[]> => {
    // The last made goes first: a member before its group, a changed answer before the one it changed.
    for (const uuid of answers.reverse()) await rest('DELETE', `/obs/${uuid}?purge=true`);
    for (const uuid of encounters) await rest('DELETE', `/encounter/${uuid}?purge=true`);
    const left: string[] = [];
    for (const route of made.reverse()) {
      await rest('DELETE', `${route}?purge=true`);
      if (await isThere(route)) left.push(route);
    }
    return left;
  };
  let value: T;
  try {
    const [datatypes, classes] = await Promise.all([
      idsByName('/conceptdatatype'),
      idsByName('/conceptclass'),
    ]);
    for (const { uuid, name } of wanted.encounterTypes ?? []) {
      const route = `/encountertype/${uuid}`;
      if (await isThere(route)) continue;
      await restOk('POST', '/encountertype', {
        uuid,
        name,
        description: 'Synthetic test data of the forms checks',
      });
      made.push(route);
    }
    for (const { uuid, name, datatype, answers: given } of wanted.concepts ?? []) {
      const route = `/concept/${uuid}`;
      if (await isThere(route)) continue;
      await restOk('POST', '/concept', {
        uuid,
        names: [{ name, locale: 'en', conceptNameType: 'FULLY_SPECIFIED' }],
        datatype: datatypes.get(datatype),
        conceptClass: classes.get('Misc'),
        ...(given ? { answers: given } : {}),
      });
      made.push(route);
    }
    value = await fn(keep);
  } catch (failure) {
    // The check's own failure is what is told; what could not be removed after it is reset with the
    // backend.
    await remove();
    throw failure;
  }
  const left = await remove();
  if (left.length > 0) throw new Error(`test data left on the server: ${left.join(', ')}`);
  return value;
}

// ---- The server's own ids for what a form names.

/** The server's dictionary for these ids, each asked for as it is written (section 22e, item 4). */
export async function serversDictionary(ids: string[]): Promise<Record<string, Entry>> {
  const layer = data6 as unknown as {
    formDictionary(
      ids: string[],
      b: unknown,
    ): Promise<DataResult<{ concepts: Record<string, Entry> }>>;
  };
  return okOf(await layer.formDictionary(ids, BACKEND)).concepts;
}
/** `FetchedConcept.uuid`, for each id as written. */
export function conceptIdsOf(concepts: Record<string, Entry>): ConceptIds {
  return Object.fromEntries(
    Object.entries(concepts).map(([id, { uuid }]) => {
      if (typeof uuid !== 'string')
        throw new Error(`the dictionary gives no uuid for ${id} (section 22e, item 4)`);
      return [id, uuid];
    }),
  );
}

// ---- Saved, read back and compared; opened to edit; an edit sent.

/** Sent in one request and read back; its answers are kept before they are compared. */
export async function saved9(
  plan: Plan6,
  keep: Keep,
  ids: ConceptIds = {},
): Promise<{ uuid: string; raw: RawEncounter; same: boolean; sent: Sent }> {
  const { uuid, sent } = await create(plan);
  const raw = await keep(uuid);
  return { uuid, raw, sent, same: byIds.compareSaved(plan, await readBack(uuid), ids).same };
}
export async function planEdit9(
  v: Visit7,
  uuid: string,
  sets: Answers[],
  ids: ConceptIds = {},
): Promise<{ held: Held6; opened: Answers; result: EditResult6 }> {
  const held = await readBack(uuid);
  const now = nowForBackend();
  return { held, ...editByIds(v.model, held, sets, ids, v.enc, { ...v.how, day: now.day, now }) };
}
/** Opened to edit, planned, sent in one request that writes, and its answers kept. */
export async function sendEdit9(
  v: Visit7,
  uuid: string,
  sets: Answers[],
  keep: Keep,
  ids: ConceptIds = {},
): Promise<{ sent: Sent; raw: RawEncounter }> {
  const { result } = await planEdit9(v, uuid, sets, ids);
  if (!('planned' in result) || !result.planned)
    throw new Error(`no edit was planned: ${JSON.stringify(result).slice(0, 800)}`);
  const s = await recorded(() => data6.editEncounter(uuid, result.edit, BACKEND));
  const raw = await keep(uuid);
  if ((s.value as { ok?: boolean } | undefined)?.ok === false)
    throw new Error(`the edit was refused: ${JSON.stringify(s.value).slice(0, 800)}`);
  const [sent, ...more] = s.writes;
  if (!sent || more.length > 0) throw new Error(`${String(s.writes.length)} requests that write`);
  return { sent, raw };
}

// ---- A note of the same visit.

export type NoteAnswer = DataResult<{ note: NoteGiven | null }>;
type SameVisitNote = (
  visit: string,
  encounterType: string,
  concept: string,
  backend?: typeof BACKEND,
) => Promise<NoteAnswer>;
/** `sameVisitNote`, named by section 22e, item 4; the backend comes last. */
export function sameVisitNote(
  visit: string,
  encounterType: string,
  concept: string,
): Promise<NoteAnswer> {
  const f = (data6 as unknown as { sameVisitNote?: SameVisitNote }).sameVisitNote;
  if (typeof f !== 'function')
    throw new Error('the data layer has no sameVisitNote (section 22e, item 4)');
  return f(visit, encounterType, concept, BACKEND);
}
const hoursAgo = (hours: number): string => new Date(Date.now() - hours * 3_600_000).toISOString();
/** A made-up note put on the server by the check's own request: a clinical addendum, or another. */
export async function noteIn(
  visit: string,
  patient: string,
  hours: number,
  obs: { concept: string; value: unknown }[],
  keep: Keep,
  encounterType = ADDENDUM,
): Promise<RawEncounter> {
  const f = await fixtures6();
  const { uuid } = await restOk<{ uuid: string }>('POST', '/encounter', {
    patient,
    visit,
    encounterType,
    location: f.location.uuid,
    encounterDatetime: hoursAgo(hours),
    encounterProviders: [{ provider: f.provider.uuid, encounterRole: f.role.uuid }],
    obs,
  });
  return keep(uuid);
}
export { encountersOf };
