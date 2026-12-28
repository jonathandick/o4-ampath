// The panel: what fills the form's slot. It fetches what the form needs through the calls it is
// handed, opens the form whole or not at all, and saves: plan, create, read back, compare, and
// only then "saved" (the design note, section 16, items 3, 5 and 8).
import React from 'react';
import { Button, InlineLoading, InlineNotification } from '@carbon/react';
import {
  cannotTake,
  compareSaved,
  conceptsNamed,
  requestsOf,
  judgedAgain,
  type RangesGiven,
  describeDifference,
  lookFor,
  nameRefused,
  planEdit,
  planSave,
  printReport,
  questionKeys,
  type ConceptAnswer,
  checkCorrections,
  FORM_FIELD_NAMESPACE,
  pathOf,
  readAnswers,
  encounterDay,
  readCorrected,
  readForm,
  type ConceptIds,
  type CorrectionsDone,
  type EditPlan,
  type Filled,
  type FormModel,
  type FormReport,
  type HeldEncounter,
  type NoteGiven,
  type Page,
  type PlannedDetail,
  type Question,
  type SavePlan,
  type Value,
} from '@o4/forms';
import type {
  CallRefused,
  FormCalls,
  FormSession,
  Named,
  SiteForms,
  SlotHandOver,
} from './calls.ts';
import {
  dayWords,
  momentWords,
  h,
  inputId,
  numberChoices,
  PANELS,
  pressEnded,
  pressStarted,
  QuestionRow,
  type QuestionContext,
  underHeadings,
} from './questions.ts';
import { sameAsOpened, sortAddresses, type Became } from './sorting.ts';
import { createFormStore, dayOf, type FormStore } from './store.ts';
import { WORDS } from './words.ts';

/** Every state the panel can be in: the value of `data-o4-form-state` on its root. A closed list. */
export const PANEL_STATES = [
  'opening',
  'fetchFailed',
  'noFile',
  'cannotOpen',
  'report',
  'open',
  'saveHeld',
  'saving',
  'saved',
  'alreadySaved',
  'notTheSame',
  'refusedNamed',
  'refusedGeneral',
  'sessionEnded',
  'noAnswer',
  'looking',
  'lookFoundSame',
  'lookFoundOther',
  'lookNotFound',
  'readBackFailed',
  'editOpen',
  'editSaved',
  'nothingChanged',
  'confirmDateOrLocation',
  'providerRefused',
  'detailTypeMissing',
  'detailNotSaved',
  'detailChangedElsewhere',
] as const;
export type PanelState = (typeof PANEL_STATES)[number];

/** The needs fetched before the form opens, in the order they are named on the page. */
export const NEEDS_BUILT = [
  'session',
  'dictionary',
  'lastTriage',
  'ranges',
  'locations',
  'providers',
] as const;
type Need = (typeof NEEDS_BUILT)[number] | 'details' | 'visit';
type NeedState = 'waiting' | 'done' | 'failed';

export interface FormPanelProps {
  /** What the slot hands. */
  handed: SlotHandOver;
  /** The data layer's calls; a check hands made-up ones. */
  calls: FormCalls;
  /** The site's form files, by form record id. */
  forms: SiteForms;
  /** The clock; `() => new Date()` when left out. */
  now?: () => Date;
  /** How long "saved" stays before the panel is closed, in ms; 2000 when left out. */
  closeAfterMs?: number;
}

interface Opened {
  model: FormModel;
  /** What the form's reading found: the held causes and what was reported. */
  report: FormReport;
  /** The saved encounter being edited, or null for a new form. */
  saved: HeldEncounter | null;
  store: FormStore;
  session: FormSession;
  what: string;
  /** The server's own id for each concept the form writes under another. */
  conceptIds: ConceptIds;
  /** The reference ranges for the patient as fetched today, at opening. */
  ranges: RangesGiven;
  /** The kind of answer the server holds for each concept, under each id it goes by. */
  datatypes: Record<string, string>;
  locations: Named[];
  providers: Named[];
  /** The person's details as shown at opening: by question id, and by attribute type. */
  record: Record<string, { value: string; display: string }>;
  shownDetails: Record<string, string>;
  names: Map<string, string>;
  /** The kind of visit's name; null where no visit was found; absent where the form never asks. */
  visitKind?: string | null;
  buttonLabels: Record<string, string>;
  panels: Record<string, string>;
  /** The open visit a panel would order into; null where there is none. */
  openVisit: string | null;
  folds: boolean;
  startsFolded: boolean;
}

type Held = { value: string; display: string };

/** An edit that was sent and whose outcome is not yet known from the server. */
interface Sent {
  edit: EditPlan;
  /** What was on the screen when it was sent. */
  wanted: Record<string, Value>;
  /** Whether the server answered it, with a refusal. */
  refused: boolean;
  /** The server took it, and it could not be read back. */
  taken?: boolean;
  /**
   * Set where no answer came and more was to be sent after it: whether what is read is exactly what
   * the request would leave if it had come through.
   */
  cameThrough?: (read: HeldEncounter) => boolean;
}

/** What is said, and done, once the person's details have been seen to. */
interface Tail {
  state: 'saved' | 'editSaved' | 'lookFoundSame';
  /** The visit's own part of the banner; empty where only the person was to be changed. */
  words: string;
  encounter: HeldEncounter;
  /** The chart's notice of this save; absent where nothing of the visit was written. */
  notice?: { title: string; words: string };
}
interface DetailJob {
  planned: PlannedDetail[];
  tail: Tail;
  /** Details that somebody else changed meanwhile, waiting for a choice. */
  conflicts: { detail: PlannedDetail; theirs: Held | null; choice?: 'mine' | 'theirs' }[];
  /** Attribute types whose value has been seen held as planned. */
  updated: Set<string>;
  /** Details for which "Keep theirs" was chosen before a failed sending: not sent again. */
  kept: PlannedDetail[];
}

/** A line of a banner: plain, or a link to the question it is about. */
type Detail = string | { text: string; address: string };

/** The encounter type, numeric concepts and person's details the form file names. */
function fileFacts(fileText: string): {
  encounterType: string | null;
  numeric: string[];
  details: string[];
  /** Whether any rule of the form asks the kind of visit. */
  asksKind: boolean;
  /** Whether the visit is needed: for its kind, or for a button that opens a panel. */
  asksVisit: boolean;
  folds: boolean;
  /** Whether some section is written to start folded. */
  startsFolded: boolean;
  /** By question id: the label the file writes on a button of its own. */
  buttonLabels: Record<string, string>;
  /** By question id: the panel a button names. */
  panels: Record<string, string>;
} {
  const buttonLabels: Record<string, string> = {};
  const panels: Record<string, string> = {};
  const numeric = new Set<string>();
  const details = new Set<string>();
  let encounterType: string | null = null;
  try {
    const walk = (value: unknown): void => {
      if (Array.isArray(value)) value.forEach(walk);
      else if (typeof value === 'object' && value !== null) {
        const options = (value as { questionOptions?: { rendering?: unknown; concept?: unknown } })
          .questionOptions;
        const type = (options as { attributeType?: unknown } | undefined)?.attributeType;
        if ((value as { type?: unknown }).type === 'personAttribute' && typeof type === 'string')
          details.add(type);
        const id = (value as { id?: unknown }).id;
        const button = (options as { buttonLabel?: unknown } | undefined)?.buttonLabel;
        if (typeof id === 'string' && typeof button === 'string') buttonLabels[id] = button;
        const named = (options as { workspaceName?: unknown } | undefined)?.workspaceName;
        if (typeof id === 'string' && typeof named === 'string') panels[id] = named;
        // `numeric` is read as `number` (model.ts) and `decimal` as a number too, so both want
        // the patient's ranges.
        const rendering = options?.rendering;
        if (
          (rendering === 'number' || rendering === 'numeric' || rendering === 'decimal') &&
          typeof options?.concept === 'string'
        )
          numeric.add(options.concept);
        Object.values(value).forEach(walk);
      }
    };
    const parsed = JSON.parse(fileText) as { encounterType?: unknown };
    if (typeof parsed.encounterType === 'string') encounterType = parsed.encounterType;
    walk(parsed);
  } catch {
    // The reader reports a file that does not read.
  }
  const asksKind = /visitType/.test(fileText);
  return {
    encounterType,
    numeric: [...numeric],
    details: [...details],
    asksKind,
    asksVisit: asksKind || Object.values(panels).some((name) => PANELS.includes(name)),
    folds: /"isExpanded"/.test(fileText),
    startsFolded: /"isExpanded":\s*(false|"false")/.test(fileText),
    buttonLabels,
    panels,
  };
}

/** The same list with the session's own entry in it, first, where it is missing. */
const withOwn = (list: Named[], own: Named | null): Named[] =>
  own && !list.some((each) => each.uuid === own.uuid) ? [own, ...list] : list;

const plain = (label: string): string => label.trim().replace(/:$/, '');
/** Every date the screen writes is as "23 Dec 2026". */
const datesInWords = (words: string): string =>
  words.replace(/\d{4}-\d{2}-\d{2}/g, (day) => dayWords(day));
/** The id of the box an address's refusal belongs to: an answer's date is under its answer. */
const boxId = (address: string): string =>
  address.startsWith('date_') ? `${inputId(address.slice(5))}-date` : inputId(address);

/** To a question's box, unfolding its section first where it is folded (S7-Kj). */
function focusBox(address: string): void {
  const box = document.getElementById(boxId(address));
  const folded = box?.closest('[data-o4-section][data-o4-folded="true"]');
  if (!folded) {
    box?.focus();
    return;
  }
  folded.querySelector<HTMLButtonElement>('button[data-o4-fold]')?.click();
  setTimeout(() => document.getElementById(boxId(address))?.focus(), 0);
}

const pad = (value: number): string => String(value).padStart(2, '0');
/** The clock, by the browser's own, of a moment as the server writes it. */
const clockOf = (instant: string): string => {
  const at = new Date(instant.replace(/([+-]\d{2})(\d{2})$/, '$1:$2'));
  return `${pad(at.getHours())}:${pad(at.getMinutes())}`;
};

/** How the core ends the reason of an answer whose concept takes none. */
const NO_ANSWER_TAKEN = 'the server does not take an answer to this question';

/** The concept a reader's finding says the server lacks. */
const LACKS = /does not have the concept (.+)\.$/;
/** The browser's own day, `YYYY-MM-DD`. */
const localDay = (at: Date): string =>
  `${String(at.getFullYear())}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}`;

/** The form read, with the site's corrections for it put in first (section 18a, item 2). */
function readWithCorrections(
  fileText: string,
  concepts: Parameters<typeof readForm>[1]['concepts'],
  forms: SiteForms,
): ReturnType<typeof readForm> & { corrections: CorrectionsDone } {
  const asWritten = (): ReturnType<typeof readForm> => readForm(fileText, { concepts });
  const list = forms.corrections;
  if (list === undefined) return { ...asWritten(), corrections: { applied: [] } };
  const check = checkCorrections(list, Object.values(forms.files));
  if (check.ok) return readCorrected(fileText, { concepts }, list as unknown[]);
  // A refused list corrects nothing, and every form it names is not opened (S5-23d).
  let name: unknown;
  try {
    name = (JSON.parse(fileText) as { name?: unknown }).name;
  } catch {
    name = undefined;
  }
  const named =
    !Array.isArray(list) || list.some((each) => (each as { form?: unknown } | null)?.form === name);
  const [first] = check.refused;
  return {
    ...asWritten(),
    corrections: {
      applied: [],
      ...(named && first
        ? {
            failed: {
              id: first.id,
              why: `Correction ${first.id} was not applied: the list of corrections is refused. ${first.why}`,
            },
          }
        : {}),
    },
  };
}

/** True where the form cannot be opened: the reader held it, or a correction was not applied. */
const refusedForm = (read: ReturnType<typeof readWithCorrections>): boolean =>
  !read.model ||
  read.report.state === 'held' ||
  read.report.state === 'not judged' ||
  read.corrections.failed !== undefined;

/** What a question's row needs from the opened form beside its own state. */
function dateAndProvider(
  opened: Opened,
): Pick<QuestionContext, 'dateQuestion' | 'providerWas' | 'heldRanged'> {
  const date = questionsOf(opened.model).find((each) => each.save === 'encounterDatetime')?.id;
  const was = opened.saved?.providers[0]?.provider;
  return {
    ...(date === undefined ? {} : { dateQuestion: date }),
    ...(was === undefined ? {} : { providerWas: was }),
    ...(opened.saved
      ? {
          heldRanged: new Set(
            opened.saved.observations.flatMap((each) =>
              each.range ? [each.concept.toLowerCase()] : [],
            ),
          ),
        }
      : {}),
  };
}

/** Each concept the server lacks, with how many questions or answers of the file name it. */
function lackedCounts(report: FormReport, fileText: string): [string, number][] {
  return report.held.flatMap((each): [string, number][] => {
    const concept = LACKS.exec(each.what)?.[1];
    return concept === undefined
      ? []
      : [[concept, fileText.split(JSON.stringify(concept)).length - 1]];
  });
}

const questionsOf = (model: FormModel): Question[] =>
  model.pages.flatMap((page) => page.sections.flatMap((section) => section.questions));

/** Every question, those inside groups too. */
const everyQuestion = (questions: Question[]): Question[] =>
  questions.flatMap((each) => [each, ...everyQuestion(each.questions)]);

/** A question's address without its row: its id, or `<id>@<group id>` where several share it. */
function keysOf(model: FormModel): (question: Question) => string {
  const keys = questionKeys(model);
  return (question) => keys.get(question) ?? question.id;
}

/** What a button that opens a panel is given: the way to open it, and why it is off if it is. */
function panelAccess(
  opened: Opened,
  calls: FormCalls,
  patient: string,
): Pick<QuestionContext, 'openPanel' | 'panelsOff'> {
  const { openPanel } = calls;
  if (openPanel === undefined) return {};
  const visit = opened.openVisit;
  return {
    openPanel: (name) => openPanel(name, { patient, visit: visit ?? '' }),
    // An order is made in today's open visit, which need not be the saved form's.
    ...(opened.saved !== null
      ? { panelsOff: WORDS.panelEditing }
      : visit === null
        ? { panelsOff: WORDS.panelNoVisit }
        : {}),
  };
}

export function FormPanel(props: FormPanelProps): React.ReactElement {
  const { handed, calls, forms } = props;
  const now = props.now ?? ((): Date => new Date());
  const [state, setState] = React.useState<PanelState>('opening');
  const waitingNeeds = (): Record<Need, NeedState> =>
    Object.fromEntries(NEEDS_BUILT.map((each) => [each, 'waiting'])) as Record<Need, NeedState>;
  const [needs, setNeeds] = React.useState<Record<Need, NeedState>>(waitingNeeds);
  const [opened, setOpened] = React.useState<Opened | null>(null);
  const [attempt, setAttempt] = React.useState(0);
  const [showAll, setShowAll] = React.useState(false);
  const [message, setMessage] = React.useState<{
    words: string;
    details: Detail[];
    /** The server's own words, for the form's author: folded inside the message. */
    author?: string;
  }>({
    words: WORDS.opening,
    details: [],
  });
  const [announced, setAnnounced] = React.useState<string[]>([]);
  const [report, setReport] = React.useState<FormReport | null>(null);
  const [corrections, setCorrections] = React.useState<CorrectionsDone>({ applied: [] });
  const [confirm, setConfirm] = React.useState<{
    changed: string[];
    /** Each answer whose own date is the old day, and will move with the form's. */
    moving: string[];
    /** Each number in a group that will be marked otherwise. */
    judged: string[];
    field: string;
  } | null>(null);
  const [spoken, setSpoken] = React.useState<string | null>(null);
  const [orderStops, setOrderStops] = React.useState<Record<string, string>>({});
  const [heldOrders, setHeldOrders] = React.useState<HeldEncounter['orders']>([]);
  const [job, setJob] = React.useState<DetailJob | null>(null);
  const [serverAnswers, setConceptAnswers] = React.useState<
    Record<string, ConceptAnswer[] | 'failed'>
  >({});
  const [planStops, setPlanStops] = React.useState<
    Record<string, { kind: string; message: string }>
  >({});
  const [savedOnce, setSavedOnce] = React.useState(false);
  // What held the last Save, as counted then; live once an answer has changed.
  const [needed, setNeeded] = React.useState<{ count: number; changed: boolean } | null>(null);
  const [liveNeeded, setLiveNeeded] = React.useState(0);
  // The question last in hand, which "Next" goes on from.
  const inHand = React.useRef<Element | null>(null);
  const returnTo = React.useRef<PanelState>('open');
  const lastPlan = React.useRef<SavePlan | null>(null);
  const root = React.useRef<HTMLDivElement | null>(null);
  const began = React.useRef(0);
  const sent = React.useRef(false);
  // An edit whose outcome could not be read: the next "Save changes" reads before it sends.
  const unread = React.useRef<Sent | null>(null);
  const fileText = forms.files[handed.formUuid];
  const today = localDay(now());

  // Opening: every need fetched, then the form read and drawn whole, or not at all.
  React.useEffect(() => {
    if (began.current === 0) began.current = performance.now();
    if (fileText === undefined) {
      setState('noFile');
      setMessage({ words: WORDS.noFile(handed.formUuid), details: [] });
      return;
    }
    let stale = false;
    // Asked through a function: the type checker does not see the cleanup set it during an await.
    const left = (): boolean => stale;
    setState('opening');
    setNeeds(waitingNeeds());
    setMessage({ words: WORDS.opening, details: [] });
    setAnnounced([]);
    setSpoken(null);
    setOrderStops({});
    setPlanStops({});
    setConceptAnswers({});
    setJob(null);
    unread.current = null;
    setSavedOnce(false);
    setNeeded(null);
    setCorrections({ applied: [] });
    const mark = (need: Need, ok: boolean): void => {
      if (!stale) setNeeds((before) => ({ ...before, [need]: ok ? 'done' : 'failed' }));
    };
    const facts = fileFacts(fileText);
    const at = now();
    const track = <T extends { ok: boolean }>(need: Need, call: Promise<T>): Promise<T> =>
      call.then((got) => (mark(need, got.ok), got));
    const none = Promise.resolve({ ok: true as const, encounter: null });
    const editing = typeof handed.encounterUuid === 'string' && handed.encounterUuid !== '';
    const savedRead = editing ? calls.readEncounter(handed.encounterUuid as string) : null;
    const session = track('session', calls.session());
    const dictionary = track('dictionary', calls.dictionary(conceptsNamed(fileText)));
    const lastTriage = track(
      'lastTriage',
      facts.encounterType === null
        ? none
        : savedRead !== null
          ? // An edit: the last triage is the one before this one, never this one itself.
            savedRead.then((got) =>
              got.ok
                ? calls.lastTriage(
                    handed.patientUuid,
                    facts.encounterType as string,
                    got.encounter.instant,
                  )
                : none,
            )
          : calls.lastTriage(handed.patientUuid, facts.encounterType, at.toISOString()),
    );
    // The form is judged as soon as its dictionary is in: a form that is refused has no ranges
    // asked for, so it says why it cannot be opened, not that they could not be read (S8-Xa).
    const judged = dictionary.then((got) =>
      got.ok ? readWithCorrections(fileText, got.concepts, forms) : null,
    );
    const ranges = track(
      'ranges',
      judged.then((read) =>
        facts.numeric.length === 0 || read === null || refusedForm(read)
          ? { ok: true as const, ranges: [] }
          : calls.ranges(handed.patientUuid, facts.numeric),
      ),
    );
    const locations = track('locations', calls.locations());
    const providers = track('providers', calls.providers());
    const details =
      facts.details.length === 0
        ? Promise.resolve({ ok: true as const, details: [], missing: [] as string[] })
        : track(
            'details',
            calls.personDetails?.(handed.patientUuid, facts.details) ??
              Promise.resolve({ ok: false as const, reached: false, nothingRecorded: true }),
          );
    const visit =
      !facts.asksVisit || calls.visitOf === undefined
        ? Promise.resolve(null)
        : track('visit', calls.visitOf(handed));
    void Promise.all([
      session,
      dictionary,
      lastTriage,
      ranges,
      locations,
      providers,
      savedRead ?? Promise.resolve(null),
      details,
      visit,
      judged,
    ]).then(
      async ([
        gotSession,
        gotDictionary,
        gotLast,
        gotRanges,
        gotLocations,
        gotProviders,
        gotSaved,
        gotDetails,
        gotVisit,
        read,
      ]) => {
        if (stale) return;
        if (
          (gotSaved !== null && !gotSaved.ok) ||
          !gotSession.ok ||
          !gotDictionary.ok ||
          !gotLast.ok ||
          !gotRanges.ok ||
          !gotLocations.ok ||
          !gotProviders.ok ||
          !gotDetails.ok ||
          (gotVisit !== null && !gotVisit.ok) ||
          read === null
        ) {
          const failed = [
            ...(gotSession.ok ? [] : [WORDS.needs.session]),
            ...(gotDictionary.ok ? [] : [WORDS.needs.dictionary]),
            ...(gotLast.ok ? [] : [WORDS.needs.lastTriage]),
            ...(gotRanges.ok ? [] : [WORDS.needs.ranges]),
            ...(gotLocations.ok ? [] : [WORDS.needs.locations]),
            ...(gotProviders.ok ? [] : [WORDS.needs.providers]),
            ...(gotSaved === null || gotSaved.ok ? [] : [WORDS.needs.encounter]),
            ...(gotDetails.ok ? [] : [WORDS.needs.details]),
            ...(gotVisit === null || gotVisit.ok ? [] : [WORDS.needs.visit]),
          ];
          setState('fetchFailed');
          setMessage({ words: WORDS.fetchFailed(failed), details: [] });
          return;
        }
        const { model, report } = read;
        setCorrections(read.corrections);
        if (!model || refusedForm(read)) {
          setReport(report);
          // Every cause a concept the server lacks: the server is not set up for the form.
          const lacking =
            read.corrections.failed === undefined &&
            report.held.length > 0 &&
            report.held.every((each) => LACKS.test(each.what));
          setState('cannotOpen');
          setMessage({ words: lacking ? WORDS.notSetUp : WORDS.cannotOpen, details: [] });
          return;
        }
        setReport(report);
        const detailQuestions = everyQuestion(questionsOf(model)).filter(
          (each) => each.save === 'personAttribute',
        );
        const lacking = detailQuestions.find((each) =>
          gotDetails.missing.includes(each.settings.attributeType ?? ''),
        );
        if (lacking) {
          setState('detailTypeMissing');
          setMessage({
            words: WORDS.detailTypeMissing(
              plain(lacking.label),
              lacking.settings.attributeType ?? '',
            ),
            details: [],
          });
          return;
        }
        const record: Record<string, Held> = {};
        const shownDetails: Record<string, string> = {};
        for (const each of detailQuestions) {
          const type = each.settings.attributeType ?? '';
          const held = gotDetails.details.find((one) => one.attributeType === type);
          if (!held) continue;
          record[each.id] = { value: held.value, display: held.display };
          shownDetails[type] = held.value;
        }
        const saved = gotSaved?.ok ? gotSaved.encounter : null;
        const conceptIds: ConceptIds = Object.fromEntries(
          Object.entries(gotDictionary.concepts).flatMap(([id, each]) =>
            each.uuid === undefined ? [] : [[id, each.uuid]],
          ),
        );
        const savedAnswers = saved ? readAnswers(model, saved, conceptIds) : {};
        const all = questionsOf(model);
        const saves = (way: string): string | undefined => all.find((q) => q.save === way)?.id;
        const dateQuestion = saves('encounterDatetime');
        const providerQuestion = saves('encounterProvider');
        const locationQuestion = saves('encounterLocation');
        const sex = handed.patient?.gender;
        // The answers of the questions that write none, asked once, as the form opens (S7-Kd).
        const fromServer = [
          ...new Set(
            everyQuestion(all).flatMap((each) =>
              each.kind === 'select-concept-answers' && each.answers.length === 0 && each.concept
                ? [each.concept]
                : [],
            ),
          ),
        ];
        let listed: Record<string, ConceptAnswer[] | 'failed'> = {};
        if (fromServer.length > 0 && calls.conceptAnswers !== undefined) {
          const got = await calls.conceptAnswers(fromServer);
          if (left()) return;
          listed = got.ok
            ? got.answers
            : Object.fromEntries(fromServer.map((each) => [each, 'failed' as const]));
        }
        setConceptAnswers(listed);
        // A note of this same visit, for each question whose form asks for one: looked for once,
        // as a new form opens in a visit. Never for an edit, never with no visit. A look that
        // fails does not keep the form shut.
        const notes: Record<string, NoteGiven | 'failed'> = {};
        const visitForNotes = handed.visitUuid ?? '';
        if (!editing && visitForNotes !== '' && calls.sameVisitNote !== undefined)
          for (const each of everyQuestion(all)) {
            const lookup = each.settings.noteLookup;
            if (lookup === undefined) continue;
            const got = await calls
              .sameVisitNote(visitForNotes, lookup.encounterType, lookup.concept)
              .catch(() => null);
            if (left()) return;
            if (got === null || !got.ok) notes[each.id] = 'failed';
            else if (got.note !== null) notes[each.id] = got.note;
          }
        const datatypes = Object.fromEntries(
          Object.entries(gotDictionary.concepts).flatMap(([id, each]) =>
            each.datatype === undefined
              ? []
              : [id, id.toLowerCase(), each.uuid ?? id].map(
                  (key) => [key, each.datatype as string] as const,
                ),
          ),
        );
        // The core asks by the id the form writes, whatever case the dictionary answers in.
        const conceptDatatypes = {
          ...datatypes,
          ...Object.fromEntries(
            everyQuestion(all).flatMap((each) => {
              const datatype = each.concept ? datatypes[each.concept.toLowerCase()] : undefined;
              return each.concept && datatype !== undefined ? [[each.concept, datatype]] : [];
            }),
          ),
        };
        const { location: atPlace, provider: asProvider } = gotSession.session;
        const login = {
          ...(atPlace ? { place: { uuid: atPlace.uuid, name: atPlace.display } } : {}),
          ...(asProvider ? { provider: { uuid: asProvider.uuid, name: asProvider.display } } : {}),
        };
        const found = gotVisit?.ok ? gotVisit.visit : undefined;
        const visitTypeUuid =
          found === undefined ? handed.visitTypeUuid : (found?.type.uuid ?? null);
        const store = createFormStore({
          model,
          patient: {
            sex: sex === 'male' ? 'M' : sex === 'female' ? 'F' : null,
            birthDate: dayOf(handed.patient?.birthDate),
          },
          today,
          ranges: gotRanges.ranges,
          lastVisit: gotLast.encounter,
          conceptIds,
          ...(Object.keys(notes).length === 0 ? {} : { notes }),
          ...(saved ? { saved } : {}),
          ...(handed.visitStartDatetime ? { visitStart: handed.visitStartDatetime } : {}),
          ...(visitTypeUuid ? { visitTypeUuid } : {}),
          fetched: { conceptAnswers: listed, conceptDatatypes },
          // A saved encounter keeps its own date, place and provider: nothing is taken for it.
          ...(saved ? {} : { login }),
          ...(dateQuestion === undefined ? {} : { dateQuestion }),
          answers: saved
            ? {
                ...savedAnswers,
                ...Object.fromEntries(Object.entries(record).map(([id, held]) => [id, held.value])),
                // An edit keeps the saved encounter's own date, provider and location.
                ...(dateQuestion === undefined
                  ? {}
                  : { [dateQuestion]: encounterDay(saved.instant) }),
                ...(providerQuestion === undefined || saved.providers[0] === undefined
                  ? {}
                  : { [providerQuestion]: saved.providers[0].provider }),
                ...(locationQuestion === undefined || saved.location === null
                  ? {}
                  : { [locationQuestion]: saved.location }),
              }
            : {
                ...Object.fromEntries(Object.entries(record).map(([id, held]) => [id, held.value])),
                ...(dateQuestion === undefined ? {} : { [dateQuestion]: today }),
                ...(providerQuestion === undefined || !gotSession.session.provider
                  ? {}
                  : { [providerQuestion]: gotSession.session.provider.uuid }),
                ...(locationQuestion === undefined || !gotSession.session.location
                  ? {}
                  : { [locationQuestion]: gotSession.session.location.uuid }),
              },
        });
        const own = (uuid: string | null): Named | null =>
          uuid === null ? null : { uuid, display: uuid };
        const names = new Map<string, string>();
        for (const each of saved?.diagnoses ?? [])
          if (each.concept !== null && each.display) names.set(each.concept, each.display);
        for (const each of saved?.orders ?? []) names.set(each.concept, each.display);
        // A coded answer's or a place's name, as the saved encounter gives it: nothing is asked.
        for (const each of saved?.observations ?? []) {
          const { value, display } = each as { value: unknown; display?: string };
          // A record handed back as it is (a place) is named by its id, as the core reads it.
          const id = typeof value === 'object' ? (value as { uuid?: string } | null)?.uuid : value;
          if (typeof id === 'string' && display !== undefined) names.set(id, display);
        }
        setHeldOrders(saved?.orders ?? []);
        setOpened({
          ...(found === undefined || !facts.asksKind
            ? {}
            : { visitKind: found?.type.display ?? null }),
          buttonLabels: facts.buttonLabels,
          panels: facts.panels,
          // A visit that has ended is not an open one: the panel would order into another.
          openVisit: handed.visit?.stopDatetime
            ? null
            : found === undefined
              ? handed.visitUuid || null
              : (found?.uuid ?? null),
          folds: facts.folds,
          startsFolded: facts.startsFolded,
          record,
          shownDetails,
          names,
          model,
          report,
          conceptIds,
          ranges: gotRanges.ranges,
          datatypes,
          saved,
          store,
          session: gotSession.session,
          what: model.name,
          locations: detailQuestions.reduce(
            (list, each) =>
              each.answers.length === 0 && each.valueType === 'coded' && record[each.id]
                ? withOwn(list, {
                    uuid: record[each.id]?.value ?? '',
                    display: record[each.id]?.display ?? '',
                  })
                : list,
            withOwn(
              gotLocations.locations,
              saved ? own(saved.location) : gotSession.session.location,
            ),
          ),
          providers: withOwn(
            gotProviders.providers,
            saved ? own(saved.providers[0]?.provider ?? null) : gotSession.session.provider,
          ),
        });
        setState(saved ? 'editOpen' : 'open');
        setMessage({ words: WORDS.open, details: [] });
      },
    );
    return () => {
      stale = true;
    };
    // `today` and `handed.patient` are read once at opening, on purpose.
  }, [attempt, calls, fileText]);

  // The mark for the time to open: set once the first question is on the page.
  React.useEffect(() => {
    if (
      (state !== 'open' && state !== 'editOpen') ||
      !root.current ||
      root.current.dataset['o4FirstQuestionDrawn']
    )
      return;
    if (!root.current.querySelector('[data-o4-question]')) return;
    root.current.dataset['o4FirstQuestionDrawn'] = String(
      Math.round(performance.now() - began.current),
    );
    performance.mark('o4-form-first-question');
  }, [state, opened]);

  // What appears or alerts is said in the live region, and the focus is not moved by it.
  React.useEffect(() => {
    if (!opened) return;
    const { store, model } = opened;
    const labels = new Map(questionsOf(model).map((question) => [question.id, question.label]));
    let shown = new Set(
      store
        .state()
        .questions.filter((each) => each.shown)
        .map((each) => each.address),
    );
    let alerts = new Map(
      store
        .state()
        .questions.flatMap((each) => (each.alert ? [[each.address, each.alert.kind]] : [])),
    );
    let ruleAlerts = new Set(
      store.state().questions.flatMap((each) => (each.ruleAlert ? [each.address] : [])),
    );
    // Each page and section with something shown in it, by its own name on the page.
    const partsShown = (): Map<string, string> => {
      const shownNow = new Set(
        store
          .state()
          .questions.filter((each) => each.shown)
          .map((each) => each.address),
      );
      const parts = new Map<string, string>();
      model.pages.forEach((page, p) => {
        page.sections.forEach((section, s) => {
          if (!section.questions.some((question) => shownNow.has(question.id))) return;
          parts.set(String(p), page.label);
          parts.set(`${String(p)}.${String(s)}`, section.label);
        });
      });
      return parts;
    };
    let parts = partsShown();
    return store.subscribeAll(() => {
      const now = store.state().questions;
      const said: string[] = [];
      const partsNow = partsShown();
      // A part that goes with answers in it is said by the line that counts them.
      const clearedWithPart = store
        .lastCleared()
        .some((each) => each.why === 'hidden' && store.question(each.address)?.hiddenIn);
      // A page that comes or goes is named for its sections.
      const inPage = (key: string, other: Map<string, string>): boolean =>
        key.includes('.') && !other.has(key.split('.')[0] ?? '');
      for (const [key, name] of partsNow)
        if (!parts.has(key) && !inPage(key, parts)) said.push(WORDS.partApplies(name));
      if (!clearedWithPart)
        for (const [key, name] of parts)
          if (!partsNow.has(key) && !inPage(key, partsNow)) said.push(WORDS.partGone(name));
      parts = partsNow;
      for (const each of now) {
        if (each.shown && !shown.has(each.address) && labels.has(each.id))
          said.push(WORDS.appeared((labels.get(each.id) ?? each.id).trim().replace(/:$/, '')));
        if (each.alert && alerts.get(each.address) !== each.alert.kind)
          said.push(WORDS.alertNow(each.alert.message));
        if (each.ruleAlert && !ruleAlerts.has(each.address))
          said.push(WORDS.alertNow(each.ruleAlert));
      }
      ruleAlerts = new Set(now.flatMap((each) => (each.ruleAlert ? [each.address] : [])));
      shown = new Set(now.filter((each) => each.shown).map((each) => each.address));
      alerts = new Map(
        now.flatMap((each) => (each.alert ? [[each.address, each.alert.kind]] : [])),
      );
      setSpoken(null);
      if (said.length > 0) setAnnounced((before) => [...before.slice(-2), ...said]);
    });
  }, [opened]);

  React.useEffect(() => {
    setSpoken(null);
  }, [message]);

  // So does a refusal the save's plan gave.
  React.useEffect(() => {
    if (!opened) return;
    return opened.store.subscribeAll(() => {
      setPlanStops((before) => (Object.keys(before).length === 0 ? before : {}));
    });
  }, [opened]);

  // What still needs an answer, followed once an answer has changed since Save was pressed.
  React.useEffect(() => {
    if (!opened) return;
    const count = (): number =>
      new Set(
        opened.store
          .state()
          .questions.filter((each) => each.shown && each.refused.length > 0)
          .map((each) => each.address),
      ).size;
    return opened.store.subscribeAll(() => {
      setLiveNeeded(count());
      setNeeded((before) => (before === null ? null : { ...before, changed: true }));
    });
  }, [opened]);

  // While a mouse button or a finger is down on the form, no new line moves what is under it.
  React.useEffect(() => {
    let late: ReturnType<typeof setTimeout> | undefined;
    const release = (): void => {
      clearTimeout(late);
      pressEnded();
    };
    const down = (event: Event): void => {
      if (event.target instanceof Node && root.current?.contains(event.target)) {
        clearTimeout(late);
        pressStarted();
      }
    };
    // A finger's focus change comes after it is lifted, so the release waits for the click.
    const up = (): void => {
      late = setTimeout(release, 500);
    };
    const clicked = (): void => {
      late = setTimeout(release, 0);
    };
    const listeners: [string, (event: Event) => void][] = [
      ['pointerdown', down],
      ['pointerup', up],
      ['pointercancel', release],
      ['click', clicked],
    ];
    for (const [name, listener] of listeners) document.addEventListener(name, listener, true);
    return () => {
      for (const [name, listener] of listeners) document.removeEventListener(name, listener, true);
      release();
    };
  }, []);

  // A reason an order stopped a save goes at the next change.
  React.useEffect(() => {
    if (!opened) return;
    return opened.store.subscribeAll(() => {
      setOrderStops((before) => (Object.keys(before).length === 0 ? before : {}));
    });
  }, [opened]);

  // Somebody else changed a detail: the focus goes to the first choice.
  React.useEffect(() => {
    if (state !== 'detailChangedElsewhere') return;
    root.current?.querySelector<HTMLElement>('[data-o4-action="keepTheirs"]')?.focus();
  }, [state]);

  // The focus is kept (S4-2d): when the answer that has it goes, it moves to the one before.
  React.useEffect(() => {
    if (!opened) return;
    return opened.store.subscribeAll(() => {
      // Read before the page is drawn again: what has the focus, and the inputs in order.
      const at = document.activeElement;
      if (!(at instanceof HTMLElement) || !root.current?.contains(at)) return;
      if (!at.hasAttribute('data-o4-input')) return;
      const inputs = [...root.current.querySelectorAll<HTMLElement>('[data-o4-input]')];
      setTimeout(() => {
        if (at.isConnected) return;
        if (document.activeElement !== null && document.activeElement !== document.body) return;
        const before = inputs
          .slice(0, inputs.indexOf(at))
          .reverse()
          .find((each) => each.isConnected && !each.matches(':disabled'));
        (document.getElementById(at.id) ?? before)?.focus();
      }, 0);
    });
  }, [opened]);

  // Unsaved answers: the slot is told after the first answer.
  React.useEffect(() => {
    if (!opened) return;
    let told = false;
    return opened.store.subscribeAll(() => {
      if (!told) handed.setHasUnsavedChanges?.(true);
      told = true;
    });
  }, [opened, handed]);

  const instantOf = (at: Date): string =>
    // The instant is cut to the whole second, a second back, as the save command does.
    new Date(Math.floor(at.getTime() / 1000) * 1000 - 1000).toISOString();

  /** What the nurse sees of a value: a coded answer by its label. */
  const wordsFor = (question: Question | undefined, value: Value | undefined): string => {
    if (value === undefined || value === null) return 'nothing';
    const choice =
      question === undefined
        ? undefined
        : numberChoices(question)?.find((each) => each.value === value);
    if (choice) return choice.label;
    if (question?.kind === 'datetime' && typeof value === 'string') return momentWords(value);
    const one = (each: string): string =>
      question?.answers.find((answer) => answer.concept === each)?.label.trim() ??
      (Array.isArray(serverAnswers[question?.concept ?? ''])
        ? (serverAnswers[question?.concept ?? ''] as ConceptAnswer[]).find(
            (answer) => answer.concept === each,
          )?.label
        : undefined) ??
      opened?.names.get(each) ??
      each;
    return Array.isArray(value)
      ? value.map(one).join(', ')
      : typeof value === 'string'
        ? one(value)
        : String(value);
  };

  /** Whether the visit has been ended meanwhile, and at what time by the clock. */
  const visitStopped = async (): Promise<{ at: string | null } | null> => {
    const visit = handed.visitUuid ?? '';
    if (calls.visitEnded === undefined || visit === '') return { at: null };
    const got = await calls.visitEnded(visit).catch(() => null);
    if (got === null || !got.ok) return null;
    return { at: got.stopped === null ? null : clockOf(got.stopped) };
  };

  /** A refusal of a new form's sending: what it was, said as the screen says it. An edit's is not
   *  told here: nothing but a read of the encounter says what a refused edit left. */
  const refusedSend = async (answer: CallRefused, plan: SavePlan): Promise<void> => {
    if (!opened) return;
    // Not known whether the form arrived: the answers stay, and the look comes before another sending.
    if (!answer.reached || !answer.nothingRecorded) {
      lastPlan.current = plan;
      setState('noAnswer');
      setMessage({
        words: WORDS.noAnswer,
        details: [WORDS.noAnswerLook],
      });
      return;
    }
    // Known that nothing was recorded: the answers can be mended and sent again.
    sent.current = false;
    const session = await calls.session();
    const ended = session.ok
      ? !session.session.authenticated
      : (session.message ?? '').startsWith('Privileges required');
    if (ended) {
      setState('sessionEnded');
      setMessage({ words: WORDS.sessionEnded, details: [] });
      return;
    }
    const stopped = (await visitStopped())?.at ?? null;
    if (stopped !== null) {
      setState('refusedGeneral');
      setMessage({ words: WORDS.visitEndedSave(stopped), details: [] });
      return;
    }
    const named = nameRefused(opened.model, plan);
    // The answers the server cannot take, by what it says of their concepts (S10-Ga).
    const cannot = cannotTake(plan, opened.datatypes);
    // A question whose answer the server cannot take: named by its label above the buttons,
    // and told at the question what she can do (S9 107, S10 117).
    const unanswerable = new Set([
      ...named.flatMap((stop) =>
        stop.message.endsWith(NO_ANSWER_TAKEN) ? [stop.address ?? ''] : [],
      ),
      ...cannot.map((each) => each.address),
    ]);
    if (unanswerable.size > 0 && named.every((stop) => unanswerable.has(stop.address ?? ''))) {
      const keyOf = keysOf(opened.model);
      const all = everyQuestion(questionsOf(opened.model));
      const labels = [...unanswerable].map((address) => {
        const key = address.split('#')[0];
        const question = all.find((each) => keyOf(each) === key || each.id === key);
        return question?.label.trim() ?? key ?? '';
      });
      setPlanStops(
        Object.fromEntries(
          [...unanswerable].map((address) => [
            address,
            { kind: 'check', message: WORDS.takesNoAnswer },
          ]),
        ),
      );
      setShowAll(true);
      setState('refusedNamed');
      setMessage({ words: WORDS.refusedQuestion(labels), details: [] });
      return;
    }
    if (named.length > 0) {
      setState('refusedNamed');
      setMessage({
        words: WORDS.refusedNamed,
        details: [
          ...named.map((stop): Detail =>
            stop.address === undefined
              ? stop.message
              : { text: stop.message, address: stop.address },
          ),
          WORDS.administratorDictionary,
        ],
      });
      return;
    }
    setState('refusedGeneral');
    setMessage({
      words: `${WORDS.refusedGeneral} ${WORDS.tellAdministrator}`,
      details: [],
      author: answer.message ?? '',
    });
  };

  const readBackFailed = (answer: CallRefused): void => {
    if (!answer.reached) {
      setState('noAnswer');
      setMessage({ words: WORDS.noAnswer, details: [] });
    } else {
      setState('readBackFailed');
      setMessage({
        words: `${WORDS.readBackFailed} ${WORDS.tellAdministrator}`,
        details: [],
        author: answer.message ?? '',
      });
    }
  };

  /** The label of the question that asks for this detail. */
  const detailLabel = (detail: PlannedDetail): string =>
    plain(
      everyQuestion(opened ? questionsOf(opened.model) : []).find(
        (each) => each.id === detail.question,
      )?.label ?? detail.question,
    );

  /** The last words of a good save, and the slot is closed. */
  const end = (tail: Tail, more: string[]): void => {
    setJob(null);
    setState(tail.state);
    setMessage({ words: [tail.words, ...more].filter(Boolean).join(' '), details: [] });
    setSavedOnce(true);
    handed.setHasUnsavedChanges?.(false);
    if (tail.notice) calls.notify?.(tail.notice);
    setTimeout(() => {
      handed.closeWorkspaceWithSavedChanges?.();
      handed.handlePostResponse?.(tail.encounter);
    }, props.closeAfterMs ?? 2000);
  };

  const endDetails = (now: DetailJob): void => {
    const updated = now.planned
      .filter((each) => now.updated.has(each.attributeType))
      .map(detailLabel)
      .join(', ');
    const kept = [
      ...now.kept,
      ...now.planned.filter((each) => !now.updated.has(each.attributeType)),
    ]
      .map(detailLabel)
      .join(', ');
    end(
      // After a choice the state is `saved` (design note, section 20b, item J).
      now.conflicts.length === 0 ? now.tail : { ...now.tail, state: 'saved' },
      [
        updated === '' ? '' : WORDS.recordUpdated(updated),
        kept === '' ? '' : WORDS.detailKept(kept),
        now.tail.words === '' ? WORDS.noAnswerChanged : '',
      ],
    );
  };

  const detailFailed = (now: DetailJob): void => {
    setJob(now);
    setState('detailNotSaved');
    setMessage({
      words: WORDS.detailNotSaved(
        now.planned
          .filter((each) => !now.updated.has(each.attributeType))
          .map(detailLabel)
          .join(', '),
      ),
      details: now.planned
        .filter((each) => !now.updated.has(each.attributeType))
        .map((each) =>
          WORDS.detailEntered(detailLabel(each), detailShown(each.question, each.value)),
        ),
    });
  };

  /** A detail's value as a person reads it. */
  const detailShown = (id: string, value: string): string => {
    const question = everyQuestion(opened ? questionsOf(opened.model) : []).find(
      (each) => each.id === id,
    );
    return (
      question?.answers.find((each) => each.concept === value)?.label ??
      opened?.locations.find((each) => each.uuid === value)?.display ??
      value
    );
  };

  /** One request for these details, then the record read back and compared. */
  const sendDetails = async (now: DetailJob, send: PlannedDetail[]): Promise<boolean> => {
    if (send.length === 0) return true;
    const done = await calls.saveDetails?.(
      handed.patientUuid,
      send.map(({ attributeType, value }) => ({ attributeType, value })),
    );
    if (!done?.ok) {
      detailFailed(now);
      return false;
    }
    const read = await calls.personDetails?.(
      handed.patientUuid,
      send.map((each) => each.attributeType),
    );
    if (!read?.ok) {
      detailFailed(now);
      return false;
    }
    const wrong = send.filter(
      (each) =>
        read.details.find((held) => held.attributeType === each.attributeType)?.value !==
        each.value,
    );
    if (wrong.length > 0) {
      setState('notTheSame');
      setMessage({
        words: WORDS.notTheSame,
        details: wrong.map((each) => `${detailLabel(each)}: not held as entered`),
      });
      return false;
    }
    for (const each of send) now.updated.add(each.attributeType);
    return true;
  };

  /**
   * The person's half of a save, after the visit's: the record looked at again, what nobody else
   * changed written once, and what somebody else did left for a choice.
   */
  const runDetails = async (
    planned: PlannedDetail[],
    tail: Tail,
    kept: PlannedDetail[] = [],
  ): Promise<void> => {
    if (!opened) return;
    const now: DetailJob = { planned, tail, conflicts: [], updated: new Set(), kept };
    setState('saving');
    setMessage({ words: WORDS.saving, details: [] });
    const look = await calls.personDetails?.(
      handed.patientUuid,
      planned.map((each) => each.attributeType),
    );
    if (!look?.ok) {
      detailFailed(now);
      return;
    }
    const send: PlannedDetail[] = [];
    for (const detail of planned) {
      const held = look.details.find((each) => each.attributeType === detail.attributeType);
      if (held?.value === detail.value) now.updated.add(detail.attributeType);
      else if (held?.value === opened.shownDetails[detail.attributeType]) send.push(detail);
      else
        now.conflicts.push({
          detail,
          theirs: held ? { value: held.value, display: held.display } : null,
        });
    }
    if (!(await sendDetails(now, send))) return;
    if (now.conflicts.length === 0) {
      endDetails(now);
      return;
    }
    setJob(now);
    setState('detailChangedElsewhere');
    setMessage({ words: WORDS.detailChanged, details: [] });
  };

  const choose = async (index: number, choice: 'mine' | 'theirs'): Promise<void> => {
    const at = job?.conflicts[index];
    if (!opened || !job || !at) return;
    const conflicts = job.conflicts.map((each, i) => (i === index ? { ...each, choice } : each));
    const next = { ...job, conflicts };
    setJob(next);
    if (choice === 'theirs') {
      // Their value goes in the box, marked as the record's.
      if (at.theirs) {
        opened.record[at.detail.question] = at.theirs;
        opened.shownDetails[at.detail.attributeType] = at.theirs.value;
      } else {
        Reflect.deleteProperty(opened.record, at.detail.question);
        Reflect.deleteProperty(opened.shownDetails, at.detail.attributeType);
      }
      opened.store.set(at.detail.question, at.theirs?.value ?? null);
    }
    if (conflicts.some((each) => each.choice === undefined)) return;
    setState('saving');
    const mine = conflicts.filter((each) => each.choice === 'mine').map((each) => each.detail);
    if (await sendDetails(next, mine)) endDetails(next);
  };

  /** "Try again": the person's half alone, keeping to what was already chosen. */
  const tryDetails = (last: DetailJob): void => {
    if (!opened) return;
    const kept: PlannedDetail[] = [...last.kept];
    for (const each of last.conflicts) {
      const type = each.detail.attributeType;
      if (each.choice === 'theirs') kept.push(each.detail);
      // "Use mine" was said knowing their value: that is now what was shown.
      if (each.choice === 'mine') {
        if (each.theirs) opened.shownDetails[type] = each.theirs.value;
        else Reflect.deleteProperty(opened.shownDetails, type);
      }
    }
    void runDetails(
      last.planned.filter((each) => !kept.includes(each)),
      last.tail,
      kept,
    );
  };

  /** The visit is saved and read back the same: the person's details, if any, come next. */
  const finish = (
    plan: SavePlan,
    held: HeldEncounter,
    at: Date,
    as: 'saved' | 'lookFoundSame' = 'saved',
  ): void => {
    if (!opened) return;
    const leavesOf = (each: SavePlan['observations'][number]): SavePlan['observations'] =>
      each.members?.flatMap(leavesOf) ?? [each];
    const leaves = plan.observations.flatMap(leavesOf);
    const calculated = leaves.filter((each) => {
      const rows = [...(each.outerRows ?? []), ...(each.row === undefined ? [] : [each.row])];
      const address = [each.question, ...rows.map(String)].join('#');
      return opened.store.question(address)?.calculation?.outcome === 'value';
    }).length;
    const when = `${at.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}, ${pad(at.getHours())}:${pad(at.getMinutes())}`;
    const title = WORDS.savedAt(opened.what, when);
    const [name] = handed.patient?.name ?? [];
    const who = name?.text ?? [...(name?.given ?? []), name?.family ?? ''].join(' ').trim();
    const told = [
      WORDS.recorded(leaves.length, calculated),
      plan.diagnoses ? WORDS.diagnosesSaved(plan.diagnoses.length) : '',
      plan.orders ? WORDS.testsOrdered(testNames(plan.orders)) : '',
    ]
      .filter(Boolean)
      .join(' ');
    const words = [as === 'lookFoundSame' ? WORDS.lookFoundSame : '', `${title}.`, told]
      .filter(Boolean)
      .join(' ');
    const notice = { title: who === '' ? `${title}.` : `${title}, for ${who}.`, words: told };
    const tail: Tail = { state: as, words, encounter: held, notice };
    if (plan.details) void runDetails(plan.details, tail);
    else end(tail, []);
  };

  const testNames = (orders: { question: string; concept: string }[]): string[] =>
    orders.map((order) =>
      wordsFor(
        everyQuestion(opened ? questionsOf(opened.model) : []).find(
          (each) => each.id === order.question,
        ),
        order.concept,
      ),
    );

  /** Create, read back, compare, and only then "saved". */
  const sendPlan = async (plan: SavePlan, at: Date): Promise<void> => {
    sent.current = true;
    lastPlan.current = plan;
    setState('saving');
    setMessage({ words: WORDS.saving, details: [] });
    const created = await calls.createEncounter(plan);
    if (!created.ok) {
      await refusedSend(created, plan);
      return;
    }
    const read = await calls.readEncounter(created.uuid);
    if (!read.ok) {
      readBackFailed(read);
      return;
    }
    const comparison = compareSaved(plan, read.encounter, opened?.conceptIds);
    if (!comparison.same) {
      setState('notTheSame');
      setMessage({
        words: WORDS.notTheSame,
        details: comparison.differences.map((each) => describeDifference(each)),
      });
      return;
    }
    finish(plan, read.encounter, at);
  };

  /** The look: one search at the plan's instant, each found read back and compared (Q6). */
  const look = async (): Promise<void> => {
    const plan = lastPlan.current;
    if (!opened || plan === null) return;
    setState('looking');
    setMessage({ words: WORDS.looking, details: [] });
    // A day alone is held at 00:00 by the server's clock: written with no zone, it is read by it.
    const instant =
      plan.date.sent.length === 10 ? `${plan.date.sent}T00:00:00.000` : plan.date.sent;
    const found = await calls.findAt(handed.patientUuid, plan.encounterType, instant);
    if (!found.ok) {
      setState('noAnswer');
      if (found.status === 401) {
        const session = await calls.session();
        if (!session.ok || !session.session.authenticated) {
          setMessage({ words: WORDS.loggedOutLook, details: [] });
          return;
        }
      }
      setMessage({ words: WORDS.noAnswer, details: [WORDS.lookFailed] });
      return;
    }
    const same = found.encounters.find((each) => compareSaved(plan, each, opened.conceptIds).same);
    const result = same
      ? { outcome: 'foundSame' as const, encounter: same }
      : lookFor(plan, found.encounters);
    if (result.outcome === 'foundSame') {
      finish(plan, result.encounter, now(), 'lookFoundSame');
    } else if (result.outcome === 'foundOther') {
      const [first] = result.encounters;
      const compared = first ? compareSaved(plan, first, opened.conceptIds) : null;
      setState('lookFoundOther');
      setMessage({
        words: WORDS.lookFoundOther,
        details:
          compared && !compared.same
            ? compared.differences.map((each) => describeDifference(each))
            : [],
      });
    } else {
      setState('lookNotFound');
      setMessage({ words: WORDS.lookNotFound, details: [] });
      await sendPlan(plan, now());
    }
  };

  const holdSave = (
    given: { message: string; address?: string; kind?: string; questions?: string[] }[],
  ): void => {
    // Two questions that set one detail differently: refused at the second, naming both (S7-Kl).
    const atRows: Record<string, { kind: string; message: string }> = {};
    const labelFor = (id: string): string =>
      plain(
        (opened ? everyQuestion(questionsOf(opened.model)) : []).find((each) => each.id === id)
          ?.label ?? id,
      );
    // A field the form does not ask, or hides, is taken from the login: where the login has
    // none, she is told what to do about it (S10-Fa, Fc).
    const fromLogin = (each: (typeof given)[number]): string | undefined => {
      const words =
        each.message === "the encounter's location is not given"
          ? WORDS.chooseYourPlace
          : each.message === "the encounter's provider is not given"
            ? WORDS.noProviderRecord
            : undefined;
      if (words === undefined) return undefined;
      const asked = each.address !== undefined && opened?.store.question(each.address)?.shown;
      return asked === true ? undefined : words;
    };
    const stops = given.map((each) => {
      const login = fromLogin(each);
      if (login !== undefined) return { message: login };
      // A required answer is named by its label as the form writes it, in quotation marks.
      if (each.address !== undefined && each.message.endsWith(' is required')) {
        const written = (opened ? everyQuestion(questionsOf(opened.model)) : [])
          .find((one) => one.id === each.address?.split('#')[0])
          ?.label.trim();
        if (written) return { ...each, message: WORDS.requiredNamed(written) };
      }
      const [one, other] = each.questions ?? [];
      if (each.kind !== 'twoPlacesOneDetail' || !one || !other) return each;
      const message = WORDS.twoPlaces(labelFor(one), labelFor(other));
      atRows[other] = { kind: each.kind, message };
      return { message, address: other };
    });
    // A fault of the form: an answer the encounter has no room for. It is told at once, whatever
    // else holds Save: the question is named above the buttons and told at its row (S10-Ca, Cb).
    const unkept = given.flatMap((each) => {
      if (each.kind !== 'notKept' || each.address === undefined || !opened) return [];
      const key = each.address.split('#')[0];
      const keyOf = keysOf(opened.model);
      const question = everyQuestion(questionsOf(opened.model)).find((one) => keyOf(one) === key);
      const what = question?.settings.notKept;
      if (!question || what === undefined) return [];
      atRows[each.address] = { kind: each.kind, message: WORDS.cannotKeep(what) };
      return [{ address: each.address, label: question.label.trim() }];
    });
    setPlanStops(atRows);
    setShowAll(true);
    setState('saveHeld');
    const [fault] = unkept;
    if (fault) {
      setNeeded(null);
      setMessage({ words: WORDS.formCannotKeep(unkept.map((each) => each.label)), details: [] });
      goTo(fault.address);
      return;
    }
    setNeeded({ count: stops.length, changed: false });
    setMessage({
      words: WORDS.saveHeld(stops.length),
      details: stops.map((stop): Detail =>
        stop.address === undefined ? stop.message : { text: stop.message, address: stop.address },
      ),
    });
    const [first] = stops;
    if (first?.address !== undefined) goTo(first.address);
  };

  /** To a question, brought clear of the line that stands over the foot of the form. */
  const goTo = (address: string): void => {
    focusBox(address);
    setTimeout(() => {
      document.getElementById(boxId(address))?.scrollIntoView({ block: 'center' });
    }, 0);
  };

  /** "Next": the question after the one last in hand that needs an answer; then the first. */
  const goNext = (): void => {
    const rows = [
      ...(root.current?.querySelectorAll<HTMLElement>(
        '[data-o4-question][data-o4-refused]:not([data-o4-refused=""])',
      ) ?? []),
    ];
    const from = inHand.current;
    const after = rows.find(
      (row) =>
        from !== null &&
        !from.contains(row) &&
        (from.compareDocumentPosition(row) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0,
    );
    const address = (after ?? rows[0])?.getAttribute('data-o4-address');
    if (address) goTo(address);
  };

  /** An edit of a saved form: plan, say what the server will do, send, read back, compare. */
  const saveEdit = async (confirmed: boolean): Promise<void> => {
    if (!opened?.saved) return;
    const { model, store, saved } = opened;
    // What the next requests are planned against. It is not `saved`, from which what is said is told,
    // where a request that got no answer is found to have come through and more is to be sent.
    let base = saved;
    const at = now();
    const now_ = { day: localDay(at), instant: instantOf(at) };
    const planAgainst = (against: HeldEncounter): ReturnType<typeof planEdit> =>
      planEdit(
        model,
        store.state(),
        store.answers(),
        against,
        now_,
        opened.shownDetails,
        opened.conceptIds,
      );
    const before = readAnswers(model, saved, opened.conceptIds);
    const questions = questionsOf(model);
    const keyOf = keysOf(model);
    const byAddress = (address: string): Question | undefined =>
      everyQuestion(questions).find((each) => keyOf(each) === address.split('#')[0]);
    const isField = (address: string): boolean =>
      ['encounterDatetime', 'encounterProvider', 'encounterLocation', 'personAttribute'].includes(
        byAddress(address)?.save ?? '',
      );
    const labelOf = (address: string): string =>
      address.startsWith('date_')
        ? WORDS.dateOf(plain(byAddress(address.slice(5))?.label ?? address))
        : plain(byAddress(address)?.label ?? address);
    /**
     * A list is the same list whatever its order: ticks, diagnoses and tests are sets, and the
     * server lists them as it likes. Sorted, not made into sets: how many times each is there counts.
     */
    const same = (_address: string, one: Value | undefined, other: Value | undefined): boolean => {
      const sorted = (value: Value | undefined): unknown =>
        Array.isArray(value) ? [...value].sort() : (value ?? null);
      return JSON.stringify(sorted(one)) === JSON.stringify(sorted(other));
    };
    const isCalculated = (address: string): boolean =>
      store.question(address)?.calculation?.outcome === 'value';

    /** Whether the session or the visit has ended, for what is said before anything else. */
    const whatEnded = async (): Promise<{ session: boolean; visit: string | null }> => {
      const session = await calls.session();
      const over = session.ok
        ? !session.session.authenticated
        : (session.message ?? '').startsWith('Privileges required');
      return { session: over, visit: over ? null : ((await visitStopped())?.at ?? null) };
    };

    /** The two lists of a change kept in part, and the answers' dates that moved with the form's. */
    const listed = (
      read: HeldEncounter,
      { edit, wanted: entered }: Sent,
    ): { saved: string[]; notSaved: string[]; moved: [string, Value][] } => {
      const held = readAnswers(model, read, opened.conceptIds);
      const [oldDay, newDay] = [encounterDay(saved.instant), encounterDay(read.instant)];
      const three = [before, entered, held].map((answers) =>
        Object.fromEntries(
          Object.entries(answers).filter(
            ([address]) => !isField(address) && !isCalculated(address),
          ),
        ),
      );
      const [was, meant, now] = three as [
        Record<string, Value>,
        Record<string, Value>,
        Record<string, Value>,
      ];
      // An answer with no date of its own is at the form's: it moved because the form's date did.
      const moved: [string, Value][] = [];
      if (oldDay !== newDay)
        for (const address of Object.keys(now))
          if (
            address.startsWith('date_') &&
            was[address] === oldDay &&
            meant[address] === oldDay &&
            now[address] === newDay
          ) {
            moved.push([address, newDay]);
            for (const each of three) Reflect.deleteProperty(each, address);
          }
      // Each test by itself: it is named by itself.
      for (const each of three)
        for (const [address, value] of Object.entries(each)) {
          if (byAddress(address)?.save !== 'testOrder' || !Array.isArray(value)) continue;
          Reflect.deleteProperty(each, address);
          for (const test of value) each[`${address}\n${test}`] = 'held';
        }
      const sentDay = edit.encounter.date?.sent;
      const provider = saved.providers[0]?.provider ?? null;
      was['@date'] = oldDay;
      meant['@date'] =
        sentDay === undefined ? oldDay : sentDay.length === 10 ? sentDay : encounterDay(sentDay);
      now['@date'] = newDay;
      was['@location'] = saved.location;
      meant['@location'] = edit.encounter.location ?? saved.location;
      now['@location'] = read.location;
      was['@provider'] = provider;
      meant['@provider'] = edit.encounter.provider?.provider ?? provider;
      now['@provider'] = read.providers
        .map((each) => each.provider)
        .sort()
        .join(' ');

      const became = sortAddresses(was, meant, now, same);
      const nameIn = (list: Named[], ids: Value | undefined): string =>
        typeof ids === 'string' && ids !== ''
          ? ids
              .split(' ')
              .map((uuid) => list.find((each) => each.uuid === uuid)?.display ?? uuid)
              .join(' and ')
          : 'none';
      const tests = became.flatMap(({ address }) => {
        const [question, test] = address.split('\n');
        if (question === undefined || test === undefined) return [];
        const changed = !same(address, was[address], now[address]);
        return [
          {
            question,
            name: wordsFor(byAddress(question), test),
            changed,
            held: now[address] === 'held',
          },
        ];
      });
      const struck = tests.filter((each) => each.changed && !each.held);
      const added = tests.filter((each) => each.changed && each.held);
      // A test struck out with no new one in its place leads: the laboratory no longer has it.
      const replaced = (each: (typeof tests)[number]): number =>
        added.some((other) => other.question === each.question) ? 1 : 0;
      const out = {
        saved: [...struck]
          .sort((a, b) => replaced(a) - replaced(b))
          .map((each) => WORDS.testStruck(each.name)),
        notSaved: tests
          .filter((each) => !each.changed)
          .map((each) =>
            each.held ? WORDS.testStill(each.name) : WORDS.testNotOrdered(each.name),
          ),
        moved,
      };
      const field = (address: string, is: Became): boolean =>
        became.some((each) => each.address === address && each.became === is);
      const fields: [string, (value: Value | undefined) => string, typeof WORDS.dateNow][] = [
        ['@date', (value) => String(value), WORDS.dateNow],
        ['@location', (value) => nameIn(opened.locations, value), WORDS.placeNow],
        ['@provider', (value) => nameIn(opened.providers, value), WORDS.providerNow],
      ];
      const stills = [WORDS.dateStill, WORDS.placeStill, WORDS.providerStill];
      for (const [index, [address, name, said]] of fields.entries()) {
        if (field(address, 'recorded')) out.saved.push(said(name(now[address])));
        else if (field(address, 'notRecorded'))
          out.notSaved.push((stills[index] ?? said)(name(now[address])));
        else if (field(address, 'otherwise'))
          out.notSaved.push(
            WORDS.heldAsNeither(
              address.slice(1),
              name(was[address]),
              name(meant[address]),
              name(now[address]),
            ),
          );
      }
      out.saved.push(...added.map((each) => WORDS.testNow(each.name)));
      for (const { address, became: is } of became) {
        if (address.startsWith('@') || address.includes('\n')) continue;
        const question = byAddress(address);
        const words = (value: Value | undefined): string => wordsFor(question, value);
        const label = labelOf(address);
        if (is === 'recorded')
          out.saved.push(`${label}, ${words(was[address])} to ${words(now[address])}`);
        else if (is === 'notRecorded')
          out.notSaved.push(WORDS.enteredNotSaved(label, words(meant[address])));
        else
          out.notSaved.push(
            WORDS.heldAsNeither(
              label,
              words(was[address]),
              words(meant[address]),
              words(now[address]),
            ),
          );
      }
      return out;
    };

    /** From here the next save is planned against what the server holds: only the rest is sent. */
    const adopt = (read: HeldEncounter): void => {
      for (const each of read.diagnoses ?? [])
        if (each.concept !== null && each.display) opened.names.set(each.concept, each.display);
      for (const each of read.orders ?? []) opened.names.set(each.concept, each.display);
      setHeldOrders(read.orders ?? []);
      setOpened({ ...opened, saved: read });
    };
    const saidEnded = (ended: { session: boolean; visit: string | null }): string =>
      ended.session
        ? WORDS.loggedOutAgain
        : ended.visit === null
          ? ''
          : WORDS.visitEndedAgain(ended.visit);
    const placeName = (uuid: string | null): string =>
      opened.locations.find((each) => each.uuid === uuid)?.display ?? uuid ?? 'none';

    /**
     * What became of an edit the server did not take, said from what was read of the encounter and
     * from nothing else. Where part of it is held, the read becomes the saved encounter.
     */
    const tellUnsaved = (
      read: HeldEncounter | null,
      what: Sent,
      ended: { session: boolean; visit: string | null },
      author = '',
    ): void => {
      const first = saidEnded(ended);
      const unchanged = read !== null && sameAsOpened(saved, read);
      let words: string;
      if (read === null) {
        unread.current = what;
        words = [first, what.refused ? WORDS.editNotRead : WORDS.noAnswer]
          .filter(Boolean)
          .join(' ');
      } else if (unchanged) {
        unread.current = null;
        words = ended.session
          ? WORDS.sessionEnded
          : ended.visit === null
            ? WORDS.editNothingRecorded
            : WORDS.visitEndedSave(ended.visit);
      } else {
        unread.current = null;
        const lists = listed(read, what);
        const list = (heading: string, items: string[]): string =>
          items.length === 0
            ? ''
            : `${heading} ${items.join('; ').replace(/\d{4}-\d{2}-\d{2}/g, WORDS.listDay)}.`;
        words = [
          first,
          what.refused
            ? WORDS.partlyOpening
            : what.taken
              ? WORDS.changedUnread
              : WORDS.changedUnheard,
          list(WORDS.partlySaved, lists.saved),
          list(WORDS.partlyNotSaved, lists.notSaved),
          WORDS.partlyClosing,
        ]
          .filter(Boolean)
          .join(' ');
        for (const [address, day] of lists.moved)
          if (same(address, store.answers()[address], before[address])) store.set(address, day);
        adopt(read);
      }
      setState(
        ended.session
          ? 'sessionEnded'
          : read === null && !what.refused
            ? 'noAnswer'
            : 'refusedGeneral',
      );
      setMessage({ words, details: [], ...(author === '' ? {} : { author }) });
    };

    /**
     * The requests before this one are held, as `mid` shows, and this one is not known to be:
     * refused, not answered, or not read back. `apart` says that the diagnoses and tests went in a
     * request of their own, before this one.
     */
    const tellHalf = async (
      mid: HeldEncounter,
      what: Sent,
      whole: Sent,
      apart: boolean,
      author = '',
    ): Promise<void> => {
      const fields = what.edit.encounter;
      // The diagnoses and tests carry neither; the date and the place go by themselves.
      const rest = fields.date === undefined && fields.location === undefined;
      const ended =
        what.refused || what.taken ? await whatEnded() : { session: false, visit: null };
      // No answer at all: the request may still be at work, so a read now would prove nothing.
      const got = what.refused ? await calls.readEncounter(saved.uuid) : null;
      const read = got?.ok ? got.encounter : null;
      // Refused and read: the two lists, told from the form as it was opened. A refused date or
      // place of which nothing is held has its own sentence.
      if (read !== null && (rest || !sameAsOpened(mid, read))) {
        tellUnsaved(read, whole, ended, author);
        return;
      }
      const asked =
        fields.location === undefined
          ? 'date'
          : fields.date === undefined
            ? 'place'
            : 'date and the place';
      let words: string;
      if (read === null) {
        unread.current = what;
        words = rest
          ? what.refused
            ? WORDS.restRefusedNotRead
            : WORDS.restNotKnown
          : apart
            ? WORDS.restSavedFieldNotKnown(asked)
            : WORDS.fieldNotKnown(asked);
      } else {
        unread.current = null;
        const day = encounterDay(read.instant);
        const place = placeName(read.location);
        words =
          asked === 'date'
            ? WORDS.dateNotChanged(day)
            : asked === 'place'
              ? WORDS.placeNotChanged(place)
              : WORDS.dateAndPlaceNotChanged(day, place);
      }
      adopt(mid);
      setState(ended.session ? 'sessionEnded' : what.refused ? 'refusedGeneral' : 'noAnswer');
      setMessage({
        words: [saidEnded(ended), words].filter(Boolean).join(' '),
        details: [],
        ...(author === '' ? {} : { author }),
      });
    };

    // After a save whose outcome could not be read, the encounter is read before anything is sent.
    let readFirst: HeldEncounter | null = null;
    /** A request that got no answer and is found to have come through, with more still to send. */
    let arrived: Sent | null = null;
    const waiting = unread.current;
    if (waiting !== null) {
      setState('saving');
      setMessage({ words: WORDS.saving, details: [] });
      const got = await calls.readEncounter(saved.uuid);
      if (got.ok && !sameAsOpened(saved, got.encounter) && waiting.cameThrough?.(got.encounter)) {
        const missing = planAgainst(got.encounter);
        if (!('nothingChanged' in missing)) {
          arrived = waiting;
          base = got.encounter;
          readFirst = got.encounter;
        }
      }
      if (arrived === null) {
        if (!got.ok || !sameAsOpened(saved, got.encounter)) {
          setConfirm(null);
          tellUnsaved(got.ok ? got.encounter : null, waiting, await whatEnded());
          return;
        }
        readFirst = got.encounter;
      }
    }

    /** Held, and a begun order that was taken off the list is put back with its reason. */
    const hold = (
      stops: { message: string; address?: string; question?: string; kind?: string }[],
      against: HeldEncounter,
    ): void => {
      const begun = stops.filter((stop) => stop.kind === 'orderBegun');
      setHeldOrders(against.orders ?? []);
      for (const stop of begun) {
        const question = everyQuestion(questionsOf(model)).find(
          (each) => each.id === stop.question,
        );
        if (!question) continue;
        const current = store.answers()[question.id];
        const list = Array.isArray(current) ? current : [];
        const back = (against.orders ?? [])
          .filter(
            (order) =>
              order.begun &&
              !order.stopped &&
              !list.includes(order.concept) &&
              question.answers.some((test) => test.concept === order.concept),
          )
          .map((order) => order.concept);
        if (back.length > 0) store.set(question.id, [...list, ...back]);
      }
      // After the answers are put back, since a change clears the reasons.
      setOrderStops(Object.fromEntries(begun.map((stop) => [stop.question ?? '', stop.message])));
      holdSave(stops);
    };
    // The encounter the plan was made against.
    let against = base;
    let result = planAgainst(base);
    if ('nothingChanged' in result) {
      setState('nothingChanged');
      setMessage({ words: WORDS.nothingChanged, details: [] });
      return;
    }
    if (!result.planned) {
      hold(result.stops, base);
      return;
    }
    // Before an order is struck out the orders are read again: the laboratory may have begun it.
    if (result.edit.orders && result.edit.orders.void.length > 0) {
      setState('saving');
      setMessage({ words: WORDS.saving, details: [] });
      const fresh =
        readFirst === null
          ? await calls.readEncounter(saved.uuid)
          : { ok: true as const, encounter: readFirst };
      if (!fresh.ok) {
        setState('saveHeld');
        setMessage({ words: WORDS.ordersNotRead, details: [] });
        return;
      }
      against = fresh.encounter;
      result = planAgainst(against);
      if ('nothingChanged' in result) {
        setState('nothingChanged');
        setMessage({ words: WORDS.nothingChanged, details: [] });
        return;
      }
      if (!result.planned) {
        hold(result.stops, fresh.encounter);
        return;
      }
    }
    const edit: EditPlan = result.edit;
    // What the whole save was to change, with what an earlier press is now seen to have saved.
    const meant: EditPlan =
      arrived === null
        ? edit
        : { ...edit, encounter: { ...arrived.edit.encounter, ...edit.encounter } };
    /** Each answer the nurse changed (not calculated, not an encounter field) as words. */
    const changes = (after: Record<string, Value>): string[] => {
      const out: string[] = [];
      for (const address of new Set([...Object.keys(before), ...Object.keys(after)])) {
        if (isField(address) || store.question(address)?.calculation?.outcome === 'value') continue;
        if (same(address, before[address], after[address])) continue;
        const question = byAddress(address);
        out.push(
          `${labelOf(address)}, ${wordsFor(question, before[address])} to ${wordsFor(question, after[address])}`,
        );
      }
      return out;
    };
    const sentDate = edit.encounter.date?.sent;
    const dateChanged = sentDate !== undefined;
    const oldDay = encounterDay(saved.instant);
    const newDay =
      sentDate === undefined ? oldDay : sentDate.length === 10 ? sentDate : encounterDay(sentDate);
    // The server cannot tell an answer's own date that is the form's day from none, so such a date
    // moves with the form's (section 17, part 3): said before, and expected after.
    const moving =
      oldDay === newDay
        ? []
        : Object.entries(store.answers()).flatMap(([address, value]) => {
            if (!address.startsWith('date_') || value !== oldDay) return [];
            const answered = store.answers()[address.slice(5)];
            const none =
              answered === undefined ||
              answered === null ||
              answered === '' ||
              (Array.isArray(answered) && answered.length === 0);
            return none || store.question(address.slice(5))?.shown === false ? [] : [address];
          });
    const fieldChanged = dateChanged || edit.encounter.location !== undefined;
    if (fieldChanged && !confirmed) {
      setConfirm({
        changed: changes(store.answers()),
        moving: moving.map((address) =>
          WORDS.ownDateMoves(plain(byAddress(address.slice(5))?.label ?? address), oldDay, newDay),
        ),
        judged: judgedAgain(model, edit, against, opened.ranges, opened.conceptIds).map((each) =>
          WORDS.judgedAgain(plain(each.label), each.value, each.now, each.then),
        ),
        field: dateChanged ? 'date' : 'location',
      });
      setState('confirmDateOrLocation');
      setMessage({ words: WORDS.confirmHeading(dateChanged ? 'date' : 'location'), details: [] });
      return;
    }
    setConfirm(null);
    const untouched =
      edit.void.length + edit.replace.length + edit.add.length === 0 &&
      Object.keys(edit.encounter).length === 0 &&
      edit.diagnoses === undefined &&
      edit.orders === undefined;
    if (untouched && edit.details) {
      await runDetails(edit.details, { state: 'editSaved', words: '', encounter: saved });
      return;
    }
    /**
     * What of what has been sent the server does not hold as it is on the screen. Where the diagnoses
     * and tests are still to be sent (`listsDue`), each is to be held as it was.
     */
    const differencesIn = (
      held: HeldEncounter,
      wanted: Record<string, Value>,
      listsDue: boolean,
    ): string[] => {
      const after = readAnswers(model, held, opened.conceptIds);
      const holds = listsDue ? readAnswers(model, base, opened.conceptIds) : {};
      // What the server holds must be what is now on screen, answer by answer.
      const differences: string[] = [];
      for (const address of new Set([...Object.keys(wanted), ...Object.keys(after)])) {
        if (isField(address) || store.question(address)?.calculation?.outcome === 'value') continue;
        const due = listsDue && ['diagnosis', 'testOrder'].includes(byAddress(address)?.save ?? '');
        const value = due ? holds[address] : wanted[address];
        if (!same(address, value, after[address]))
          differences.push(
            `${(byAddress(address)?.label ?? address).trim()}: entered ${wordsFor(byAddress(address), value)}, held ${wordsFor(byAddress(address), after[address])}`,
          );
      }
      for (const each of listsDue ? [] : (edit.diagnoses?.add ?? []))
        if (
          !held.diagnoses?.some(
            (row) =>
              row.path === each.path &&
              row.concept === each.concept &&
              row.rank === each.rank &&
              row.certainty === each.certainty,
          )
        )
          differences.push(`${labelOf(each.question)}: the diagnosis is not held as entered`);
      for (const each of listsDue ? [] : (edit.orders?.add ?? []))
        if (
          !held.orders?.some((row) => row.concept === each.concept && row.orderer === each.orderer)
        )
          differences.push(`${labelOf(each.question)}: an order is not held as entered`);
      // And the provider: exactly one in force, the one meant (section 18b, item 6).
      const provider = edit.encounter.provider?.provider ?? base.providers[0]?.provider;
      const inForce = held.providers.map((each) => each.provider);
      if (inForce.length !== 1 || inForce[0] !== provider) {
        const named = (uuid: string): string =>
          opened.providers.find((each) => each.uuid === uuid)?.display ?? uuid;
        differences.push(
          WORDS.providerHeld(
            named(provider ?? 'none'),
            inForce.length === 0 ? 'none' : inForce.map(named).join(' and '),
          ),
        );
      }
      return differences;
    };
    setState('saving');
    setMessage({ words: WORDS.saving, details: [] });
    unread.current = null;
    const entered = { ...store.answers() };
    const moved = { ...entered };
    for (const address of moving) moved[address] = newDay;
    const requests = requestsOf(edit, against, opened.conceptIds);
    const listsOf = (each: EditPlan): boolean =>
      each.diagnoses !== undefined || each.orders !== undefined;
    const { date, location } = edit.encounter;
    // Whether the date and the place go last, by themselves.
    const fieldApart =
      requests.length > 1 &&
      (date !== undefined || location !== undefined) &&
      requests.at(-1)?.encounter.provider === undefined &&
      !listsOf(requests.at(-1) as EditPlan);
    /** What of the requests up to this one, this one included, the server does not hold. */
    const notHeld = (held: HeldEncounter, last: number): string[] => {
      const whole = last === requests.length - 1;
      // Until the date has gone, the answers' own dates have not moved with it.
      const found = differencesIn(
        held,
        fieldApart && !whole ? entered : moved,
        requests.slice(last + 1).some(listsOf),
      );
      if (!fieldApart || !whole) return found;
      // The date and the place must be held as sent.
      const heldDay = encounterDay(held.instant);
      const at = (instant: string): number =>
        Date.parse(instant.replace(/([+-]\d{2})(\d{2})$/, '$1:$2'));
      if (
        sentDate !== undefined &&
        (sentDate.length === 10 ? heldDay !== sentDate : at(held.instant) !== at(sentDate))
      )
        found.push(WORDS.dateHeld(newDay, heldDay));
      if (location !== undefined && held.location !== location)
        found.push(WORDS.placeHeld(placeName(location), placeName(held.location)));
      return found;
    };
    /** What the request would leave: what was sent so far, and the date and place as they were. */
    const cameThrough =
      (last: number) =>
      (held: HeldEncounter): boolean =>
        notHeld(held, last).length === 0 &&
        (fieldApart ? held.instant === base.instant && held.location === base.location : true);
    let read: Awaited<ReturnType<FormCalls['readEncounter']>> | null = null;
    // The encounter as the last request taken left it, and as it was read. Where an earlier press's
    // request is found to have come through and no answer is left to send, it is what was read.
    const [next] = requests;
    const answersDone =
      next !== undefined &&
      next.void.length + next.replace.length + next.add.length === 0 &&
      next.encounter.provider === undefined;
    let mid: HeldEncounter | null = arrived !== null && answersDone ? base : null;
    for (const [index, request] of requests.entries()) {
      const done = await calls.editEncounter(saved.uuid, request);
      const more = index < requests.length - 1;
      // No answer at all: the request may still be at work, so a read now would prove nothing.
      const lost = !done.ok && !done.reached && more ? { cameThrough: cameThrough(index) } : {};
      if (mid !== null) {
        const what: Sent = { edit: request, wanted: entered, refused: false, ...lost };
        const whole: Sent = { edit: meant, wanted: entered, refused: true };
        const apart = index > 1;
        if (!done.ok) {
          const sent = { ...what, refused: done.reached };
          await tellHalf(mid, sent, whole, apart, done.message ?? '');
          return;
        }
        read = await calls.readEncounter(saved.uuid);
        if (!read.ok) {
          await tellHalf(mid, { ...what, taken: true }, whole, apart);
          return;
        }
      } else {
        if (!done.ok) {
          const what: Sent = { edit: meant, wanted: entered, refused: done.reached, ...lost };
          if (!done.reached) {
            unread.current = what;
            setState('noAnswer');
            setMessage({ words: WORDS.noAnswer, details: [] });
            return;
          }
          // Answered with a refusal, whatever its status: part of it may be held all the same.
          const ended = await whatEnded();
          const now = await calls.readEncounter(saved.uuid);
          tellUnsaved(now.ok ? now.encounter : null, what, ended, done.message ?? '');
          return;
        }
        read = await calls.readEncounter(saved.uuid);
        if (!read.ok) {
          readBackFailed(read);
          return;
        }
      }
      const differences = notHeld(read.encounter, index);
      if (differences.length > 0) {
        setState('notTheSame');
        setMessage({ words: WORDS.notTheSame, details: differences });
        return;
      }
      mid = read.encounter;
    }
    if (!read?.ok) return;
    const changed = changes(readAnswers(model, read.encounter, opened.conceptIds));
    const provider = meant.encounter.provider?.provider;
    const providerWords =
      provider === undefined
        ? ''
        : WORDS.providerChanged(
            opened.providers.find((each) => each.uuid === provider)?.display ?? provider,
          );
    const words = [
      provider !== undefined && changed.length === 0
        ? WORDS.everyAnswerAsWas(opened.what)
        : WORDS.editSaved(opened.what, changed.length, changed.join('; ')),
      providerWords,
      edit.diagnoses && edit.diagnoses.add.length > 0
        ? WORDS.diagnosesSaved(edit.diagnoses.add.length)
        : '',
      edit.orders && edit.orders.add.length > 0
        ? WORDS.testsOrdered(testNames(edit.orders.add))
        : '',
    ]
      .filter(Boolean)
      .join(' ');
    const tail: Tail = {
      state: 'editSaved',
      words,
      encounter: read.encounter,
      notice: { title: `${opened.what} updated.`, words },
    };
    if (edit.details) await runDetails(edit.details, tail);
    else end(tail, []);
  };

  const save = async (): Promise<void> => {
    if (!opened) return;
    if (opened.saved) {
      if (savedOnce || job !== null || state === 'saving') return;
      await saveEdit(false);
      return;
    }
    if (job !== null) return;
    if (state === 'saved' || state === 'alreadySaved') {
      setState('alreadySaved');
      setMessage({ words: WORDS.alreadySaved, details: [] });
      return;
    }
    // One sending only: after a sending that was not answered, the look comes first.
    if (sent.current) return;
    const { model, store } = opened;
    const formState = store.state();
    const at = now();
    const planned = planSave(
      model,
      formState,
      store.answers(),
      {
        patient: handed.patientUuid,
        form: handed.formUuid,
        providerRole: forms.providerRole,
        ...(typeof handed.visitUuid === 'string' && handed.visitUuid !== ''
          ? { visit: handed.visitUuid }
          : {}),
        ...(handed.visitStartDatetime ? { visitStart: handed.visitStartDatetime } : {}),
        details: opened.shownDetails,
      },
      { day: localDay(at), instant: instantOf(at) },
    );
    if (!planned.planned) {
      holdSave(planned.stops);
      return;
    }
    await sendPlan(planned.plan, at);
  };

  const locked =
    state === 'saving' ||
    state === 'saved' ||
    state === 'alreadySaved' ||
    state === 'lookFoundSame' ||
    state === 'editSaved' ||
    state === 'detailNotSaved' ||
    state === 'detailChangedElsewhere' ||
    state === 'confirmDateOrLocation';
  // One object for as long as nothing in it changes, so that no question is drawn again for it.
  const context = React.useMemo<QuestionContext | null>(
    () =>
      opened
        ? {
            store: opened.store,
            showAll,
            today,
            ...dateAndProvider(opened),
            // Once saved, "Was: ..." under the provider has nothing left to say.
            ...(savedOnce ? { providerWas: undefined } : {}),
            names: opened.names,
            textConcepts: new Set(
              Object.entries(opened.datatypes).flatMap(([id, kind]) =>
                kind.toLowerCase() === 'text' ? [id.toLowerCase()] : [],
              ),
            ),
            ...(opened.saved ? { savedDay: encounterDay(opened.saved.instant) } : {}),
            announce: (words: string) => {
              setSpoken(words);
            },
            record: opened.record,
            ...(opened.saved && encounterDay(opened.saved.instant) < today
              ? { recordAsOf: dayWords(encounterDay(opened.saved.instant)) }
              : {}),
            heldOrders: new Map((heldOrders ?? []).map((each) => [each.concept, each])),
            orderStops,
            planStops,
            serverAnswers,
            buttonLabels: opened.buttonLabels,
            panels: opened.panels,
            ...panelAccess(opened, calls, handed.patientUuid),
            ...(opened.saved === null && opened.openVisit !== null && calls.visitEnded
              ? { visitEndedAt: visitStopped }
              : {}),
            labelAt: (address: string) =>
              everyQuestion(questionsOf(opened.model))
                .find((each) => keysOf(opened.model)(each) === address.split('#')[0])
                ?.label.trim() ?? '',
            askAnswers: (concept: string) => {
              void calls.conceptAnswers?.([concept]).then((got) => {
                const more = {
                  ...serverAnswers,
                  [concept]: got.ok ? (got.answers[concept] ?? []) : ('failed' as const),
                };
                setConceptAnswers(more);
                opened.store.fetchedMore({ conceptAnswers: more });
              });
            },
            ...(calls.searchConcepts === undefined ? {} : { searchConcepts: calls.searchConcepts }),
            ...(calls.searchConceptsInParts === undefined
              ? {}
              : { searchConceptsInParts: calls.searchConceptsInParts }),
            ...(calls.searchLocations === undefined
              ? {}
              : { searchLocations: calls.searchLocations }),
            newForm: opened.saved === null,
            folds: opened.folds,
            startsFolded: opened.startsFolded,
            keyOf: keysOf(opened.model),
            ...(calls.searchDiagnoses === undefined
              ? {}
              : { searchDiagnoses: calls.searchDiagnoses }),
            ...(calls.searchDiagnosesInParts === undefined
              ? {}
              : { searchDiagnosesInParts: calls.searchDiagnosesInParts }),
            choices: Object.fromEntries(
              everyQuestion(questionsOf(opened.model)).flatMap((question) =>
                question.save === 'encounterProvider'
                  ? [[question.id, opened.providers]]
                  : question.save === 'encounterLocation'
                    ? [[question.id, opened.locations]]
                    : question.save === 'personAttribute' &&
                        question.valueType === 'coded' &&
                        question.answers.length === 0
                      ? [[question.id, opened.locations]]
                      : [],
              ),
            ),
          }
        : null,
    [opened, showAll, today, calls, heldOrders, orderStops, planStops, serverAnswers, savedOnce],
  );
  const goodEnd =
    state === 'saved' ||
    state === 'alreadySaved' ||
    state === 'lookFoundSame' ||
    state === 'editSaved';
  // With the form drawn, what became of a press on Save stands just above the buttons.
  const atFoot =
    opened !== null && state !== 'opening' && state !== 'fetchFailed' && state !== 'report';
  const outcomeKind = goodEnd
    ? 'saved'
    : state === 'saveHeld' && needed !== null
      ? 'needs'
      : [
            'saveHeld',
            'refusedNamed',
            'refusedGeneral',
            'sessionEnded',
            'noAnswer',
            'lookFoundOther',
            'notTheSame',
            'readBackFailed',
            'providerRefused',
            'detailNotSaved',
          ].includes(state)
        ? 'notSaved'
        : undefined;
  const count = needed === null ? 0 : needed.changed ? liveNeeded : needed.count;
  const heading =
    outcomeKind === 'needs'
      ? count === 0
        ? WORDS.nothingMissing
        : WORDS.saveHeld(count)
      : message.words;
  const banner =
    state === 'open' ||
    state === 'editOpen' ||
    state === 'opening' ||
    state === 'saving' ||
    (state === 'report' && opened !== null)
      ? null
      : h(
          'div',
          { 'data-o4-banner': state },
          h(InlineNotification, {
            kind: goodEnd
              ? 'success'
              : state === 'nothingChanged' || state === 'looking' || state === 'lookNotFound'
                ? 'info'
                : state === 'confirmDateOrLocation'
                  ? 'warning'
                  : 'error',
            lowContrast: true,
            hideCloseButton: true,
            title: datesInWords(heading),
          }),
          message.author ? h(AuthorWords, { key: message.author, words: message.author }) : null,
          message.details.length === 0
            ? null
            : h(
                'ul',
                {
                  'data-o4-banner-details': '',
                  // A long list scrolls in itself, so that the foot of the form stays in sight.
                  ...(atFoot ? { tabIndex: 0 } : {}),
                  style: {
                    padding: '0 1rem 1rem 2rem',
                    ...(atFoot ? { maxHeight: '20vh', overflowY: 'auto' } : {}),
                  },
                },
                ...message.details.map((each, index) =>
                  h(
                    'li',
                    { key: String(index) },
                    typeof each === 'string'
                      ? datesInWords(each)
                      : h(
                          'a',
                          {
                            href: '#',
                            'data-o4-banner-link': each.address,
                            onClick: (event: React.MouseEvent) => {
                              event.preventDefault();
                              focusBox(each.address);
                            },
                          },
                          datesInWords(each.text),
                        ),
                  ),
                ),
              ),
        );

  return h(
    'div',
    {
      ref: root,
      'data-o4-form': handed.formUuid,
      'data-o4-form-state': state,
      style: { padding: '1rem' },
    },
    h(
      'div',
      {
        role: 'status',
        'aria-live': 'polite',
        'data-o4-announce': '',
        className: 'cds--visually-hidden',
      },
      // What stands above the buttons is a status line of its own, and is not said twice.
      spoken ??
        datesInWords([...(atFoot && banner ? [] : [message.words]), ...announced].join(' ')),
    ),
    state === 'opening' &&
      h(
        'div',
        { 'data-o4-opening': '' },
        h(InlineLoading, { description: WORDS.opening }),
        h(
          'ul',
          null,
          ...[
            ...NEEDS_BUILT,
            ...(fileText !== undefined && fileFacts(fileText).details.length > 0
              ? (['details'] as const)
              : []),
            ...(fileText !== undefined && fileFacts(fileText).asksVisit && calls.visitOf
              ? (['visit'] as const)
              : []),
          ].map((need) =>
            h(
              'li',
              { key: need, 'data-o4-need': need, 'data-o4-need-state': needs[need] },
              `${WORDS.needs[need]}: ${WORDS.needState[needs[need]]}`,
            ),
          ),
        ),
      ),
    atFoot ? null : banner,
    job !== null && state === 'detailChangedElsewhere'
      ? h(
          'div',
          { 'data-o4-details-choice': '' },
          ...job.conflicts.map((each, index) => {
            const label = detailLabel(each.detail);
            const button = (choice: 'mine' | 'theirs'): React.ReactElement =>
              h(
                Button,
                {
                  kind: each.choice === choice ? 'primary' : 'tertiary',
                  size: 'sm',
                  type: 'button',
                  'data-o4-action': choice === 'mine' ? 'useMine' : 'keepTheirs',
                  'aria-pressed': each.choice === choice,
                  'aria-label': `${choice === 'mine' ? WORDS.useMine : WORDS.keepTheirs}: ${label}`,
                  onClick: () => {
                    void choose(index, choice);
                  },
                },
                choice === 'mine' ? WORDS.useMine : WORDS.keepTheirs,
              );
            return h(
              'div',
              { key: each.detail.attributeType, style: { marginBlockEnd: '1rem' } },
              h(
                'p',
                { 'data-o4-detail-theirs': '' },
                WORDS.theirs(label, each.theirs?.display ?? '(empty)'),
              ),
              h(
                'p',
                { 'data-o4-detail-yours': '' },
                WORDS.yours(label, detailShown(each.detail.question, each.detail.value)),
              ),
              button('theirs'),
              button('mine'),
            );
          }),
        )
      : null,
    job !== null && state === 'detailNotSaved'
      ? h(
          Button,
          {
            kind: 'primary',
            type: 'button',
            'data-o4-action': 'tryAgainDetail',
            onClick: () => {
              tryDetails(job);
            },
          },
          WORDS.tryAgain,
        )
      : null,
    state === 'cannotOpen' && corrections.failed
      ? // For the form's author: in the page, and shown in the report.
        h('p', { 'data-o4-held-reason': '', hidden: true }, corrections.failed.why)
      : null,
    state === 'fetchFailed' &&
      h(
        Button,
        {
          kind: 'tertiary',
          'data-o4-action': 'tryAgain',
          onClick: () => {
            setAttempt((before) => before + 1);
          },
        },
        WORDS.tryAgain,
      ),
    (state === 'noFile' || state === 'cannotOpen' || state === 'detailTypeMissing') &&
      h(
        'div',
        { style: { display: 'flex', gap: '1rem', marginBlockStart: '1rem' } },
        h(
          Button,
          {
            kind: 'secondary',
            type: 'button',
            'data-o4-action': 'discard',
            onClick: () => {
              void handed.closeWorkspace?.();
            },
          },
          WORDS.close,
        ),
        state === 'cannotOpen' && report !== null
          ? h(
              Button,
              {
                kind: 'tertiary',
                type: 'button',
                'data-o4-action': 'showReport',
                'aria-expanded': false,
                onClick: () => {
                  returnTo.current = 'cannotOpen';
                  setState('report');
                },
              },
              WORDS.forAuthor,
            )
          : null,
      ),
    state === 'report' &&
      report !== null &&
      h(
        'section',
        { 'data-o4-report': opened ? 'open' : 'held', 'aria-label': WORDS.reportHeading },
        h('h4', null, opened ? WORDS.reportOpen : WORDS.reportHeading),
        opened
          ? null
          : h(InlineNotification, {
              kind: 'error',
              lowContrast: true,
              hideCloseButton: true,
              title: WORDS.cannotBeOpened,
            }),
        ...(opened || fileText === undefined
          ? []
          : lackedCounts(report, fileText).map(([concept, times]) =>
              h(
                'p',
                { key: concept, style: { overflowWrap: 'anywhere' } },
                WORDS.lacked(times, concept),
              ),
            )),
        corrections.failed === undefined ? null : h('p', null, corrections.failed.why),
        h(
          'pre',
          { style: { whiteSpace: 'pre-wrap', fontSize: '0.8125rem', overflowX: 'auto' } },
          printReport(report),
        ),
        corrections.applied.length === 0 ? null : h('h5', null, WORDS.correctedHeading),
        ...corrections.applied.map((each) =>
          h(
            'p',
            { key: each.id, 'data-o4-corrected': each.id, style: { overflowWrap: 'anywhere' } },
            WORDS.corrected(each.id, JSON.stringify(each.old), JSON.stringify(each.new), each.why),
          ),
        ),
        h(
          Button,
          {
            kind: 'secondary',
            type: 'button',
            'data-o4-action': 'hideReport',
            onClick: () => {
              setState(returnTo.current);
            },
          },
          opened ? WORDS.hideReport : WORDS.close,
        ),
      ),
    state === 'confirmDateOrLocation' &&
      confirm !== null &&
      h(
        'div',
        { 'data-o4-confirm': confirm.field },
        h('p', null, confirm.changed.length === 0 ? WORDS.confirmNone : WORDS.confirmChanges),
        ...confirm.moving.map((each, index) => h('p', { key: String(index) }, each)),
        ...confirm.judged.map((each, index) => h('p', { key: `judged-${String(index)}` }, each)),
        (heldOrders ?? []).some((each) => !each.stopped) ? h('p', null, WORDS.datesKept) : null,
        h(
          'ul',
          null,
          ...confirm.changed.map((each, index) => h('li', { key: String(index) }, each)),
        ),
      ),
    opened &&
      context &&
      state !== 'opening' &&
      state !== 'fetchFailed' &&
      state !== 'report' &&
      h(
        'form',
        {
          'data-o4-questions': '',
          onFocus: (event: React.FocusEvent) => {
            const row = event.target.closest('[data-o4-question]');
            if (row) inHand.current = row;
          },
          noValidate: true,
          onSubmit: (event: React.SyntheticEvent) => {
            event.preventDefault();
            if (state !== 'confirmDateOrLocation') void save();
          },
        },
        opened.saved &&
          h(
            'div',
            { 'data-o4-editing': '' },
            h('h3', null, WORDS.editing(/triage/i.test(opened.what) ? 'triage' : 'form')),
            h('p', null, WORDS.editingHelp),
          ),
        h(
          'fieldset',
          {
            disabled: locked,
            'data-o4-lock': locked ? 'locked' : 'free',
            style: { border: 0, padding: 0, margin: 0 },
          },
          opened.saved ? h(Elsewhere, { model: opened.model, saved: opened.saved }) : null,
          opened.visitKind === undefined
            ? null
            : h(
                'p',
                {
                  'data-o4-visit': opened.visitKind === null ? 'none' : 'known',
                  style: { marginBlockEnd: '0.75rem' },
                },
                opened.visitKind === null ? WORDS.noVisit : WORDS.visitKind(opened.visitKind),
              ),
          opened.saved ? null : h(FilledLines, { context }),
          h(ClearedLine, { model: opened.model, context }),
          ...opened.model.pages.map((page) => h(FormPage, { key: page.label, page, context })),
        ),
        h(HiddenAnswers, { model: opened.model, context }),
        h(
          'div',
          {
            role: 'status',
            ...(outcomeKind === undefined ? {} : { 'data-o4-outcome': outcomeKind }),
            style: banner
              ? { position: 'sticky', insetBlockEnd: 0, zIndex: 3, background: '#ffffff' }
              : {},
          },
          banner,
          outcomeKind === 'needs' && count > 0
            ? h(
                Button,
                {
                  kind: 'tertiary',
                  size: 'sm',
                  type: 'button',
                  'data-o4-action': 'nextNeeded',
                  onClick: goNext,
                },
                WORDS.next,
              )
            : null,
        ),
        h(
          'div',
          { style: { display: 'flex', gap: '1rem', marginBlockStart: '1rem' } },
          state === 'confirmDateOrLocation'
            ? h(
                Button,
                {
                  kind: 'secondary',
                  type: 'button',
                  'data-o4-action': 'goBack',
                  onClick: () => {
                    setConfirm(null);
                    setState('editOpen');
                    setMessage({ words: WORDS.open, details: [] });
                  },
                },
                WORDS.goBack,
              )
            : h(
                Button,
                {
                  kind: 'secondary',
                  type: 'button',
                  'data-o4-action': 'discard',
                  disabled: state === 'saving',
                  onClick: () => {
                    // With the visit already saved, the chart is told so.
                    if (job !== null) void handed.closeWorkspaceWithSavedChanges?.();
                    else void handed.closeWorkspace?.();
                  },
                },
                state === 'lookFoundOther' || state === 'nothingChanged' || job !== null
                  ? WORDS.close
                  : WORDS.discard,
              ),
          state === 'noAnswer' && lastPlan.current !== null
            ? h(
                Button,
                {
                  kind: 'primary',
                  type: 'button',
                  'data-o4-action': 'look',
                  onClick: () => {
                    void look();
                  },
                },
                WORDS.look,
              )
            : null,
          state === 'confirmDateOrLocation'
            ? h(
                Button,
                {
                  kind: 'primary',
                  type: 'button',
                  'data-o4-action': 'confirm',
                  onClick: () => {
                    void saveEdit(true);
                  },
                },
                WORDS.saveChanges,
              )
            : h(
                Button,
                {
                  kind: 'primary',
                  type: 'submit',
                  'data-o4-action': 'save',
                  // The visit is saved: only the person's half is left, by its own buttons.
                  disabled: state === 'saving' || job !== null,
                },
                state === 'saving' ? WORDS.saving : opened.saved ? WORDS.saveChanges : WORDS.save,
              ),
          h(
            Button,
            {
              kind: 'ghost',
              type: 'button',
              'data-o4-action': 'showReport',
              onClick: () => {
                returnTo.current = state;
                setState('report');
              },
            },
            WORDS.showReport,
          ),
        ),
      ),
  );
}

/** The server's own words, closed until "For the form's author" is pressed (S10-Ja, Jb). */
function AuthorWords(props: { words: string }): React.ReactElement {
  const [open, setOpen] = React.useState(false);
  return h(
    'div',
    { style: { paddingBlockEnd: '0.5rem' } },
    h(
      Button,
      {
        kind: 'ghost',
        size: 'sm',
        type: 'button',
        'data-o4-action': 'authorWords',
        'aria-expanded': open,
        onClick: () => {
          setOpen((before) => !before);
        },
      },
      WORDS.forAuthor,
    ),
    h('p', { hidden: !open, style: { padding: '0 1rem', overflowWrap: 'anywhere' } }, props.words),
  );
}

/** At the top: what a new form does not ask and O4 takes from the day and the login. */
function FilledLines(props: { context: QuestionContext }): React.ReactElement | null {
  const { store, today } = props.context;
  const filled = React.useSyncExternalStore(
    (listener) => store.subscribeAll(listener),
    () => JSON.stringify(store.state().filled ?? []),
  );
  const each = JSON.parse(filled) as Filled[];
  const fromLogin = [
    ...each.flatMap((one) => (one.what === 'place' ? [WORDS.filledPlace(one.name ?? '')] : [])),
    ...each.flatMap((one) =>
      one.what === 'provider' ? [WORDS.filledProvider(one.name ?? '')] : [],
    ),
  ];
  const lines = [
    ...(each.some((one) => one.what === 'date') ? [WORDS.filledDate(dayWords(today))] : []),
    ...(fromLogin.length === 0
      ? []
      : [[...fromLogin, WORDS.filledNotAsked(fromLogin.length)].join(' ')]),
  ];
  return lines.length === 0
    ? null
    : h(
        React.Fragment,
        null,
        ...lines.map((words) =>
          h('p', { key: words, 'data-o4-filled': '', style: { marginBlockEnd: '0.75rem' } }, words),
        ),
      );
}

/** Diagnoses the visit holds that no question of this form entered: named, never changed. */
function Elsewhere(props: { model: FormModel; saved: HeldEncounter }): React.ReactElement | null {
  const paths = new Set(
    everyQuestion(questionsOf(props.model))
      .filter((each) => each.save === 'diagnosis')
      .map((each) => pathOf(each.id)),
  );
  const others = (props.saved.diagnoses ?? []).filter(
    (each) => each.namespace !== FORM_FIELD_NAMESPACE || !paths.has(each.path ?? ''),
  );
  if (others.length === 0) return null;
  return h(
    'p',
    { 'data-o4-elsewhere': 'diagnoses', style: { marginBlockEnd: '0.75rem' } },
    WORDS.elsewhere(others.map((each) => each.display ?? each.concept ?? 'no name')),
  );
}

/** What the last change emptied because its section or page no longer applies, in words. */
function ClearedLine(props: { model: FormModel; context: QuestionContext }): React.ReactElement {
  const { store } = props.context;
  const words = React.useSyncExternalStore(
    (listener) => store.subscribeAll(listener),
    () => {
      const gone = store
        .lastCleared()
        .filter((each) => each.why === 'hidden' && store.question(each.address)?.hiddenIn);
      if (gone.length === 0) return '';
      const parts: string[] = [];
      for (const each of gone) {
        const id = store.question(each.address)?.id;
        const inPage = store.question(each.address)?.hiddenIn === 'page';
        for (const page of props.model.pages)
          for (const section of page.sections)
            if (section.questions.some((question) => holds(question, id))) {
              const label = inPage ? page.label : section.label;
              if (!parts.includes(label)) parts.push(label);
            }
      }
      return WORDS.clearedHidden(gone.length, parts.join(', '));
    },
  );
  const line = React.useRef<HTMLParagraphElement | null>(null);
  // The line stays at the top while the form is scrolled; what gets the focus is kept below it.
  React.useEffect(() => {
    const clear = (event: FocusEvent): void => {
      const at = line.current;
      const target = event.target;
      if (!at || !(target instanceof HTMLElement) || at.textContent === '') return;
      if (!target.closest('[data-o4-question]')) return;
      const seen = target.matches('input[type="checkbox"], input[type="radio"]')
        ? (target.parentElement ?? target)
        : target;
      const under = seen.getBoundingClientRect().top - at.getBoundingClientRect().bottom;
      if (under >= 4) return;
      let box = target.parentElement;
      while (
        box &&
        !(
          box.scrollHeight > box.clientHeight && /auto|scroll/.test(getComputedStyle(box).overflowY)
        )
      )
        box = box.parentElement;
      (box ?? window).scrollBy(0, under - 4);
    };
    document.addEventListener('focusin', clear);
    return () => {
      document.removeEventListener('focusin', clear);
    };
  }, []);
  return h(
    'p',
    {
      ref: line,
      role: 'status',
      'data-o4-cleared': 'hidden',
      style:
        words === ''
          ? { marginBlockEnd: '0.75rem' }
          : {
              position: 'sticky',
              insetBlockStart: 0,
              zIndex: 2,
              background: '#ffffff',
              borderBlockEnd: '1px solid #8d8d8d',
              paddingBlock: '0.5rem',
              marginBlockEnd: '0.75rem',
            },
    },
    words,
  );
}

const holds = (question: Question, id: string | undefined): boolean =>
  question.id === id || question.questions.some((child) => holds(child, id));

/** A page: its sections. One with nothing shown draws nothing. */
function FormPage(props: { page: Page; context: QuestionContext }): React.ReactElement | null {
  const { store } = props.context;
  const anyShown = React.useSyncExternalStore(
    (listener) => store.subscribeAll(listener),
    () =>
      props.page.sections.some((section) =>
        section.questions.some(
          (question) => store.question(props.context.keyOf(question))?.shown === true,
        ),
      ),
  );
  if (!anyShown) return null;
  return h(
    'div',
    { 'data-o4-page': props.page.label },
    ...props.page.sections.map((section) =>
      h(FormSection, {
        key: section.label,
        label: section.label,
        questions: section.questions,
        startsOpen: section.startsOpen !== false,
        context: props.context,
      }),
    ),
  );
}

/** A section: its heading, which folds it, and its shown questions. One with none draws nothing. */
function FormSection(props: {
  label: string;
  questions: Question[];
  startsOpen: boolean;
  context: QuestionContext;
}): React.ReactElement | null {
  const { store } = props.context;
  const [open, setOpen] = React.useState(props.startsOpen);
  // Whether any of the section's questions is shown; drawn again only when that changes.
  const anyShown = React.useSyncExternalStore(
    (listener) => store.subscribeAll(listener),
    () =>
      props.questions.some(
        (question) => store.question(props.context.keyOf(question))?.shown === true,
      ),
  );
  // How many of its questions need attention: what a folded section's heading says.
  const needs = React.useSyncExternalStore(
    (listener) => store.subscribeAll(listener),
    () => {
      const keys = new Set(everyQuestion(props.questions).map(props.context.keyOf));
      return store
        .state()
        .questions.filter(
          (each) =>
            keys.has(each.address.split('#')[0] ?? '') && each.shown && each.refused.length > 0,
        ).length;
    },
  );
  if (!anyShown) return null;
  return h(
    'section',
    {
      'data-o4-section': props.label,
      'data-o4-folded': open ? 'false' : 'true',
      'aria-label': props.label,
      style: { marginBlockEnd: '1.5rem' },
    },
    !props.context.folds
      ? h('h4', { style: { marginBlockEnd: '0.75rem' } }, props.label)
      : h(
          'h4',
          { style: { marginBlockEnd: '0.75rem' } },
          h(
            'button',
            {
              type: 'button',
              'data-o4-fold': '',
              'aria-expanded': open,
              // Where nothing starts folded, an open section's heading is not a stop for Tab: Tab from
              // a question goes to the next question (S5-Fa). A folded one always is.
              tabIndex: open && !props.context.startsFolded ? -1 : 0,
              onClick: () => {
                setOpen((before) => !before);
              },
              style: {
                font: 'inherit',
                background: 'none',
                border: 0,
                padding: 0,
                cursor: 'pointer',
                color: 'inherit',
                textAlign: 'start',
              },
            },
            h('span', { 'aria-hidden': 'true' }, open ? '▾ ' : '▸ '),
            props.label,
          ),
          open
            ? null
            : h(
                'span',
                { 'data-o4-needs': String(needs), style: { marginInlineStart: '0.75rem' } },
                WORDS.needs_(needs),
              ),
        ),
    h(
      'div',
      { hidden: !open },
      ...underHeadings(props.questions, props.context, '', (question) =>
        h(QuestionRow, {
          key: props.context.keyOf(question),
          question,
          address: props.context.keyOf(question),
          context: props.context,
        }),
      ),
    ),
  );
}

/** Above Save: the answers a rule has just hidden, one line each, until the next change (21a, E). */
function HiddenAnswers(props: { model: FormModel; context: QuestionContext }): React.ReactElement {
  const { store } = props.context;
  const labels = React.useSyncExternalStore(
    (listener) => store.subscribeAll(listener),
    () =>
      JSON.stringify(
        store
          .lastCleared()
          // A part of the form that goes is counted by the line at the top, not named here.
          .filter((each) => each.why === 'hidden' && !store.question(each.address)?.hiddenIn)
          .flatMap((each) => {
            const key = each.address.split('#')[0];
            const question = everyQuestion(questionsOf(props.model)).find(
              (one) => props.context.keyOf(one) === key,
            );
            return question ? [plain(question.label)] : [];
          }),
      ),
  );
  return h(
    'div',
    { 'aria-live': 'polite' },
    ...(JSON.parse(labels) as string[]).map((label, index) =>
      h(
        'p',
        {
          key: `${label}-${String(index)}`,
          role: 'status',
          'data-o4-said': 'hidden-answer',
          style: { marginBlockStart: '0.5rem', fontWeight: 600 },
        },
        WORDS.hiddenAnswer(label),
      ),
    ),
  );
}
