// The plan: what the engine says it will save, worked out from a state before anything is sent
// (specs/o4-forms-s3-amendment.md, part 2; the design note, section 14).
// Pure: no network, and no clock ("now" is an argument, decision D5).
import { NUMBER_WRITTEN } from '../model/model.js';
import { isMoment } from '../model/time.js';
import type { FormModel, Question, Rule, RuleNode } from '../model/model.js';
import type { Value } from '../rules/evaluate.js';
import type { FormState, QuestionState } from '../state/work-out.js';
import { beforeVisitWords, isBeforeVisit } from '../state/visit.js';
import { dropHidden } from './drop-hidden.js';

/** Every observation O4's forms save carries this namespace, and a path that begins with it. */
export const FORM_FIELD_NAMESPACE = 'o4-forms';

/**
 * The path of a question's observation: `o4-forms-<question key>`, with `-<row>` for each row it is
 * in, outermost first. The server keeps `^` for itself, so a twin's number is written after another
 * mark.
 */
export function pathOf(question: string, row?: number | readonly number[]): string {
  const rows = row === undefined ? [] : [row].flat();
  return `${FORM_FIELD_NAMESPACE}-${placeOfKey(question)}${rows.map((each) => `-${String(each)}`).join('')}`;
}
/** The row fields of a plan and of a stop: the innermost row, and the ones above it. */
function rowFields(rows: readonly number[]): { row?: number; outerRows?: number[] } {
  const row = rows.at(-1);
  if (row === undefined) return {};
  return { row, ...(rows.length > 1 ? { outerRows: rows.slice(0, -1) } : {}) };
}
const addressAt = (key: string, rows: readonly number[]): string =>
  [key, ...rows.map(String)].join('#');
/** A question's key as its place writes it, without the namespace. */
export function placeOfKey(key: string): string {
  return key.replace(/\^(\d+)$/, `${TWIN_PLACE_MARK}$1`);
}

/**
 * What each question is called in an address and a path: its id, or `<id>@<the id of its group>`
 * where several questions have the one id (sprint 7, S7-Ib). A repeating group is one question
 * however many rows it has.
 */
export function questionKeys(model: FormModel): Map<Question, string> {
  const all: { question: Question; group?: Question }[] = [];
  const walk = (questions: Question[], group?: Question): void => {
    for (const question of questions) {
      all.push({ question, ...(group ? { group } : {}) });
      walk(question.questions, question);
    }
  };
  for (const page of model.pages) for (const section of page.sections) walk(section.questions);
  const times = new Map<string, number>();
  for (const { question } of all) times.set(question.id, (times.get(question.id) ?? 0) + 1);
  // Where that still leaves two with one key (side by side in a section, or in one group), the
  // second and later, in the form's order, end `^2`, `^3`; the first keeps the bare key.
  const met = new Map<string, number>();
  return new Map(
    all.map(({ question, group }) => {
      const base =
        (times.get(question.id) ?? 0) > 1 && group ? `${question.id}@${group.id}` : question.id;
      const nth = (met.get(base) ?? 0) + 1;
      met.set(base, nth);
      return [question, nth === 1 ? base : `${base}${TWIN_MARK}${String(nth)}`];
    }),
  );
}
/** Stands between a key and which of several questions with that key it is, from 2. */
export const TWIN_MARK = '^';
/** The same in a place in the record. */
export const TWIN_PLACE_MARK = ':';

export type PlannedKind = 'number' | 'date' | 'datetime' | 'time' | 'text' | 'coded' | 'group';

export interface PlannedObservation {
  /** The question's id, exactly as the form writes it. */
  question: string;
  /** The row of a repeating group, from 0, the innermost; absent outside one. */
  row?: number;
  /** The rows above that one, outermost first; absent where there is none. */
  outerRows?: number[];
  path: string;
  concept: string;
  kind: PlannedKind;
  /**
   * As sent: a number, a day as `YYYY-MM-DD`, a date with a time as `YYYY-MM-DDTHH:MM:00` with no
   * zone (the server takes it on its own clock and gives the same digits back), a text, or a
   * concept's id. Null for a group.
   */
  value: number | string | null;
  /** For a group: its members, in the form's order. Absent for anything else. */
  members?: PlannedObservation[];
  /** The answer's own date (`YYYY-MM-DD`), where the question asks for one. */
  date?: string;
}

/** One test order the form will make (sprint 6, item 3). An order has no path and no date. */
export interface PlannedOrder {
  question: string;
  concept: string;
  type: string;
  careSetting: string;
  /** The form's provider. */
  orderer: string;
}

/** A person's detail to set (sprint 6, item 4). */
export interface PlannedDetail {
  question: string;
  attributeType: string;
  value: string;
}

/** The one certainty every diagnosis is sent with: no form has a way to say "suspected" (K9). */
export const DIAGNOSIS_CERTAINTY = 'CONFIRMED';

/** One diagnosis the form will save with the encounter (sprint 6, scenario 16). */
export interface PlannedDiagnosis {
  /** The question's id, exactly as the form writes it. */
  question: string;
  /** Its place in the question's list, from 0; absent for a question of one choice. */
  row?: number;
  path: string;
  /** The diagnosis: a concept's id. */
  concept: string;
  /** The question's `rank`, as the form writes it. */
  rank: number;
  certainty: typeof DIAGNOSIS_CERTAINTY;
}

/** The encounter's time as D5 says: the instant of saving for today, the bare day for a past day. */
export interface PlannedDate {
  kind: 'instant' | 'day';
  /** As sent: `2026-12-21T05:00:00.000Z` for an instant (a whole second), `2026-12-20` for a day. */
  sent: string;
}

export interface SavePlan {
  patient: string;
  encounterType: string;
  form: string;
  date: PlannedDate;
  location: string;
  provider: string;
  providerRole: string;
  /** In the form's order; a group's members inside it; one for each tick of a tick-box question. */
  observations: PlannedObservation[];
  /**
   * The visit the encounter is saved under (sprint 4, Q5): there only when the caller gave one.
   * A plan without it is saved under no visit, and the comparison does not look at the visit.
   */
  visit?: string;
  /**
   * The diagnoses saved with the encounter (sprint 6), in the form's order. Absent when there is
   * none, so the plan of a form with no diagnosis is what it was.
   */
  diagnoses?: PlannedDiagnosis[];
  /** The test orders, in the form's order. Absent when there is none. */
  orders?: PlannedOrder[];
  /** Every test the form's order questions list: there whenever the form has an order question. */
  orderTests?: string[];
  /** The person's details to set, only those changed. Absent when there is none. */
  details?: PlannedDetail[];
}

/** What the caller knows that the form does not ask. */
export interface EncounterFields {
  patient: string;
  /** The form record's id on the backend (a form file's own `uuid` may be empty). */
  form: string;
  /** The role the provider is saved with. */
  providerRole: string;
  /** Used only where the model names none. */
  encounterType?: string;
  /** The visit the form's slot handed, where it handed one (sprint 4, Q5). */
  visit?: string;
  /** When that visit began, as the backend writes it: a date before its day is a stop (Q5). */
  visitStart?: string;
  /** The person's details as shown when the form was opened, by attribute type. */
  details?: Readonly<Record<string, string>>;
}

/** "Now", given by the caller: the day it is where the clinic is, and the instant. */
export interface Now {
  /** `YYYY-MM-DD`. */
  day: string;
  /** ISO 8601 with a zone, e.g. `2026-12-21T05:00:00.000Z`. */
  instant: string;
}

export interface SaveStop {
  /** The question's id; absent for something no one question stops. */
  question?: string;
  row?: number;
  outerRows?: number[];
  address?: string;
  kind:
    | 'required'
    | 'limits'
    | 'wholeNumber'
    | 'futureDate'
    | 'beforeVisit'
    | 'check'
    | 'notEnterable'
    | 'encounterField'
    | 'excluded'
    | 'notBuilt'
    | 'digits'
    | 'orderBegun'
    | 'twoPlacesOneDetail'
    | 'notKept'
    | 'time';
  /** For `twoPlacesOneDetail`: the questions that differ, and the detail they both write. */
  questions?: string[];
  attributeType?: string;
  message: string;
}

export type PlanResult =
  | { planned: true; plan: SavePlan }
  /** Refused: every question that stops the save, and nothing planned. */
  | { planned: false; stops: SaveStop[] };

const DAY = /^\d{4}-\d{2}-\d{2}/;

interface Walked {
  diagnoses: PlannedDiagnosis[];
  orders: Omit<PlannedOrder, 'orderer'>[];
  details: PlannedDetail[];
  /** The details as shown when the form was opened. */
  shown: Readonly<Record<string, string>>;
  /** A new save: a question with a default and no answer has the default. */
  defaults: boolean;
  answers: Readonly<Record<string, Value>>;
  stops: SaveStop[];
  keys: Map<Question, string>;
  /** Every value the shown questions give a person's detail, changed or not. */
  detailsGiven: { question: string; attributeType: string; value: string }[];
  /** A concept's datatype on the server, by concept, where the caller said it. */
  datatypes: Readonly<Record<string, string>>;
  byAddress: Map<string, QuestionState>;
  kept: Record<string, Value>;
}

function valueAt(walked: Walked, address: string): Value {
  const state = walked.byAddress.get(address);
  if (!state?.shown) return null;
  // A calculated question's value is the state's; an entered one's is the answer that was kept,
  // or, in a new form, the default it started with.
  const byDefault = walked.defaults && walked.answers[address] === undefined;
  const value = state.calculation || byDefault ? state.value : (walked.kept[address] ?? null);
  return value === '' || (Array.isArray(value) && value.length === 0) ? null : value;
}

/**
 * A day on a concept the server holds with a time is sent as that day at 00:00:00 (section 21a, A4),
 * with no zone: the server reads it by its own clock.
 */
function daySent(walked: Walked, concept: string, day: string): string {
  return walked.datatypes[concept]?.toLowerCase() === 'datetime' ? `${day}T00:00:00.000` : day;
}

/** One question at one address, as observations: none when hidden or empty, one for each tick. */
function planOne(
  question: Question,
  rows: readonly number[],
  walked: Walked,
): PlannedObservation[] {
  const key = walked.keys.get(question) ?? question.id;
  const address = addressAt(key, rows);
  // A list of diagnoses numbers its own places; no file has one in a repeating group.
  const row = rows.at(-1);
  const value = valueAt(walked, address);
  if (value === null) return [];
  const stop = (message: string): PlannedObservation[] => {
    walked.stops.push({
      question: question.id,
      ...rowFields(rows),
      address,
      kind: 'notBuilt',
      message,
    });
    return [];
  };
  if (question.save === 'notSaved') return [];
  if (question.save === 'diagnosis') {
    const list = question.valueType === 'codedList';
    if (list ? !Array.isArray(value) : typeof value !== 'string')
      return stop(`${question.id}: ${list ? 'a list of diagnoses' : 'one diagnosis'} was expected`);
    const { rank } = question.settings;
    if (rank === undefined)
      return stop(`${question.id}: the diagnosis has no rank, and the server takes none without`);
    for (const concept of [value].flat() as string[])
      walked.diagnoses.push({
        question: question.id,
        ...(row === undefined ? {} : { row }),
        path: pathOf(key, rows),
        concept,
        rank,
        certainty: DIAGNOSIS_CERTAINTY,
      });
    return [];
  }
  if (question.save === 'testOrder') {
    if (!Array.isArray(value)) return stop(`${question.id}: a list of tests was expected`);
    const { orderType, careSetting } = question.settings;
    if (careSetting === undefined)
      return stop(
        `${question.id}: the order has no care setting, and the server takes none without`,
      );
    for (const concept of value)
      walked.orders.push({
        question: question.id,
        concept,
        type: orderType ?? 'testorder',
        careSetting,
      });
    return [];
  }
  if (question.save === 'personAttribute') {
    const { attributeType } = question.settings;
    if (attributeType === undefined) return stop(`${question.id} names no detail of the person`);
    if (typeof value !== 'string') return stop(`${question.id}: one value was expected`);
    walked.detailsGiven.push({ question: question.id, attributeType, value });
    // A detail as it was shown is not sent; an empty or cleared one never is.
    if (value !== walked.shown[attributeType])
      if (!walked.details.some((each) => each.attributeType === attributeType))
        walked.details.push({ question: question.id, attributeType, value });
    return [];
  }
  if (question.save !== 'obs')
    return stop(`${question.id}: saving as "${question.save}" is not built`);
  if (question.concept === undefined) return stop(`${question.id} has no concept to save to`);
  const base = { question: question.id, ...rowFields(rows) };
  const path = pathOf(key, rows);
  const concept = question.concept;
  const dated = question.hasDatePart ? valueAt(walked, `date_${address}`) : null;
  const one = (kind: PlannedKind, sent: number | string): PlannedObservation => ({
    ...base,
    path,
    concept,
    kind,
    value: sent,
    ...(typeof dated === 'string' ? { date: dated.slice(0, 10) } : {}),
  });
  switch (question.valueType) {
    case 'number':
      // Digits on a concept that holds a text are sent as that text, first 0 and all (S10-Ia, Ib).
      if (
        walked.datatypes[concept]?.toLowerCase() === 'text' &&
        (typeof value === 'number' || (typeof value === 'string' && NUMBER_WRITTEN.test(value)))
      )
        return [one('text', String(value))];
      return typeof value === 'number'
        ? [one('number', value)]
        : stop(`${question.id}: a number was expected`);
    case 'date':
      if (question.kind === 'datetime' && isMoment(value)) {
        // A concept that holds a day alone would lose the time: nothing is saved.
        return walked.datatypes[concept]?.toLowerCase() === 'date'
          ? stop(
              `${question.label || question.id}: the server keeps a date only here, so the time would not be saved`,
            )
          : [one('datetime', `${value}:00`)];
      }
      return typeof value === 'string' && DAY.test(value)
        ? [one('date', daySent(walked, concept, value.slice(0, 10)))]
        : stop(`${question.id}: a date was expected`);
    case 'text':
      return typeof value === 'string'
        ? [one(question.kind === 'time' ? 'time' : 'text', value)]
        : stop(`${question.id}: a text was expected`);
    case 'coded':
      // A place chosen from the server's list is text on the question's concept (S7-Fc).
      if (question.kind === 'encounter-location')
        return typeof value === 'string'
          ? [one('text', value)]
          : stop(`${question.id}: one place was expected`);
      return typeof value === 'string'
        ? [one('coded', value)]
        : stop(`${question.id}: one answer was expected`);
    case 'codedList':
      return Array.isArray(value)
        ? value.map((tick) => one('coded', tick))
        : stop(`${question.id}: a list of ticks was expected`);
    default:
      return stop(`${question.id}: saving a "${question.valueType}" answer is not built`);
  }
}

function allWithin(questions: Question[]): Question[] {
  return questions.flatMap((each) => [each, ...allWithin(each.questions)]);
}

/** How many rows a group has in the state, `above` being the rows it sits in. */
function rowsIn(group: Question, above: readonly number[], walked: Walked): number {
  let rows = 0;
  for (const child of allWithin(group.questions)) {
    const under = `${addressAt(walked.keys.get(child) ?? child.id, above)}#`;
    for (const address of walked.byAddress.keys()) {
      if (!address.startsWith(under)) continue;
      const row = Number(address.slice(under.length).split('#')[0]);
      if (Number.isInteger(row) && row >= 0) rows = Math.max(rows, row + 1);
    }
  }
  return rows;
}

/**
 * A group with two groups above it is not built: its answers have no place in the plan. It and every
 * group inside it that holds a shown answer, in any row, stops the save by name (H12 holds such a
 * form).
 */
function stopGroupsTooDeep(group: Question, walked: Walked): void {
  for (const inner of allWithin([group])) {
    if (inner.save !== 'obsGroup') continue;
    const within = new Set(
      allWithin(inner.questions).map((each) => walked.keys.get(each) ?? each.id),
    );
    const answered = [...walked.byAddress.keys()].some(
      (address) => within.has(address.split('#')[0] ?? '') && valueAt(walked, address) !== null,
    );
    const address = walked.keys.get(inner) ?? inner.id;
    if (answered && !walked.stops.some((stop) => stop.address === address))
      walked.stops.push({
        question: inner.id,
        address,
        kind: 'notBuilt',
        message: `"${inner.label || inner.id}": a group inside a group is not built: its answers would not be saved.`,
      });
  }
}

/**
 * A group as observations: one for each of its rows that has something in it, none when hidden. A
 * group inside a group is a member of the group, or of the group's row. `above` are the rows the
 * group sits in, and `groupsAbove` how many groups.
 */
function planGroup(
  group: Question,
  walked: Walked,
  above: readonly number[] = [],
  groupsAbove = 0,
): PlannedObservation[] {
  if (groupsAbove > 1) {
    stopGroupsTooDeep(group, walked);
    return [];
  }
  const key = walked.keys.get(group) ?? group.id;
  if (walked.byAddress.get(addressAt(key, above))?.shown === false) return [];
  const each: (readonly number[])[] =
    group.kind === 'repeating'
      ? Array.from({ length: rowsIn(group, above, walked) }, (_, row) => [...above, row])
      : [above];
  const out: PlannedObservation[] = [];
  for (const rows of each) {
    const members = group.questions.flatMap((child) =>
      child.save === 'obsGroup'
        ? planGroup(child, walked, rows, groupsAbove + 1)
        : planOne(child, rows, walked),
    );
    // A group with nothing in it is not saved.
    if (members.length === 0) continue;
    if (group.concept === undefined) {
      walked.stops.push({
        question: group.id,
        kind: 'notBuilt',
        message: `${group.id} has no concept to save to`,
      });
      continue;
    }
    out.push({
      question: group.id,
      ...rowFields(rows),
      path: pathOf(key, rows),
      concept: group.concept,
      kind: 'group',
      value: null,
      members,
    });
  }
  return out;
}

function planQuestions(questions: Question[], walked: Walked): PlannedObservation[] {
  return questions.flatMap((question) =>
    question.save === 'obsGroup' ? planGroup(question, walked) : planOne(question, [], walked),
  );
}

function everyQuestion(model: FormModel): Question[] {
  return model.pages.flatMap((page) => page.sections.flatMap((section) => section.questions));
}

/** What the state and the answers come to, before it is known whether this is a save or an edit. */
export interface PlanParts {
  stops: SaveStop[];
  /** The encounter's day as answered (`YYYY-MM-DD`), when it is a date that is not after today. */
  date: PlannedDate | null;
  location: string | null;
  provider: string | null;
  encounterType: string | null;
  observations: PlannedObservation[];
  /** In the form's order; empty when there is none. */
  diagnoses: PlannedDiagnosis[];
  orders: PlannedOrder[];
  /** Absent when the form has no order question. */
  orderTests?: string[];
  details: PlannedDetail[];
}

export type EncounterFieldName = 'date' | 'place' | 'provider';
const FIELD_SAVES = {
  date: 'encounterDatetime',
  place: 'encounterLocation',
  provider: 'encounterProvider',
} as const;

/** Whether a rule asks for nothing but the encounter's own date. */
function asksOnlyTheDate(tree: RuleNode, dates: ReadonlySet<string>): boolean {
  const visit = (part: unknown): boolean => {
    if (Array.isArray(part)) return part.every(visit);
    if (typeof part !== 'object' || part === null) return true;
    const node = part as { kind?: unknown; name?: unknown };
    if (node.kind === 'questionValue' && !dates.has(String(node.name))) return false;
    if (node.kind === 'patientFact' && node.name !== 'encDate') return false;
    if (node.kind === 'lastVisit') return false;
    return Object.values(part).every(visit);
  };
  return visit(tree);
}

/**
 * Which of the encounter's date, place and provider the form never asks for: it has no question of
 * it, or hides the question for good, by rules that ask nothing but the encounter's date (S10-Fa to
 * Fc). What another answer can bring back is asked.
 */
export function unaskedFields(
  model: FormModel,
  shown: readonly { address: string; shown: boolean }[],
): Set<EncounterFieldName> {
  const keys = questionKeys(model);
  const top = model.pages.flatMap((page) =>
    page.sections.flatMap((section) =>
      section.questions.map((question) => ({ page, section, question })),
    ),
  );
  const dates = new Set(
    top.filter((each) => each.question.save === FIELD_SAVES.date).map((each) => each.question.id),
  );
  const out = new Set<EncounterFieldName>();
  for (const name of Object.keys(FIELD_SAVES) as EncounterFieldName[]) {
    const found = top.find((each) => each.question.save === FIELD_SAVES[name]);
    if (!found) {
      out.add(name);
      continue;
    }
    const { page, section, question } = found;
    const address = keys.get(question) ?? question.id;
    if (shown.find((each) => each.address === address)?.shown !== false) continue;
    const hides: Rule[] = [...page.rules, ...section.rules, ...question.rules].filter(
      (rule) => rule.acts && ['R1', 'R11', 'R12'].includes(rule.site),
    );
    if (
      question.shortHide === undefined &&
      hides.every((rule) => rule.tree !== null && asksOnlyTheDate(rule.tree, dates))
    )
      out.add(name);
  }
  return out;
}

/** What stands for a field the form never asks: today or the login's, or what a saved encounter holds. */
export type Unasked = Partial<Record<EncounterFieldName, string>>;

/**
 * Everything a save or an edit is made from: the stops, the encounter's date, location and provider
 * as answered, and the observations. A refusal names each question that stops the save. The
 * encounter's date, location and provider are the answers to the form's own questions that save as
 * those.
 */
export function planParts(
  model: FormModel,
  state: FormState,
  answers: Readonly<Record<string, Value>>,
  fields: {
    encounterType?: string;
    visitStart?: string;
    details?: Readonly<Record<string, string>>;
  },
  now: Now,
  defaults = false,
  unasked: Unasked = {},
): PlanParts {
  const walked: Walked = {
    diagnoses: [],
    orders: [],
    details: [],
    shown: fields.details ?? {},
    defaults,
    answers,
    stops: [],
    keys: questionKeys(model),
    detailsGiven: [],
    datatypes: state.conceptDatatypes ?? {},
    byAddress: new Map(state.questions.map((each) => [each.address, each])),
    kept: dropHidden(answers, state),
  };
  for (const each of state.questions)
    for (const refusal of each.refused)
      walked.stops.push({
        question: each.id,
        ...(each.row === undefined ? {} : { row: each.row }),
        ...(each.outerRows === undefined ? {} : { outerRows: each.outerRows }),
        address: each.address,
        kind: refusal.kind,
        message: refusal.message,
      });
  // A second question of the date, place or provider: the encounter has no room for its answer,
  // so nothing is saved while it is answered (S10-Ca, Cb).
  const byKey = new Map([...walked.keys].map(([question, key]) => [key, question]));
  for (const each of state.questions) {
    const question = byKey.get(each.address.split('#')[0] ?? '');
    const what = question?.settings.notKept;
    if (what === undefined || valueAt(walked, each.address) === null) continue;
    walked.stops.push({
      question: each.id,
      ...(each.row === undefined ? {} : { row: each.row }),
      ...(each.outerRows === undefined ? {} : { outerRows: each.outerRows }),
      address: each.address,
      kind: 'notKept',
      message: `this form can keep one ${what} only, so the answer to "${question?.label || each.id}" cannot be kept`,
    });
  }

  const top = everyQuestion(model);
  const field = (save: Question['save'], name: string, taken?: string): string | null => {
    if (taken !== undefined) return taken;
    const question = top.find((each) => each.save === save);
    const value = question ? valueAt(walked, question.id) : null;
    if (typeof value === 'string') return value;
    // A required one that is empty is already among the stops, by its own question.
    if (!walked.stops.some((stop) => stop.question !== undefined && stop.question === question?.id))
      walked.stops.push({
        ...(question ? { question: question.id, address: question.id } : {}),
        kind: 'encounterField',
        message: `the encounter's ${name} is not given`,
      });
    return null;
  };
  const day = field('encounterDatetime', 'date', unasked.date);
  const location = field('encounterLocation', 'location', unasked.place);
  const provider = field('encounterProvider', 'provider', unasked.provider);
  // A date the author locked takes today, as it is filled, and no other day (S10-Ea).
  const locked = top.find(
    (each) => each.save === 'encounterDatetime' && each.settings.readOnly === true,
  );
  if (
    defaults &&
    locked &&
    day !== null &&
    day.slice(0, 10) !== now.day &&
    !walked.stops.some((stop) => stop.address === locked.id)
  )
    walked.stops.push({
      question: locked.id,
      address: locked.id,
      kind: 'notEnterable',
      message: `${locked.label || locked.id} cannot be typed into; the answer offered is not taken`,
    });
  const encounterType = model.encounterType ?? fields.encounterType ?? null;
  if (encounterType === null)
    walked.stops.push({ kind: 'encounterField', message: 'the encounter type is not given' });

  let date: PlannedDate | null = null;
  if (day !== null) {
    const written = day.slice(0, 10);
    if (!DAY.test(day)) {
      walked.stops.push({ kind: 'encounterField', message: `"${day}" is not a date` });
    } else if (written === now.day) {
      // The backend keeps whole seconds (met by the slice: 06:59:24.786 was held as 06:59:24),
      // so the plan says the whole second it will hold; cut down, never up into the future.
      const at = Date.parse(now.instant);
      if (Number.isNaN(at))
        walked.stops.push({
          kind: 'encounterField',
          message: `"${now.instant}" is not an instant`,
        });
      else date = { kind: 'instant', sent: new Date(Math.floor(at / 1000) * 1000).toISOString() };
    } else if (written < now.day) {
      const dateQuestion = top.find((each) => each.save === 'encounterDatetime');
      if (
        isBeforeVisit(written, fields.visitStart) &&
        !walked.stops.some(
          (stop) => stop.address !== undefined && stop.address === dateQuestion?.id,
        )
      )
        walked.stops.push({
          ...(dateQuestion ? { question: dateQuestion.id, address: dateQuestion.id } : {}),
          kind: 'encounterField',
          message: beforeVisitWords(fields.visitStart as string),
        });
      date = { kind: 'day', sent: written };
    } else
      walked.stops.push({
        kind: 'encounterField',
        message: `the encounter's date, ${written}, is after today, ${now.day}`,
      });
  }

  const notFields = top.filter(
    (each) =>
      each.save !== 'encounterDatetime' &&
      each.save !== 'encounterLocation' &&
      each.save !== 'encounterProvider',
  );
  const observations = planQuestions(notFields, walked);
  const orderQuestions = allWithin(top).filter((each) => each.save === 'testOrder');
  const orderTests = orderQuestions.flatMap((each) => each.answers.map((test) => test.concept));

  // Two questions on one detail of the person with different answers: nothing says which (Q10).
  for (const attributeType of new Set(walked.detailsGiven.map((each) => each.attributeType))) {
    const given = walked.detailsGiven.filter((each) => each.attributeType === attributeType);
    if (new Set(given.map((each) => each.value)).size < 2) continue;
    const ids = given.map((each) => each.question);
    walked.stops.push({
      question: ids[1] as string,
      address: ids[1] as string,
      kind: 'twoPlacesOneDetail',
      questions: ids,
      attributeType,
      message: `${ids
        .map((id) => `"${allWithin(top).find((each) => each.id === id)?.label || id}"`)
        .join(' and ')} give the same detail of the person differently`,
    });
  }

  return {
    stops: walked.stops,
    date,
    location,
    provider,
    encounterType,
    observations,
    diagnoses: walked.diagnoses,
    orders:
      provider === null ? [] : walked.orders.map((order) => ({ ...order, orderer: provider })),
    ...(orderQuestions.length === 0 ? {} : { orderTests: [...new Set(orderTests)] }),
    details: walked.details,
  };
}

/**
 * The plan from a state. `state` must be `workOut` of these `answers`. A refusal names each
 * question that stops the save and plans nothing.
 */
export function planSave(
  model: FormModel,
  state: FormState,
  answers: Readonly<Record<string, Value>>,
  fields: EncounterFields,
  now: Now,
): PlanResult {
  const taken: Unasked = {};
  for (const { what } of state.filled ?? []) {
    const value = what === 'date' ? now.day : state.login?.[what]?.uuid;
    if (value !== undefined) taken[what] = value;
  }
  const parts = planParts(model, state, answers, fields, now, true, taken);
  const { stops, date, location, provider, encounterType, observations } = parts;
  if (
    stops.length > 0 ||
    date === null ||
    location === null ||
    provider === null ||
    encounterType === null
  )
    return { planned: false, stops };
  if (!state.canSave)
    return {
      planned: false,
      stops: [{ kind: 'check', message: 'the state says the form cannot be saved' }],
    };
  return {
    planned: true,
    plan: {
      patient: fields.patient,
      encounterType,
      form: fields.form,
      date,
      location,
      provider,
      providerRole: fields.providerRole,
      observations,
      ...(fields.visit === undefined ? {} : { visit: fields.visit }),
      ...(parts.diagnoses.length === 0 ? {} : { diagnoses: parts.diagnoses }),
      ...(parts.orders.length === 0 ? {} : { orders: parts.orders }),
      ...(parts.orderTests === undefined ? {} : { orderTests: parts.orderTests }),
      ...(parts.details.length === 0 ? {} : { details: parts.details }),
    },
  };
}
