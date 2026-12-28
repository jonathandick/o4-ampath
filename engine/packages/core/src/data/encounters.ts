// Encounters: saving a form's plan and reading back what the backend holds
// (specs/o4-forms-s3-amendment.md; the design note, section 14, point 6).
//
// Part of the data layer, the only place that calls the backend. It is used by the app and, for
// the forms engine's checks, by scripts under Node. A script has no page address and no session
// cookie, so every call takes an optional `Backend`: a base address and an Authorization header.
// Left out, a call goes to the page's own server with the browser's session, as http.ts does.
// The request function is this file's own because http.ts offers no body and keeps no message
// from a refusal, both of which saving needs; http.ts is not changed. The types below are written
// out here, not imported, so that this file needs nothing of the app's own; they match, by shape,
// `SavePlan` and `HeldEncounter` of @o4/forms.
import { v7 } from 'uuid';

const REST = '/openmrs/ws/rest/v1';

/** Where the backend is, for a caller that is not a page of the app. */
export interface Backend {
  /** The backend's own address, e.g. `http://localhost:8080/openmrs`. */
  base: string;
  /** Sent as the Authorization header, e.g. `Basic …`. */
  authorization?: string;
}

/** The backend refused, or could not be reached. */
export interface BackendRefusal {
  ok: false;
  /** False when no answer came at all. */
  reached: boolean;
  /** The answer's status, when one came. */
  status?: number;
  /** The server's own words, as far as it gave any; they are codes or Java text, not for a clinician. */
  message?: string;
  /**
   * True only where it is known that nothing was recorded: a create answered with 400 (the
   * amendment's trial 2), or an edit this layer refused before sending it, which has no `status`.
   * Not to be trusted for an edit the server answered: the screen does not read it there. When no
   * answer came, the request may or may not have arrived.
   */
  nothingRecorded: boolean;
}

export interface ObservationToSend {
  path: string;
  concept: string;
  value: number | string | null;
  members?: ObservationToSend[];
  /** The answer's own day (`YYYY-MM-DD`), where it has one; else the encounter's date stands. */
  date?: string;
}
/** One test order in the encounter's request; the server numbers and dates it. */
export interface OrderToSend {
  concept: string;
  type: string;
  careSetting: string;
  orderer: string;
}
/** What `createEncounter` sends; a `SavePlan` of @o4/forms is one. */
export interface EncounterToSend {
  patient: string;
  encounterType: string;
  form: string;
  date: { sent: string };
  location: string;
  provider: string;
  providerRole: string;
  observations: ObservationToSend[];
  /** The visit to save under; left out, the encounter is under no visit. */
  visit?: string;
  /** The diagnoses to save with it (sprint 6); left out or empty, the request names none. */
  diagnoses?: DiagnosisToSend[];
  /** The test orders to make with it; left out or empty, the request names none. */
  orders?: OrderToSend[];
}
/** One diagnosis in the encounter's request. The server gives 500 without a rank or a certainty. */
export interface DiagnosisToSend {
  path: string;
  concept: string;
  rank: number;
  certainty: string;
}
export interface HeldDiagnosis {
  uuid: string;
  namespace: string | null;
  path: string | null;
  /** Null for a diagnosis of nothing: the server answers 201 to a concept it does not have. */
  concept: string | null;
  rank: number | null;
  certainty: string | null;
  /** The concept's name; never compared. */
  display?: string;
}
export interface HeldOrder {
  uuid: string;
  concept: string;
  display: string;
  orderNumber: string;
  orderer: string;
  careSetting: string;
  dateActivated: string;
  /** The laboratory has set a status or an accession number. */
  begun: boolean;
  stopped: boolean;
}

export interface HeldObservation {
  uuid: string;
  namespace: string | null;
  path: string | null;
  concept: string;
  value: number | string | null;
  /** The name the server gives for a value that is a record: a coded answer, a place. */
  display?: string;
  group: string | null;
  members?: string[];
  /** The observation's day, there only where it is not the encounter's own. */
  date?: string;
  /** The reference range the server holds with this observation, when it holds one. */
  range?: {
    lowNormal: number | null;
    hiNormal: number | null;
    lowCritical: number | null;
    hiCritical: number | null;
  };
}
export interface HeldEncounter {
  uuid: string;
  instant: string;
  encounterType: string | null;
  form: string | null;
  location: string | null;
  visit: string | null;
  /** The patient's id, as the backend holds it. */
  patient: string | null;
  providers: { uuid?: string; provider: string; role: string | null }[];
  observations: HeldObservation[];
  /** Every diagnosis not struck out; absent when the encounter holds none. */
  diagnoses?: HeldDiagnosis[];
  /** Every test order not struck out; absent when the encounter holds none. */
  orders?: HeldOrder[];
  /** On an earlier encounter alone: the name of its kind, where the server gives one. */
  from?: string;
}

const NAMESPACE = 'o4-forms';

/** The representation of the amendment's trial 3: one request gives all of it. */
const READ_BACK =
  'custom:(uuid,encounterDatetime,voided,location:(uuid),form:(uuid),encounterType:(uuid,display),' +
  'visit:(uuid),patient:(uuid),encounterProviders:(uuid,provider:(uuid),encounterRole:(uuid)),' +
  'obs:(uuid,concept:(uuid),value,obsDatetime,voided,formFieldNamespace,formFieldPath,referenceRange,' +
  // Members two levels down: a group may be a member of a group.
  'groupMembers:(uuid,concept:(uuid),value,obsDatetime,voided,formFieldNamespace,formFieldPath,referenceRange,' +
  'groupMembers:(uuid,concept:(uuid),value,obsDatetime,voided,formFieldNamespace,formFieldPath,referenceRange))),' +
  'diagnoses:(uuid,diagnosis:(coded:(uuid,display),nonCoded),certainty,rank,voided,formFieldNamespace,' +
  'formFieldPath),' +
  'orders:(uuid,voided,action,concept:(uuid,display),orderNumber,orderer:(uuid),careSetting:(uuid),' +
  'dateActivated,dateStopped,fulfillerStatus,accessionNumber))';

interface ServerError {
  error?: {
    message?: string;
    globalErrors?: { message?: string; code?: string }[];
    fieldErrors?: Record<string, { message?: string; code?: string }[]>;
  };
}

/** The server's own words from a refusal: its message, then each error it lists. */
function wordsOf(body: unknown, text: string): string {
  const error = (body as ServerError | undefined)?.error;
  if (!error) return text.slice(0, 400);
  const parts = [error.message ?? ''];
  for (const each of error.globalErrors ?? []) parts.push(each.message ?? each.code ?? '');
  for (const [field, list] of Object.entries(error.fieldErrors ?? {}))
    for (const each of list) parts.push(`${field}: ${each.message ?? each.code ?? ''}`);
  return parts.filter(Boolean).join('; ').slice(0, 600);
}

type Answered = { ok: true; body: unknown } | BackendRefusal;

async function send(
  method: 'GET' | 'POST',
  path: string,
  body: unknown,
  backend: Backend | undefined,
): Promise<Answered> {
  let response: Response;
  let text: string;
  try {
    response = await fetch(`${backend ? `${backend.base}/ws/rest/v1` : REST}${path}`, {
      method,
      ...(backend ? {} : { credentials: 'same-origin' as const }),
      headers: {
        Accept: 'application/json',
        'Disable-WWW-Authenticate': 'true',
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(backend?.authorization === undefined ? {} : { Authorization: backend.authorization }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    text = await response.text();
  } catch {
    return { ok: false, reached: false, nothingRecorded: false };
  }
  let parsed: unknown;
  try {
    parsed = text === '' ? undefined : JSON.parse(text);
  } catch {
    parsed = undefined;
  }
  if (response.status === 502 || response.status === 503 || response.status === 504)
    return { ok: false, reached: false, status: response.status, nothingRecorded: false };
  if (!response.ok)
    return {
      ok: false,
      reached: true,
      status: response.status,
      message: wordsOf(parsed, text),
      nothingRecorded: method === 'POST' && response.status === 400,
    };
  return { ok: true, body: parsed };
}

/**
 * The backend escapes `&`, `<` and `>` in the text it keeps (as `&amp;`, `&lt;`, `&gt;`) and nothing
 * else (the amendment's D8 trial, Docker backend, 21 Dec 2026). A typed `&lt;` comes back
 * `&amp;lt;`, so one pass undoes it exactly; a second pass would not.
 */
export function unescapeText(text: string): string {
  return text.replace(/&(amp|lt|gt);/g, (_, name: string) =>
    name === 'amp' ? '&' : name === 'lt' ? '<' : '>',
  );
}

function toSend(observation: ObservationToSend): Record<string, unknown> {
  return {
    concept: observation.concept,
    formFieldNamespace: NAMESPACE,
    formFieldPath: observation.path,
    ...(observation.members === undefined
      ? { value: observation.value }
      : { groupMembers: observation.members.map(toSend) }),
    ...(observation.date === undefined ? {} : { obsDatetime: observation.date }),
  };
}

function orderBody(order: OrderToSend, patient: string): Record<string, unknown> {
  return {
    type: order.type,
    concept: order.concept,
    careSetting: order.careSetting,
    orderer: order.orderer,
    patient,
  };
}

function diagnosisBody(diagnosis: DiagnosisToSend): Record<string, unknown> {
  return {
    diagnosis: { coded: diagnosis.concept },
    certainty: diagnosis.certainty,
    rank: diagnosis.rank,
    formFieldNamespace: NAMESPACE,
    formFieldPath: diagnosis.path,
  };
}

/**
 * The diagnoses of a request. A new one is given a version 7 UUID of O4's making if, and only if,
 * its question (its place) holds more than one after the save: the id carries the order entered
 * (design note, section 22b). `held` are those the encounter keeps; `latest` is the latest time of
 * a version 7 id among its diagnoses. Each id has its own millisecond, after that one, since ids
 * made with one time are not in order.
 */
function newDiagnoses(
  add: DiagnosisToSend[],
  held: string[] = [],
  latest = 0,
): Record<string, unknown>[] {
  const count = new Map<string, number>();
  for (const path of [...held, ...add.map((each) => each.path)])
    count.set(path, (count.get(path) ?? 0) + 1);
  let time = Math.max(Date.now(), latest + 1);
  return add.map((each) => ({
    ...((count.get(each.path) ?? 0) > 1 ? { uuid: v7({ msecs: time++ }) } : {}),
    ...diagnosisBody(each),
  }));
}

/** The time a version 7 UUID says it was made; 0 for an id of another kind. */
function timeOf(id: string): number {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-7/i.test(id)
    ? parseInt(id.replace('-', '').slice(0, 12), 16)
    : 0;
}

/**
 * The diagnoses an edit adds. An edit does not say which ones a question keeps, so the encounter
 * is asked first, in a request that only reads.
 */
async function addedDiagnoses(
  encounter: string,
  diagnoses: NonNullable<EditToSend['diagnoses']>,
  backend: Backend | undefined,
): Promise<{ ok: true; rows: Record<string, unknown>[] } | BackendRefusal> {
  if (diagnoses.add.length === 0) return { ok: true, rows: [] };
  const answered = await send(
    'GET',
    `/encounter/${encodeURIComponent(encounter)}?v=custom:(diagnoses:(uuid,voided,formFieldNamespace,formFieldPath))`,
    undefined,
    backend,
  );
  if (!answered.ok) return { ...answered, nothingRecorded: true };
  const held = ((answered.body as RestEncounter | undefined)?.diagnoses ?? []).filter(
    (each) => each.voided !== true,
  );
  const struck = new Set(diagnoses.void.map((each) => each.uuid));
  const kept = held.flatMap((each) =>
    !struck.has(each.uuid) && each.formFieldNamespace === NAMESPACE && each.formFieldPath
      ? [each.formFieldPath]
      : [],
  );
  const latest = held.reduce((last, each) => Math.max(last, timeOf(each.uuid)), 0);
  return { ok: true, rows: newDiagnoses(diagnoses.add, kept, latest) };
}

/**
 * Creates one encounter with every planned observation, in one request, which the backend takes
 * whole or not at all (trials 1 and 2). It does not guard against being called twice: the same
 * plan sent twice makes two encounters (trial 10).
 */
export async function createEncounter(
  plan: EncounterToSend,
  backend?: Backend,
): Promise<{ ok: true; uuid: string } | BackendRefusal> {
  const answered = await send(
    'POST',
    '/encounter',
    {
      patient: plan.patient,
      encounterType: plan.encounterType,
      form: plan.form,
      encounterDatetime: plan.date.sent,
      location: plan.location,
      encounterProviders: [{ provider: plan.provider, encounterRole: plan.providerRole }],
      obs: plan.observations.map(toSend),
      ...(plan.visit === undefined ? {} : { visit: plan.visit }),
      ...(plan.diagnoses === undefined || plan.diagnoses.length === 0
        ? {}
        : { diagnoses: newDiagnoses(plan.diagnoses) }),
      ...(plan.orders === undefined || plan.orders.length === 0
        ? {}
        : { orders: plan.orders.map((each) => orderBody(each, plan.patient)) }),
    },
    backend,
  );
  if (!answered.ok) return answered;
  const uuid = (answered.body as { uuid?: unknown } | undefined)?.uuid;
  if (typeof uuid !== 'string')
    return {
      ok: false,
      reached: true,
      message: 'The server answered a create without an encounter id.',
      nothingRecorded: false,
    };
  return { ok: true, uuid };
}

interface RestObs {
  referenceRange?: unknown;
  uuid: string;
  concept: { uuid: string };
  value?: unknown;
  obsDatetime?: string;
  voided?: boolean;
  formFieldNamespace?: string | null;
  formFieldPath?: string | null;
  groupMembers?: RestObs[] | null;
}
interface RestEncounter {
  uuid: string;
  encounterDatetime: string;
  voided?: boolean;
  location?: { uuid: string } | null;
  form?: { uuid: string } | null;
  encounterType?: { uuid: string; display?: string } | null;
  visit?: { uuid: string } | null;
  patient?: { uuid: string } | null;
  encounterProviders?: {
    uuid?: string;
    provider?: { uuid: string } | null;
    encounterRole?: { uuid: string } | null;
  }[];
  obs?: RestObs[] | null;
  diagnoses?: RestDiagnosis[] | null;
  orders?: RestOrder[] | null;
}
interface RestOrder {
  uuid: string;
  voided?: boolean;
  action?: string | null;
  concept: { uuid: string; display?: string };
  orderNumber?: string | null;
  orderer?: { uuid: string } | null;
  careSetting?: { uuid: string } | null;
  dateActivated?: string | null;
  dateStopped?: string | null;
  fulfillerStatus?: string | null;
  accessionNumber?: string | null;
}
interface RestDiagnosis {
  uuid: string;
  diagnosis?: {
    coded?: { uuid?: string; display?: string } | null;
    nonCoded?: string | null;
  } | null;
  certainty?: string | null;
  rank?: number | null;
  voided?: boolean;
  formFieldNamespace?: string | null;
  formFieldPath?: string | null;
}

/** A coded answer comes as an object and is read as its concept's id; anything else as it is. */
function valueOf(value: unknown): number | string | null {
  if (typeof value === 'number' || typeof value === 'string') return value;
  if (typeof value === 'boolean') return String(value);
  if (typeof value === 'object' && value !== null) {
    const uuid = (value as { uuid?: unknown }).uuid;
    return typeof uuid === 'string' ? uuid : JSON.stringify(value);
  }
  return null;
}

/** An observation's own range; nothing where the server holds none. */
function displayOf(value: unknown): Pick<HeldObservation, 'display'> {
  const display = (value as { display?: unknown } | null | undefined)?.display;
  return typeof display === 'string' ? { display: unescapeText(display) } : {};
}

function rangeOf(raw: unknown): Pick<HeldObservation, 'range'> {
  if (typeof raw !== 'object' || raw === null) return {};
  const row = raw as Record<string, unknown>;
  const side = (key: string): number | null => (typeof row[key] === 'number' ? row[key] : null);
  return {
    range: {
      lowNormal: side('lowNormal'),
      hiNormal: side('hiNormal'),
      lowCritical: side('lowCritical'),
      hiCritical: side('hiCritical'),
    },
  };
}

function heldFrom(raw: RestEncounter): HeldEncounter {
  const observations: HeldObservation[] = [];
  const one = (obs: RestObs, group: string | null, members?: string[]): HeldObservation => {
    const value = valueOf(obs.value);
    return {
      uuid: obs.uuid,
      namespace: obs.formFieldNamespace ?? null,
      path: obs.formFieldPath ?? null,
      concept: obs.concept.uuid,
      ...rangeOf(obs.referenceRange),
      ...(obs.obsDatetime === undefined || obs.obsDatetime === raw.encounterDatetime
        ? {}
        : { date: obs.obsDatetime.slice(0, 10) }),
      // The backend's escaping of text is undone here, so that what is held is what was typed.
      value: typeof value === 'string' ? unescapeText(value) : value,
      ...displayOf(obs.value),
      group,
      ...(members === undefined ? {} : { members }),
    };
  };
  const take = (obs: RestObs, group: string | null): void => {
    const members = (obs.groupMembers ?? []).filter((member) => member.voided !== true);
    // A group is told by having members; its own value is null.
    observations.push(
      one(obs, group, members.length > 0 ? members.map((member) => member.uuid) : undefined),
    );
    for (const member of members) take(member, obs.uuid);
  };
  for (const obs of raw.obs ?? []) if (obs.voided !== true) take(obs, null);
  const diagnoses: HeldDiagnosis[] = (raw.diagnoses ?? [])
    .filter((each) => each.voided !== true)
    .map((each) => ({
      uuid: each.uuid,
      namespace: each.formFieldNamespace ?? null,
      path: each.formFieldPath ?? null,
      concept: each.diagnosis?.coded?.uuid ?? null,
      rank: typeof each.rank === 'number' ? each.rank : null,
      certainty: each.certainty ?? null,
      ...(each.diagnosis?.coded?.display === undefined
        ? {}
        : { display: each.diagnosis.coded.display }),
    }));
  // A "stop" order is itself listed with the encounter it was written in; it asks for no test.
  const orders: HeldOrder[] = (raw.orders ?? [])
    .filter((each) => each.voided !== true && each.action !== 'DISCONTINUE')
    .map((each) => ({
      uuid: each.uuid,
      concept: each.concept.uuid,
      display: each.concept.display ?? '',
      orderNumber: each.orderNumber ?? '',
      orderer: each.orderer?.uuid ?? '',
      careSetting: each.careSetting?.uuid ?? '',
      dateActivated: each.dateActivated ?? '',
      begun: !!each.fulfillerStatus || !!each.accessionNumber,
      stopped: !!each.dateStopped,
    }));
  return {
    uuid: raw.uuid,
    instant: raw.encounterDatetime,
    encounterType: raw.encounterType?.uuid ?? null,
    form: raw.form?.uuid ?? null,
    location: raw.location?.uuid ?? null,
    visit: raw.visit?.uuid ?? null,
    patient: raw.patient?.uuid ?? null,
    providers: (raw.encounterProviders ?? []).flatMap((each) =>
      each.provider
        ? [
            {
              ...(each.uuid === undefined ? {} : { uuid: each.uuid }),
              provider: each.provider.uuid,
              role: each.encounterRole?.uuid ?? null,
            },
          ]
        : [],
    ),
    observations,
    ...(diagnoses.length === 0 ? {} : { diagnoses }),
    ...(orders.length === 0 ? {} : { orders }),
  };
}

/**
 * What the backend holds for an encounter, flattened: a group, then its members, each naming its
 * group. Voided observations are left out (the backend does not list them, and any it did would
 * be dropped here). Text is given as typed (D8).
 */
export async function readEncounter(
  uuid: string,
  backend?: Backend,
): Promise<{ ok: true; encounter: HeldEncounter } | BackendRefusal> {
  const answered = await send(
    'GET',
    `/encounter/${encodeURIComponent(uuid)}?${new URLSearchParams({ v: READ_BACK }).toString()}`,
    undefined,
    backend,
  );
  if (!answered.ok) return answered;
  const raw = answered.body as RestEncounter | undefined;
  if (raw === undefined || raw.voided === true)
    return {
      ok: false,
      reached: true,
      status: 404,
      message: 'There is no such encounter, or it is voided.',
      nothingRecorded: false,
    };
  return { ok: true, encounter: heldFrom(raw) };
}

// ---- Opening a saved encounter again.

/** What an edit sends (an `EditPlan` of @o4/forms is one): the identities and values, nothing else. */
export interface EditToSend {
  void: { uuid: string; group: string | null }[];
  /** `above`: the groups that `group` is inside, outermost first. */
  replace: {
    uuid: string;
    value: number | string;
    group: string | null;
    above?: string[];
    date?: string;
  }[];
  /** `inGroup`: the identity of a group already held that this one joins. */
  add: (ObservationToSend & { inGroup?: string; above?: string[] })[];
  encounter: {
    date?: { sent: string };
    location?: string;
    provider?: { provider: string; role: string; strike: string };
  };
  /** Diagnoses to strike out and to add (sprint 6). */
  diagnoses?: { void: { uuid: string }[]; add: DiagnosisToSend[] };
  /** Test orders to strike out and to add. */
  orders?: { void: { uuid: string }[]; add: OrderToSend[] };
}

interface RestProviderRow {
  uuid: string;
  voided?: boolean;
  provider?: { uuid: string } | null;
  encounterRole?: { uuid: string } | null;
  auditInfo?: { dateCreated?: string };
}

/**
 * The rows to send for a changed provider (design note, section 18b, item 6). The old row is
 * struck out. A provider added afresh after being struck out leaves the encounter with none,
 * answered 200 (trial `providerEdit`), so every row, the struck-out too, is read first, and a
 * struck-out row of the new provider and role is taken back by its identity: the oldest.
 */
async function providerChange(
  encounter: string,
  change: { provider: string; role: string; strike: string },
  backend: Backend | undefined,
): Promise<{ ok: true; rows: Record<string, unknown>[] } | BackendRefusal> {
  const answered = await send(
    'GET',
    `/encounter/${encodeURIComponent(encounter)}/encounterprovider?${new URLSearchParams({
      includeAll: 'true',
      v: 'custom:(uuid,voided,provider:(uuid),encounterRole:(uuid),auditInfo)',
    }).toString()}`,
    undefined,
    backend,
  );
  if (!answered.ok) return { ...answered, nothingRecorded: true };
  const struck = ((answered.body as { results?: RestProviderRow[] } | undefined)?.results ?? [])
    .filter(
      (row) =>
        row.voided === true &&
        row.provider?.uuid === change.provider &&
        row.encounterRole?.uuid === change.role,
    )
    .sort((a, b) => (a.auditInfo?.dateCreated ?? '').localeCompare(b.auditInfo?.dateCreated ?? ''));
  return {
    ok: true,
    rows: [
      { uuid: change.strike, voided: true },
      struck[0]
        ? { uuid: struck[0].uuid, voided: false }
        : { provider: change.provider, encounterRole: change.role },
    ],
  };
}

/**
 * An edit in one `POST /encounter/{uuid}` that writes, which the backend does not always take whole or
 * not at all (below). A void goes by identity; a group is voided with each of its members named (trial 8, D1); a
 * replacement is the old identity with the new value, and the backend makes the new observation
 * pointing back; a new answer goes as in a create. Only the encounter fields that changed are sent
 * (D5). A refused request may still keep part of itself (a struck order, a new date), so what a
 * refusal left is told only by reading the encounter (docs/forms/refusal-trial-3.md, at the top of
 * the repository).
 *
 * A new date or place with any observation named (`void`, `replace`, `add`) is refused before any
 * request: it is to be sent last and alone (docs/forms/shape-refused.md, there too).
 */
export async function editEncounter(
  uuid: string,
  edit: EditToSend,
  backend?: Backend,
): Promise<{ ok: true } | BackendRefusal> {
  if (
    (edit.encounter.date !== undefined || edit.encounter.location !== undefined) &&
    edit.void.length + edit.replace.length + edit.add.length > 0
  )
    return {
      ok: false,
      reached: false,
      message:
        'Refused, nothing sent: an edit that names an observation may not change the date or place, which is to be sent last and alone.',
      nothingRecorded: true,
    };
  const voidedUuids = new Set(edit.void.map((each) => each.uuid));
  const obs: Record<string, unknown>[] = [];
  // A group being voided carries each of its members, named voided (trial 8), to any depth.
  const struck = (uuid: string): Record<string, unknown> => {
    const members = edit.void.filter((other) => other.group === uuid);
    return members.length > 0
      ? { uuid, voided: true, groupMembers: members.map((member) => struck(member.uuid)) }
      : { uuid, voided: true };
  };
  for (const each of edit.void) {
    if (each.group !== null && voidedUuids.has(each.group)) continue;
    obs.push(struck(each.uuid));
  }
  // A member's new value, or a new member, goes inside its group (tried: a member sent alone is
  // refused), and that group inside the groups it is in.
  const nested = new Map<string, Record<string, unknown>[]>();
  const groups = new Map<string, Record<string, unknown>[]>();
  const inside = (
    above: string[] | undefined,
    group: string,
    entry: Record<string, unknown>,
  ): void => {
    const [outermost = group, ...rest] = [...(above ?? []), group];
    let members = nested.get(outermost);
    if (!members) nested.set(outermost, (members = []));
    for (const uuid of rest) {
      let next = groups.get(uuid);
      if (!next) {
        groups.set(uuid, (next = []));
        members.push({ uuid, groupMembers: next });
      }
      members = next;
    }
    members.push(entry);
  };
  for (const each of edit.replace) {
    const entry = {
      uuid: each.uuid,
      value: each.value,
      ...(each.date === undefined ? {} : { obsDatetime: each.date }),
    };
    if (each.group === null) obs.push(entry);
    else inside(each.above, each.group, entry);
  }
  for (const each of edit.add) {
    if (each.inGroup === undefined) obs.push(toSend(each));
    else inside(each.above, each.inGroup, toSend(each));
  }
  for (const [group, members] of nested) obs.push({ uuid: group, groupMembers: members });
  // The one other request, and only when the provider changes.
  const providers = edit.encounter.provider
    ? await providerChange(uuid, edit.encounter.provider, backend)
    : null;
  if (providers && !providers.ok) return providers;
  const added = edit.diagnoses ? await addedDiagnoses(uuid, edit.diagnoses, backend) : null;
  if (added && !added.ok) return added;
  const diagnoses = [
    ...(edit.diagnoses?.void ?? []).map((each) => ({ uuid: each.uuid, voided: true })),
    ...(added?.rows ?? []),
  ];
  const orders: Record<string, unknown>[] = (edit.orders?.void ?? []).map((each) => ({
    uuid: each.uuid,
    voided: true,
  }));
  if (edit.orders !== undefined && edit.orders.add.length > 0) {
    // A new order names its patient, which the edit does not carry: asked of the encounter.
    const held = await send(
      'GET',
      `/encounter/${encodeURIComponent(uuid)}?v=custom:(patient:(uuid))`,
      undefined,
      backend,
    );
    if (!held.ok) return { ...held, nothingRecorded: true };
    const patient = (held.body as RestEncounter | undefined)?.patient?.uuid ?? '';
    orders.push(...edit.orders.add.map((each) => orderBody(each, patient)));
  }
  const answered = await send(
    'POST',
    `/encounter/${encodeURIComponent(uuid)}`,
    {
      ...(edit.encounter.date === undefined ? {} : { encounterDatetime: edit.encounter.date.sent }),
      ...(edit.encounter.location === undefined ? {} : { location: edit.encounter.location }),
      ...(obs.length === 0 ? {} : { obs }),
      ...(providers ? { encounterProviders: providers.rows } : {}),
      ...(diagnoses.length === 0 ? {} : { diagnoses }),
      ...(orders.length === 0 ? {} : { orders }),
    },
    backend,
  );
  return answered.ok ? { ok: true } : answered;
}

/**
 * The latest encounter of this type for the patient strictly before `before` (an instant), any
 * form, location or visit (D9): the encounter search asks for those up to that instant, newest
 * first, and the first strictly earlier one is read in full. `null` when there is none.
 */
export async function lastVisit(
  patient: string,
  encounterType: string,
  before: string,
  backend?: Backend,
): Promise<{ ok: true; encounter: HeldEncounter | null } | BackendRefusal> {
  const limit = 5;
  const answered = await send(
    'GET',
    `/encounter?${new URLSearchParams({
      patient,
      encounterType,
      todate: before,
      order: 'desc',
      limit: String(limit),
      v: READ_BACK,
    }).toString()}`,
    undefined,
    backend,
  );
  if (!answered.ok) return answered;
  const cutoff = Date.parse(before);
  const results = (
    (answered.body as { results?: RestEncounter[] } | undefined)?.results ?? []
  ).filter((each) => each.voided !== true);
  const stamp = (each: RestEncounter): number =>
    Date.parse(each.encounterDatetime.replace(/([+-]\d{2})(\d{2})$/, '$1:$2'));
  const earlier = results
    .filter((each) => stamp(each) < cutoff)
    .sort((a, b) => stamp(b) - stamp(a))[0];
  if (!earlier) return { ok: true, encounter: null };
  // The name of its kind of encounter, so that a value taken from it can say where it came from.
  const kind = earlier.encounterType?.display;
  return {
    ok: true,
    encounter: { ...heldFrom(earlier), ...(kind ? { from: unescapeText(kind) } : {}) },
  };
}

/**
 * Every encounter of this type for the patient held at exactly this instant (to the second), each
 * read in full: the look before a second sending (trial `instant`; Q6). A past day's instant is
 * that day at 00:00, which another encounter of the day may share, so every one found is given.
 */
export async function findAt(
  patient: string,
  encounterType: string,
  instant: string,
  backend?: Backend,
): Promise<{ ok: true; encounters: HeldEncounter[] } | BackendRefusal> {
  const answered = await send(
    'GET',
    `/encounter?${new URLSearchParams({
      patient,
      encounterType,
      fromdate: instant,
      todate: instant,
      v: READ_BACK,
    }).toString()}`,
    undefined,
    backend,
  );
  if (!answered.ok) return answered;
  const results = (
    (answered.body as { results?: RestEncounter[] } | undefined)?.results ?? []
  ).filter((each) => each.voided !== true);
  return { ok: true, encounters: results.map(heldFrom) };
}

/** A concept's reference range for the patient; a side the backend does not have is `null`. */
export interface ReferenceRange {
  concept: string;
  lowNormal: number | null;
  hiNormal: number | null;
  lowCritical: number | null;
  hiCritical: number | null;
  lowAbsolute: number | null;
  hiAbsolute: number | null;
}

/**
 * Concepts a dictionary request found the server does not have. One request for ranges that names
 * one of them is refused whole (404), so they are left out of it.
 */
const lacking = new Set<string>();

/** What a dictionary request asked for and what it was given: the ones not given are lacking. */
export function noteDictionary(asked: readonly string[], given: ReadonlySet<string>): void {
  for (const concept of asked)
    if (given.has(concept)) lacking.delete(concept);
    else lacking.add(concept);
}

/**
 * The reference ranges of these concepts for this patient, in one request (RR-1). Every concept
 * asked for is in the answer; one the backend has no range for, or does not have at all, holds
 * `null` on every side (RR-2). The age is the backend's, at the time of the request (D12).
 */
export async function referenceRanges(
  patient: string,
  concepts: string[],
  backend?: Backend,
): Promise<{ ok: true; ranges: ReferenceRange[] } | BackendRefusal> {
  const held = concepts.filter((concept) => !lacking.has(concept));
  const answered: Answered =
    held.length === 0 && concepts.length > 0
      ? { ok: true, body: { results: [] } }
      : await send(
          'GET',
          `/conceptreferencerange?${new URLSearchParams({
            patient,
            concept: held.join(','),
            v: 'full',
          }).toString()}`,
          undefined,
          backend,
        );
  if (!answered.ok) return answered;
  const rows =
    (answered.body as { results?: Record<string, unknown>[] } | undefined)?.results ?? [];
  const number = (value: unknown): number | null => (typeof value === 'number' ? value : null);
  const byConcept = new Map<string, Record<string, unknown>>();
  for (const row of rows) {
    const concept = row['concept'];
    if (typeof concept === 'string') byConcept.set(concept, row);
  }
  return {
    ok: true,
    ranges: concepts.map((concept) => {
      const row = byConcept.get(concept) ?? {};
      return {
        concept,
        lowNormal: number(row['lowNormal']),
        hiNormal: number(row['hiNormal']),
        lowCritical: number(row['lowCritical']),
        hiCritical: number(row['hiCritical']),
        lowAbsolute: number(row['lowAbsolute']),
        hiAbsolute: number(row['hiAbsolute']),
      };
    }),
  };
}

// ---- A person's details (sprint 6, item 4): kept on the person, not on the encounter.

/** One detail the person's record holds: its value as sent (a text, or the id of what is named). */
export interface HeldDetail {
  uuid: string;
  attributeType: string;
  value: string;
  display: string;
}

/**
 * The patient's details of these types, and which of the types the server does not have.
 */
export async function personDetails(
  patient: string,
  types: string[],
  backend?: Backend,
): Promise<{ ok: true; details: HeldDetail[]; missing: string[] } | BackendRefusal> {
  const missing: string[] = [];
  for (const type of types) {
    const found = await send(
      'GET',
      `/personattributetype/${encodeURIComponent(type)}?v=custom:(uuid)`,
      undefined,
      backend,
    );
    if (found.ok) continue;
    if (found.status !== 404) return found;
    missing.push(type);
  }
  const answered = await send(
    'GET',
    `/person/${encodeURIComponent(patient)}?v=custom:(attributes:(uuid,attributeType:(uuid),value,voided))`,
    undefined,
    backend,
  );
  if (!answered.ok) return answered;
  const rows =
    (
      answered.body as {
        attributes?: {
          uuid: string;
          attributeType: { uuid: string };
          value?: unknown;
          voided?: boolean;
        }[];
      }
    ).attributes ?? [];
  const details: HeldDetail[] = [];
  for (const row of rows) {
    if (row.voided === true || !types.includes(row.attributeType.uuid)) continue;
    const value = valueOf(row.value);
    if (value === null || value === '') continue;
    const named = (row.value as { display?: unknown } | null)?.display;
    details.push({
      uuid: row.uuid,
      attributeType: row.attributeType.uuid,
      value: typeof value === 'string' ? unescapeText(value) : String(value),
      display: unescapeText(typeof named === 'string' ? named : String(value)),
    });
  }
  return { ok: true, details, missing };
}

/** Sets these details on the person in one request; one of a type already held is changed. */
export async function saveDetails(
  patient: string,
  set: { attributeType: string; value: string }[],
  backend?: Backend,
): Promise<{ ok: true } | BackendRefusal> {
  const answered = await send(
    'POST',
    `/person/${encodeURIComponent(patient)}`,
    {
      attributes: set.map(({ attributeType, value }) => ({ attributeType, value })),
    },
    backend,
  );
  return answered.ok ? { ok: true } : answered;
}
