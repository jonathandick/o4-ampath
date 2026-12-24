// What sprint 8's checks on the Docker backend need (specs/o4-forms-s8-amendment.md with part 0c;
// the design note, section 22, items 4 and 6, and section 22a): the search in two parts, the
// checks' own two requests beside it, a session in another language, and requests held back or
// refused. Written from those two; the engine's code was not read, nor the data layer's workings.
// The backend is only read here.
import './requests.js';
import { restOk, type DataResult } from './backend.js';
import { BACKEND, data6 } from './s6-backend.js';

export interface Found {
  uuid: string;
  display: string;
}
export interface TwoParts {
  first: Found[];
  also: Found[] | 'failed';
}
/** The two parts of a search's answer, as section 22, item 6, names them. */
export async function twoParts(asked: Promise<unknown>): Promise<TwoParts> {
  const got = (await asked) as DataResult<{
    first: Found[];
    /** Not said: whether the answer waits for the second part, or hands it over to be waited for. */
    also: TwoParts['also'] | Promise<TwoParts['also']>;
  }>;
  if (!got.ok) throw new Error(`the data layer refused: ${JSON.stringify(got)}`);
  if (!Array.isArray(got.first))
    throw new Error('the search answers no `first` and `also` (section 22, item 6)');
  return { first: got.first, also: await got.also };
}
export function alsoOf(parts: TwoParts): Found[] {
  if (parts.also === 'failed') throw new Error('the second part failed');
  return parts.also;
}
export const idsOf = (list: Found[]): string[] => list.map((x) => x.uuid);

export const DIAGNOSES = ['Diagnosis'];
export const PROBLEMS = ['Diagnosis', 'Finding', 'Symptom', 'Symptom/Finding'];
export const DRUGS = ['Drug'];
/** The new function beside each search the data layer had (section 22a, 3), here and in `formCalls`. */
function inParts(name: 'searchDiagnosesInParts' | 'searchConceptsInParts') {
  const search = (data6 as unknown as Record<string, unknown>)[name];
  if (typeof search !== 'function' || typeof data6.formCalls[name] !== 'function')
    throw new Error(`the data layer has no ${name}, or not in formCalls (section 22a, 3)`);
  return search as (...args: unknown[]) => Promise<unknown>;
}
/** The search in two parts for a diagnosis; for a problem or a drug, by the classes given. */
export const searchFor = async (words: string, classes: string[]): Promise<unknown> =>
  classes === DIAGNOSES
    ? inParts('searchDiagnosesInParts')(words, BACKEND)
    : inParts('searchConceptsInParts')(words, classes, BACKEND);
/** What the search that was there before answers: `found` for a diagnosis, `results` for the others. */
export async function oldSearch(words: string, classes: string[]): Promise<Found[]> {
  const old = data6 as unknown as Record<
    'searchDiagnoses' | 'searchConcepts',
    (...args: unknown[]) => Promise<DataResult<{ found?: Found[]; results?: Found[] }>>
  >;
  const got = await (classes === DIAGNOSES
    ? old.searchDiagnoses(words, BACKEND)
    : old.searchConcepts(words, classes, BACKEND));
  if (!got.ok) throw new Error(`the data layer refused: ${JSON.stringify(got)}`);
  return got.found ?? got.results ?? [];
}

// ---- The checks' own two requests: names in the session's language, and today's request.

type Row = Found & { retired?: boolean; conceptClass: { display: string } };
let classIds: Promise<Map<string, string>> | undefined;
const classId = async (name: string): Promise<string> => {
  classIds ??= restOk<{ results: Found[] }>(
    'GET',
    '/conceptclass?v=custom:(uuid,display)&limit=100',
  ).then((r) => new Map(r.results.map((c) => [c.display, c.uuid])));
  const id = (await classIds).get(name);
  if (!id) throw new Error(`the backend has no class ${name}`);
  return id;
};
/** What `/conceptsearch` gives in the session's own language, each concept once, in its order. */
export async function ownLanguage(words: string, classes: string[]): Promise<Found[]> {
  const asked = (await Promise.all(classes.map(classId))).map((c) => `&conceptClasses=${c}`);
  const { results } = await restOk<{ results: { concept: Found }[] }>(
    'GET',
    `/conceptsearch?q=${words}${asked.join('')}&limit=50&v=custom:(concept:(uuid,display))`,
  );
  return [...new Map(results.map((r) => [r.concept.uuid, r.concept])).values()];
}
/** What the search found before sprint 8: today's request, less other classes and what is retired. */
export async function todays(words: string, classes: string[]): Promise<Found[]> {
  const { results } = await restOk<{ results: Row[] }>(
    'GET',
    `/concept?q=${words}&limit=50&v=custom:(uuid,display,retired,conceptClass:(display))`,
  );
  return results.filter((r) => r.retired !== true && classes.includes(r.conceptClass.display));
}
/** A concept's class and whether it is retired, by the server's own record of it. */
export async function recordOfConcept(uuid: string): Promise<{ class: string; retired: boolean }> {
  const c = await restOk<Row>(
    'GET',
    `/concept/${uuid}?v=custom:(uuid,display,retired,conceptClass:(display))`,
  );
  return { class: c.conceptClass.display, retired: c.retired === true };
}

// ---- Standing in front of `fetch` for a while: a session of another language, a request refused.

type Fetch = typeof fetch;
export const urlOf = (asked: Parameters<Fetch>[0]): string =>
  asked instanceof Request ? asked.url : asked instanceof URL ? asked.href : asked;
/** Runs `fn` with `stand` in the place of `fetch`; `stand` is given the true one. */
export async function standingIn<T>(
  stand: (real: Fetch, ...args: Parameters<Fetch>) => ReturnType<Fetch>,
  fn: () => Promise<T>,
): Promise<T> {
  const real = globalThis.fetch;
  globalThis.fetch = (...args) => stand(real, ...args);
  try {
    return await fn();
  } finally {
    globalThis.fetch = real;
  }
}
/** The two requests of a search, told apart by where they go. */
export const isOwnLanguage = (url: string): boolean => url.includes('/conceptsearch?');
export const isTodays = (url: string): boolean => /\/concept\?/.test(url);
/** Runs `fn` with every request of a kind answered 500, as a server in trouble answers. */
export const refusing = <T>(which: (url: string) => boolean, fn: () => Promise<T>): Promise<T> =>
  standingIn(
    (real, ...args) =>
      which(urlOf(args[0]))
        ? Promise.resolve(new Response('{"error":{"message":"made up"}}', { status: 500 }))
        : real(...args),
    fn,
  );
/** Runs `fn` with every request made in one session set to a language, as a browser's would be. */
export async function inLanguage<T>(locale: string, fn: () => Promise<T>): Promise<T> {
  const base = `${BACKEND.base}/ws/rest/v1/session`;
  const started = await fetch(base, { headers: { Authorization: BACKEND.authorization } });
  const cookie = /JSESSIONID=[^;]+/.exec(started.headers.get('set-cookie') ?? '')?.[0];
  if (cookie === undefined) throw new Error('the backend gave no session');
  const set = await fetch(base, {
    method: 'POST',
    headers: { Cookie: cookie, 'Content-Type': 'application/json' },
    body: JSON.stringify({ locale }),
  });
  if (!set.ok) throw new Error(`the session was not set to ${locale}: ${String(set.status)}`);
  return standingIn((real, asked, init) => {
    const headers = new Headers(init?.headers);
    headers.delete('Authorization');
    headers.set('Cookie', cookie);
    return real(asked, { ...init, headers });
  }, fn);
}
