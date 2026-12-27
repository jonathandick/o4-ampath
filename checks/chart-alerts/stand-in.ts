// The stand-in as its callers meet it: through the site's own address, with the login cookie and
// nothing else. Written from the interface stated in docs/design/chart-from-the-replica.md, part 2,
// and from no code.
import { Buffer } from 'node:buffer';
import {
  all,
  ask as askBackend,
  basic,
  encountersOf,
  haveVisit,
  must,
  patient,
  patientsNamed,
  REST,
  SITE,
  visitKinds,
  visitsOf,
  type Patient,
} from '../lib/backend.ts';
import { dayOf, HIV_RETURN } from '../lib/people.ts';
import type { Reminder } from './ampath.ts';

export const ETL = '/openmrs/etl/';
/**
 * How long an answer may take, a refusal and a failure too. The design says "does not leave the
 * chart waiting" and gives no number; this one is the checks' own.
 */
export const PATIENCE = 20_000;
/** A patient's long identifier that belongs to nobody. */
export const NOBODY = '00000000-0000-4000-8000-00000000dead';

export interface Given extends Reminder {
  display?: { banner?: boolean; toast?: boolean };
  o4?: {
    ampath?: { file?: string; lines?: string; repository?: string; commit?: string };
    facts?: { column?: string; value?: unknown; visitRecord?: unknown; visitDate?: string }[];
  };
}
export interface Body {
  result?: { person_id?: number; person_uuid?: string; reminders?: Given[] };
  o4?: {
    standIn?: boolean;
    data?: string;
    notAmpath?: boolean;
    workedOutHere?: string[];
    withheld?: { title: string; why: string }[];
    basis?: {
      table?: string;
      copyTakenAt?: string;
      builtAt?: string;
      dateAsked?: string;
      newestVisitInTable?: string | null;
      rows?: number;
      state?: string;
    };
  };
}
export interface Said {
  status: number;
  /** The header that marks every answer. */
  mark: string | null;
  text: string;
  body: Body;
}

const cookies = new Map<string, Promise<string>>();
/** The cookie the browser would send, from a login by request. */
export function cookieOf(login: string): Promise<string> {
  const had = cookies.get(login);
  if (had) return had;
  const asked = fetch(`${SITE}${REST}/session`, { headers: { Authorization: login } }).then(
    async (r) => {
      const { authenticated } = (await r.json()) as { authenticated?: boolean };
      const id = /JSESSIONID=[^;]+/.exec(r.headers.getSetCookie().join('; '))?.[0];
      if (!authenticated || !id) throw new Error('the test backend did not log this user in');
      return id;
    },
  );
  cookies.set(login, asked);
  return asked;
}
export const NURSE = basic('nurse');
export const loginOf = (name: string, password: string): string =>
  `Basic ${Buffer.from(`${name}:${password}`).toString('base64')}`;

export async function ask(
  at: string,
  who: string | { cookie: string } | null = NURSE,
  method = 'GET',
): Promise<Said> {
  const cookie = who === null ? null : typeof who === 'string' ? await cookieOf(who) : who.cookie;
  const r = await fetch(`${SITE}${ETL}${at}`, {
    method,
    headers: { Accept: 'application/json', ...(cookie === null ? {} : { Cookie: cookie }) },
    redirect: 'manual',
    signal: AbortSignal.timeout(PATIENCE),
  }).catch((e: unknown) => {
    if (e instanceof Error && e.name === 'TimeoutError')
      throw new Error(`no answer to ${at} within ${String(PATIENCE / 1000)} seconds: it hangs`);
    throw e;
  });
  const text = await r.text();
  let body: Body = {};
  try {
    const read: unknown = JSON.parse(text);
    if (read !== null && typeof read === 'object') body = read;
  } catch {
    // Not JSON: the text is what there is.
  }
  return { status: r.status, mark: r.headers.get('X-O4-Stand-In'), text, body };
}

/** The browser's own date, year-month-day, so many days from today. */
export const day = (from = 0): string =>
  new Date(Date.now() + from * 86_400_000).toISOString().slice(0, 10);
export const addressOf = (uuid: string, date = day()): string =>
  `patient/${uuid}/hiv-clinical-reminder/${date}`;
/** A success with a list of reminders in it, or a fault said in words. */
export async function remindersOf(uuid: string, date = day()): Promise<Said & { list: Given[] }> {
  const said = await ask(addressOf(uuid, date));
  const list = said.body.result?.reminders;
  if (said.status !== 200 || !Array.isArray(list))
    throw new Error(
      `the stand-in gave no list of reminders: status ${String(said.status)}, "${said.text.slice(0, 120)}"`,
    );
  return { ...said, list };
}
/** What AMPATH's module draws of an answer: title, message, type, and their order. */
export const drawn = (list: Given[]): Reminder[] =>
  list.map(({ title, message, type }) => ({ title, message, type }));

const people = new Map<string, Promise<Patient>>();
/**
 * The made-up patient of that letter. reports/step-1a/make-records.mjs gives each the name
 * "Synthetic … <letter>"; the design leaves the name of T to the builder, and T is looked for as
 * the others are.
 */
export function made(letter: string): Promise<Patient> {
  const had = people.get(letter);
  if (had) return had;
  const asked = patientsNamed('Synthetic').then((found) => {
    const [one, ...more] = found.filter((p) => p.name.endsWith(` ${letter}`));
    if (!one || more.length > 0)
      throw new Error(
        `the site has ${String(one ? more.length + 1 : 0)} made-up patients called "Synthetic … ${letter}", not one: reports/chart.sh makes them`,
      );
    return one;
  });
  people.set(letter, asked);
  return asked;
}
/** The site's own patient with no HIV visit at all (mockup state 5c). */
export const noVisit = (): Promise<Patient> => patient('Njeri Sample');

/** The day of the patient's newest visit record when the copy was taken, from the record itself. */
export async function newestDay(uuid: string, copyTakenAt: string): Promise<string | undefined> {
  const before = (await encountersOf(uuid)).filter(
    (e) => Date.parse(e.encounterDatetime) <= Date.parse(copyTakenAt),
  );
  return before[0] && dayOf(before[0].encounterDatetime);
}

/**
 * The work is done while a visit is under way for the patient, as the chart wants before it lists
 * its forms, whether the stand-in answers or not. A visit begun here is taken away again.
 */
export async function whileOnAVisit<T>(uuid: string, work: () => Promise<T>): Promise<T> {
  const kind = (await visitKinds()).find((k) => HIV_RETURN.test(k.display));
  if (!kind) throw new Error('the test backend offers no HIV return visit');
  const before = (await visitsOf(uuid)).map((v) => v.uuid);
  const visit = await haveVisit(uuid, kind.uuid);
  try {
    return await work();
  } finally {
    if (!before.includes(visit.uuid)) {
      await askBackend('DELETE', `/visit/${visit.uuid}?purge=true`);
      if ((await visitsOf(uuid)).some((v) => v.uuid === visit.uuid))
        await must('DELETE', `/visit/${visit.uuid}?reason=check+over`);
    }
  }
}

/** A user of the test backend who may do nothing; removed by what is given back. */
export async function userWithNoRole(): Promise<{ login: string; remove: () => Promise<void> }> {
  const name = `check-no-role-${String(Date.now())}`;
  const password = 'NoRole123';
  const user = await must<{ uuid: string; person: { uuid: string } }>('POST', '/user', {
    username: name,
    password,
    person: { names: [{ givenName: 'Check', familyName: 'Norole' }], gender: 'F' },
  });
  return {
    login: loginOf(name, password),
    remove: async () => {
      await askBackend('DELETE', `/user/${user.uuid}?purge=true`);
      const left = await all<{ uuid: string }>(`/user?q=${name}&v=custom:(uuid)`);
      if (left.length > 0) await askBackend('DELETE', `/user/${user.uuid}?reason=check+over`);
    },
  };
}
