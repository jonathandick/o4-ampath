// What a form needs fetched before it opens (specs/o4-forms-s4-amendment.md, scenario 1 and part
// 0a; the design note, section 16, item 4), and the calls the form's screen
// is handed (`formCalls`). Part of the data layer, the only place that calls the backend.
//
// Usable under Node as encounters.ts is: every call takes an optional `Backend`. Built in sprint
// 4's first slice: the session, with its provider and location, and the dictionary in pages. The
// last triage and the reference ranges are encounters.ts's `lastVisit` and `referenceRanges`; the
// lists of locations and providers are named in section 16 and not built.
import {
  createEncounter,
  personDetails,
  saveDetails,
  type HeldDetail,
  editEncounter,
  findAt,
  lastVisit,
  noteDictionary,
  readEncounter,
  referenceRanges,
  type Backend,
  type BackendRefusal,
  type EditToSend,
  type EncounterToSend,
  type HeldEncounter,
  type ReferenceRange,
  unescapeText,
} from './encounters.js';

const REST = '/openmrs/ws/rest/v1';

async function get(path: string, backend: Backend | undefined): Promise<unknown> {
  let response: Response;
  let text: string;
  try {
    response = await fetch(`${backend ? `${backend.base}/ws/rest/v1` : REST}${path}`, {
      ...(backend ? {} : { credentials: 'same-origin' as const }),
      headers: {
        Accept: 'application/json',
        'Disable-WWW-Authenticate': 'true',
        ...(backend?.authorization === undefined ? {} : { Authorization: backend.authorization }),
      },
    });
    text = await response.text();
  } catch {
    return refusal(false);
  }
  if (response.status === 502 || response.status === 503 || response.status === 504)
    return refusal(false, response.status);
  if (!response.ok) return refusal(true, response.status, text.slice(0, 400));
  try {
    return { ok: true, body: JSON.parse(text) as unknown };
  } catch {
    return refusal(true, response.status, 'The server answered with something that is not JSON.');
  }
}

function refusal(reached: boolean, status?: number, message?: string): BackendRefusal {
  return {
    ok: false,
    reached,
    ...(status === undefined ? {} : { status }),
    ...(message === undefined ? {} : { message }),
    nothingRecorded: false,
  };
}

type Got = { ok: true; body: unknown } | BackendRefusal;

/** Someone or somewhere by id, with the name the backend shows for it. */
export interface Named {
  uuid: string;
  display: string;
}

/** The session as a form needs it. `provider` and `location` are null where the session has none. */
export interface FormSession {
  authenticated: boolean;
  provider: Named | null;
  location: Named | null;
}

function named(value: unknown): Named | null {
  const raw = value as { uuid?: unknown; display?: unknown } | null | undefined;
  return typeof raw?.uuid === 'string'
    ? { uuid: raw.uuid, display: typeof raw.display === 'string' ? raw.display : raw.uuid }
    : null;
}

/** `GET /session`: whether someone is logged in, their own provider, the location chosen at login. */
export async function formSession(
  backend?: Backend,
): Promise<{ ok: true; session: FormSession } | BackendRefusal> {
  const got = (await get('/session', backend)) as Got;
  if (!got.ok) return got;
  const body = got.body as Record<string, unknown>;
  return {
    ok: true,
    session: {
      authenticated: body['authenticated'] === true,
      provider: named(body['currentProvider']),
      location: named(body['sessionLocation']),
    },
  };
}

/** A concept as the form's reader needs it; the shape of `DictionaryConcept` of @o4/forms. */
export interface FetchedConcept {
  source: string;
  /** The server's own id for what was asked. */
  uuid?: string;
  datatype?: string;
  answers?: string[];
  allowDecimal?: boolean;
  limits?: { lowAbsolute?: number; hiAbsolute?: number };
}

/** The most concepts the backend gives in one request (its absolute limit; trial `fetches`). */
export const DICTIONARY_PAGE = 100;
const CONCEPT_REP =
  'custom:(uuid,datatype:(name),allowDecimal,hiAbsolute,lowAbsolute,answers:(uuid))';

/**
 * The server's dictionary for these concepts, asked in pages of at most 100, side by side (Q4).
 * Every concept the server has is in the answer under its id, `source: 'server'`; one it does not
 * have is absent. Any page refused is the whole call refused.
 */
export async function formDictionary(
  concepts: string[],
  backend?: Backend,
): Promise<{ ok: true; concepts: Record<string, FetchedConcept> } | BackendRefusal> {
  // An id written as a source and a code (`CIEL:5622`) does not come back as it was asked, so each
  // is asked alone; the rest in pages, matched by the id that comes back, case ignored. Each id is
  // escaped: a form may write `#`, `&` or a space in one.
  const byCode = concepts.filter((each) => each.includes(':'));
  const byId = concepts.filter((each) => !each.includes(':'));
  const written = new Map<string, string[]>();
  for (const each of byId)
    written.set(each.toLowerCase(), [...(written.get(each.toLowerCase()) ?? []), each]);
  const asked: string[][] = byCode.map((each) => [each]);
  for (let at = 0; at < byId.length; at += DICTIONARY_PAGE)
    asked.push(byId.slice(at, at + DICTIONARY_PAGE));
  const answers = (await Promise.all(
    asked.map((page) =>
      get(
        `/concept?references=${page.map(encodeURIComponent).join(',')}&limit=${String(DICTIONARY_PAGE)}&v=${CONCEPT_REP}`,
        backend,
      ),
    ),
  )) as Got[];
  const out: Record<string, FetchedConcept> = {};
  for (const [at, got] of answers.entries()) {
    if (!got.ok) return got;
    const results = (got.body as { results?: Record<string, unknown>[] }).results ?? [];
    const code = at < byCode.length ? byCode[at] : undefined;
    for (const each of code !== undefined && results.length !== 1 ? [] : results) {
      const uuid = each['uuid'];
      if (typeof uuid !== 'string') continue;
      const datatype = (each['datatype'] as { name?: unknown } | null | undefined)?.name;
      const listed = ((each['answers'] as { uuid?: unknown }[] | null | undefined) ?? [])
        .map((answer) => answer.uuid)
        .filter((id): id is string => typeof id === 'string');
      const low = each['lowAbsolute'];
      const high = each['hiAbsolute'];
      const limits = {
        ...(typeof low === 'number' ? { lowAbsolute: low } : {}),
        ...(typeof high === 'number' ? { hiAbsolute: high } : {}),
      };
      const found: FetchedConcept = {
        source: 'server',
        ...(typeof datatype === 'string' ? { datatype } : {}),
        ...(listed.length > 0 ? { answers: listed } : {}),
        ...(typeof each['allowDecimal'] === 'boolean'
          ? { allowDecimal: each['allowDecimal'] }
          : {}),
        ...(Object.keys(limits).length > 0 ? { limits } : {}),
      };
      // Under each id as it was written, with the server's own beside it.
      for (const id of code !== undefined ? [code] : (written.get(uuid.toLowerCase()) ?? []))
        out[id] = { ...found, uuid };
    }
  }
  noteDictionary(concepts, new Set(Object.keys(out)));
  return { ok: true, concepts: out };
}

/** Every location the backend lists, as someone or somewhere named. */
export async function formLocations(
  backend?: Backend,
): Promise<{ ok: true; locations: Named[] } | BackendRefusal> {
  const got = (await get('/location?v=custom:(uuid,display,retired)&limit=100', backend)) as Got;
  if (!got.ok) return got;
  const results = (got.body as { results?: Record<string, unknown>[] }).results ?? [];
  return {
    ok: true,
    locations: results
      .filter((each) => each['retired'] !== true)
      .flatMap((each) => {
        const found = named(each);
        return found ? [found] : [];
      }),
  };
}

/** The concept class "Diagnosis", by its name: the server's search cannot be asked for a class. */
const DIAGNOSIS_CLASS = 'Diagnosis';

/**
 * Concepts whose name holds the words and whose class is Diagnosis, in the server's order. The
 * server's search ignores a class it is asked for (sprint 6's trial 10), so the sorting is here.
 */
export async function searchDiagnoses(
  words: string,
  backend?: Backend,
): Promise<{ ok: true; found: Named[]; more?: boolean } | BackendRefusal> {
  const query = new URLSearchParams({
    q: words,
    v: 'custom:(uuid,display,retired,conceptClass:(display))',
    limit: '50',
  });
  const got = (await get(`/concept?${query.toString()}`, backend)) as Got;
  if (!got.ok) return got;
  const results = (got.body as { results?: Record<string, unknown>[] }).results ?? [];
  return {
    ok: true,
    // A full page: there may be more the server did not give (section 20b, item F).
    ...(results.length >= 50 ? { more: true } : {}),
    found: results
      .filter(
        (each) =>
          each['retired'] !== true &&
          (each['conceptClass'] as { display?: unknown } | null | undefined)?.display ===
            DIAGNOSIS_CLASS,
      )
      .flatMap((each) => {
        const found = named(each);
        return found ? [found] : [];
      }),
  };
}

/** A visit with its kind, as a form needs it (sprint 7). */
export interface FormVisit {
  uuid: string;
  type: Named;
}

const VISIT_REP = 'custom:(uuid,visitType:(uuid,display))';

/**
 * The visit a form's rules ask the kind of: for a new form, the visit it is opened in; for an edit,
 * the saved encounter's own visit, from the encounter's record. `null` where there is none.
 */
export async function visitOf(
  handed: { encounterUuid?: string; visitUuid?: string | null },
  backend?: Backend,
): Promise<{ ok: true; visit: FormVisit | null } | BackendRefusal> {
  const encounter = handed.encounterUuid ?? '';
  const visit = handed.visitUuid ?? '';
  if (encounter === '' && visit === '') return { ok: true, visit: null };
  const got = (await get(
    encounter === ''
      ? `/visit/${encodeURIComponent(visit)}?v=${VISIT_REP}`
      : `/encounter/${encodeURIComponent(encounter)}?v=custom:(visit:${VISIT_REP.slice('custom:'.length)})`,
    backend,
  )) as Got;
  if (!got.ok) return got;
  const raw = (encounter === '' ? got.body : (got.body as { visit?: unknown }).visit) as
    { uuid?: unknown; visitType?: unknown } | null | undefined;
  const type = named(raw?.visitType);
  return {
    ok: true,
    visit: typeof raw?.uuid === 'string' && type ? { uuid: raw.uuid, type } : null,
  };
}

/** A note of this same visit: its answer's text, when it was written, and its kind by name. */
export interface VisitNote {
  text: string;
  instant: string;
  from: string;
}

const NOTES_REP =
  'custom:(uuid,encounters:(uuid,voided,encounterDatetime,encounterType:(uuid,display),obs:(uuid,voided,value,concept:(uuid))))';

/**
 * The newest encounter of this type in this visit, by its own time, and its answer to this
 * concept (sprint 9): one read of the visit. `null` where the visit has no such encounter that is
 * not struck out, or where the newest has no such answer that is not struck out and is a text.
 * An older note is never looked into in the newest's place.
 */
export async function sameVisitNote(
  visit: string,
  encounterType: string,
  concept: string,
  backend?: Backend,
): Promise<{ ok: true; note: VisitNote | null } | BackendRefusal> {
  const got = (await get(`/visit/${encodeURIComponent(visit)}?v=${NOTES_REP}`, backend)) as Got;
  if (!got.ok) return got;
  interface RawNote {
    voided?: boolean;
    encounterDatetime?: string;
    encounterType?: { uuid?: string; display?: string } | null;
    obs?: { voided?: boolean; value?: unknown; concept?: { uuid?: string } | null }[] | null;
  }
  const stamp = (each: RawNote): number =>
    Date.parse((each.encounterDatetime ?? '').replace(/([+-]\d{2})(\d{2})$/, '$1:$2'));
  const newest = ((got.body as { encounters?: RawNote[] | null } | undefined)?.encounters ?? [])
    .filter(
      (each) =>
        each.voided !== true &&
        each.encounterType?.uuid?.toLowerCase() === encounterType.toLowerCase() &&
        !Number.isNaN(stamp(each)),
    )
    .sort((a, b) => stamp(b) - stamp(a))[0];
  const answer = newest?.obs?.find(
    (each) => each.voided !== true && each.concept?.uuid?.toLowerCase() === concept.toLowerCase(),
  );
  return {
    ok: true,
    note:
      newest !== undefined && typeof answer?.value === 'string' && answer.value.trim() !== ''
        ? {
            // As it was written: the server escapes `&`, `<` and `>` in what it keeps.
            text: unescapeText(answer.value),
            instant: newest.encounterDatetime ?? '',
            from: unescapeText(newest.encounterType?.display ?? ''),
          }
        : null,
  };
}

/**
 * Whether the visit has been ended (sprint 9): when, as the server writes it, or null while it is
 * open. One read of the visit.
 */
export async function visitEnded(
  visit: string,
  backend?: Backend,
): Promise<{ ok: true; stopped: string | null } | BackendRefusal> {
  const got = (await get(
    `/visit/${encodeURIComponent(visit)}?v=custom:(uuid,stopDatetime)`,
    backend,
  )) as Got;
  if (!got.ok) return got;
  const stopped = (got.body as { stopDatetime?: unknown } | undefined)?.stopDatetime;
  return { ok: true, stopped: typeof stopped === 'string' ? stopped : null };
}

/** The answers the server lists for each of these concepts, in its order, by their names. */
export async function conceptAnswers(
  concepts: string[],
  backend?: Backend,
): Promise<
  { ok: true; answers: Record<string, { concept: string; label: string }[]> } | BackendRefusal
> {
  const out: Record<string, { concept: string; label: string }[]> = {};
  for (const concept of concepts) {
    const got = (await get(
      `/concept/${encodeURIComponent(concept)}?v=custom:(uuid,answers:(uuid,display,retired))`,
      backend,
    )) as Got;
    if (!got.ok) return got;
    const answers = (got.body as { answers?: Record<string, unknown>[] | null }).answers ?? [];
    out[concept] = answers
      .filter((each) => each['retired'] !== true)
      .flatMap((each) => {
        const found = named(each);
        return found ? [{ concept: found.uuid, label: found.display }] : [];
      });
  }
  return { ok: true, answers: out };
}

/** How many results one search asks for; a full page means there may be more. */
const SEARCH_PAGE = 50;

/**
 * Concepts whose name holds the words and whose class is one of those named (by name or id), in the
 * server's order. The server ignores a class it is asked for, so the sorting is here.
 */
export async function searchConcepts(
  words: string,
  classes: string[],
  backend?: Backend,
): Promise<{ ok: true; results: (Named & { class: string })[]; more: boolean } | BackendRefusal> {
  const query = new URLSearchParams({
    q: words,
    v: 'custom:(uuid,display,retired,conceptClass:(uuid,display))',
    limit: String(SEARCH_PAGE),
  });
  const got = (await get(`/concept?${query.toString()}`, backend)) as Got;
  if (!got.ok) return got;
  const results = (got.body as { results?: Record<string, unknown>[] }).results ?? [];
  return {
    ok: true,
    more: results.length >= SEARCH_PAGE,
    results: results.flatMap((each) => {
      const found = named(each);
      const of = named(each['conceptClass']);
      return found &&
        of &&
        each['retired'] !== true &&
        (classes.includes(of.display) || classes.includes(of.uuid))
        ? [{ ...found, class: of.display }]
        : [];
    }),
  };
}

/**
 * OpenMRS's own ids of the classes the screen's searches name. `/conceptsearch` ignores a class it
 * does not know and then answers with every class, so ids are sent and the answer is filtered too.
 */
const CLASS_IDS: Record<string, string> = {
  Drug: '8d490dfc-c2cc-11de-8d13-0010c6dffd0f',
  Diagnosis: '8d4918b0-c2cc-11de-8d13-0010c6dffd0f',
  Finding: '8d491a9a-c2cc-11de-8d13-0010c6dffd0f',
  Symptom: '8d492954-c2cc-11de-8d13-0010c6dffd0f',
  'Symptom/Finding': '8d492b2a-c2cc-11de-8d13-0010c6dffd0f',
};

/** Concepts found by a name in the session's language, of these classes, in the server's order. */
async function ownLanguage(
  words: string,
  classes: string[],
  backend: Backend | undefined,
): Promise<{ ok: true; found: (Named & { class: string })[] } | BackendRefusal> {
  const query = new URLSearchParams({
    q: words,
    v: 'custom:(concept:(uuid,display,retired,conceptClass:(uuid,display)))',
    limit: String(SEARCH_PAGE),
  });
  for (const each of classes) query.append('conceptClasses', CLASS_IDS[each] ?? each);
  const got = (await get(`/conceptsearch?${query.toString()}`, backend)) as Got;
  if (!got.ok) return got;
  const results = (got.body as { results?: { concept?: Record<string, unknown> }[] }).results ?? [];
  const byId = new Map<string, Named & { class: string }>();
  for (const { concept } of results) {
    const found = named(concept);
    const of = named(concept?.['conceptClass']);
    if (
      found &&
      of &&
      concept?.['retired'] !== true &&
      (classes.includes(of.display) || classes.includes(of.uuid))
    )
      byId.set(found.uuid, { ...found, class: of.display });
  }
  return { ok: true, found: [...byId.values()] };
}

/**
 * A search in two parts: `first` is what the names of the session's language find; `also`, what
 * today's search over every language finds and `first` has not, or 'failed'. The two requests are
 * sent together. `first` is answered as soon as it is in; `also` and `more` (today's page was full)
 * are handed over to be waited for. The whole call is refused only where `first` is.
 */
export interface InParts<T> {
  ok: true;
  first: T[];
  also: Promise<T[] | 'failed'>;
  more: Promise<boolean>;
}

async function inParts<T extends Named>(
  own: Promise<{ ok: true; found: T[] } | BackendRefusal>,
  every: Promise<{ ok: true; found: T[]; more?: boolean } | BackendRefusal>,
): Promise<InParts<T> | BackendRefusal> {
  const got = await own;
  if (!got.ok) return got;
  const there = new Set(got.found.map((each) => each.uuid));
  return {
    ok: true,
    first: got.found,
    also: every.then((all) =>
      all.ok ? all.found.filter((each) => !there.has(each.uuid)) : ('failed' as const),
    ),
    more: every.then((all) => all.ok && all.more === true),
  };
}

/** `searchDiagnoses`, in two parts. */
export function searchDiagnosesInParts(
  words: string,
  backend?: Backend,
): Promise<InParts<Named> | BackendRefusal> {
  return inParts<Named>(
    ownLanguage(words, [DIAGNOSIS_CLASS], backend).then((got) =>
      got.ok ? { ok: true, found: got.found.map(({ uuid, display }) => ({ uuid, display })) } : got,
    ),
    searchDiagnoses(words, backend),
  );
}

/** `searchConcepts`, in two parts. */
export function searchConceptsInParts(
  words: string,
  classes: string[],
  backend?: Backend,
): Promise<InParts<Named & { class: string }> | BackendRefusal> {
  return inParts(
    ownLanguage(words, classes, backend),
    searchConcepts(words, classes, backend).then((got) =>
      got.ok ? { ok: true, found: got.results, more: got.more } : got,
    ),
  );
}

/** Places whose names begin with the words. */
export async function searchLocations(
  words: string,
  backend?: Backend,
): Promise<{ ok: true; results: Named[]; more: boolean } | BackendRefusal> {
  const query = new URLSearchParams({
    q: words,
    v: 'custom:(uuid,display,retired)',
    limit: String(SEARCH_PAGE),
  });
  const got = (await get(`/location?${query.toString()}`, backend)) as Got;
  if (!got.ok) return got;
  const results = (got.body as { results?: Record<string, unknown>[] }).results ?? [];
  const begins = words.trim().toLowerCase();
  return {
    ok: true,
    more: results.length >= SEARCH_PAGE,
    results: results.flatMap((each) => {
      const found = named(each);
      return found && each['retired'] !== true && found.display.toLowerCase().startsWith(begins)
        ? [found]
        : [];
    }),
  };
}

/** Every provider the backend lists that is not retired. */
export async function formProviders(
  backend?: Backend,
): Promise<{ ok: true; providers: Named[] } | BackendRefusal> {
  const got = (await get('/provider?v=custom:(uuid,display,retired)&limit=100', backend)) as Got;
  if (!got.ok) return got;
  const results = (got.body as { results?: Record<string, unknown>[] }).results ?? [];
  return {
    ok: true,
    providers: results
      .filter((each) => each['retired'] !== true)
      .flatMap((each) => {
        const found = named(each);
        return found ? [found] : [];
      }),
  };
}

/**
 * The data layer's calls as the form's screen takes them, in one object, so that a check can hand
 * made-up ones in their place. The screen's own statement of this type is `FormCalls` of
 * @o4/forms-ui; the two match by shape.
 */
export const formCalls = {
  session: (): Promise<{ ok: true; session: FormSession } | BackendRefusal> => formSession(),
  dictionary: (
    concepts: string[],
  ): Promise<{ ok: true; concepts: Record<string, FetchedConcept> } | BackendRefusal> =>
    formDictionary(concepts),
  createEncounter: (plan: EncounterToSend): Promise<{ ok: true; uuid: string } | BackendRefusal> =>
    createEncounter(plan),
  readEncounter: (uuid: string): Promise<{ ok: true; encounter: HeldEncounter } | BackendRefusal> =>
    readEncounter(uuid),
  lastTriage: (
    patient: string,
    encounterType: string,
    before: string,
  ): Promise<{ ok: true; encounter: HeldEncounter | null } | BackendRefusal> =>
    lastVisit(patient, encounterType, before),
  ranges: (
    patient: string,
    concepts: string[],
  ): Promise<{ ok: true; ranges: ReferenceRange[] } | BackendRefusal> =>
    referenceRanges(patient, concepts),
  findAt: (
    patient: string,
    encounterType: string,
    instant: string,
  ): Promise<{ ok: true; encounters: HeldEncounter[] } | BackendRefusal> =>
    findAt(patient, encounterType, instant),
  editEncounter: (uuid: string, edit: EditToSend): Promise<{ ok: true } | BackendRefusal> =>
    editEncounter(uuid, edit),
  locations: (): Promise<{ ok: true; locations: Named[] } | BackendRefusal> => formLocations(),
  providers: (): Promise<{ ok: true; providers: Named[] } | BackendRefusal> => formProviders(),
  searchDiagnoses: (
    words: string,
  ): Promise<{ ok: true; found: Named[]; more?: boolean } | BackendRefusal> =>
    searchDiagnoses(words),
  personDetails: (
    patient: string,
    types: string[],
  ): Promise<{ ok: true; details: HeldDetail[]; missing: string[] } | BackendRefusal> =>
    personDetails(patient, types),
  saveDetails: (
    patient: string,
    set: { attributeType: string; value: string }[],
  ): Promise<{ ok: true } | BackendRefusal> => saveDetails(patient, set),
  visitOf: (handed: {
    encounterUuid?: string;
    visitUuid?: string | null;
  }): Promise<{ ok: true; visit: FormVisit | null } | BackendRefusal> => visitOf(handed),
  sameVisitNote: (
    visit: string,
    encounterType: string,
    concept: string,
  ): Promise<{ ok: true; note: VisitNote | null } | BackendRefusal> =>
    sameVisitNote(visit, encounterType, concept),
  visitEnded: (visit: string): Promise<{ ok: true; stopped: string | null } | BackendRefusal> =>
    visitEnded(visit),
  conceptAnswers: (
    concepts: string[],
  ): Promise<
    { ok: true; answers: Record<string, { concept: string; label: string }[]> } | BackendRefusal
  > => conceptAnswers(concepts),
  searchConcepts: (
    words: string,
    classes: string[],
  ): Promise<
    { ok: true; results: (Named & { class: string })[]; more: boolean } | BackendRefusal
  > => searchConcepts(words, classes),
  searchLocations: (
    words: string,
  ): Promise<{ ok: true; results: Named[]; more: boolean } | BackendRefusal> =>
    searchLocations(words),
  searchDiagnosesInParts: (words: string): Promise<InParts<Named> | BackendRefusal> =>
    searchDiagnosesInParts(words),
  searchConceptsInParts: (
    words: string,
    classes: string[],
  ): Promise<InParts<Named & { class: string }> | BackendRefusal> =>
    searchConceptsInParts(words, classes),
};
