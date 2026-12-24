// What sprint 7's checks on the Docker backend need (specs/o4-forms-s7-amendment.md, S7-Vb, Vc, Ib,
// Kc, Fc to Fi and H7; the design note, section 21, item 4). Written by session
// 7D from those; the data layer's code was not read. Every patient is made up and removed.
//
// Session 7A's test data (harness/data/concepts/o4-s7-ampath-return-v2.1.json and the fixture
// script's `sprint7Fixtures`) is needed by every check that calls `fixtures7`; without it the call
// says so.
import './requests.js';
import { restOk, fixture, nowForBackend, withPatient, type DataResult } from './backend.js';
import { BACKEND, create, data6, fixtures6, okOf, readBack } from './s6-backend.js';
import { recorded, type Sent } from './requests.js';
import { allQuestions, forms, type FormModel } from './forms.js';
import {
  engine,
  type Answers,
  type Details,
  type Edit6,
  type EditResult6,
  type Held6,
  type Plan6,
} from './s6.js';
import { fill7, type With } from './s7.js';

export interface Fixtures7 {
  encounterType: string;
  location: { uuid: string; display: string };
  provider: { uuid: string; display: string };
  role: { uuid: string };
  returnForm: string;
  returnEncounterType: string;
  /** Every kind of visit v2.1's rules name, and one it does not. */
  visitKinds: string[];
  unnamedKind: string;
}
export function fixtures7(): Promise<Fixtures7> {
  const f = (fixture as unknown as { sprint7Fixtures?: () => Promise<Fixtures7> }).sprint7Fixtures;
  if (typeof f !== 'function')
    throw new Error(
      "harness/forms-fixtures.mjs has no sprint7Fixtures: session 7A's data is not in",
    );
  return f();
}

// ---- Visits, made by the check.

export async function openVisit(patient: string, visitType: string, hoursAgo = 2): Promise<string> {
  const { location } = await fixtures6();
  const made = await restOk<{ uuid: string }>('POST', '/visit', {
    patient,
    visitType,
    location: location.uuid,
    startDatetime: new Date(Date.now() - hoursAgo * 3_600_000).toISOString(),
  });
  return made.uuid;
}
/** Ends a visit a minute ago, or `minutesAgo`. */
export const endVisit = (visit: string, minutesAgo = 1): Promise<unknown> =>
  restOk('POST', `/visit/${visit}`, {
    stopDatetime: new Date(Date.now() - minutesAgo * 60_000).toISOString(),
  });

/** `visitOf(handed)`, named by section 21; `handed` is what the form slot hands (section 16, item 2).
 * The backend comes last, as in the data layer's other calls. */
export type VisitOf = (
  handed: Record<string, unknown>,
  backend?: typeof BACKEND,
) => Promise<
  DataResult<{ visit: { uuid: string; type: { uuid: string; display: string } } | null }>
>;
export function visitOf(handed: Record<string, unknown>): ReturnType<VisitOf> {
  const f = (data6 as unknown as { visitOf?: VisitOf }).visitOf;
  if (typeof f !== 'function') throw new Error('the data layer has no visitOf (section 21, S7-Va)');
  return f(handed, BACKEND);
}

/** `searchConcepts(words, classes)`, named by section 21 (S7-Ka, Kb); the backend comes last. */
type SearchConcepts = (
  words: string,
  classes: string[],
  backend?: typeof BACKEND,
) => Promise<
  DataResult<{ results: { uuid: string; display: string; class: string }[]; more: boolean }>
>;
export function searchConcepts(words: string, classes: string[]): ReturnType<SearchConcepts> {
  const f = (data6 as unknown as { searchConcepts?: SearchConcepts }).searchConcepts;
  if (typeof f !== 'function')
    throw new Error('the data layer has no searchConcepts (section 21, S7-Ka)');
  return f(words, classes, BACKEND);
}
/** The class of every concept the server finds by the words, by the check's own request. */
export async function classesFound(words: string): Promise<Map<string, string>> {
  const { results } = await restOk<{
    results: { uuid: string; conceptClass: { display: string } }[];
  }>('GET', `/concept?q=${words}&v=custom:(uuid,conceptClass:(display))&limit=100`);
  return new Map(results.map((c) => [c.uuid, c.conceptClass.display]));
}
/** The name of the datatype the server holds a concept with, by the check's own request. */
export async function datatypeOf(concept: string): Promise<string> {
  const { datatype } = await restOk<{ datatype: { display: string } }>(
    'GET',
    `/concept/${concept}?v=custom:(datatype:(display))`,
  );
  return datatype.display;
}

// ---- The dictionary the server gives (added for sprint 8: section 22, item 4, 2).

type Fetched = Record<string, { datatype?: string }>;
type FormDictionary = (
  concepts: string[],
  backend?: typeof BACKEND,
) => Promise<DataResult<{ concepts: Fetched }>>;
/** What the data layer's `formDictionary` gives for these concepts. */
async function dictionaryOf(concepts: string[]): Promise<Fetched> {
  const { formDictionary } = data6 as unknown as { formDictionary: FormDictionary };
  return okOf(await formDictionary([...new Set(concepts)], BACKEND)).concepts;
}
/** The datatype of every question's concept, as the data layer hands it: `fetched.conceptDatatypes`. */
export async function conceptDatatypesOf(model: FormModel): Promise<Record<string, string>> {
  const asked = allQuestions(model).flatMap((x) => (x.concept === undefined ? [] : [x.concept]));
  return Object.fromEntries(
    Object.entries(await dictionaryOf(asked)).flatMap(([concept, { datatype }]) =>
      datatype === undefined ? [] : [[concept, datatype]],
    ),
  );
}
/** A made-up form read with the server's own dictionary, as the screen reads one; it must open. */
export async function openedOnServer(form: unknown): Promise<FormModel> {
  const text = JSON.stringify(form);
  const asked = [...text.matchAll(/"([0-9a-zA-Z-]{36})"/g)].map((m) => m[1] ?? '');
  const { model, report } = forms.readForm(text, { concepts: await dictionaryOf(asked) });
  if (report.held.length > 0 || !model)
    throw new Error(`the form is held: ${JSON.stringify(report.held).slice(0, 900)}`);
  return model;
}

// ---- A form filled, saved, opened again and edited: any form, any facts.

export interface Visit7 {
  patient: string;
  form: string;
  model: FormModel;
  /** The encounter's date, provider and place, under the form's own ids. */
  enc: Answers;
  visit?: string;
  how: With;
}
/** The three encounter answers for today, under SEVEN's ids, or v2.1's. */
export async function encounterAnswers(v21 = false): Promise<Answers> {
  const f = await fixtures6();
  const { day } = nowForBackend();
  return v21
    ? { encDate: day, provider: f.provider.uuid, location: f.location.uuid }
    : { encDate: day, encProvider: f.provider.uuid, encLocation: f.location.uuid };
}
export async function planOf7(v: Visit7, sets: Answers[]): Promise<Plan6> {
  const f = await fixtures6();
  const { day } = nowForBackend();
  const w = fill7(v.model, [v.enc, ...sets], { ...v.how, day });
  const r = engine.planSave(
    v.model,
    w.state,
    w.answers,
    {
      patient: v.patient,
      form: v.form,
      providerRole: f.role.uuid,
      ...(v.visit === undefined ? {} : { visit: v.visit }),
    },
    nowForBackend(),
  );
  if (!r.planned) throw new Error(`the engine refused to plan: ${JSON.stringify(r.stops)}`);
  return r.plan;
}
/** Planned, sent in one request, read back, and compared by the engine: the encounter, if the same. */
export async function saveAndTake(plan: Plan6): Promise<{ uuid: string; sent: Sent; held: Held6 }> {
  const { uuid, sent } = await create(plan);
  const held = await readBack(uuid);
  const compared = engine.compareSaved(plan, held);
  if (!compared.same)
    throw new Error(
      `not saved as sent: ${JSON.stringify(compared.differences.map((d) => engine.describeDifference(d)))}`,
    );
  return { uuid, sent, held };
}
export async function planEdit7(
  v: Visit7,
  uuid: string,
  sets: Answers[],
  details?: Details,
): Promise<{ held: Held6; result: EditResult6; opened: Answers }> {
  const held = await readBack(uuid);
  const opened = { ...engine.readAnswers(v.model, held), ...v.enc };
  const w = fill7(v.model, [opened, ...sets], { ...v.how, day: nowForBackend().day });
  const result = engine.planEdit(v.model, w.state, w.answers, held, nowForBackend(), details);
  return { held, result, opened };
}
/** Opened to edit, planned and sent in one request that writes. */
export async function sendEdit7(
  v: Visit7,
  uuid: string,
  sets: Answers[],
  details?: Details,
): Promise<{ sent: Sent; edit: Edit6; before: Held6; after: Held6 }> {
  const { held, result } = await planEdit7(v, uuid, sets, details);
  if (!('planned' in result) || !result.planned)
    throw new Error(`no edit was planned: ${JSON.stringify(result).slice(0, 800)}`);
  const { edit } = result;
  const s = await recorded(() => data6.editEncounter(uuid, edit, BACKEND));
  if ((s.value as { ok?: boolean } | undefined)?.ok === false)
    throw new Error(`the edit was refused: ${JSON.stringify(s.value).slice(0, 800)}`);
  const [sent, ...more] = s.writes;
  if (!sent || more.length > 0) throw new Error(`${String(s.writes.length)} requests that write`);
  return { sent, edit, before: held, after: await readBack(uuid) };
}
/** Runs `fn` with a made-up woman (born 1 April 1992) and SEVEN as given, or any form's model. */
export async function withSeven<T>(
  model: FormModel,
  fn: (v: Visit7) => Promise<T>,
  how: With = {},
): Promise<T> {
  const f = await fixtures6();
  const enc = await encounterAnswers();
  return withPatient('four', (patient) => fn({ patient, form: f.slice, model, enc, how }));
}
/** Two of the backend's places besides the fixtures' own. */
export async function twoPlaces(): Promise<{ uuid: string; display: string }[]> {
  const f = await fixtures6();
  const { results } = await restOk<{ results: { uuid: string; display: string }[] }>(
    'GET',
    '/location?v=custom:(uuid,display)&limit=50',
  );
  const others = results.filter((l) => l.uuid !== f.location.uuid).slice(0, 2);
  if (others.length < 2) throw new Error('the backend has too few places');
  return others;
}
/** Two concepts of a class whose name a search by words finds, by the check's own request. */
export async function twoOfClass(words: string, classes: string[]): Promise<string[]> {
  const { results } = await restOk<{
    results: { uuid: string; conceptClass: { display: string } }[];
  }>('GET', `/concept?q=${words}&v=custom:(uuid,conceptClass:(display))&limit=50`);
  const found = results.filter((c) => classes.includes(c.conceptClass.display)).map((c) => c.uuid);
  if (found.length < 2)
    throw new Error(`fewer than two concepts of ${classes.join(', ')} by "${words}"`);
  return found.slice(0, 2);
}
export { okOf };
