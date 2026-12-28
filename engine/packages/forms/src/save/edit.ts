// Opening a saved encounter again: reading it into answers, the plan of an edit, naming an answer
// the backend refused, and not saving twice
// (specs/o4-forms-s3-amendment.md, D1 to D8; the design note, section 14,
// point 6, "As built by session 3F"). Pure: no network, no clock ("now" is an argument).
import { heldAsWritten, type ConceptIds } from '../model/ids.js';
import { clockOf, momentOf } from '../model/time.js';
import { encounterDay } from '../state/visit.js';
import { NUMBER_WRITTEN, nurseMayAnswer, type FormModel, type Question } from '../model/model.js';
import type { Value } from '../rules/evaluate.js';
import type { FormState } from '../state/work-out.js';
import {
  compareSaved,
  dayOf,
  placeId,
  type HeldEncounter,
  type HeldObservation,
} from './compare.js';
import {
  FORM_FIELD_NAMESPACE,
  planParts,
  TWIN_MARK,
  TWIN_PLACE_MARK,
  unaskedFields,
  type Unasked,
  type PlannedDetail,
  type PlannedDiagnosis,
  type PlannedOrder,
  placeOfKey,
  questionKeys,
  type Now,
  type PlannedDate,
  type PlannedObservation,
  type SavePlan,
  type SaveStop,
} from './plan.js';

// ---- Reading an encounter into answers.

interface Located {
  question: Question;
  /** How many rows its place names: the repeating groups it is inside, itself among them. */
  depth: number;
}

function everyQuestion(model: FormModel): Located[] {
  const out: Located[] = [];
  const walk = (questions: Question[], above: number): void => {
    for (const question of questions) {
      // A tick-box list may be written as repeating; only a group has rows.
      const depth = above + (question.kind === 'repeating' && question.save === 'obsGroup' ? 1 : 0);
      out.push({ question, depth });
      walk(question.questions, depth);
    }
  };
  for (const page of model.pages) for (const section of page.sections) walk(section.questions, 0);
  return out;
}

/** Each question by its key as a place writes it. */
function byPlace(model: FormModel, questions: Located[]): Map<string, Located> {
  const keys = questionKeys(model);
  return new Map(
    questions.map((each) => [placeOfKey(keys.get(each.question) ?? each.question.id), each]),
  );
}

const VERSION_7 = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * A question's diagnoses in the order entered (section 22b): those whose id is not a version 7
 * UUID first, in the order given, then those whose id is, by id. The sort is stable.
 */
function asEntered<T extends { uuid: string }>(held: T[]): T[] {
  const rank = (each: T): string => (VERSION_7.test(each.uuid) ? each.uuid.toLowerCase() : '');
  return [...held].sort((a, b) => (rank(a) < rank(b) ? -1 : rank(a) > rank(b) ? 1 : 0));
}

/**
 * A question the person types into: calculated and read-only ones are the form's own to work out,
 * but for a calculated one she may answer while the calculation gives nothing (Q14).
 */
function isEntered(question: Question): boolean {
  return (
    question.save === 'obs' &&
    !question.settings.readOnly &&
    (nurseMayAnswer(question) || !isCalculated(question))
  );
}

function isCalculated(question: Question): boolean {
  return question.rules.some((rule) => rule.acts && rule.site === 'R6');
}

/**
 * The question and rows a path belongs to, or null for a path no question has. A path ends in one
 * number for each row; the fewest are tried first, and a reading stands only when the question is
 * that many repeats deep.
 */
function questionAt(
  byId: Map<string, Located>,
  path: string,
): { question: Question; rows: number[] } | null {
  const prefix = `${FORM_FIELD_NAMESPACE}-`;
  if (!path.startsWith(prefix)) return null;
  let rest = path.slice(prefix.length);
  const rows: number[] = [];
  for (;;) {
    const found = byId.get(rest);
    if (found && found.depth === rows.length) return { question: found.question, rows };
    const match = /^(.*)-(\d+)$/.exec(rest);
    if (!match) return null;
    rest = match[1] ?? '';
    rows.unshift(Number(match[2]));
  }
}

/** A question's key, or id, with a `#row` for each row, outermost first. */
const addressAt = (key: string, rows: readonly number[]): string =>
  [key, ...rows.map(String)].join('#');

/** The rows a planned observation is in, outermost first. */
const rowsOfPlanned = (each: PlannedObservation): number[] => [
  ...(each.outerRows ?? []),
  ...(each.row === undefined ? [] : [each.row]),
];

function answerFor(question: Question, held: HeldObservation[]): Value {
  const values = held.map((each) => each.value).filter((value) => value !== null);
  if (values.length === 0) return null;
  switch (question.valueType) {
    case 'codedList':
      return values.map(String);
    case 'number': {
      // Digits held as text are shown as they were typed (S10-Ib).
      const [first] = values;
      return typeof first === 'number' || NUMBER_WRITTEN.test(first as string)
        ? (first as number | string)
        : Number(first);
    }
    // A place is held as its record or as its id (S7-Fe).
    case 'coded': {
      const [first] = values as unknown[];
      return placeId(first);
    }
    case 'date': {
      const [first] = values;
      return question.kind === 'datetime' ? momentOf(String(first)) : dayOf(String(first));
    }
    default:
      return question.kind === 'time' ? clockOf(String(values[0])) : String(values[0]);
  }
}

/** The question that owns a path, and the rows the path names; null for a path no question has. */
export function pathReader(
  model: FormModel,
): (path: string) => { question: Question; rows: number[]; order: number } | null {
  const questions = everyQuestion(model);
  const byId = byPlace(model, questions);
  const order = new Map(questions.map((each, index) => [each.question, index]));
  return (path) => {
    const found = questionAt(byId, path);
    return found === null ? null : { ...found, order: order.get(found.question) ?? 0 };
  };
}

/**
 * A held encounter as answers, by address (`id`, with `#row` for each row): each entered question's answer from
 * the observations at its path, numbers as numbers, a date as its day, a tick-box as its list of
 * ticks in the order held. Calculated and read-only questions are not answers; the three
 * encounter answers (date, location, provider) are not observations and are not here.
 */
export function readAnswers(
  model: FormModel,
  saved: HeldEncounter,
  conceptIds?: ConceptIds,
): Record<string, Value> {
  const held = heldAsWritten(saved, conceptIds);
  const questions = everyQuestion(model);
  const keys = questionKeys(model);
  const keyFor = (question: Question): string => keys.get(question) ?? question.id;
  const byId = byPlace(model, questions);
  const grouped = new Map<string, { question: Question; address: string; at: HeldObservation[] }>();
  for (const each of held.observations) {
    if (each.namespace !== FORM_FIELD_NAMESPACE || each.path === null) continue;
    const found = questionAt(byId, each.path);
    if (!found || found.question.save !== 'obs' || found.question.settings.readOnly) continue;
    // A calculated answer is not read, but the date beside it is the person's.
    if (!isEntered(found.question) && found.question.hasDatePart !== true) continue;
    const key = keyFor(found.question);
    const address = addressAt(key, found.rows);
    const entry = grouped.get(address) ?? { question: found.question, address, at: [] };
    entry.at.push(each);
    grouped.set(address, entry);
  }
  const answers: Record<string, Value> = {};
  for (const { question, address, at } of grouped.values()) {
    const value = answerFor(question, at);
    if (value === null) continue;
    if (isEntered(question)) answers[address] = value;
    // The answer's own date: the held one's, or the encounter's where it has none of its own.
    if (question.hasDatePart === true)
      answers[`date_${address}`] = at[0]?.date ?? encounterDay(held.instant);
  }
  // Diagnoses at the question's place, each row of a group that repeats by itself.
  const beside = new Map<
    string,
    { question: Question; at: NonNullable<HeldEncounter['diagnoses']> }
  >();
  for (const each of held.diagnoses ?? []) {
    if (each.namespace !== FORM_FIELD_NAMESPACE || each.path === null) continue;
    const found = questionAt(byId, each.path);
    if (!found || found.question.save !== 'diagnosis') continue;
    const key = keyFor(found.question);
    const address = addressAt(key, found.rows);
    const entry = beside.get(address) ?? { question: found.question, at: [] };
    entry.at.push(each);
    beside.set(address, entry);
  }
  const put = (address: string, question: Question, chosen: string[]): void => {
    const [first] = chosen;
    if (first !== undefined) answers[address] = question.valueType === 'codedList' ? chosen : first;
  };
  for (const [address, { question, at }] of beside) {
    const concepts = asEntered(at).flatMap((each) => (each.concept === null ? [] : [each.concept]));
    put(address, question, [...new Set(concepts)]);
  }
  // The orders of the tests a question lists (the first one that does).
  const taken = new Set<string>();
  for (const { question, depth } of questions) {
    if (question.save !== 'testOrder' || depth > 0) continue;
    const found = (held.orders ?? [])
      .filter(
        (each) =>
          !each.stopped &&
          !taken.has(each.concept) &&
          question.answers.some((test) => test.concept === each.concept),
      )
      .map((each) => each.concept);
    const chosen = [...new Set(found)];
    // Tests are put in the order of the question's own list, however they were handed (21a, D1).
    const place = (concept: string): number =>
      question.answers.findIndex((test) => test.concept === concept);
    chosen.sort((a, b) => place(a) - place(b));
    for (const concept of chosen) taken.add(concept);
    put(keyFor(question), question, chosen);
  }
  return answers;
}

// ---- The plan of an edit.

/** An observation to make again with a new value; it points back to `uuid`. */
export interface Replacement {
  /** The identity of the observation it replaces. */
  uuid: string;
  path: string;
  concept: string;
  kind: PlannedObservation['kind'];
  /** The new value. */
  value: number | string;
  /** The answer's own date, where the question asks for one. */
  date?: string;
  /** The identity of its group, when it is a member of one. */
  group: string | null;
  /** The identities of the groups that group is inside, outermost first; absent when in none. */
  above?: string[];
}

/** An observation to void. */
export interface Voiding {
  uuid: string;
  path: string | null;
  /** The identity of its group, when it is a member of one. */
  group: string | null;
}

export interface EncounterChange {
  /** Present when the date changed: `instant` for today, the bare day for a past day (D5). */
  date?: PlannedDate;
  /** Present when the location changed. */
  location?: string;
  /** Present when the provider changed: who it is to be, and the held row to strike out. */
  provider?: { provider: string; role: string; strike: string };
}

export interface EditPlan {
  /** Identities to void: an answer cleared or no longer shown, a removed row's group and every member (D1). */
  void: Voiding[];
  /** Answers whose value changed, by the old identity (D6: calculations that follow are here too). */
  replace: Replacement[];
  /** Answers newly given. */
  add: (PlannedObservation & { inGroup?: string; above?: string[] })[];
  /** Identities left as they are. */
  keep: string[];
  /** Only the encounter fields that changed (D5). */
  encounter: EncounterChange;
  /** What the person is told beforehand (D3); empty when no date or location changed. */
  words: string[];
  /** Diagnoses to strike out and to add (sprint 6); one still chosen is in neither. */
  diagnoses?: { void: { uuid: string; path: string; concept: string }[]; add: PlannedDiagnosis[] };
  /** Orders to strike out and to add; kept ones are in neither. */
  orders?: { void: { uuid: string; concept: string }[]; add: PlannedOrder[] };
  /** The person's details to set. */
  details?: PlannedDetail[];
}

export type EditResult =
  | { planned: true; edit: EditPlan }
  | { planned: false; stops: SaveStop[] }
  | { nothingChanged: true };

/** D3's words: the server remakes every answer when the date or the location changes. */
export const DATE_OR_LOCATION_WORDS =
  'the date (or location) was changed, so the server saves every answer again; each new one points back to the old; no value changes';
/** The first slice of sprint 6 did not edit a form with a diagnosis; build 1 does, and this is no longer given. */
export const DIAGNOSIS_EDIT_NOT_BUILT =
  'editing a saved form that has a diagnosis question is not built';
/** D4's words; sprint 3's refusal, kept by name for what still reads it. */
export const PROVIDER_NOT_BUILT = 'changing the provider of a saved encounter is not built';
/**
 * The server refuses (400) every edit that changes the provider and strikes out a diagnosis, and
 * may keep part of what else the request carried (docs/forms/nested-groups-finding.md, section 17).
 * So no such edit is planned.
 */
export const PROVIDER_WITH_STRUCK_DIAGNOSIS =
  'Not sent. The server does not take a change of provider and the removal of a diagnosis in one save. Nothing has been sent. Put the diagnosis back and save the change of provider. Then remove the diagnosis and save again.';

function sameDay(planned: PlannedObservation, held: HeldObservation, instant: string): boolean {
  return planned.date === undefined || (held.date ?? encounterDay(instant)) === planned.date;
}

function sameValue(planned: PlannedObservation, held: number | string | null): boolean {
  switch (planned.kind) {
    case 'group':
      return held === null;
    case 'number':
      return typeof held === 'number' && held === planned.value;
    case 'datetime':
      return typeof held === 'string' && momentOf(held) === momentOf(String(planned.value));
    case 'time':
      return typeof held === 'string' && clockOf(held) === planned.value;
    case 'date':
      // By its day, however it was sent (21a, A4).
      return typeof held === 'string' && dayOf(held) === dayOf(String(planned.value));
    default:
      return planned.kind === 'text' ? placeId(held) === planned.value : held === planned.value;
  }
}

interface Wanted {
  planned: PlannedObservation;
  /** The path of the group it is planned in, or null. */
  group: string | null;
}

const keyOf = (path: string | null, concept: string): string => `${path ?? ''}\n${concept}`;

/** What becomes of the encounter's diagnoses: those of this form's questions only. */
function diagnosisEdit(
  model: FormModel,
  saved: HeldEncounter,
  planned: PlannedDiagnosis[],
): NonNullable<EditPlan['diagnoses']> {
  const byId = byPlace(model, everyQuestion(model));
  const left = (saved.diagnoses ?? []).filter(
    (each) =>
      each.namespace === FORM_FIELD_NAMESPACE &&
      each.path !== null &&
      questionAt(byId, each.path)?.question.save === 'diagnosis',
  );
  const add = planned.filter((wanted) => {
    const at = left.findIndex(
      (each) => each.path === wanted.path && each.concept === wanted.concept,
    );
    if (at >= 0) left.splice(at, 1);
    return at < 0;
  });
  return {
    void: left.map((each) => ({
      uuid: each.uuid,
      path: each.path as string,
      concept: each.concept ?? '',
    })),
    add,
  };
}

/**
 * What becomes of the orders of the tests the form lists. A test still chosen keeps its orders,
 * whoever placed them and whatever the date now is; one no longer chosen has them struck out,
 * unless the laboratory has begun one, which stops the whole edit.
 */
function orderEdit(
  model: FormModel,
  saved: HeldEncounter,
  planned: PlannedOrder[],
  stops: SaveStop[],
): NonNullable<EditPlan['orders']> {
  const questions = everyQuestion(model).filter((each) => each.question.save === 'testOrder');
  const chosen = new Set(planned.map((each) => each.concept));
  const struck: { uuid: string; concept: string }[] = [];
  const held = (saved.orders ?? []).filter((each) => !each.stopped);
  for (const each of held) {
    if (chosen.has(each.concept)) continue;
    const listing = questions.find((one) =>
      one.question.answers.some((test) => test.concept === each.concept),
    );
    if (listing === undefined) continue;
    if (each.begun) {
      const test = listing.question.answers.find((one) => one.concept === each.concept);
      stops.push({
        question: listing.question.id,
        address: listing.question.id,
        kind: 'orderBegun',
        message: `${test?.label.trim() || each.display} has been begun by the laboratory and cannot be removed here. Speak to the laboratory.`,
      });
    } else struck.push({ uuid: each.uuid, concept: each.concept });
  }
  const have = new Set(held.map((each) => each.concept));
  return { void: struck, add: planned.filter((each) => !have.has(each.concept)) };
}

/**
 * The plan of an edit: what to void, replace, add and keep, so that what the backend holds is what
 * the state now says. `state` must be `workOut` of `answers`, and `saved` what the backend holds.
 * Nothing changed at all gives `{ nothingChanged: true }` and nothing is to be sent (D7); a
 * different provider is planned beside the rest (section 18b, item 6); a changed date or location is allowed and the plan says
 * beforehand that the server saves every answer again (D3).
 */
export function planEdit(
  model: FormModel,
  state: FormState,
  answers: Readonly<Record<string, Value>>,
  held: HeldEncounter,
  now: Now,
  /** The person's details as shown when the form was opened, by attribute type. */
  details?: Readonly<Record<string, string>>,
  conceptIds?: ConceptIds,
): EditResult {
  const saved = heldAsWritten(held, conceptIds);
  // What the form never asks stays as the encounter holds it, whoever opens it, and whenever.
  const unasked = unaskedFields(model, state.questions);
  const [holds] = saved.providers;
  const taken: Unasked = {
    ...(unasked.has('date') ? { date: encounterDay(saved.instant) } : {}),
    ...(unasked.has('place') && saved.location !== null ? { place: saved.location } : {}),
    ...(unasked.has('provider') && holds ? { provider: holds.provider } : {}),
  };
  const fields = details === undefined ? {} : { details };
  const parts = planParts(model, state, answers, fields, now, false, taken);
  const stops = [...parts.stops];
  const orders = orderEdit(model, saved, parts.orders, stops);
  const [only] = saved.providers;
  if (parts.provider !== null && saved.providers.length !== 1)
    stops.push({
      kind: 'encounterField',
      message: `this encounter holds ${String(saved.providers.length)} providers; changing the provider here is not built`,
    });
  const changedProvider =
    parts.provider !== null && only !== undefined && only.provider !== parts.provider;
  if (changedProvider && (only.uuid === undefined || only.role === null))
    stops.push({
      kind: 'encounterField',
      message:
        'the server did not say which row the provider is; changing the provider here is not built',
    });
  if (stops.length > 0 || parts.date === null || parts.location === null || parts.provider === null)
    return { planned: false, stops };
  if (!state.canSave)
    return {
      planned: false,
      stops: [{ kind: 'check', message: 'the state says the form cannot be saved' }],
    };

  // The encounter's own fields: only what changed.
  const encounter: EncounterChange = {};
  const day = parts.date.kind === 'day' ? parts.date.sent : encounterDay(parts.date.sent);
  if (encounterDay(saved.instant) !== day) encounter.date = parts.date;
  if (saved.location !== parts.location) encounter.location = parts.location;
  if (changedProvider && only.uuid !== undefined && only.role !== null)
    encounter.provider = { provider: parts.provider, role: only.role, strike: only.uuid };
  const fieldChanged = encounter.date !== undefined || encounter.location !== undefined;

  const diagnoses = diagnosisEdit(model, saved, parts.diagnoses);
  if (encounter.provider !== undefined && diagnoses.void.length > 0)
    return {
      planned: false,
      stops: [{ kind: 'encounterField', message: PROVIDER_WITH_STRUCK_DIAGNOSIS }],
    };
  // What is saved beside the observations: absent where there is nothing to do.
  const beside: Pick<EditPlan, 'diagnoses' | 'orders' | 'details'> = {
    ...(diagnoses.void.length + diagnoses.add.length === 0 ? {} : { diagnoses }),
    ...(orders.void.length + orders.add.length === 0 ? {} : { orders }),
    ...(parts.details.length === 0 ? {} : { details: parts.details }),
  };
  const nothingBeside = Object.keys(beside).length === 0;

  // The answers: every held one of O4's is matched by path and concept to what is wanted now.
  const wanted: Wanted[] = [];
  const want = (observation: PlannedObservation, group: string | null): void => {
    wanted.push({ planned: observation, group });
    for (const member of observation.members ?? []) want(member, observation.path);
  };
  for (const top of parts.observations) want(top, null);
  // The groups a held group is inside, outermost first: an edit of a member of it is sent inside them.
  const groupOf = new Map(saved.observations.map((each) => [each.uuid, each.group]));
  const aboveOf = (group: string | null): { above?: string[] } => {
    const above: string[] = [];
    for (let at = group === null ? null : groupOf.get(group); at; at = groupOf.get(at))
      above.unshift(at);
    return above.length === 0 ? {} : { above };
  };
  // A held observation is one wanted only in the group it is planned in, and only where that very
  // held group is kept. A group held in the wrong place is struck out and added again, though its
  // path is the same, and nothing under it may be kept. A group is planned before its members, so
  // it has been matched by the time they are looked for.
  const heldGroups = new Map<string, string>();
  const tied = (item: Wanted, held: HeldObservation): boolean =>
    item.group === null ? held.group === null : held.group === heldGroups.get(item.group);
  const left = new Map<string, HeldObservation[]>();
  for (const each of saved.observations) {
    if (each.namespace !== FORM_FIELD_NAMESPACE || each.path === null) continue;
    const at = keyOf(each.path, each.concept);
    left.set(at, [...(left.get(at) ?? []), each]);
  }
  const keep: string[] = [];
  const keptAs = new Map<string, { planned: PlannedObservation; held: HeldObservation }>();
  const replace: Replacement[] = [];
  const add: (PlannedObservation & { inGroup?: string; above?: string[] })[] = [];
  const unmatched: Wanted[] = [];
  for (const item of wanted) {
    const candidates = left.get(keyOf(item.planned.path, item.planned.concept)) ?? [];
    const at = candidates.findIndex(
      (each) =>
        tied(item, each) &&
        sameValue(item.planned, each.value) &&
        sameDay(item.planned, each, saved.instant),
    );
    if (at < 0) {
      unmatched.push(item);
      continue;
    }
    const [match] = candidates.splice(at, 1);
    if (match) {
      keep.push(match.uuid);
      keptAs.set(match.uuid, { planned: item.planned, held: match });
      if (item.planned.kind === 'group') heldGroups.set(item.planned.path, match.uuid);
    }
  }
  // What is left held has no place in the form now: voided, a removed row's group and members too (D1).
  const addedGroups = new Set<string>();
  for (const item of unmatched) {
    const { path, concept, value, kind } = item.planned;
    const others = left.get(keyOf(path, concept)) ?? [];
    const at = others.findIndex((each) => tied(item, each));
    const [other] = at < 0 ? [] : others.splice(at, 1);
    if (other === undefined) {
      // A member of a group that is itself new is added with its group, a group among them too.
      const within = item.group !== null && addedGroups.has(item.group);
      if (kind === 'group') addedGroups.add(path);
      if (within) continue;
      const inGroup = item.group === null ? undefined : heldGroups.get(item.group);
      add.push(
        inGroup === undefined ? item.planned : { ...item.planned, inGroup, ...aboveOf(inGroup) },
      );
      continue;
    }
    if (value === null) {
      keep.push(other.uuid);
      heldGroups.set(path, other.uuid);
      continue;
    }
    replace.push({
      uuid: other.uuid,
      path,
      concept,
      kind,
      value,
      ...(item.planned.date === undefined ? {} : { date: item.planned.date }),
      group: other.group,
      ...aboveOf(other.group),
    });
  }
  const voided: Voiding[] = [...left.values()]
    .flat()
    .map((each) => ({ uuid: each.uuid, path: each.path, group: each.group }));

  if (fieldChanged && voided.length === 0 && replace.length === 0 && add.length === 0)
    // The server saves every answer again under the new date or location (trial 17), so nothing
    // is listed to void, replace or add; each old one is struck out and each new one points back.
    // An answer's own date on another day is kept by the server, and one on the form's old day
    // moves with the form's. No answer is named beside the date, one with its own date neither: a
    // request that does both and names a member of a group loses or doubles readings (section 19).
    return {
      planned: true,
      edit: {
        void: [],
        replace: [],
        add: [],
        keep: [],
        encounter,
        words: [DATE_OR_LOCATION_WORDS],
        ...beside,
      },
    };
  if (
    nothingBeside &&
    voided.length === 0 &&
    replace.length === 0 &&
    add.length === 0 &&
    !fieldChanged &&
    encounter.provider === undefined
  )
    return { nothingChanged: true };
  // A date or location changed together with an answer: sent as way (b) (specs/o4-forms-s4-amendment.md,
  // part 0a, Q1). The server remakes every observation under the new date, so each kept one is sent
  // again by its own identity with its own value; one request, all or nothing. A group is not
  // listed: its members are, and the server remakes the group with them.
  if (fieldChanged) {
    const again: Replacement[] = [];
    for (const uuid of keep) {
      const kept = keptAs.get(uuid);
      if (kept === undefined || kept.planned.kind === 'group') continue;
      const held = kept.held.value;
      if (held === null) continue;
      // A place comes back as its record and is sent as its id.
      const value =
        kept.planned.kind === 'text'
          ? placeId(held)
          : kept.planned.kind === 'time'
            ? clockOf(String(held))
            : held;
      again.push({
        uuid,
        path: kept.planned.path,
        concept: kept.planned.concept,
        kind: kept.planned.kind,
        value,
        ...(kept.planned.date === undefined ? {} : { date: kept.planned.date }),
        group: kept.held.group,
        ...aboveOf(kept.held.group),
      });
    }
    const resent = new Set(again.map((each) => each.uuid));
    return {
      planned: true,
      edit: {
        void: voided,
        replace: [...replace, ...again],
        add,
        keep: keep.filter((uuid) => !resent.has(uuid)),
        encounter,
        words: [DATE_OR_LOCATION_WORDS],
        ...beside,
      },
    };
  }
  return {
    planned: true,
    edit: {
      void: voided,
      replace,
      add,
      keep,
      encounter,
      words: [],
      ...beside,
    },
  };
}

/**
 * The requests one edit is sent in, in their order, each only after the one before is taken
 * (docs/forms/nested-groups-finding.md, at the top of the repository, section 19, part 1, and section
 * 17, part 3):
 *
 * 1. the observations and the provider;
 * 2. the diagnoses and the test orders, in a request of their own only where the edit truly changes
 *    a held answer's value or own date: otherwise they ride in the first;
 * 3. the date and the place alone, where either changed and anything else did.
 *
 * An answer the plan sends again only because the date changed is no change: each replacement's value
 * and own date are compared with what `held`, the encounter the plan was made against, holds.
 */
export function requestsOf(
  edit: EditPlan,
  held: HeldEncounter,
  conceptIds?: ConceptIds,
): EditPlan[] {
  const saved = heldAsWritten(held, conceptIds);
  const holds = new Map(saved.observations.map((each) => [each.uuid, each]));
  const changed = edit.replace.some((each) => {
    const was = holds.get(each.uuid);
    // Only the kind, the value and the own date are compared, which a replacement has.
    const as = each as unknown as PlannedObservation;
    return was === undefined || !sameValue(as, was.value) || !sameDay(as, was, saved.instant);
  });
  const { date, location, provider } = edit.encounter;
  const { diagnoses, orders, ...rest } = edit;
  const rows = (of: { void: unknown[]; add: unknown[] } | undefined): number =>
    (of?.void.length ?? 0) + (of?.add.length ?? 0);
  const beside = rows(diagnoses) + rows(orders);
  const apart =
    (date !== undefined || location !== undefined) &&
    (changed || provider !== undefined || edit.void.length + edit.add.length + beside > 0);
  const first: EditPlan = apart
    ? { ...edit, encounter: provider === undefined ? {} : { provider }, words: [] }
    : edit;
  const nothing = { void: [], replace: [], add: [], keep: [] };
  const requests: EditPlan[] = [first];
  if (changed && beside > 0) {
    requests[0] = { ...rest, encounter: first.encounter, words: first.words };
    requests.push({
      ...nothing,
      encounter: {},
      words: [],
      ...(diagnoses === undefined ? {} : { diagnoses }),
      ...(orders === undefined ? {} : { orders }),
    });
  }
  if (apart)
    requests.push({
      ...nothing,
      encounter: {
        ...(date === undefined ? {} : { date }),
        ...(location === undefined ? {} : { location }),
      },
      words: edit.words,
    });
  return requests;
}

// ---- Naming the answer the backend refused.

/**
 * After the backend refused a save with no word of which answer (trial 2), each planned answer that
 * lies outside its concept's own limits or breaks its whole-numbers rule (D2). It can only be one a
 * correction set aside in the state. None found: an empty list, and the caller gives the server's
 * message and says the server did not say which answer.
 */
export function nameRefused(model: FormModel, plan: SavePlan): SaveStop[] {
  const byId = new Map(everyQuestion(model).map((each) => [each.question.id, each.question]));
  const stops: SaveStop[] = [];
  const look = (observation: PlannedObservation): void => {
    for (const member of observation.members ?? []) look(member);
    const answered = byId.get(observation.question);
    if (observation.kind === 'coded' && answered?.dictionary?.noAnswers === true) {
      const { row, outerRows } = observation;
      stops.push({
        question: observation.question,
        ...(row === undefined ? {} : { row }),
        ...(outerRows === undefined ? {} : { outerRows }),
        address: addressAt(observation.question, rowsOfPlanned(observation)),
        kind: 'check',
        message: `${answered.label || answered.id}: the server does not take an answer to this question`,
      });
    }
    if (observation.kind !== 'number' || typeof observation.value !== 'number') return;
    const question = byId.get(observation.question);
    const dictionary = question?.dictionary;
    if (!question || !dictionary) return;
    const address = addressAt(observation.question, rowsOfPlanned(observation));
    const base = {
      question: observation.question,
      ...(observation.row === undefined ? {} : { row: observation.row }),
      ...(observation.outerRows === undefined ? {} : { outerRows: observation.outerRows }),
      address,
    };
    const label = question.label || question.id;
    if (dictionary.wholeNumber === true && !Number.isInteger(observation.value))
      stops.push({
        ...base,
        kind: 'wholeNumber',
        message: `${label}: ${String(observation.value)} is not a whole number, which the dictionary asks for`,
      });
    else if (
      (dictionary.low !== undefined && observation.value < dictionary.low) ||
      (dictionary.high !== undefined && observation.value > dictionary.high)
    )
      stops.push({
        ...base,
        kind: 'limits',
        message: `${label}: ${String(observation.value)} is outside the dictionary's limits, ${String(dictionary.low ?? '')} to ${String(dictionary.high ?? '')}`,
      });
  };
  for (const observation of plan.observations) look(observation);
  return stops;
}

// ---- An answer of a kind the server does not take (S10-Ga).

export interface CannotTake {
  address: string;
  why: 'noAnswer' | 'textOnList' | 'numberOnList' | 'dateOnTime' | 'textOnNumber';
}

/**
 * The planned answers the server cannot take, by the kind of answer it holds each concept with, in
 * the form's order. A concept it says nothing of is not judged. Asked after a refusal only.
 */
export function cannotTake(
  plan: SavePlan,
  datatypes: Readonly<Record<string, string>>,
): CannotTake[] {
  const out: CannotTake[] = [];
  const why = (observation: PlannedObservation): CannotTake['why'] | null => {
    const held = datatypes[observation.concept]?.toLowerCase();
    const { kind, value } = observation;
    if (held === 'n/a') return 'noAnswer';
    if (held === 'coded' && (kind === 'text' || kind === 'time')) return 'textOnList';
    if (held === 'coded' && kind === 'number') return 'numberOnList';
    if (held === 'time' && (kind === 'date' || kind === 'datetime')) return 'dateOnTime';
    if (held === 'numeric' && kind === 'text' && !NUMBER_WRITTEN.test(String(value)))
      return 'textOnNumber';
    return null;
  };
  const look = (observation: PlannedObservation): void => {
    if (observation.members) {
      observation.members.forEach(look);
      return;
    }
    const found = why(observation);
    if (found === null) return;
    // The address the screen knows it by, from the place it is saved at.
    const { path } = observation;
    const rows = rowsOfPlanned(observation);
    const after = rows.map((row) => `-${String(row)}`).join('');
    const place = path
      .slice(FORM_FIELD_NAMESPACE.length + 1, path.length - after.length)
      .replace(new RegExp(`${TWIN_PLACE_MARK}(\\d+)$`), `${TWIN_MARK}$1`);
    out.push({ address: addressAt(place, rows), why: found });
  };
  plan.observations.forEach(look);
  return out;
}

// ---- Not saving twice.

type Standing = 'sending' | 'saved';
const standing = new WeakMap<object, Standing>();

/**
 * Sends a plan once. A second call with the same plan sends nothing and says it is already saved
 * (S3-9; the backend does not prevent a double save, trial 10). A send the backend refused (a result
 * with `ok: false`, or one that throws) does not count: the person may try again.
 */
export async function saveOnce<T>(
  plan: SavePlan,
  send: (plan: SavePlan) => Promise<T>,
): Promise<T | { ok: false; alreadySaved: true; message: string }> {
  if (standing.has(plan))
    return {
      ok: false,
      alreadySaved: true,
      message: 'This form is already saved (or being saved now); nothing was sent again.',
    };
  standing.set(plan, 'sending');
  let result: T;
  try {
    result = await send(plan);
  } catch (error) {
    standing.delete(plan);
    throw error;
  }
  if ((result as { ok?: unknown } | null)?.ok === false) standing.delete(plan);
  else standing.set(plan, 'saved');
  return result;
}

// ---- The look before a second sending (specs/o4-forms-s4-amendment.md, Q6).

export type LookOutcome =
  | { outcome: 'foundSame'; encounter: HeldEncounter }
  | { outcome: 'foundOther'; encounters: HeldEncounter[] }
  | { outcome: 'notFound' };

/**
 * After a sending that was not answered, what the search at the plan's instant found, each read
 * back: none is `notFound` (the form may be sent); one the same as the plan is `foundSame` (it was
 * saved); any found and none the same is `foundOther` (nothing is sent). Every one is compared.
 */
export function lookFor(plan: SavePlan, found: HeldEncounter[]): LookOutcome {
  const same = found.find((each) => compareSaved(plan, each).same);
  if (same !== undefined) return { outcome: 'foundSame', encounter: same };
  if (found.length > 0) return { outcome: 'foundOther', encounters: found };
  return { outcome: 'notFound' };
}
