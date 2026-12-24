// What the screen is handed: the slot's hand-over, the data layer's calls, the site's form files.
// The screen never calls the backend itself (the design note, section 16).
// The types of the calls are written out here, not imported from the data layer, so that a check
// can hand made-up calls and so that this package needs nothing of the app.
import type { EditPlan, HeldEncounter, RangeGiven, SavePlan } from '@o4/forms';

/** The backend refused, or could not be reached (the data layer's `BackendRefusal`). */
export interface CallRefused {
  ok: false;
  /** False when no answer came at all. */
  reached: boolean;
  status?: number;
  /** The server's own words; not for a clinician. */
  message?: string;
  /** True only where it is known that nothing was recorded. */
  nothingRecorded: boolean;
}

export interface Named {
  uuid: string;
  display: string;
}

export interface FormSession {
  authenticated: boolean;
  /** The logged-in user's own provider, or null. */
  provider: Named | null;
  /** The location chosen at login, or null. */
  location: Named | null;
}

/** A concept as the reader needs it (`DictionaryConcept` of @o4/forms). */
export interface FetchedConcept {
  source: string;
  /** The server's own id for what was asked. */
  uuid?: string;
  datatype?: string;
  answers?: string[];
  allowDecimal?: boolean;
  limits?: { lowAbsolute?: number; hiAbsolute?: number };
}

/** The data layer's calls, in one object. `formCalls` of the data layer is the real one. */
export interface FormCalls {
  session: () => Promise<{ ok: true; session: FormSession } | CallRefused>;
  dictionary: (
    concepts: string[],
  ) => Promise<{ ok: true; concepts: Record<string, FetchedConcept> } | CallRefused>;
  createEncounter: (plan: SavePlan) => Promise<{ ok: true; uuid: string } | CallRefused>;
  readEncounter: (uuid: string) => Promise<{ ok: true; encounter: HeldEncounter } | CallRefused>;
  /** The patient's latest encounter of the form's type strictly before the instant, or null. */
  lastTriage: (
    patient: string,
    encounterType: string,
    before: string,
  ) => Promise<{ ok: true; encounter: HeldEncounter | null } | CallRefused>;
  /** The reference ranges of these concepts for this patient. */
  ranges: (
    patient: string,
    concepts: string[],
  ) => Promise<{ ok: true; ranges: RangeGiven[] } | CallRefused>;
  /** Every encounter of the form's type held at exactly this instant, each read in full. */
  findAt: (
    patient: string,
    encounterType: string,
    instant: string,
  ) => Promise<{ ok: true; encounters: HeldEncounter[] } | CallRefused>;
  /** An edit of a saved encounter: what to void, replace and add, and the changed fields. */
  editEncounter: (uuid: string, edit: EditPlan) => Promise<{ ok: true } | CallRefused>;
  /** Where an encounter can be held, and who can be its provider. */
  locations: () => Promise<{ ok: true; locations: Named[] } | CallRefused>;
  providers: () => Promise<{ ok: true; providers: Named[] } | CallRefused>;
  /**
   * Diagnoses whose name holds the words (sprint 6). Optional, so that the calls a check made up
   * before sprint 6 still stand; without it a diagnosis question says the list cannot be searched.
   */
  searchDiagnoses?: (
    words: string,
  ) => Promise<{ ok: true; found: Named[]; more?: boolean } | CallRefused>;
  /** `searchDiagnoses` in two parts (sprint 8), as `searchConceptsInParts` is. */
  searchDiagnosesInParts?: (words: string) => Promise<
    | {
        ok: true;
        first: Named[];
        also: Named[] | 'failed' | Promise<Named[] | 'failed'>;
        more?: boolean | Promise<boolean>;
      }
    | CallRefused
  >;
  /** The patient's details of these types, and the types the server does not have (sprint 6). */
  personDetails?: (
    patient: string,
    types: string[],
  ) => Promise<
    | {
        ok: true;
        details: { attributeType: string; value: string; display: string }[];
        missing: string[];
      }
    | CallRefused
  >;
  /** Sprint 7: the visit a new form is opened in, or a saved encounter's own, with its kind. */
  visitOf?: (
    handed: SlotHandOver,
  ) => Promise<{ ok: true; visit: { uuid: string; type: Named } | null } | CallRefused>;
  /**
   * Sprint 9: the newest encounter of this type in this visit, not struck out, and its answer,
   * not struck out, to this concept; null where the visit has no such note or the note no such
   * answer. One read of the visit. Absent, nothing is looked for and nothing is offered.
   */
  sameVisitNote?: (
    visit: string,
    encounterType: string,
    concept: string,
  ) => Promise<
    { ok: true; note: { text: string; instant: string; from: string } | null } | CallRefused
  >;
  /**
   * Sprint 9: whether the visit has been ended, and when (`stopped`, as the server writes it;
   * null while it is open). Asked when a panel is to be opened and when a save is refused.
   */
  visitEnded?: (visit: string) => Promise<{ ok: true; stopped: string | null } | CallRefused>;
  /** Sprint 9: a notice on the patient's chart that stays until it is closed, after a good save. */
  notify?: (notice: { title: string; words: string }) => void;
  /** The answers the server lists for these concepts. */
  conceptAnswers?: (
    concepts: string[],
  ) => Promise<
    { ok: true; answers: Record<string, { concept: string; label: string }[]> } | CallRefused
  >;
  /** Concepts whose name holds the words, of these classes. */
  searchConcepts?: (
    words: string,
    classes: string[],
  ) => Promise<{ ok: true; results: (Named & { class?: string })[]; more: boolean } | CallRefused>;
  /**
   * `searchConcepts` in two parts (sprint 8): `first`, found by a name in the session's language;
   * `also`, what every language finds beside it, or 'failed'. `also` and `more` may be waited for.
   */
  searchConceptsInParts?: (
    words: string,
    classes: string[],
  ) => Promise<
    | {
        ok: true;
        first: Named[];
        also: Named[] | 'failed' | Promise<Named[] | 'failed'>;
        more?: boolean | Promise<boolean>;
      }
    | CallRefused
  >;
  /** Places whose names begin with the words. */
  searchLocations?: (
    words: string,
  ) => Promise<{ ok: true; results: Named[]; more: boolean } | CallRefused>;
  /**
   * Opens a panel of the patient's chart over the form and answers when it has gone (sprint 8).
   * It may throw. Absent, the site cannot open panels and the button is off.
   */
  openPanel?: (
    name: string,
    at: { patient: string; visit: string },
  ) => Promise<'closed' | 'refused'>;
  /** Sets these details on the person in one request. */
  saveDetails?: (
    patient: string,
    set: { attributeType: string; value: string }[],
  ) => Promise<{ ok: true } | CallRefused>;
}

/** The form files a site carries (Q3): each form record's id and its file's text. */
export interface SiteForms {
  /** The encounter role a form's provider is saved with. */
  providerRole: string;
  /** Form record id (as the slot hands it) to the form file's text. */
  files: Record<string, string>;
  /** The site's `corrections.json` (section 18a, item 2): a list; absent means none. */
  corrections?: unknown;
}

/** What O3's form-widget-slot hands (docs/design/o4-forms-slot-trial.md); only what is used. */
export interface SlotHandOver {
  formUuid: string;
  patientUuid: string;
  patient?: {
    gender?: string;
    birthDate?: string;
    name?: { text?: string; given?: string[]; family?: string }[];
  } | null;
  /** `""` for a new encounter; the encounter's id for an edit. */
  encounterUuid?: string;
  visitUuid?: string | null;
  visitStartDatetime?: string | null;
  /** The visit as O3 holds it; a `stopDatetime` says it has ended. */
  visit?: { stopDatetime?: string | null } | null;
  /** The visit's type, for rules that ask it. */
  visitTypeUuid?: string | null;
  closeWorkspace?: () => unknown;
  closeWorkspaceWithSavedChanges?: () => unknown;
  setHasUnsavedChanges?: (unsaved: boolean) => unknown;
  handlePostResponse?: (encounter: HeldEncounter) => unknown;
}
