// The test backend as the checks read it: through the site's own address, as the test
// administrator, by its public REST calls. Everything here is made-up data on a throwaway server.
import { Buffer } from 'node:buffer';

export const PORT = process.env['O4_AMPATH_PORT'] ?? '8050';
export const SITE = `http://localhost:${PORT}`;
export const SPA = '/openmrs/spa';
export const REST = '/openmrs/ws/rest/v1';
/** The reference backend image's own well-known test accounts (README.md). */
export const USERS = {
  nurse: { name: 'nurse', password: 'Nurse123' },
  admin: { name: 'admin', password: 'Admin123' },
} as const;
export type User = keyof typeof USERS;
export const CLINIC = 'Mto Clinic (made up)';
export const basic = (user: User): string =>
  `Basic ${Buffer.from(`${USERS[user].name}:${USERS[user].password}`).toString('base64')}`;

export interface Answer {
  status: number;
  body: unknown;
}
export async function ask(method: string, at: string, data?: unknown): Promise<Answer> {
  const r = await fetch(`${SITE}${REST}${at}`, {
    method,
    headers: { Authorization: basic('admin'), 'Content-Type': 'application/json' },
    ...(data === undefined ? {} : { body: JSON.stringify(data) }),
    signal: AbortSignal.timeout(60_000),
  });
  const text = await r.text();
  try {
    return { status: r.status, body: text ? JSON.parse(text) : null };
  } catch {
    return { status: r.status, body: text };
  }
}
/** The same, when anything but success is a fault. */
export async function must<T>(method: string, at: string, data?: unknown): Promise<T> {
  const r = await ask(method, at, data);
  if (r.status >= 300)
    throw new Error(`${method} ${at}: ${String(r.status)} ${JSON.stringify(r.body).slice(0, 300)}`);
  return r.body as T;
}
/** Every page of a list the server gives in pages. */
export async function all<T>(at: string): Promise<T[]> {
  const out: T[] = [];
  const join = at.includes('?') ? '&' : '?';
  for (;;) {
    const page = await must<{ results: T[]; links?: { rel: string }[] }>(
      'GET',
      `${at}${join}limit=100&startIndex=${String(out.length)}`,
    );
    out.push(...page.results);
    if (page.results.length === 0 || !page.links?.some((l) => l.rel === 'next')) return out;
  }
}

export interface Patient {
  uuid: string;
  name: string;
  gender: string;
  age: number;
}
export async function patientsNamed(name: string): Promise<Patient[]> {
  const found = await all<{
    uuid: string;
    person: { display: string; gender: string; age: number };
  }>(`/patient?q=${encodeURIComponent(name)}&v=custom:(uuid,person:(display,gender,age))`);
  return found.map((p) => ({
    uuid: p.uuid,
    name: p.person.display,
    gender: p.person.gender,
    age: p.person.age,
  }));
}
/** The one patient of that name; two of a name are a fault in the data, and said so. */
export async function patient(name: string): Promise<Patient> {
  const found = (await patientsNamed(name)).filter((p) => p.name === name);
  if (found.length !== 1)
    throw new Error(
      `the test backend has ${String(found.length)} patients named "${name}", not one`,
    );
  return found[0] as Patient;
}

export interface Obs {
  uuid: string;
  concept: { uuid: string; display: string };
  value: unknown;
  voided: boolean;
  formFieldPath: string | null;
  groupMembers: Obs[] | null;
}
export interface Encounter {
  uuid: string;
  encounterDatetime: string;
  form: { uuid: string; display: string } | null;
  encounterType: { uuid: string; display: string };
  location: { display: string } | null;
  visit: {
    uuid: string;
    startDatetime: string;
    visitType: { uuid: string; display: string };
  } | null;
  encounterProviders: { display: string }[];
  obs: Obs[];
}
const OBS =
  'uuid,concept:(uuid,display),value,voided,formFieldPath,groupMembers:(uuid,concept:(uuid,display),value,voided,formFieldPath)';
const ENCOUNTER = `custom:(uuid,encounterDatetime,form:(uuid,display),encounterType:(uuid,display),location:(display),visit:(uuid,startDatetime,visitType:(uuid,display)),encounterProviders:(display),obs:(${OBS}))`;
/** A patient's encounters, newest first, with everything recorded in each. */
export async function encountersOf(patient: string): Promise<Encounter[]> {
  const found = await all<Encounter>(`/encounter?patient=${patient}&v=${ENCOUNTER}`);
  return found.sort((a, b) => Date.parse(b.encounterDatetime) - Date.parse(a.encounterDatetime));
}
export const encounter = (uuid: string): Promise<Encounter> =>
  must('GET', `/encounter/${uuid}?v=${ENCOUNTER}`);
/** Observations with the members of their groups beside them, groups themselves left out. */
export function flat(obs: Obs[]): Obs[] {
  return obs.flatMap((o) => (o.groupMembers?.length ? flat(o.groupMembers) : [o]));
}
/** An observation's value as one text: a coded answer by its concept, a day by its day. */
export function valueOf(o: Obs): string {
  const v = o.value;
  if (v !== null && typeof v === 'object' && 'uuid' in v)
    return String((v as { uuid: string }).uuid);
  if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(v)) return v.slice(0, 10);
  return String(v);
}

export interface Visit {
  uuid: string;
  startDatetime: string;
  stopDatetime: string | null;
  visitType: { uuid: string; display: string };
}
export async function visitsOf(patient: string): Promise<Visit[]> {
  const found = await all<Visit>(
    `/visit?patient=${patient}&includeInactive=true&v=custom:(uuid,startDatetime,stopDatetime,visitType:(uuid,display))`,
  );
  return found.sort((a, b) => Date.parse(b.startDatetime) - Date.parse(a.startDatetime));
}
export const active = (visits: Visit[]): Visit[] => visits.filter((v) => v.stopDatetime === null);
/** Ends the patient's active visits, so that a check can start one. */
export async function endVisits(patient: string): Promise<void> {
  for (const v of active(await visitsOf(patient)))
    await must('POST', `/visit/${v.uuid}`, { stopDatetime: new Date().toISOString() });
}
export async function clinicId(): Promise<string> {
  const found = await all<{ uuid: string; display: string }>(
    `/location?q=${encodeURIComponent(CLINIC)}&v=custom:(uuid,display)`,
  );
  const clinic = found.find((l) => l.display === CLINIC);
  if (!clinic) throw new Error(`the test backend has no clinic "${CLINIC}"`);
  return clinic.uuid;
}
export async function visitKinds(): Promise<{ uuid: string; display: string }[]> {
  return all('/visittype?v=custom:(uuid,display)');
}
/**
 * An active visit of the kind for the patient. One that is there is kept; otherwise one is started
 * by request, so that the form's checks do not wait on the check of "Start visit" (scenario 5).
 */
export async function haveVisit(patient: string, kind: string): Promise<Visit> {
  const now = active(await visitsOf(patient));
  if (now.length === 1 && now[0]?.visitType.uuid === kind) return now[0];
  await endVisits(patient);
  await new Promise((r) => setTimeout(r, 2_000)); // two visits of a patient may not touch
  await must('POST', '/visit', {
    patient,
    visitType: kind,
    location: await clinicId(),
    startDatetime: new Date(Date.now() - 1_000).toISOString(),
  });
  return active(await visitsOf(patient))[0] as Visit;
}
