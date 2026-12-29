// What sprint 3's backend checks (`npm run check:forms-backend`) need: the Docker backend in
// harness/ (never the public dev3 server), the fixture script's made-up patients, the data layer's
// calls (section 14, point 6), and the checks' own reading of the backend, by REST, with trial 3's
// representation, so that what is held is read independently of the slice's read-back. The data
// layer's code is not read. Every patient is made up and removed by the test that made it.
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { repoRoot } from './forms.js';
import type { Backend, BackendRefusal, HeldEncounter, Now, SavePlan } from './save.js';

// ---- Every request the process makes is counted, whoever makes it. Installed before the data
// layer is imported, so a module that keeps its own reference to `fetch` is counted too.
const realFetch = globalThis.fetch;
let requests = 0;
let writes = 0;
globalThis.fetch = (...args: Parameters<typeof fetch>) => {
  requests += 1;
  const [asked, init] = args;
  const method = init?.method ?? (asked instanceof Request ? asked.method : 'GET');
  if (method.toUpperCase() !== 'GET') writes += 1;
  return realFetch(...args);
};
/** Runs `fn` and gives how many requests were made while it ran. */
export async function countRequests<T>(
  fn: () => Promise<T> | T,
): Promise<{ value: T; requests: number }> {
  const before = requests;
  const value = await fn();
  return { value, requests: requests - before };
}
/** Runs `fn` and gives how many requests that write (any but GET) were made while it ran. */
export async function countWrites<T>(
  fn: () => Promise<T> | T,
): Promise<{ value: T; writes: number }> {
  const before = writes;
  const value = await fn();
  return { value, writes: writes - before };
}

// ---- The fixture script (harness/forms-fixtures.mjs; section 14, point 7).

interface Fixtures {
  encounterType: string;
  form: string;
  location: { uuid: string; display: string };
  provider: { uuid: string; display: string };
  role: { uuid: string; display: string };
}
interface FixtureModule {
  BACKEND: Required<Backend>;
  TEST_PULSE_RANGE: {
    concept: string;
    lowNormal: number;
    hiNormal: number;
    lowCritical: number;
    hiCritical: number;
  };
  fixtures(): Promise<Fixtures>;
  newPatient(caseName: string): Promise<string>;
  removePatient(patient: string): Promise<void>;
}
const fixtureFile = path.join(repoRoot, 'harness/forms-fixtures.mjs');
export const fixture = (await import(fixtureFile)) as FixtureModule;
export const BACKEND = fixture.BACKEND;
/** Triage's encounter type, form record, location, provider and role on the backend (asked once). */
export function fixtures(): Promise<Fixtures> {
  return fixture.fixtures();
}

/** A made-up patient for the case, removed afterwards whatever happens. */
export async function withPatient<T>(
  caseName: string,
  fn: (patient: string) => Promise<T>,
): Promise<T> {
  const patient = await fixture.newPatient(caseName);
  try {
    return await fn(patient);
  } finally {
    await fixture.removePatient(patient);
  }
}

// ---- The data layer (section 14, point 6). A script imports encounters.ts itself.

export type DataResult<T> = ({ ok: true } & T) | BackendRefusal;
interface DataLayer {
  createEncounter(plan: SavePlan, backend?: Backend): Promise<DataResult<{ uuid: string }>>;
  readEncounter(uuid: string, backend?: Backend): Promise<DataResult<{ encounter: HeldEncounter }>>;
  // Named in section 14, point 6; not built by the slice.
  editEncounter?(uuid: string, edit: unknown, backend?: Backend): Promise<unknown>;
  lastVisit?(
    patient: string,
    encounterType: string,
    before: string,
    backend?: Backend,
  ): Promise<unknown>;
  referenceRanges?(patient: string, concepts: string[], backend?: Backend): Promise<unknown>;
  unescapeText?(text: string): string;
}
const dataFile = path.join(repoRoot, 'packages/core/src/data/encounters.ts');
export const data = (await import(dataFile)) as DataLayer;
export function dataNamed<K extends keyof DataLayer>(name: K): NonNullable<DataLayer[K]> {
  const f = data[name];
  if (typeof f !== 'function') throw new Error(`the data layer has no ${name} (section 14, 6)`);
  return f;
}
/** The value inside `{ ok: true, … }`, or the result itself when it is not wrapped. */
export function unwrap(result: unknown, key: string): unknown {
  if (result && typeof result === 'object' && 'ok' in result) {
    const r = result as Record<string, unknown>;
    if (r['ok'] !== true) throw new Error(`the data layer refused: ${JSON.stringify(result)}`);
    return r[key];
  }
  return result;
}
export async function read(uuid: string): Promise<HeldEncounter> {
  const r = await data.readEncounter(uuid, BACKEND);
  if (!r.ok) throw new Error(`read back refused: ${JSON.stringify(r)}`);
  return r.encounter;
}

/** "Now" for the backend: a few seconds behind the clock, since the backend refuses the future. */
export function nowForBackend(): Now {
  const instant = new Date(Date.now() - 5_000).toISOString();
  return { day: instant.slice(0, 10), instant };
}

/** The zone the server says it is on. */
export async function serverZone(): Promise<string> {
  const { systemInfo } = await restOk<{ systemInfo: Record<string, Record<string, string>> }>(
    'GET',
    '/systeminformation',
  );
  const zone =
    systemInfo['SystemInfo.title.javaRuntimeEnvironmentInformation']?.[
      'SystemInfo.JavaRuntimeEnv.systemTimezone'
    ];
  if (!zone) throw new Error('the server does not say which zone it is on');
  return zone;
}

/** The instant of 00:00 on a day by the server's clock, in the zone the server says it is on. */
export async function serverMidnight(day: string): Promise<number> {
  const zone = await serverZone();
  // "GMT+03:00", or "GMT" alone on UTC.
  const offset = new Intl.DateTimeFormat('en-US', { timeZone: zone, timeZoneName: 'longOffset' })
    .formatToParts(new Date(`${day}T00:00:00Z`))
    .find((part) => part.type === 'timeZoneName')
    ?.value.slice(3);
  return Date.parse(`${day}T00:00:00${offset || 'Z'}`);
}

// ---- The checks' own reading of the backend, by REST.

export async function rest(
  method: string,
  route: string,
  body?: unknown,
): Promise<{ status: number; json: unknown; text: string }> {
  const res = await realFetch(`${BACKEND.base}/ws/rest/v1${route}`, {
    method,
    headers: { Authorization: BACKEND.authorization, 'Content-Type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(120_000),
  });
  const text = await res.text();
  let json: unknown;
  try {
    json = text ? JSON.parse(text) : undefined;
  } catch {
    json = undefined;
  }
  return { status: res.status, json, text };
}
export async function restOk<T = Record<string, unknown>>(
  method: string,
  route: string,
  body?: unknown,
): Promise<T> {
  const r = await rest(method, route, body);
  if (r.status >= 300)
    throw new Error(`${method} ${route} answered ${String(r.status)}: ${r.text.slice(0, 400)}`);
  return r.json as T;
}

/** Trial 3's representation, with `previousVersion` asked as well. */
const REPRESENTATION =
  'custom:(uuid,encounterDatetime,voided,location:(uuid),form:(uuid),encounterType:(uuid),visit:(uuid),encounterProviders:(voided,provider:(uuid),encounterRole:(uuid)),obs:(uuid,concept:(uuid),value,voided,formFieldNamespace,formFieldPath,previousVersion:(uuid),groupMembers:(uuid,concept:(uuid),value,voided,formFieldNamespace,formFieldPath,previousVersion:(uuid))))';

export interface RawObs {
  uuid: string;
  concept: string;
  value: unknown;
  namespace: string | null;
  path: string | null;
  previousVersion: string | null;
  group: string | null;
}
export interface RawEncounter {
  uuid: string;
  datetime: string;
  location: string | null;
  form: string | null;
  encounterType: string | null;
  providers: { provider: string; role: string }[];
  /** Every listed observation, a group and then its members, flat. */
  obs: RawObs[];
}
const valueOf = (v: unknown): unknown =>
  v && typeof v === 'object' && 'uuid' in v ? (v as { uuid: string }).uuid : v;
/** What the backend lists for the encounter, read by the checks themselves. */
interface WireRef {
  uuid: string;
}
interface WireObs {
  uuid: string;
  concept?: WireRef;
  value: unknown;
  voided?: boolean;
  formFieldNamespace?: string | null;
  formFieldPath?: string | null;
  previousVersion?: WireRef | null;
  groupMembers?: WireObs[] | null;
}
interface WireEncounter {
  uuid: string;
  encounterDatetime: string;
  location?: WireRef | null;
  form?: WireRef | null;
  encounterType?: WireRef | null;
  encounterProviders?: { voided?: boolean; provider?: WireRef; encounterRole?: WireRef }[];
  obs?: WireObs[];
}
interface WireList<T> {
  results: T[];
}
export async function listed(encounter: string): Promise<RawEncounter> {
  const e = await restOk<WireEncounter>('GET', `/encounter/${encounter}?v=${REPRESENTATION}`);
  const obs: RawObs[] = [];
  const one = (o: WireObs, group: string | null): RawObs => ({
    uuid: o.uuid,
    concept: o.concept?.uuid ?? '',
    value: valueOf(o.value),
    namespace: o.formFieldNamespace ?? null,
    path: o.formFieldPath ?? null,
    previousVersion: o.previousVersion?.uuid ?? null,
    group,
  });
  for (const o of e.obs ?? []) {
    if (o.voided === true) continue;
    obs.push(one(o, null));
    for (const m of o.groupMembers ?? []) if (m.voided !== true) obs.push(one(m, o.uuid));
  }
  return {
    uuid: e.uuid,
    datetime: e.encounterDatetime,
    location: e.location?.uuid ?? null,
    form: e.form?.uuid ?? null,
    encounterType: e.encounterType?.uuid ?? null,
    providers: (e.encounterProviders ?? [])
      .filter((p) => p.voided !== true)
      .map((p) => ({ provider: p.provider?.uuid ?? '', role: p.encounterRole?.uuid ?? '' })),
    obs,
  };
}
/** The listed observations by path without `o4-forms-`. */
export function byPath(e: RawEncounter): Map<string, RawObs[]> {
  const out = new Map<string, RawObs[]>();
  for (const o of e.obs) {
    const key = o.path?.replace(/^o4-forms-/, '') ?? '(no path)';
    out.set(key, [...(out.get(key) ?? []), o]);
  }
  return out;
}
/** One observation read by its id (trial 7: how a check shows a voided one). */
export async function obsById(uuid: string): Promise<{ voided: boolean; value: unknown }> {
  const o = await restOk<{ voided?: boolean; value: unknown }>(
    'GET',
    `/obs/${uuid}?v=custom:(uuid,voided,value)`,
  );
  return { voided: o.voided === true, value: valueOf(o.value) };
}
/** The patient's encounters the backend lists. */
export async function encountersOf(patient: string): Promise<string[]> {
  const r = await restOk<WireList<WireRef>>(
    'GET',
    `/encounter?patient=${patient}&v=custom:(uuid)&limit=100`,
  );
  return (r.results as { uuid: string }[]).map((x) => x.uuid);
}
/** The patient's observations a search finds (`GET /obs?patient`). */
export async function obsOf(patient: string): Promise<{ uuid: string; value: unknown }[]> {
  const r = await restOk<WireList<{ uuid: string; value: unknown }>>(
    'GET',
    `/obs?patient=${patient}&v=custom:(uuid,value)&limit=100`,
  );
  return (r.results as { uuid: string; value: unknown }[]).map((x) => ({
    uuid: x.uuid,
    value: valueOf(x.value),
  }));
}
/** Made-up patients of one name the backend lists. */
export async function patientsNamed(familyName: string): Promise<number> {
  const r = await restOk<WireList<WireRef>>(
    'GET',
    `/patient?q=${familyName}&v=custom:(uuid)&limit=100`,
  );
  return (r.results as unknown[]).length;
}

/** `npm run --silent forms:save-case -- <args>`: its output and exit code. */
export function saveCaseCommand(args: string[]): { status: number; out: string } {
  try {
    const out = execFileSync('npm', ['run', '--silent', 'forms:save-case', '--', ...args], {
      cwd: repoRoot,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      maxBuffer: 16 * 1024 * 1024,
    });
    return { status: 0, out };
  } catch (e) {
    const err = e as { status?: number; stdout?: string; stderr?: string };
    return { status: err.status ?? -1, out: `${err.stdout ?? ''}${err.stderr ?? ''}` };
  }
}

/** Every row of the encounter's providers, the struck-out ones too (trial `providerEdit`). */
export async function providerRows(
  encounter: string,
): Promise<{ uuid: string; provider: string; voided: boolean }[]> {
  const r = await restOk<WireList<{ uuid: string; voided?: boolean; provider?: WireRef }>>(
    'GET',
    `/encounter/${encounter}/encounterprovider?includeAll=true&v=custom:(uuid,voided,provider:(uuid))`,
  );
  return r.results.map((x) => ({
    uuid: x.uuid,
    provider: x.provider?.uuid ?? '',
    voided: x.voided === true,
  }));
}
/** A provider the backend has besides the fixtures' (as trial `providerEdit` chose it). */
export async function anotherProvider(): Promise<string> {
  const f = await fixtures();
  const r = await restOk<WireList<{ uuid: string; retired?: boolean }>>(
    'GET',
    '/provider?v=custom:(uuid,retired)&limit=50',
  );
  const other = r.results.find((p) => p.uuid !== f.provider.uuid && p.retired !== true);
  if (!other) throw new Error('the backend has one provider only');
  return other.uuid;
}
