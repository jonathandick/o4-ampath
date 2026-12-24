// What sprint 6's checks on the Docker backend need (specs/o4-forms-s6-amendment.md;
// the design note, section 20): its fixtures, the data layer's named calls,
// and the checks' own reading of diagnoses, orders and a person's details, by REST. Written by
// session 6D; the data layer's code was not read. Every patient is made up and removed.
import './requests.js';
import path from 'node:path';
import { repoRoot, type FormModel } from './forms.js';
import {
  BACKEND,
  fixture,
  listed,
  nowForBackend,
  restOk,
  withPatient,
  type DataResult,
} from './backend.js';
import { recorded, type Sent } from './requests.js';
import { date, type Patient } from './state.js';
import type { Backend } from './save.js';
import {
  WOMAN_A,
  engine,
  fill,
  type Answers,
  type Details,
  type Edit6,
  type EditResult6,
  type Held6,
  type Plan6,
} from './s6.js';

interface Fixtures6 {
  encounterType: string;
  location: { uuid: string; display: string };
  provider: { uuid: string; display: string };
  role: { uuid: string };
  slice: string;
  four: string;
  lab: string;
  labEncounterType: string;
}
export const fixtures6 = (): Promise<Fixtures6> =>
  (fixture as unknown as { sprint6Fixtures(): Promise<Fixtures6> }).sprint6Fixtures();

export interface HeldDetail {
  uuid: string;
  attributeType: string;
  value: string;
  display: string;
}
interface Data6 {
  createEncounter(plan: Plan6, backend?: Backend): Promise<DataResult<{ uuid: string }>>;
  readEncounter(uuid: string, backend?: Backend): Promise<DataResult<{ encounter: Held6 }>>;
  editEncounter(uuid: string, edit: Edit6, backend?: Backend): Promise<unknown>;
  searchDiagnoses(
    words: string,
    backend?: Backend,
  ): Promise<DataResult<{ found: { uuid: string; display: string }[] }>>;
  // Named in item 4 of section 20; not built by the slice.
  personDetails?(
    patient: string,
    types: string[],
    backend?: Backend,
  ): Promise<DataResult<{ details: HeldDetail[]; missing: string[] }>>;
  saveDetails?(
    patient: string,
    set: { attributeType: string; value: string }[],
    backend?: Backend,
  ): Promise<DataResult<{ ok: true }>>;
  formCalls: Record<string, unknown>;
}
export const data6 = (await import(
  path.join(repoRoot, 'packages/core/src/data/index.ts')
)) as Data6;
export function detailCall<K extends 'personDetails' | 'saveDetails'>(
  name: K,
): NonNullable<Data6[K]> {
  const f = data6[name];
  if (typeof f !== 'function') throw new Error(`the data layer has no ${name} (section 20, 4)`);
  return f;
}
export function okOf<T>(r: DataResult<T>): T {
  if (!r.ok) throw new Error(`the data layer refused: ${JSON.stringify(r)}`);
  return r;
}

// ---- A visit filled, saved, opened and edited, through the engine and the data layer.

export interface Visit {
  patient: string;
  model: FormModel;
  form: string;
  enc: Answers;
  who: Patient;
}
/** Runs `fn` with a made-up patient and a form to fill for them today. */
export async function withVisit<T>(
  caseName: 'four' | 'A' | 'B',
  which: 'slice' | 'four' | 'lab',
  model: () => FormModel,
  fn: (visit: Visit) => Promise<T>,
  who: Patient = WOMAN_A,
): Promise<T> {
  const f = await fixtures6();
  const opened = model();
  const day = nowForBackend().day;
  const enc: Answers =
    which === 'lab'
      ? { encDate: day, provider: f.provider.uuid, location: f.location.uuid }
      : { encDate: day, encProvider: f.provider.uuid, encLocation: f.location.uuid };
  return withPatient(caseName, (patient) =>
    fn({ patient, model: opened, form: f[which], enc, who }),
  );
}
export async function planFor(v: Visit, sets: Answers[], details?: Details): Promise<Plan6> {
  const f = await fixtures6();
  const first = { ...v.enc, ...sets[0] };
  const day = date(first['encDate'] as string);
  const w = fill(v.model, [first, ...sets.slice(1)], v.who, day);
  const fields = { patient: v.patient, form: v.form, providerRole: f.role.uuid };
  const r = engine.planSave(
    w.model,
    w.state,
    w.answers,
    details ? { ...fields, details } : fields,
    nowForBackend(),
  );
  if (!r.planned) throw new Error(`the engine refused to plan: ${JSON.stringify(r.stops)}`);
  return r.plan;
}
/** The plan sent: taken, in one request that writes. */
export async function create(plan: Plan6): Promise<{ uuid: string; sent: Sent }> {
  const r = await recorded(() => data6.createEncounter(plan, BACKEND));
  const { uuid } = okOf(r.value);
  const [sent, ...more] = r.writes;
  if (!sent || more.length > 0) throw new Error(`${String(r.writes.length)} requests that write`);
  return { uuid, sent };
}
export const readBack = async (uuid: string): Promise<Held6> =>
  okOf(await data6.readEncounter(uuid, BACKEND)).encounter;
/** Opened to edit and planned, not sent. */
export async function planEditOf(v: Visit, uuid: string, sets: Answers[]): Promise<EditResult6> {
  const held = await readBack(uuid);
  const [first = {}, ...rest] = sets;
  const opened = { ...engine.readAnswers(v.model, held), ...v.enc, ...first };
  const w = fill(v.model, [opened, ...rest], v.who, date(opened['encDate'] as string));
  return engine.planEdit(v.model, w.state, w.answers, held, nowForBackend());
}
/** Opened to edit, planned, sent in one request that writes, and taken. */
export async function editVisit(
  v: Visit,
  uuid: string,
  sets: Answers[],
): Promise<{ sent: Sent; edit: Edit6 }> {
  const r = await planEditOf(v, uuid, sets);
  if (!('planned' in r) || !r.planned) throw new Error(`no edit: ${JSON.stringify(r)}`);
  const s = await recorded(() => data6.editEncounter(uuid, r.edit, BACKEND));
  if ((s.value as { ok?: boolean } | undefined)?.ok === false)
    throw new Error(`the edit was refused: ${JSON.stringify(s.value)}`);
  const [sent, ...more] = s.writes;
  if (!sent || more.length > 0) throw new Error(`${String(s.writes.length)} requests that write`);
  return { sent, edit: r.edit };
}

// ---- The checks' own reading, by REST.

interface Ref {
  uuid: string;
}
export interface RawDiagnosis {
  uuid: string;
  concept: string | null;
  rank: number;
  certainty: string;
  namespace: string | null;
  path: string | null;
}
export async function diagnosesOf(encounter: string): Promise<RawDiagnosis[]> {
  const e = await restOk<{
    diagnoses: {
      uuid: string;
      voided?: boolean;
      rank: number;
      certainty: string;
      formFieldNamespace?: string | null;
      formFieldPath?: string | null;
      diagnosis?: { coded?: Ref | null } | null;
    }[];
  }>(
    'GET',
    `/encounter/${encounter}?v=custom:(diagnoses:(uuid,voided,rank,certainty,formFieldNamespace,formFieldPath,diagnosis:(coded:(uuid))))`,
  );
  return e.diagnoses
    .filter((d) => d.voided !== true)
    .map((d) => ({
      uuid: d.uuid,
      concept: d.diagnosis?.coded?.uuid ?? null,
      rank: d.rank,
      certainty: d.certainty,
      namespace: d.formFieldNamespace ?? null,
      path: d.formFieldPath ?? null,
    }));
}
export interface RawOrder {
  uuid: string;
  number: string;
  concept: string;
  orderer: string;
  careSetting: string;
  activated: string;
}
export async function ordersOf(encounter: string): Promise<RawOrder[]> {
  const e = await restOk<{
    orders: {
      uuid: string;
      voided?: boolean;
      orderNumber: string;
      concept: Ref;
      orderer: Ref;
      careSetting: Ref;
      dateActivated: string;
    }[];
  }>(
    'GET',
    `/encounter/${encounter}?v=custom:(orders:(uuid,voided,orderNumber,concept:(uuid),orderer:(uuid),careSetting:(uuid),dateActivated))`,
  );
  return e.orders
    .filter((o) => o.voided !== true)
    .map((o) => ({
      uuid: o.uuid,
      number: o.orderNumber,
      concept: o.concept.uuid,
      orderer: o.orderer.uuid,
      careSetting: o.careSetting.uuid,
      activated: o.dateActivated,
    }));
}
/** The laboratory's list: the patient's open orders for tests, as the server gives them. */
export async function laboratoryList(patient: string): Promise<string[]> {
  const r = await restOk<{ results: { concept: Ref }[] }>(
    'GET',
    `/order?patient=${patient}&t=testorder&v=custom:(uuid,concept:(uuid))`,
  );
  return r.results.map((o) => o.concept.uuid).sort();
}
/** The laboratory begins an order (trial `orderEdit`). */
export const laboratoryBegins = (orderUuid: string): Promise<unknown> =>
  restOk('POST', `/order/${orderUuid}/fulfillerdetails/`, { fulfillerStatus: 'IN_PROGRESS' });
/** The person's details as the server holds them, by type: a text, or the id of what is named. */
export async function recordOf(patient: string): Promise<Record<string, string[]>> {
  const r = await restOk<{
    attributes: { attributeType: Ref; value: unknown; voided?: boolean }[];
  }>('GET', `/person/${patient}?v=custom:(attributes:(attributeType:(uuid),value,voided))`);
  const out: Record<string, string[]> = {};
  for (const a of r.attributes) {
    if (a.voided === true) continue;
    const value =
      a.value !== null && typeof a.value === 'object' ? (a.value as Ref).uuid : String(a.value);
    (out[a.attributeType.uuid] ??= []).push(value);
  }
  return out;
}
/** Another place the backend has. */
export async function anotherPlace(): Promise<string> {
  const f = await fixtures6();
  const r = await restOk<{ results: Ref[] }>('GET', '/location?v=custom:(uuid)&limit=20');
  const other = r.results.find((l) => l.uuid !== f.location.uuid);
  if (!other) throw new Error('the backend has one place only');
  return other.uuid;
}
export { BACKEND, listed, recorded, restOk };
