// What sprint 9's checks of an ended visit and of a last value's kind of visit need on the Docker
// backend (specs/o4-forms-s9-amendment.md, S9-Ka to Kc, Ea and Eb; docs/design/
// the design note.md, section 22e, item 4, and 22f, item 4). Written from those; the code
// that reads the server for them was not read. Every patient, visit and kind of visit is made up.
import './requests.js';
import { restOk, type DataResult } from './backend.js';
import { BACKEND, data6, fixtures6 } from './s6-backend.js';
import { standingIn, urlOf } from './s8-backend.js';
import type { HeldEncounter } from './save.js';

/** Runs `fn` with a page's own address, `/openmrs/…`, asked of the Docker backend, logged in. */
const asThePage = <T>(fn: () => Promise<T>): Promise<T> =>
  standingIn((real, address, init) => {
    const url = urlOf(address);
    if (!url.startsWith('/openmrs/')) throw new Error(`not a page's own address: ${url}`);
    const headers = new Headers(init?.headers);
    headers.set('Authorization', BACKEND.authorization);
    return real(`${BACKEND.base}${url.slice('/openmrs'.length)}`, { ...init, headers });
  }, fn);
/** A call by the name the form is handed it under: it takes no backend. */
function handed(name: string, named: string): unknown {
  const f = data6.formCalls[name];
  if (typeof f !== 'function') throw new Error(`formCalls has no ${name} (${named})`);
  return f;
}

export type Ended = DataResult<{ stopped: string | null }>;
/** `FormCalls.visitEnded`, named by section 22e, item 4, asked as a page asks it. */
export const visitEnded = (visit: string): Promise<Ended> =>
  asThePage(() =>
    (handed('visitEnded', 'section 22e, 4') as (visit: string) => Promise<Ended>)(visit),
  );

type LastTriage = (
  patient: string,
  encounterType: string,
  before: string,
) => Promise<DataResult<{ encounter: HeldEncounter | null }>>;
/** `FormCalls.lastTriage`, the read an earlier value comes from (section 16), asked as a page asks. */
export const lastTriage: LastTriage = (...of) =>
  asThePage(() => (handed('lastTriage', 'section 16') as LastTriage)(...of));

/** The visit's end by the check's own request; null while it is open. */
export const stopOf = async (visit: string): Promise<string | null> =>
  (
    await restOk<{ stopDatetime: string | null }>(
      'GET',
      `/visit/${visit}?v=custom:(uuid,stopDatetime)`,
    )
  ).stopDatetime;
export const reopen = (visit: string): Promise<unknown> =>
  restOk('POST', `/visit/${visit}`, { stopDatetime: null });

/** The name the server gives a kind of encounter, by the check's own request. */
export const nameOfKind = async (encounterType: string): Promise<string> =>
  (await restOk<{ name: string }>('GET', `/encountertype/${encounterType}?v=custom:(uuid,name)`))
    .name;

/** An encounter of a day gone by, in a visit of that day which has ended. Gives its id. */
export async function earlier(
  patient: string,
  day: string,
  encounterType: string,
  visitType: string,
  obs: { concept: string; value: unknown }[],
): Promise<string> {
  const f = await fixtures6();
  const at = (hour: string): string => `${day}T${hour}:00:00.000+0000`;
  const visit = await restOk<{ uuid: string }>('POST', '/visit', {
    patient,
    visitType,
    location: f.location.uuid,
    startDatetime: at('08'),
    stopDatetime: at('14'),
  });
  const { uuid } = await restOk<{ uuid: string }>('POST', '/encounter', {
    patient,
    visit: visit.uuid,
    encounterType,
    location: f.location.uuid,
    encounterDatetime: at('10'),
    encounterProviders: [{ provider: f.provider.uuid, encounterRole: f.role.uuid }],
    obs,
  });
  return uuid;
}

/**
 * Runs `fn` with every answer of the server changed as a server would write it that has no name for
 * this kind of encounter: `none` in the name's place, or no such key where `none` is undefined. The
 * server itself takes no kind without a name.
 */
export async function withNoName<T>(
  encounterType: string,
  none: null | '' | undefined,
  fn: () => Promise<T>,
): Promise<T> {
  let met = 0;
  const strip = (key: string, value: unknown): unknown => {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) return value;
    if (key !== 'encounterType' && (value as { uuid?: unknown }).uuid !== encounterType)
      return value;
    met += 1;
    return Object.fromEntries(
      Object.entries(value).flatMap(([k, v]) =>
        k !== 'display' && k !== 'name' ? [[k, v]] : none === undefined ? [] : [[k, none]],
      ),
    );
  };
  const value = await standingIn(async (real, ...args) => {
    const answer = await real(...args);
    const text = await answer.text();
    return new Response(JSON.stringify(JSON.parse(text, strip)), {
      status: answer.status,
      headers: { 'Content-Type': 'application/json' },
    });
  }, fn);
  if (met === 0) throw new Error('no answer of the server spoke of the kind of encounter');
  return value;
}
