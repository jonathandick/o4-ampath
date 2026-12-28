// The form's state: from a model and an input, what shows, what is refused, what is calculated.
// the design note, decision 4 and section 12. No file, clock or network.
// The state is "redo everything, in the graph's order": a question's value is worked out after
// everything its hide rule and its calculation name, by asking for those first.
import {
  completedMonths,
  daysBetween,
  rangeAlert,
  type CalendarDate,
  type RangeAlert,
  type ReferenceRangeSides,
} from '@o4/clinical';
import { NUMBER_WRITTEN, nurseMayAnswer } from '../model/model.js';
import type {
  FormModel,
  Page,
  Place,
  Question,
  Rule,
  RuleNode,
  RuleSite,
  Section,
} from '../model/model.js';
import { observationsAsWritten, type ConceptIds } from '../model/ids.js';
import {
  clockOf,
  isMoment,
  momentOf,
  NOT_A_MOMENT,
  NOT_A_TIME,
  TIME_OF_DAY,
} from '../model/time.js';
import { beforeVisitWords, encounterDay, isBeforeVisit } from './visit.js';
import { pathOf, questionKeys, unaskedFields } from '../save/plan.js';
import type { HeldObservation } from '../save/compare.js';
import {
  evaluateRuleNoting,
  type Outcome,
  type Scope,
  type Value,
  type Why,
} from '../rules/evaluate.js';

export interface Correction {
  id: string;
  question: string;
  what: string;
}

/**
 * The two corrections the amendment makes to triage v1.2 (specs/o4-forms-s2-amendment.md, part 0
 * and part 3), given with the form and applied unless the input gives its own list. The general
 * mechanism is sprint 5's.
 */
export const TRIAGE_CORRECTIONS: readonly Correction[] = [
  {
    id: 'C1',
    question: 'HeightLengthDiagnosis',
    what:
      'The form reads the height-for-age band as if it were the z-score itself, so that every child a ' +
      'little below the median (band -1) reads "Mild stunting". O4 reads each threshold one band ' +
      'milder: severe below band -3, moderate at -3, mild at -2, normal from -1.',
  },
  {
    id: 'C3',
    question: 'muac',
    what:
      "the form's limits read as centimetres and the dictionary's as millimetres; O4 keeps what was " +
      "entered and applies the form's limits; a site must settle the unit before real use",
  },
];
/** The name of the one form the default corrections are for. */
const TRIAGE_FORM_NAME = 'POC OPD Triage Encounter Form v1.2';

/** A fact worked out about the form that no one rule says; for now, two questions saving to one concept. */
export interface StateFinding {
  kind: 'oneConceptTwoQuestions';
  /** The concept the questions save to. */
  concept: string;
  /** The ids of the questions, in the form's order. */
  questions: string[];
  what: string;
}
export interface FormInput {
  patient: { sex: 'M' | 'F' | null; birthDate: CalendarDate | null };
  encounterDate: CalendarDate;
  answers: Record<string, Value>;
  /** Absent: `TRIAGE_CORRECTIONS` for triage v1.2, none for any other form. `[]`: the form as written. */
  corrections?: readonly Correction[];
  /** What the backend gave for the patient's ranges, by concept (a list, or a map by concept). */
  ranges?: RangesGiven;
  /** The patient's latest earlier encounter of the form's type, or null (R13). */
  lastVisit?: LastVisitGiven | null;
  /** The same two, grouped: either place is read. */
  fetched?: {
    ranges?: RangesGiven;
    lastVisit?: LastVisitGiven | null;
    visitTypeUuid?: string | null;
    saved?: { observations: readonly HeldObservation[] } | null;
    /** The server's answers for each concept a question takes its list from, or that it failed. */
    conceptAnswers?: Readonly<Record<string, readonly ConceptAnswer[] | 'failed'>>;
    /** A concept's datatype on the server, by concept: read by the plan and the comparison. */
    conceptDatatypes?: Readonly<Record<string, string>>;
    conceptIds?: ConceptIds;
  };
  /** Where the server holds a concept under an id of its own; here or inside `fetched`. */
  conceptIds?: ConceptIds;
  /** The rows each repeating group has, by the group's id, when the screen holds them. */
  rows?: Record<string, readonly number[]>;
  /** The start of the visit the encounter is saved under, as the backend writes it. */
  visitStart?: string | null;
  /** The visit's type, for rules that ask it. */
  visitTypeUuid?: string | null;
  /** A saved encounter being edited: nothing is filled, and its answers keep their own ranges. */
  saved?: { observations: readonly HeldObservation[] } | null;
  /**
   * For each question with a note lookup (`settings.noteLookup`), by the question's id: the note
   * found in this visit, or that the look failed. A question with none found is left out.
   */
  notes?: Readonly<Record<string, NoteGiven | 'failed'>>;
  /** The place she is logged in at, and her provider record: taken where the form never asks. */
  login?: Login;
}
export interface Login {
  place?: { uuid: string; name: string };
  provider?: { uuid: string; name: string };
}
/** One thing O4 puts into a new encounter because the form never asks for it (S10-Fa to Fc). */
export interface Filled {
  what: 'date' | 'place' | 'provider';
  from: 'today' | 'login';
  name?: string;
}
/** A note of this same visit, as the data layer found it. */
export interface NoteGiven {
  /** The answer's text, whole. */
  text: string;
  /** When the note was written, as the backend writes it. */
  instant: string;
  /** The name of the note's encounter type, as the server names it. */
  from: string;
}
export interface ConceptAnswer {
  concept: string;
  label: string;
}
/** A concept's range as the data layer gives it. */
export type RangeGiven = ReferenceRangeSides & { concept?: string };
export type RangesGiven = readonly RangeGiven[] | Readonly<Record<string, RangeGiven>>;
/** The part of an earlier encounter the working-out reads. */
export interface LastVisitGiven {
  instant: string;
  /** The name of the kind of visit that encounter belongs to, where it has one (S9-Ea). */
  from?: string;
  observations: readonly {
    concept: string;
    value: number | string | null;
    group: string | null;
    uuid?: string;
  }[];
}
/** What was shown beside a question: its last value and its day. */
export interface LastValue {
  /** A tick-box list's is its ticks. */
  value: number | string | string[];
  /** `YYYY-MM-DD`. */
  date: string;
  from?: string;
}
export interface Refusal {
  kind:
    | 'required'
    | 'limits'
    | 'wholeNumber'
    | 'futureDate'
    | 'beforeVisit'
    | 'check'
    | 'notEnterable'
    | 'excluded'
    | 'time'
    | 'digits';
  message: string;
}
export interface Calculation {
  outcome: 'value' | 'notCalculated';
  because?: string;
  /** Beside `because`, the cause itself, for the screen's own words (S9-Cd). */
  cause?: CalculationCause;
}
export type CalculationCause =
  | { kind: 'empty'; question: string }
  | { kind: 'divisionByZero' }
  | { kind: 'outsideTable' }
  | { kind: 'other' };
export interface QuestionState {
  address: string;
  id: string;
  /** The innermost row, from 0; absent outside a repeating group. */
  row?: number;
  /** The rows above that one, outermost first; absent where there is none. */
  outerRows?: number[];
  shown: boolean;
  hiddenBy?: string;
  /** Present when it is the question's section or page that is hidden, not the question itself. */
  hiddenIn?: 'section' | 'page';
  /** Test orders: the tests chosen in another order question of the form (S6-Om). */
  notOffered?: string[];
  /** Tick-boxes: the answers whose own rule says they cannot be chosen now, in the form's order. */
  greyed?: string[];
  enterable: boolean;
  value: Value;
  calculation?: Calculation;
  refused: Refusal[];
  /** The value is outside the range the backend gave for this patient. Never saved (RR-10). */
  alert?: RangeAlert;
  /** The patient's value at the earlier encounter. Shown, never filled in or saved (R13). */
  lastValue?: LastValue;
  /** A note of this same visit, offered beside the question; or the look for one failed. Never the value. */
  note?: NoteGiven | 'failed';
  /** The words of the question's own alert rule, when it is yes. Never stops the save. */
  ruleAlert?: string;
  /** What the last visit offers to put in, once, when a new encounter is opened. Never the value. */
  fill?: { value: Value; date: string };
  /** Disabled by a rule and emptied: whoever holds the answers drops this one. */
  emptied?: true;
  /** Its answers are the server's list for its concept (S7-Kd). */
  answersFrom?: 'server';
  /** The server's list is empty. */
  noAnswers?: true;
  /** The answer held for a place is no place's id. */
  notAPlace?: true;
  /** A calculated value that is shown and never saved (S7-Kh). */
  shownNotSaved?: true;
  /**
   * Shown, and one of its own rules names an id that several questions share and that cannot be
   * told by place: the rule was worked out once for each question it could mean.
   */
  eitherWay?: true;
}
/** How many times one rule was worked out for one question (or one section or page) in this state. */
export interface RuleCount {
  where: Place;
  site: RuleSite;
  text: string;
  /** The question's address; for a section's or a page's rule, `section:` or `page:` and its label. */
  address: string;
  /** How many times the rule was worked out. */
  times: number;
  /** How many ways it could be read here: 1, or more where a shared name cannot be told. */
  readings: number;
}
export interface RuleOutcome {
  where: Place;
  row?: number;
  site: RuleSite;
  outcome: 'yes' | 'no' | 'value' | 'cannotBeSaid';
  value?: Value;
  because?: string;
}
export interface Difference {
  id: string;
  where: Place;
  what: string;
}
export interface FormState {
  questions: QuestionState[];
  rules: RuleOutcome[];
  differences: Difference[];
  findings: StateFinding[];
  canSave: boolean;
  /** Every rule worked out, with how many times. Read by checks; nothing on the screen reads it. */
  workedOut: RuleCount[];
  /** As the input gave them, for the plan of the save (21a, A4). */
  conceptDatatypes?: Readonly<Record<string, string>>;
  /** As the input gave it, for the plan of the save. */
  login?: Login;
  /** What O4 fills in a new encounter; absent where the form asks for all three, and in an edit. */
  filled?: ReadonlyArray<Filled>;
  /** The kind of visit the rules saw (S7-Va). */
  visit: { kind: 'known'; uuid: string } | { kind: 'none' };
}

/**
 * One question at one address. `groups` are the repeating groups it is inside, outermost first, and
 * `rows` its row in each.
 */
interface Entry {
  question: Question;
  address: string;
  groups: readonly string[];
  rows: readonly number[];
  /** The address of the group, repeating or not, that the question is written inside. */
  parent?: string;
  page: Page;
  section: Section;
}
interface Worked {
  shown: boolean;
  hiddenBy?: string;
  hiddenIn?: 'section' | 'page';
  value: Value;
  calculation?: Calculation;
  disabled?: boolean;
  emptied?: true;
  /** A correction that changed this question's outcome. */
  corrected?: string;
  outcomes: Map<Rule, { outcome: Outcome; met: string[] }>;
}

const SEPARATOR = '#';
const tidy = (given: Value | undefined): Value =>
  given === undefined || given === '' || (Array.isArray(given) && given.length === 0)
    ? null
    : given;
const two = (n: number): string => String(n).padStart(2, '0');
const iso = (date: CalendarDate): string =>
  `${String(date.year)}-${two(date.month)}-${two(date.day)}`;

/** Every question a tree names, folded away or not: the interpreter may read any of them. */
function namesIn(tree: RuleNode): Set<string> {
  const names = new Set<string>();
  const visit = (part: unknown): void => {
    if (Array.isArray(part)) part.forEach(visit);
    else if (typeof part === 'object' && part !== null) {
      const node = part as { kind?: unknown; name?: unknown; part?: unknown };
      if (node.kind === 'questionValue' && node.part !== 'myValue' && typeof node.name === 'string')
        names.add(node.part === 'date' ? `date_${node.name}` : node.name);
      if (node.kind === 'patientFact' && node.name === 'encDate') names.add('encDate');
      Object.values(part).forEach(visit);
    }
  };
  visit(tree);
  return names;
}

/** Correction C1: every `<=` against a negative number reads one band lower (`<= -1` becomes `<= -2`). */
function shiftBandThresholds(tree: RuleNode): RuleNode {
  const visit = (part: unknown): unknown => {
    if (Array.isArray(part)) return part.map(visit);
    if (typeof part !== 'object' || part === null) return part;
    const node = part as Record<string, unknown>;
    const copy: Record<string, unknown> = {};
    for (const [key, inner] of Object.entries(node)) copy[key] = visit(inner);
    const right = node['right'] as
      | {
          kind?: string;
          value?: unknown;
          op?: string;
          parts?: { kind?: string; value?: unknown }[];
        }
      | undefined;
    if (node['kind'] === 'comparison' && node['op'] === '<=' && right) {
      // The file writes a negative number as a negate of a positive one; a plain negative also reads.
      const [inner] = right.parts ?? [];
      if (right.kind === 'arithmetic' && right.op === 'negate' && typeof inner?.value === 'number')
        copy['right'] = { ...right, parts: [{ ...inner, value: inner.value + 1 }] };
      else if (right.kind === 'value' && typeof right.value === 'number' && right.value < 0)
        copy['right'] = { ...right, value: right.value - 1 };
    }
    return copy;
  };
  return visit(tree) as RuleNode;
}

/** A question's key with a `#row` for each row, outermost first. */
const addressAt = (key: string, rows: readonly number[]): string =>
  [key, ...rows.map(String)].join(SEPARATOR);

/** The row fields of a state: the innermost row, and the ones above it where there are any. */
const rowFields = (rows: readonly number[]): { row?: number; outerRows?: number[] } => {
  const row = rows.at(-1);
  if (row === undefined) return {};
  return { row, ...(rows.length > 1 ? { outerRows: rows.slice(0, -1) } : {}) };
};

/** How many of the repeating groups, from the outermost, two places share. */
function sharedDepth(one: readonly string[], other: readonly string[]): number {
  let depth = 0;
  while (depth < one.length && one[depth] === other[depth]) depth += 1;
  return depth;
}

const startsWithRows = (rows: readonly number[], first: readonly number[]): boolean =>
  first.every((row, at) => rows[at] === row);

/**
 * The rows of a group, `above` being the rows it sits in: up to the last one under which any address
 * holds an answer, at any depth.
 */
function rowsOf(
  group: Question,
  above: readonly number[],
  answers: Record<string, Value>,
  keys: Map<Question, string>,
): number {
  let rows = 0;
  // `depth` is how many rows an address has, after this group's own.
  const visit = (children: Question[], depth: number): void => {
    for (const child of children) {
      const under = `${addressAt(keys.get(child) ?? child.id, above)}${SEPARATOR}`;
      for (const [address, given] of Object.entries(answers)) {
        if (!address.startsWith(under) || tidy(given) === null) continue;
        const rest = address.slice(under.length).split(SEPARATOR);
        if (rest.length !== depth + 1) continue;
        const row = Number(rest[0]);
        if (Number.isInteger(row) && row >= 0) rows = Math.max(rows, row + 1);
      }
      visit(child.questions, child.kind === 'repeating' ? depth + 1 : depth);
    }
  };
  visit(group.questions, 0);
  return rows;
}

function lay(
  model: FormModel,
  answers: Record<string, Value>,
  given?: Readonly<Record<string, readonly number[]>>,
) {
  const entries: Entry[] = [];
  const keys = questionKeys(model);
  /** Every id the form has, with the repeating groups it sits in, outermost first. */
  const ids = new Map<string, readonly string[]>();
  /** The same by key: a shared id is several keys. */
  const keyGroups = new Map<string, readonly string[]>();
  // Whatever rows there are: a rule may name a question of a group that has none.
  const register = (question: Question, groups: readonly string[]): void => {
    ids.set(question.id, groups);
    keyGroups.set(keys.get(question) ?? question.id, groups);
    const within = question.kind === 'repeating' ? [...groups, question.id] : groups;
    for (const child of question.questions) register(child, within);
  };
  const add = (
    question: Question,
    page: Page,
    section: Section,
    groups: readonly string[],
    rows: readonly number[],
    parent?: string,
  ): void => {
    const address = addressAt(keys.get(question) ?? question.id, rows);
    entries.push({
      question,
      address,
      groups,
      rows,
      ...(parent === undefined ? {} : { parent }),
      page,
      section,
    });
    if (question.kind === 'repeating') {
      // The screen says which rows there are (it may hold empty ones, and numbers need not run on);
      // without that, the rows are those that hold an answer, numbered from 0. A group inside a row
      // is told by its id and that row (`inner#0`), and by nothing else.
      const listed = given?.[addressAt(question.id, rows)];
      const own =
        listed ?? Array.from({ length: rowsOf(question, rows, answers, keys) }, (_, each) => each);
      for (const each of own)
        for (const child of question.questions)
          add(child, page, section, [...groups, question.id], [...rows, each], address);
    } else for (const child of question.questions) add(child, page, section, groups, rows, address);
  };
  for (const page of model.pages)
    for (const section of page.sections)
      for (const question of section.questions) {
        register(question, []);
        add(question, page, section, [], []);
      }
  return { entries, ids, keys, keyGroups };
}

/** The two fetched things, wherever the input gives them (beside the patient, or inside `fetched`). */
function stripped(input: FormInput): { ranges?: RangesGiven; lastVisit?: LastVisitGiven | null } {
  return {
    ...(input.ranges === undefined ? {} : { ranges: input.ranges }),
    ...(input.lastVisit === undefined ? {} : { lastVisit: input.lastVisit }),
  };
}

/** A concept's range, by the concept as the form writes it (case aside). */
export function rangeLookup(
  ranges: RangesGiven | undefined,
): (concept: string) => RangeGiven | undefined {
  const byConcept = new Map<string, RangeGiven>();
  if (Array.isArray(ranges))
    for (const each of ranges as readonly RangeGiven[])
      if (typeof each.concept === 'string') byConcept.set(each.concept.toLowerCase(), each);
  if (ranges !== undefined && !Array.isArray(ranges))
    for (const [concept, each] of Object.entries(ranges as Record<string, RangeGiven>))
      byConcept.set(concept.toLowerCase(), each);
  return (concept) => byConcept.get(concept.toLowerCase());
}

/** The shape of the server's ids. */
const PLACE_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const DROP_DOWNS = ['select', 'select-concept-answers', 'ui-select-extended'];

/** A list of numbers takes one of its choices; any other number question takes any number. */
function isAChoice(question: Question, value: number): boolean {
  const { numberChoices } = question.settings;
  return numberChoices === undefined || numberChoices.some((each) => each.value === value);
}

/**
 * What is shown beside a question: the alert of a number (its value against the range the backend
 * gave) and the last value (the earlier encounter's, never in a group): a number for a question
 * that takes a number, and for one that takes one of a list the concept chosen then, if the form
 * still offers it (S6-Uf). Neither is an answer: nothing here is saved (RR-10, R13-4).
 */
function alertAndLast(
  question: Question,
  result: { shown: boolean; value: Value },
  rangeFor: (concept: string) => RangeGiven | undefined,
  lastVisit: LastVisitGiven | null,
): { alert?: RangeAlert; lastValue?: LastValue } {
  const concept = question.concept;
  if (!result.shown || concept === undefined || concept === '' || question.save !== 'obs')
    return {};
  const range = typeof result.value === 'number' ? rangeFor(concept) : undefined;
  const alert = typeof result.value === 'number' ? rangeAlert(result.value, range) : null;
  const offered = (value: number | string | null): value is string =>
    typeof value === 'string' &&
    question.answers.some((each) => each.concept.toLowerCase() === value.toLowerCase());
  const fits = (value: number | string | null): value is number | string =>
    question.valueType === 'number'
      ? typeof value === 'number' && isAChoice(question, value)
      : question.valueType === 'coded' && DROP_DOWNS.includes(question.kind) && offered(value);
  // A tick-box list was ticked with every value held for its concept, those it still offers.
  if (question.valueType === 'codedList') {
    const ticked = (lastVisit?.observations ?? []).flatMap((each) =>
      each.group === null && each.concept.toLowerCase() === concept.toLowerCase()
        ? question.answers
            .filter((one) => String(each.value).toLowerCase() === one.concept.toLowerCase())
            .map((one) => one.concept)
        : [],
    );
    const day = lastVisit ? encounterDay(lastVisit.instant) : undefined;
    return ticked.length > 0 && day !== undefined
      ? { lastValue: { value: ticked, date: day, ...kindOfVisit(lastVisit) } }
      : {};
  }
  const before = lastVisit?.observations.find(
    (each) =>
      each.group === null &&
      each.concept.toLowerCase() === concept.toLowerCase() &&
      fits(each.value),
  )?.value;
  // A concept is given back as the form writes it, so that it is one of the question's answers.
  const value =
    typeof before === 'string'
      ? question.answers.find((each) => each.concept.toLowerCase() === before.toLowerCase())
          ?.concept
      : before;
  const day = lastVisit ? encounterDay(lastVisit.instant) : undefined;
  return {
    ...(alert ? { alert } : {}),
    ...(value !== undefined && value !== null && day !== undefined
      ? { lastValue: { value, date: day, ...kindOfVisit(lastVisit) } }
      : {}),
  };
}

/** The last value's kind of visit, where the server named one (S9-Ea, Eb). */
const kindOfVisit = (visit: { from?: string | undefined } | null): { from?: string } =>
  visit?.from ? { from: visit.from } : {};

/** The button's value from the form's own rule: a number, or a text that fits (S7-Ra, Rg, Ri). */
function ruleOffers(
  question: Question,
  offered: boolean,
  earlier: Value,
  visited: { date: string; from?: string | undefined } | null,
): LastValue | undefined {
  if (!offered || !visited || question.save !== 'obs') return undefined;
  const fits =
    question.valueType === 'number'
      ? typeof earlier === 'number'
      : question.valueType !== 'codedList' && typeof earlier === 'string' && earlier !== '';
  if (!fits) return undefined;
  const value =
    question.kind === 'time'
      ? clockOf(String(earlier))
      : question.kind === 'datetime'
        ? momentOf(String(earlier))
        : (earlier as number | string);
  return { value, date: visited.date, ...kindOfVisit(visited) };
}

const asksMyValue = (tree: RuleNode): boolean => JSON.stringify(tree).includes('"part":"myValue"');

/** Works the whole form out. The same inputs give the same state. */
export function workOut(model: FormModel, input: FormInput): FormState {
  const { entries, ids, keys, keyGroups } = lay(model, input.answers, input.rows);
  const byAddress = new Map(entries.map((entry) => [entry.address, entry]));
  const months =
    input.patient.birthDate === null
      ? null
      : completedMonths(input.patient.birthDate, input.encounterDate);
  const born = input.patient.birthDate !== null && months !== null && months >= 0;
  const patient = {
    age: born ? Math.floor(months / 12) : null,
    sex: input.patient.sex,
    birthDate: input.patient.birthDate,
    visitTypeUuid: input.visitTypeUuid ?? input.fetched?.visitTypeUuid ?? null,
    ageMonths: born ? months : null,
    ageDays:
      born && input.patient.birthDate
        ? daysBetween(input.patient.birthDate, input.encounterDate)
        : null,
  };
  const corrections: readonly Correction[] =
    input.corrections ?? (model.name === TRIAGE_FORM_NAME ? TRIAGE_CORRECTIONS : []);
  const correctionFor = (id: string, question: string): Correction | undefined =>
    corrections.find((each) => each.id === id && each.question === question);
  const worked = new Map<string, Worked>();
  const underWay = new Set<string>();
  const given = { ...(input.fetched ?? {}), ...stripped(input) };
  const rangeFor = rangeLookup(given.ranges);
  // What the server holds under its own id is read under the form's (S9-Pc).
  const conceptIds = input.conceptIds ?? input.fetched?.conceptIds;
  const asHeld = <T extends { observations: readonly unknown[] }>(held: T | null): T | null =>
    held === null || conceptIds === undefined
      ? held
      : {
          ...held,
          observations: observationsAsWritten(held.observations as HeldObservation[], conceptIds),
        };
  const lastVisit = asHeld(given.lastVisit ?? null);
  const saved = asHeld(input.saved ?? input.fetched?.saved ?? null);
  const visited = lastVisit
    ? {
        date: encounterDay(lastVisit.instant),
        ...kindOfVisit(lastVisit),
        observations: lastVisit.observations,
      }
    : null;

  /** The question of a key, at every row that lies under `above`, outer rows first. */
  const entriesOf = (key: string, above: readonly number[] = []): Entry[] =>
    entries.filter(
      (entry) =>
        (keys.get(entry.question) ?? entry.question.id) === key &&
        startsWithRows(entry.rows, above),
    );
  /**
   * What a rule at `from` sees for the name. It is read from the rows the two share: the one
   * question where those are all the rows it is in, else the list over its rows under them.
   * `key` is the question the name means where several share it; `rows` is one place of it.
   */
  const seen = (
    name: string,
    from: Entry,
    key = name,
    rows?: readonly number[],
  ): Value | Value[] | undefined => {
    const groups = keyGroups.get(key) ?? ids.get(name);
    if (groups === undefined) return undefined;
    if (groups.length === 0) return valueAt(key);
    const shared = sharedDepth(groups, from.groups);
    if (shared === groups.length) return valueAt(addressAt(key, from.rows.slice(0, shared)));
    if (rows !== undefined) return valueAt(addressAt(key, rows));
    return entriesOf(key, from.rows.slice(0, shared))
      .filter((entry) => entry.groups.length === groups.length)
      .map((entry) => valueAt(entry.address));
  };
  /**
   * What a short hide or check at `from` sees for the name: the one question it means; or, where
   * that cannot be told, each it could mean, and each row of one seen from outside its group.
   */
  const readingsOf = (
    name: string,
    meant: readonly string[] | undefined,
    from: Entry,
  ): (Value | Value[] | undefined)[] => {
    const [only] = meant ?? [];
    if (meant === undefined || meant.length === 1) return [seen(name, from, only)];
    const all = meant.flatMap((key) => {
      const groups = keyGroups.get(key) ?? [];
      const shared = sharedDepth(groups, from.groups);
      if (shared === groups.length) return [seen(name, from, key)];
      return entriesOf(key, from.rows.slice(0, shared)).map((each) => valueAt(each.address));
    });
    return all.length > 0 ? all : [null];
  };
  /** What the server holds a question's concept as, where the caller said. */
  const heldAs = (question: Question): string =>
    (question.concept === undefined
      ? undefined
      : input.fetched?.conceptDatatypes?.[question.concept]
    )?.toLowerCase() ?? '';
  /** A number box on a concept that holds a text: what was typed is held as typed (S10-Ib). */
  const keptAsText = (question: Question): boolean =>
    question.valueType === 'number' && question.save === 'obs' && heldAs(question) === 'text';
  /** What rules and limits read: the number that digits held as text stand for. */
  const read = (question: Question, value: Value): Value =>
    keptAsText(question) && typeof value === 'string'
      ? NUMBER_WRITTEN.test(value)
        ? Number(value)
        : null
      : value;
  const valueAt = (address: string): Value => {
    const entry = byAddress.get(address);
    // A question met again while it is being worked out is a loop; the checker holds such a
    // form at load, so here it is simply empty.
    if (!entry || underWay.has(address)) return null;
    return read(entry.question, work(entry).value);
  };
  /** One way of reading a rule: for each shared name, the key it means and, from outside its group, the row. */
  type Way = Record<string, { key: string; rows?: readonly number[] }>;
  const scopeFor = (
    rule: Rule,
    entry: Entry,
    myValue?: Value,
    way: Way = {},
    tree = rule.tree,
  ): Scope => {
    const values: Record<string, Value | Value[]> = {};
    for (const name of tree ? namesIn(tree) : []) {
      const meant = way[name];
      const held = name.startsWith('date_')
        ? dateAnswer(name.slice(5), entry)
        : seen(name, entry, meant?.key, meant?.rows);
      if (held !== undefined) values[name] = held;
    }
    return {
      ...(myValue === undefined ? {} : { myValue }),
      values,
      patient,
      encounterDate: input.encounterDate,
      lastVisit: visited,
    };
  };
  /**
   * Every way a rule is read at `from`. One, unless it names a shared id that cannot be told by
   * place: then one for each question it could mean, and, for a question inside a repeating group
   * seen from outside it, one for each row (no row: that question gives no reading).
   */
  const waysOf = (rule: Rule, from: Entry): { way: Way; tree: RuleNode }[] => {
    const tree = rule.tree as RuleNode;
    const shared = rule.shared ?? [];
    if (shared.length === 0) return [{ way: {}, tree }];
    const untold = new Set(
      shared.filter((one) => one.by === 'cannotBeTold').map((one) => one.name),
    );
    const readings = rule.readings ?? [
      { means: Object.fromEntries(shared.map((one) => [one.name, one.keys[0] ?? one.name])), tree },
    ];
    const ways: { way: Way; tree: RuleNode }[] = [];
    for (const reading of readings) {
      let grown: Way[] = [{}];
      for (const [name, key] of Object.entries(reading.means)) {
        const groups = keyGroups.get(key) ?? [];
        const shared = sharedDepth(groups, from.groups);
        const rowByRow = untold.has(name) && shared < groups.length;
        const places = rowByRow
          ? entriesOf(key, from.rows.slice(0, shared)).map((each) => each.rows)
          : [undefined];
        grown = grown.flatMap((way) =>
          places.map((rows) => ({
            ...way,
            [name]: { key, ...(rows === undefined ? {} : { rows }) },
          })),
        );
      }
      for (const way of grown) ways.push({ way, tree: reading.tree });
    }
    // With no row anywhere, the rule is read once, the names inside the group empty.
    const [firstReading] = readings;
    if (ways.length === 0 && firstReading)
      ways.push({
        way: Object.fromEntries(
          Object.entries(firstReading.means).map(([name, key]) => [name, { key, rows: [-1] }]),
        ),
        tree: firstReading.tree,
      });
    return ways;
  };
  /** The cause with its question by address: the same row's, where it is a sibling. */
  const causeAt = (why: Why | undefined, rule: Rule, from: Entry): CalculationCause => {
    if (why === undefined) return { kind: 'other' };
    if (why.kind !== 'empty') return why;
    const dated = why.name.startsWith('date_');
    const name = dated ? why.name.slice(5) : why.name;
    const key = rule.shared?.find((one) => one.name === name)?.keys[0] ?? name;
    const groups = keyGroups.get(key) ?? ids.get(name) ?? [];
    const shared = sharedDepth(groups, from.groups);
    const address = shared === groups.length ? addressAt(key, from.rows.slice(0, shared)) : key;
    return { kind: 'empty', question: dated ? `date_${address}` : address };
  };
  const counts = new Map<Rule, Map<string, RuleCount>>();
  /**
   * Works one rule out for one question, every way it can be read, and counts it. A yes-or-no rule
   * read several ways is yes only where every reading is yes: a thing is hidden, disabled or
   * refused only if every reading would have it so.
   */
  const run = (
    rule: Rule,
    entry: Entry,
    options: { myValue?: Value; extra?: Partial<Scope>; at?: string } = {},
  ): { outcome: Outcome; met: string[]; cause?: Why } => {
    const ways = waysOf(rule, entry);
    const address = options.at ?? entry.address;
    const forRule = counts.get(rule) ?? new Map<string, RuleCount>();
    counts.set(rule, forRule);
    const count = forRule.get(address) ?? {
      where: rule.where,
      site: rule.site,
      text: rule.text,
      address,
      times: 0,
      readings: ways.length,
    };
    forRule.set(address, count);
    const runs = ways.map(({ way, tree }) => {
      count.times += 1;
      return evaluateRuleNoting(tree, {
        ...scopeFor(rule, entry, options.myValue, way, tree),
        ...(options.extra ?? {}),
      });
    });
    const [only] = runs;
    if (only === undefined)
      return { outcome: { kind: 'cannotBeSaid', because: 'the rule has no reading' }, met: [] };
    if (runs.length === 1) return only;
    const yes = (each: { outcome: Outcome }): boolean =>
      each.outcome.kind === 'value' && each.outcome.value === true;
    const met = [...new Set(runs.flatMap((each) => each.met))].sort();
    const notYes = runs.find((each) => !yes(each));
    const { outcome, cause } = notYes ?? only;
    return { outcome, met, ...(cause ? { cause } : {}) };
  };
  /** An answer's own date, as typed; undefined where no question of that id is in the form. */
  const dateAnswer = (id: string, from: Entry): Value | undefined => {
    const groups = ids.get(id);
    if (groups === undefined) return undefined;
    const shared = sharedDepth(groups, from.groups);
    const address = addressAt(
      `date_${id}`,
      shared === groups.length ? from.rows.slice(0, shared) : [],
    );
    return tidy(input.answers[address]);
    // A rule names a question by its id; an id that several share is never named by one (S7-Ic).
  };
  const inList = (held: Value | Value[] | undefined, wanted: readonly string[]): boolean => {
    const lower = wanted.map((each) => each.toLowerCase());
    const items = (Array.isArray(held) ? held.flat() : [held]).filter(
      (each): each is string => typeof each === 'string',
    );
    return items.some((each) => lower.includes(each.toLowerCase()));
  };
  // A section's or a page's own hide rule (R11, R12), worked out once. It is asked from outside
  // any row, so a name inside a repeating group is the list over its rows. While it is being
  // worked out, a question that asks for it again is taken as not hidden by it: no loop.
  const partsDone = new Map<Page | Section, string | null>();
  const partsUnderWay = new Set<Page | Section>();
  const hiddenByPart = (part: Page | Section, entry: Entry): string | null => {
    const done = partsDone.get(part);
    if (done !== undefined) return done;
    if (partsUnderWay.has(part)) return null;
    partsUnderWay.add(part);
    let by: string | null = null;
    for (const rule of part.rules) {
      if (!rule.acts || !rule.tree || by !== null) continue;
      const from: Entry = { ...entry, groups: [], rows: [] };
      const ran = run(rule, from, {
        at: `${'sections' in part ? 'page' : 'section'}:${part.label}`,
      });
      if (ran.outcome.kind === 'value' && ran.outcome.value === true) by = rule.text;
    }
    partsUnderWay.delete(part);
    partsDone.set(part, by);
    return by;
  };
  const work = (entry: Entry): Worked => {
    const done = worked.get(entry.address);
    if (done) return done;
    underWay.add(entry.address);
    const result: Worked = { shown: true, value: null, outcomes: new Map() };
    const byPage = hiddenByPart(entry.page, entry);
    const bySection = byPage === null ? hiddenByPart(entry.section, entry) : null;
    if (byPage !== null) {
      result.shown = false;
      result.hiddenBy = byPage;
      result.hiddenIn = 'page';
    } else if (bySection !== null) {
      result.shown = false;
      result.hiddenBy = bySection;
      result.hiddenIn = 'section';
    }
    const acting = entry.question.rules.filter((rule) => rule.acts && rule.tree);
    const short = entry.question.shortHide;
    // A short hide that names a question the form does not have never acts. Where its name cannot
    // be told, the question is shown if any question it could mean shows it.
    if (short && result.shown && ids.has(short.field)) {
      const shows = (held: Value | Value[] | undefined): boolean => {
        const items = (Array.isArray(held) ? held.flat() : [held]).filter(
          (each): each is string => typeof each === 'string' && each !== '',
        );
        return items.length > 0 && items.every((each) => inList(each, short.values));
      };
      if (!readingsOf(short.field, short.keys, entry).some(shows)) {
        result.shown = false;
        result.hiddenBy = `hide: ${short.field}`;
      }
    }
    for (const rule of acting.filter((each) => each.site === 'R1')) {
      const ran = run(rule, entry);
      result.outcomes.set(rule, ran);
      if (ran.outcome.kind === 'value' && ran.outcome.value === true && result.shown) {
        result.shown = false;
        result.hiddenBy = rule.text;
      }
    }
    result.disabled = entry.question.settings.disabled === true;
    for (const rule of acting.filter((each) => each.site === 'R2')) {
      const ran = run(rule, entry);
      result.outcomes.set(rule, ran);
      if (ran.outcome.kind === 'value' && ran.outcome.value === true) {
        result.disabled = true;
        if (!entry.question.settings.keepWhenDisabled) result.emptied = true;
      }
    }
    const calculation = acting.find((rule) => rule.site === 'R6');
    if (calculation) {
      const written = calculation.tree as NonNullable<Rule['tree']>;
      const scope = scopeFor(calculation, entry);
      const c1 = correctionFor('C1', entry.question.id);
      const ran = c1
        ? evaluateRuleNoting(shiftBandThresholds(written), scope)
        : run(calculation, entry);
      result.outcomes.set(calculation, ran);
      if (c1) {
        const before = evaluateRuleNoting(written, scope).outcome;
        const after = ran.outcome;
        if (
          before.kind !== after.kind ||
          (before.kind === 'value' && after.kind === 'value' && before.value !== after.value)
        )
          result.corrected = c1.what;
      }
      const { outcome } = ran;
      if (
        outcome.kind === 'value' &&
        outcome.value !== null &&
        typeof outcome.value !== 'boolean'
      ) {
        result.calculation = { outcome: 'value' };
        result.value = outcome.value;
      } else {
        const because =
          outcome.kind === 'value' && typeof outcome.value === 'boolean'
            ? 'the rule gives a yes or no, not a value'
            : (outcome.because ?? 'the rule gives no value for these answers');
        const cause = causeAt(
          outcome.kind === 'value' && typeof outcome.value === 'boolean' ? undefined : ran.cause,
          calculation,
          entry,
        );
        result.calculation = { outcome: 'notCalculated', because, cause };
        // The nurse's answer is hers while the calculation gives nothing (Q14).
        if (nurseMayAnswer(entry.question)) result.value = tidy(input.answers[entry.address]);
      }
    } else if (
      entry.question.kind !== 'group' &&
      (entry.question.kind !== 'repeating' || entry.question.valueType === 'codedList')
    ) {
      const typed = input.answers[entry.address];
      // A new form's question starts with its default until something is entered or cleared; a
      // saved encounter being edited is never given one (F044).
      // A locked date holds the day it was filled with (S10-Ea); any other locked question, none.
      result.value = entry.question.settings.readOnly
        ? entry.question.save === 'encounterDatetime'
          ? tidy(typed)
          : null
        : tidy(typed === undefined && !saved ? entry.question.settings.byDefault : typed);
      if (keptAsText(entry.question) && typeof result.value === 'number')
        result.value = String(result.value);
    }
    // A question inside a group that the form's rule hides is hidden with it (S10-Ra). A group whose
    // own rule asks for one of its questions is taken as not hidden while it is worked out, and
    // what was found meanwhile is not kept: no loop.
    const group = entry.parent === undefined ? undefined : byAddress.get(entry.parent);
    const groupUnderWay = group !== undefined && underWay.has(group.address);
    if (result.shown && group && !groupUnderWay) {
      const around = work(group);
      if (!around.shown) {
        result.shown = false;
        if (around.hiddenBy !== undefined) result.hiddenBy = around.hiddenBy;
      }
    }
    // A hidden question's answer is empty in the state and to every rule (E2).
    if (!result.shown || result.emptied) result.value = null;
    underWay.delete(entry.address);
    if (!groupUnderWay) worked.set(entry.address, result);
    return result;
  };

  const serverList = (question: Question): Pick<QuestionState, 'answersFrom' | 'noAnswers'> => {
    if (question.kind !== 'select-concept-answers' || question.answers.length > 0) return {};
    const concept = question.concept;
    if (concept === undefined || concept === '') return {};
    const list = input.fetched?.conceptAnswers?.[concept];
    return {
      answersFrom: 'server',
      ...(Array.isArray(list) && list.length === 0 ? { noAnswers: true as const } : {}),
    };
  };
  const questions: QuestionState[] = [];
  const rules: RuleOutcome[] = [];
  const differences: Difference[] = [];
  const told = new Set<string>();
  const dateRuns = new Map<string, { outcome: Outcome; met: string[] }>();
  const differ = (id: string, where: Place, what: string): void => {
    const key = `${id} ${where.question ?? ''} ${where.key ?? ''}`;
    if (told.has(key)) return;
    told.add(key);
    differences.push({ id, where, what });
  };

  /** An answer's own date (R7, R8), at `date_<id>`: hidden with no answer; never in the future or before birth. */
  const dateState = (entry: Entry, questionShown: boolean): void => {
    const { question, rows: at } = entry;
    const address = `date_${entry.address}`;
    let shown = questionShown && valueAt(entry.address) !== null;
    let hiddenBy: string | undefined;
    const yesFor = (rule: Rule, myValue: Value) => {
      const out = run(rule, entry, { myValue, at: address });
      dateRuns.set(`${address} ${rule.where.key ?? ''} ${rule.text}`, out);
      return out.outcome.kind === 'value' && out.outcome.value === true;
    };
    const typed = tidy(input.answers[address]);
    for (const rule of question.rules)
      if (rule.acts && rule.tree && rule.site === 'R7' && yesFor(rule, typed) && shown) {
        shown = false;
        hiddenBy = rule.text;
      }
    const value = shown ? typed : null;
    const label = `${question.label || question.id}: date`;
    const refused: Refusal[] = [];
    for (const rule of question.rules)
      if (rule.acts && rule.tree && rule.site === 'R8' && yesFor(rule, value) && shown)
        refused.push({ kind: 'check', message: rule.message ?? 'This date is refused' });
    if (typeof value === 'string') {
      const day = value.slice(0, 10);
      if (day > iso(input.encounterDate))
        refused.push({ kind: 'check', message: `${label} is after the encounter's date` });
      if (input.patient.birthDate && day < iso(input.patient.birthDate))
        refused.push({ kind: 'check', message: `${label} is before the patient was born` });
    }
    questions.push({
      address,
      id: `date_${question.id}`,
      ...rowFields(at),
      shown,
      ...(hiddenBy === undefined ? {} : { hiddenBy }),
      enterable: true,
      value,
      refused,
    });
  };

  for (const entry of entries) {
    const { question, address } = entry;
    const { row } = rowFields(entry.rows);
    const result = work(entry);
    const calculated = question.rules.some((rule) => rule.acts && rule.site === 'R6');
    const given = result.calculation?.outcome === 'value';
    const hers = calculated && nurseMayAnswer(question);
    const elsewhere = question.settings.notKeptHere === true;
    const enterable =
      (!calculated || (hers && !given)) &&
      !elsewhere &&
      question.kind !== 'workspace-launcher' &&
      !question.settings.readOnly &&
      !result.disabled;
    const label = question.label || question.id;
    const refused: Refusal[] = [];
    const checks = new Map<Rule, { outcome: Outcome; met: string[] }>();
    if (result.shown) {
      // Where she may answer, the calculated value wins over an answer still in the input, with no
      // refusal (21a, A8); elsewhere an answer offered to a question that takes none is refused.
      const offered = tidy(input.answers[address]);
      const lockedDay =
        question.save === 'encounterDatetime' &&
        typeof offered === 'string' &&
        offered.slice(0, 10) === iso(input.encounterDate);
      if (!enterable && !hers && !result.disabled && offered !== null && !lockedDay)
        refused.push({
          kind: 'notEnterable',
          message: `${label} cannot be typed into; the answer offered is not taken`,
        });
      const { required, allowFutureDates } = question.settings;
      // The limits are the tighter of the form's and the dictionary's, and the dictionary's whole-number
      // rule applies; correction C3 sets the dictionary's side aside for the one question it names.
      const dictionary = correctionFor('C3', question.id) ? undefined : question.dictionary;
      const lows = [question.settings.min, dictionary?.low].filter((n) => n !== undefined);
      const highs = [question.settings.max, dictionary?.high].filter((n) => n !== undefined);
      const min = lows.length > 0 ? Math.max(...lows) : undefined;
      const max = highs.length > 0 ? Math.min(...highs) : undefined;
      const waited = question.rules.find((rule) => rule.acts && rule.site === 'R3' && rule.tree);
      let waits = false;
      if (waited) {
        // A shared name that cannot be told: required only if every question it could mean says so.
        waits = (waited.shared?.[0]?.keys ?? [waited.text]).every((key) =>
          inList(seen(waited.text, entry, key), waited.answers ?? []),
        );
        checks.set(waited, { outcome: { kind: 'value', value: waits }, met: [] });
      }
      // A required group that repeats is met by one row with an answer (21a, A1), in each row the
      // group itself is in.
      const rowGiven =
        question.kind === 'repeating' &&
        question.valueType !== 'codedList' &&
        entries.some(
          (other) =>
            other.groups[entry.groups.length] === question.id &&
            startsWithRows(other.rows, entry.rows) &&
            work(other).value !== null,
        );
      // A question that takes no answer because its list is elsewhere is never required (A8).
      if (
        (required || waits) &&
        result.value === null &&
        !rowGiven &&
        !result.disabled &&
        !elsewhere
      )
        refused.push({ kind: 'required', message: `${label} is required` });
      const only = question.answeredOnlyIf;
      if (
        only &&
        result.value !== null &&
        readingsOf(only.question, only.keys, entry).every((held) => !inList(held, only.answers))
      )
        refused.push({
          kind: 'check',
          message: only.message ?? `${label} is answered, and the form does not expect it here`,
        });
      if (
        question.kind === 'time' &&
        result.value !== null &&
        !(typeof result.value === 'string' && TIME_OF_DAY.test(result.value))
      )
        refused.push({ kind: 'time', message: NOT_A_TIME });
      // A date with a time is answered with both, or not at all. A rule's own result is a day, and
      // is not asked for a time.
      if (
        question.kind === 'datetime' &&
        question.save === 'obs' &&
        result.value !== null &&
        result.calculation === undefined &&
        !isMoment(result.value)
      )
        refused.push({ kind: 'time', message: NOT_A_MOMENT });
      // A text box whose concept holds a number takes a number written out, and no words (S10-Gc).
      if (
        question.valueType === 'text' &&
        question.kind !== 'time' &&
        question.save === 'obs' &&
        heldAs(question) === 'numeric' &&
        enterable &&
        typeof result.value === 'string' &&
        !NUMBER_WRITTEN.test(result.value)
      )
        refused.push({
          kind: 'digits',
          message: 'This answer is kept as a number. Enter digits only, for example 30.',
        });
      const number = read(question, result.value);
      const places = question.settings.decimalPlaces;
      if (places !== undefined && typeof number === 'number' && enterable) {
        const written = /\.(\d+)$/.exec(String(result.value))?.[1]?.length ?? 0;
        if (written > places)
          refused.push({
            kind: 'check',
            message: `Value must have at most ${String(places)} decimal place${places === 1 ? '' : 's'}`,
          });
      }
      const numberCheck = question.settings.numberCheck;
      if (
        numberCheck !== undefined &&
        typeof result.value === 'string' &&
        !NUMBER_WRITTEN.test(result.value)
      )
        refused.push({ kind: 'check', message: numberCheck || `${label} must be a number` });
      if (typeof number === 'number') {
        if (min !== undefined && number < min)
          refused.push({ kind: 'limits', message: `${label} must be at least ${String(min)}` });
        if (max !== undefined && number > max)
          refused.push({ kind: 'limits', message: `${label} must be at most ${String(max)}` });
        if (dictionary?.wholeNumber === true && !Number.isInteger(number))
          refused.push({ kind: 'wholeNumber', message: `${label} must be a whole number` });
      }
      if (
        question.valueType === 'date' &&
        allowFutureDates === false &&
        typeof result.value === 'string' &&
        result.value.slice(0, 10) > iso(input.encounterDate)
      )
        refused.push({
          kind: 'futureDate',
          message: `${label} is after the encounter's date`,
        });
      if (
        question.save === 'encounterDatetime' &&
        typeof result.value === 'string' &&
        input.visitStart != null &&
        isBeforeVisit(result.value, input.visitStart)
      )
        refused.push({ kind: 'beforeVisit', message: beforeVisitWords(input.visitStart) });
    }
    for (const rule of question.rules.filter((each) => each.acts && each.site === 'R4')) {
      if (!rule.tree) continue;
      const ran = run(rule, entry, { myValue: read(question, result.value) });
      checks.set(rule, ran);
      if (result.shown && ran.outcome.kind === 'value' && ran.outcome.value === true)
        refused.push({ kind: 'check', message: rule.message ?? 'This answer is refused' });
    }
    // Tick-boxes: each answer follows its own rule (R9). An answer whose rule is yes cannot be
    // chosen; one that is ticked all the same (a saved encounter) is refused, never unticked here.
    const greyed: string[] = [];
    // On a drop-down only a rule that does not ask `myValue` acts (Q6).
    const dropDown = DROP_DOWNS.includes(question.kind);
    if (result.shown && (question.valueType === 'codedList' || dropDown))
      for (const answer of question.answers)
        for (const rule of answer.rules) {
          if (!rule.acts || rule.site !== 'R9' || !rule.tree || greyed.includes(answer.concept))
            continue;
          if (dropDown && asksMyValue(rule.tree)) continue;
          const ran = run(rule, entry, { myValue: result.value });
          if (ran.outcome.kind === 'value' && ran.outcome.value === true)
            greyed.push(answer.concept);
        }
    const chosen = Array.isArray(result.value)
      ? result.value
      : typeof result.value === 'string'
        ? [result.value]
        : [];
    const both = question.answers.filter(
      (answer) => greyed.includes(answer.concept) && chosen.includes(answer.concept),
    );
    if (both.length > 0)
      refused.push({
        kind: 'excluded',
        message: `${label}: ${both
          .map((answer) => `"${answer.label || answer.concept}"`)
          .join(
            ' and ',
          )} ${dropDown ? 'cannot be chosen for this patient' : 'cannot be ticked with the other answers given'}`,
      });

    const alerting = question.rules.find((rule) => rule.acts && rule.site === 'R5' && rule.tree);
    let ruleAlert: string | undefined;
    if (alerting?.tree) {
      const ran = run(alerting, entry, { myValue: read(question, result.value) });
      checks.set(alerting, ran);
      if (result.shown && ran.outcome.kind === 'value' && ran.outcome.value === true)
        ruleAlert = alerting.message ?? 'Check this answer';
    }

    // The last visit (R13): what the question's rule gives, and whether a new encounter is filled with it.
    const own = question.rules.filter(
      (rule) =>
        rule.acts &&
        rule.site === 'R13' &&
        rule.tree &&
        !rule.where.key?.includes('shownDateOptions'),
    );
    const isCondition = (rule: Rule): boolean =>
      rule.where.key?.endsWith('historicalPrepopulateCondition') === true;
    const asKind = (given: Value): Value =>
      question.valueType === 'codedList' && typeof given === 'string'
        ? [given]
        : question.valueType !== 'codedList' && Array.isArray(given)
          ? (given[0] ?? null)
          : given;
    const expression = own.find((rule) => !isCondition(rule));
    let earlier: Value = null;
    if (expression?.tree) {
      const ran = run(expression, entry);
      if (ran.outcome.kind === 'value' && typeof ran.outcome.value !== 'boolean') {
        earlier = asKind(ran.outcome.value);
        ran.outcome.value = earlier;
      }
      checks.set(expression, ran);
    } else {
      const found = visited?.observations.find(
        (each) =>
          each.group === null && each.concept.toLowerCase() === question.concept?.toLowerCase(),
      );
      earlier = asKind(found?.value ?? null);
    }
    const condition = own.find(isCondition);
    let wanted = question.settings.prefill === true;
    if (condition?.tree) {
      const ran = run(condition, entry, { extra: { histValue: earlier } });
      checks.set(condition, ran);
      wanted = ran.outcome.kind === 'value' && ran.outcome.value === true;
    }
    // Only one of the question's own answers is offered, where it has answers (S7-Ri).
    const isOwnAnswer = (value: Value): boolean =>
      (question.valueType === 'number' &&
        typeof value === 'number' &&
        isAChoice(question, value)) ||
      (question.answers.length === 0 && question.settings.numberChoices === undefined) ||
      (question.valueType !== 'coded' &&
        question.valueType !== 'codedList' &&
        question.settings.numberChoices === undefined) ||
      [value]
        .flat()
        .every(
          (one) =>
            typeof one === 'string' &&
            question.answers.some((each) => each.concept.toLowerCase() === one.toLowerCase()),
        );
    const fill =
      wanted && !saved && result.shown && enterable && visited && tidy(earlier) !== null
        ? isOwnAnswer(earlier)
          ? { value: earlier, date: visited.date, ...kindOfVisit(visited) }
          : undefined
        : undefined;

    // An answer already held is judged by the range held with it (Q1).
    const held = saved?.observations.find(
      (each) =>
        each.path === pathOf(keys.get(question) ?? question.id, entry.rows) &&
        each.concept.toLowerCase() === question.concept?.toLowerCase(),
    );

    const beside = alertAndLast(
      question,
      { shown: result.shown, value: read(question, result.value) },
      held?.range ? () => held.range : rangeFor,
      lastVisit,
    );
    // Where the form has its own last-visit rule, what it gives is what is offered (21a, A7).
    if (expression) {
      delete beside.lastValue;
      const offered = ruleOffers(question, result.shown && isOwnAnswer(earlier), earlier, visited);
      if (offered) beside.lastValue = offered;
    }

    questions.push({
      address,
      id: question.id,
      ...rowFields(entry.rows),
      shown: result.shown,
      ...(result.hiddenBy === undefined ? {} : { hiddenBy: result.hiddenBy }),
      ...(result.hiddenIn === undefined ? {} : { hiddenIn: result.hiddenIn }),
      ...(greyed.length === 0 ? {} : { greyed }),
      enterable,
      value: result.value,
      ...(result.calculation ? { calculation: result.calculation } : {}),
      refused,
      ...beside,
      ...(question.settings.noteLookup !== undefined &&
      row === undefined &&
      input.notes?.[question.id] !== undefined
        ? { note: input.notes[question.id] as NoteGiven | 'failed' }
        : {}),
      ...serverList(question),
      // Text held for a place question that is no place's id is kept and said (S7-Fh).
      ...(question.kind === 'encounter-location' &&
      question.save === 'obs' &&
      typeof result.value === 'string' &&
      !PLACE_ID.test(result.value)
        ? { notAPlace: true as const }
        : {}),
      ...(question.save === 'notSaved' && calculated && result.shown
        ? { shownNotSaved: true as const }
        : {}),
      ...(ruleAlert === undefined ? {} : { ruleAlert }),
      ...(fill === undefined ? {} : { fill }),
      ...(result.emptied ? { emptied: true as const } : {}),
      ...(result.shown &&
      (question.rules.some(
        (rule) => rule.acts && rule.shared?.some((one) => one.by === 'cannotBeTold'),
      ) ||
        (question.shortHide?.keys?.length ?? 0) > 1 ||
        (question.answeredOnlyIf?.keys?.length ?? 0) > 1)
        ? { eitherWay: true as const }
        : {}),
    });

    if (question.hasDatePart) dateState(entry, result.shown);

    for (const rule of question.rules.filter((each) => each.acts)) {
      const at = { where: rule.where, ...(row === undefined ? {} : { row }), site: rule.site };
      const ran =
        result.outcomes.get(rule) ??
        checks.get(rule) ??
        dateRuns.get(
          `${addressAt(`date_${question.id}`, entry.rows)} ${rule.where.key ?? ''} ${rule.text}`,
        );
      if (!ran) {
        const because = rule.tree
          ? `rules at ${rule.site} are not built in the slice`
          : 'the rule was not read (the form report says why)';
        rules.push({ ...at, outcome: 'cannotBeSaid', because });
        continue;
      }
      const { outcome, met } = ran;
      if (outcome.kind === 'cannotBeSaid')
        rules.push({ ...at, outcome: 'cannotBeSaid', because: outcome.because });
      else if (
        rule.site === 'R6' ||
        (rule.site === 'R13' && !rule.where.key?.endsWith('Condition'))
      )
        rules.push({
          ...at,
          outcome: 'value',
          value: typeof outcome.value === 'boolean' ? null : outcome.value,
          ...(outcome.because === undefined ? {} : { because: outcome.because }),
        });
      else rules.push({ ...at, outcome: outcome.value === true ? 'yes' : 'no' });
      if (met.includes('O2'))
        differ(
          'O2',
          rule.where,
          "the height is outside WHO's weight-for-height table; today's engine gives -4 and " +
            '"Severe acute malnutrition", and O4 says Not calculated',
        );
      if (met.includes('O4'))
        differ(
          'O4',
          rule.where,
          "today's engine gives no height-for-age score without a weight; O4 works it out from " +
            'the height, the sex and the age alone',
        );
      if (met.includes('O1'))
        differ(
          'O1',
          rule.where,
          'a tick-box list holds the answer this rule compares it with, and O4 counts that; ' +
            "today's engine compares the whole list with the one answer, which is never equal, " +
            "so today's result here is different",
        );
    }
    if (result.corrected !== undefined) differ('C1', { question: question.id }, result.corrected);
    const c3 = correctionFor('C3', question.id);
    if (c3 && result.shown && result.value !== null)
      differ('C3', { question: question.id }, c3.what);
    if (calculated && !question.settings.readOnly)
      differ(
        'calculatedNotEnterable',
        { question: question.id },
        'calculated, so it cannot be typed into in O4; the form does not mark it read-only, ' +
          'and today it can be typed over',
      );
    if (question.settings.readOnly)
      differ(
        'readOnly',
        { question: question.id },
        "marked read-only, so it cannot be typed into in O4; AMPATH's engine today does not " +
          'read the mark',
      );
  }

  // Two questions that can both show and save to one concept (the girl's two mobility questions).
  const findings: StateFinding[] = [];
  const byConcept = new Map<string, string[]>();
  for (const each of questions) {
    const entry = byAddress.get(each.address);
    const concept = entry?.question.concept;
    if (!each.shown || concept === undefined || concept === '' || entry?.question.save !== 'obs')
      continue;
    const ids = byConcept.get(concept.toLowerCase()) ?? [];
    if (!ids.includes(each.id)) ids.push(each.id);
    byConcept.set(concept.toLowerCase(), ids);
  }
  for (const [concept, ids] of byConcept)
    if (ids.length > 1)
      findings.push({
        kind: 'oneConceptTwoQuestions',
        concept,
        questions: ids,
        what: `${ids.join(' and ')} are both shown and save to the one concept ${concept}`,
      });

  // A test chosen in one order question is not offered in another (S6-Om).
  const ordering = questions.filter(
    (each) => byAddress.get(each.address)?.question.save === 'testOrder',
  );
  for (const each of ordering) {
    const elsewhere = ordering
      .filter((other) => other !== each && Array.isArray(other.value))
      .flatMap((other) => other.value as string[]);
    if (elsewhere.length > 0) each.notOffered = [...new Set(elsewhere)];
  }

  const unasked = saved ? new Set<string>() : unaskedFields(model, questions);
  const filled: Filled[] = [];
  if (unasked.has('date')) filled.push({ what: 'date', from: 'today' });
  for (const what of ['place', 'provider'] as const) {
    const known = input.login?.[what];
    if (unasked.has(what) && known) filled.push({ what, from: 'login', name: known.name });
  }

  return {
    ...(input.login === undefined ? {} : { login: input.login }),
    ...(filled.length === 0 ? {} : { filled }),
    questions,
    rules,
    differences,
    findings,
    canSave: questions.every((each) => each.refused.length === 0),
    workedOut: [...counts.values()].flatMap((forRule) => [...forRule.values()]),
    ...(input.fetched?.conceptDatatypes
      ? { conceptDatatypes: input.fetched.conceptDatatypes }
      : {}),
    visit: patient.visitTypeUuid
      ? { kind: 'known', uuid: patient.visitTypeUuid }
      : { kind: 'none' },
  };
}
