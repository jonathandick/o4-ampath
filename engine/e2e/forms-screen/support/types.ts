// What a check hands the page (e2e/forms-screen/page/main.ts) and what the page writes back.
// Kept apart from the page, which the e2e TypeScript project leaves out (e2e/tsconfig.json): the
// page compiles the screen's source, whose own project checks it.

/** What a check may set. Every field is optional; the defaults are the boy of 5, all answering. */
export interface Setup {
  patient?: { gender?: string; birthDate?: string } | null;
  /** The browser's "now", as local time text (the page is run in UTC). */
  now?: string;
  encounterUuid?: string;
  visitUuid?: string;
  visitStartDatetime?: string;
  /** Sprint 5, 5H-C: the visit's type, handed as the slot hands it (`visitTypeUuid`, and in `visit`). */
  visitTypeUuid?: string;
  session?: {
    authenticated: boolean;
    provider: { uuid: string; display: string } | null;
    location: { uuid: string; display: string } | null;
  };
  /** Needs that answer with a refusal: 'session', 'dictionary', 'lastTriage', 'ranges', 'locations', 'providers'. */
  fail?: string[];
  /** Calls held until `window.__o4Release(name)`: any of the needs, or 'createEncounter', 'readEncounter'. */
  hold?: string[];
  ranges?: unknown[];
  lastTriage?: unknown;
  /** Sprint 5, 5E: the text of the form drawn in place of triage. */
  formText?: string;
  /** Sprint 5, 5E: a saved encounter (a `HeldEncounter`), answered by its id to `readEncounter`. */
  saved?: { uuid: string };
  // Sprint 6, 6E (section 20). Each is absent by default, and the page is then what it was.
  /** The list `searchDiagnoses` looks in; without it the call is not handed at all. */
  diagnoses?: { uuid: string; display: string }[];
  /** 6H-C (section 20b, item F): the words for which the server's page came back full (`more`). */
  diagnosesMore?: string[];
  /**
   * The record's details by type; without it `personDetails` and `saveDetails` are not handed. The
   * record is this object: a check changes it in the page (`window.__o4.setup`) for "changed by
   * someone else meanwhile", as it changes `saved` for "the laboratory has begun it meanwhile".
   */
  details?: Record<string, { value: string; display: string }>;
  /** The types the server does not have. */
  detailsMissing?: string[];
  /** What the server holds, whatever `saveDetails` was sent. */
  detailsHeldAs?: Record<string, { value: string; display: string }>;
  /** How many times `saveDetails` fails before it is taken. */
  saveDetailsFails?: number;
  /** `createEncounter` is answered as refused by the server, nothing recorded. */
  refuseCreate?: boolean;
  /** The saved encounter as `readEncounter` gives it once `editEncounter` was taken. */
  savedAfterEdit?: { uuid: string };
  /** What is wrong with the first diagnosis in the read-back of a new encounter. */
  spoilDiagnosis?: 'noConcept' | 'missing' | 'otherRank';
  /** The names the server has for concepts, for a read-back's `display`. */
  names?: Record<string, string>;
  // Sprint 7, 7E (section 21, item 4, "The data layer's new calls"). `visitOf`, `conceptAnswers`,
  // `searchConcepts` and `searchLocations` are always handed; each of these says what they answer.
  /** What `visitOf` answers; null is "no visit". Absent: the visit handed, of `visitTypeUuid`'s kind. */
  visit?: { uuid: string; type: { uuid: string; display: string } } | null;
  /** The answers the server lists for a concept; a concept not named has none. */
  conceptAnswers?: Record<string, { concept: string; label: string }[]>;
  /** The concepts `searchConcepts` looks in, of any class: it gives those of the classes asked for. */
  concepts?: { uuid: string; display: string; class: string }[];
  /** The places `searchLocations` looks in, by the start of the name. */
  places?: { uuid: string; display: string }[];
  /** The words for which the server's page of places came back full (`more`). */
  placesMore?: string[];
  /** What the server holds for a place that was saved: another place, or plain text (S7-Fd). */
  spoilPlace?: { uuid: string; display: string } | string;
  // Sprint 8 (section 22a, ruling 3). Each is absent by default, and the page is then what it was,
  // but that the two searches in parts are handed beside the old ones.
  /** What only the search by names in other languages finds, looked in as `concepts` is. */
  alsoConcepts?: { uuid: string; display: string; class: string }[];
  /** The same for `searchDiagnoses`. */
  alsoDiagnoses?: { uuid: string; display: string }[];
  /** The second part of every search fails (`also: 'failed'`), until it is mended. */
  alsoFails?: boolean;
  // Sprint 8, "Prescribe drug" (section 22, item 6). `openPanel` is always handed but where said.
  /**
   * What the made-up `openPanel` does. Absent or 'closed': the panel takes the form's place, waits
   * where 'openPanel' is held, goes, and 'closed' is answered; 'refused' is answered; or it throws.
   */
  panel?: 'closed' | 'refused' | 'throws';
  /** The site hands no `openPanel` at all. */
  noOpenPanel?: boolean;
  /** When the visit handed ended (the slot's `visit.stopDatetime`); absent, it is open. */
  visitStopDatetime?: string;
  // Sprint 9 (section 22e, item 4). Each is absent by default. `visitEnded` (answering that the visit
  // is open) and `notify` are always handed; `sameVisitNote` only where `note` is set.
  /** What `sameVisitNote` answers; null is "no such note in this visit". */
  note?: { text: string; instant: string; from: string } | null;
  /** `sameVisitNote` throws in place of answering. */
  noteThrows?: boolean;
  /** When the server says the visit ended, for `visitEnded`; absent or null, it is open. */
  visitStopped?: string | null;
  /** Calls refused by a server that was reached, with the status given: 401, nobody is logged in. */
  status?: Record<string, number>;
  /** The first create gets no answer: it never arrived ('before'), or it did and is held ('after'). */
  loseCreate?: 'before' | 'after';
  /** A time of day comes back as the server gives it: `1970-01-01T10:30:00.000+0000`. */
  serverTimes?: boolean;
  /** The encounter's instant as the made-up server gives it back, whatever day was sent. */
  heldInstant?: string;
  /** Ids the form writes that the made-up server does not have. */
  lacks?: string[];
  // Sprint 10 (section 22i, item 4). Each is absent by default, and the page is then what it was. The
  // login is `session`: with its place and its provider, or with either or both null.
  /** With `refuseCreate`: the server's own words, in place of the page's. */
  refusalWords?: string;
  /** A form that was taken cannot be read back: the server answers with these words. */
  readBackFails?: string;
  /** What the server holds for a concept, whatever was sent. */
  holds?: Record<string, unknown>;
  /** The server keeps a value by its concept's kind: digits as text on a text, a number on a number. */
  keepsByKind?: boolean;
  /**
   * Whether the server says that a concept is a medicine. Given as `isMedicine` with every answer
   * `conceptAnswers` lists, and with the concept itself where it is asked for by its own id.
   */
  medicines?: Record<string, boolean>;
  // The refused edit (docs/forms/nested-groups-finding.md, sections 16 and 17, at the top of the
  // repository). Absent by default, and the page is then what it was.
  /** The saved encounter is kept by a server that carries out each edit (page/keeping-server.ts). */
  server?: KeepingServer;
}
/** What the keeping server does otherwise than carry out an edit and tell what came of it. */
export interface KeepingServer {
  /** One entry to each `editEncounter`, in turn; none, or an empty one: it is carried out. */
  answers?: EditAnswer[];
  /** After an edit the observations are listed the other way about: rows, members and ticks. */
  reorders?: boolean;
  /** Reading the encounter is answered with a 500, until `window.__o4Server.readsAgain()`. */
  readsFail?: boolean;
  /** A changed date or place has every number in a group judged by today's range: `ranges` (section 20). */
  judgesAgain?: boolean;
  /** A held answer changed in place beside a diagnosis or a test is refused (page/guard.ts). */
  guards?: boolean;
}
export interface EditAnswer {
  /** Refused, with this status. Nothing is kept of it but what `keeping` says. */
  refused?: number;
  /** What is kept of a refused edit: its struck orders, this new date, these values in place of its own. */
  keeping?: { struckOrders?: boolean; date?: string; values?: Record<string, unknown> };
  /** No answer comes, and the edit is not there: 'lost' for good, 'late' until `__o4Server.arrive()`. */
  noAnswer?: 'lost' | 'late';
  /** With `noAnswer`: the status of what stood in front of the server (502, 503 or 504). */
  noAnswerStatus?: number;
  /** Taken, and held otherwise than sent: by question, or in the encounter's own fields. */
  holds?: {
    values?: Record<string, unknown>;
    ownDates?: Record<string, string>;
    /** One of the question's observations fewer. */
    without?: string;
    /** One of the question's observations twice. */
    twice?: string;
    instant?: string;
    location?: string;
  };
  /** From this answer on the encounter cannot be read. */
  thenReadsFail?: boolean;
}
export interface LogEntry {
  call: string;
  args: unknown[];
}

declare global {
  interface Window {
    __o4Setup?: Setup;
    __o4Log: LogEntry[];
    __o4Release: (name: string) => void;
    /** Sprint 9: draws the form of the text in place of the one on the page. */
    __o4Draw: (formText: string) => void;
    /** The server that keeps, where `setup.server` is set (page/keeping-server.ts). */
    __o4Server: {
      held: () => Record<string, unknown>;
      /** The edit that got no answer and was still on its way is carried out now. */
      arrive: () => void;
      readsAgain: () => void;
    };
    /** The core and the screen as the page compiled them, for the checks to run in the page. */
    __o4: {
      forms: unknown;
      ui: unknown;
      triageText: string;
      dictionary: unknown;
      setup: Setup;
      /** Sprint 7: the encounter the made-up server holds after `createEncounter`, or null. */
      held: () => Record<string, unknown> | null;
    };
  }
}
