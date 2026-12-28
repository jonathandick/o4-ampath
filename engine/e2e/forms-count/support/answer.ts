// The new count's rule of answering (the design note, section 22i, item 3):
// pure functions, no backend, no clock. The same on every run, and never different for one form by
// name. Written from that section and from the names the core exports; the engine's code was not read.
import type { FormModel, Question } from '../../forms/support/forms.js';
import type { CalendarDate, FormState, QuestionState, Value } from '../../forms/support/state.js';

/** The state's fields that section 22i leans on, beside sprint 2's (the core's own words for them). */
export interface AskedState extends QuestionState {
  greyed?: string[];
  notOffered?: string[];
  emptied?: true;
}
/** What the server lists, by the data layer's own calls, asked once for the whole run or the form. */
export interface Listed {
  providers: string[];
  places: string[];
  /** The first found for the letter "a", by the classes the screen searches in. */
  drug: string[];
  problem: string[];
  diagnosis: string[];
  /** A concept's own answers, by concept. */
  conceptAnswers: Record<string, string[]>;
  /** What kind of answer the server says each concept holds. */
  datatypes: Record<string, string>;
  /** Whether the server holds a concept at all. */
  holds: (concept: string) => boolean;
}
export interface Days {
  today: string;
  yesterday: string;
  visitBegan: string;
}

export const SENTENCE = 'Synthetic answer for the forms count.';
export const PICTURE = 'synthetic.png';
/** A made-up telephone number, for a text box that takes nothing else. */
export const PHONE = '0700000000';
/** How far ahead a date is offered, where the form refuses every day up to today. */
const AHEAD_DAYS = 30;
const once = (values: Value[]): Value[] =>
  values.filter((v, i) => values.findIndex((o) => JSON.stringify(o) === JSON.stringify(v)) === i);

/** The tighter of the form's limits and the dictionary's. */
function limitsOf(q: Question): { low?: number; high?: number; decimals: boolean } {
  const of = (v: unknown): number[] => (typeof v === 'number' ? [v] : []);
  const said = (q['dictionary'] ?? {}) as { low?: number; high?: number; wholeNumber?: boolean };
  const lows = [...of(q.settings['min']), ...of(said.low)];
  const highs = [...of(q.settings['max']), ...of(said.high)];
  const places = q.settings['decimalPlaces'];
  return {
    ...(lows.length ? { low: Math.max(...lows) } : {}),
    ...(highs.length ? { high: Math.min(...highs) } : {}),
    decimals:
      said.wholeNumber !== true &&
      (q.kind === 'decimal' || (typeof places === 'number' && places > 0)),
  };
}
function numbers(q: Question): Value[] {
  const { low, high, decimals } = limitsOf(q);
  const step = decimals ? 10 : 1;
  const middle =
    low === undefined || high === undefined
      ? []
      : [Math.floor(((low + high) / 2) * step + 1e-9) / step];
  return once([...middle, ...(low === undefined ? [] : [low]), ...(high === undefined ? [] : [high]), 1]); // prettier-ignore
}
const ahead = (today: string): string =>
  new Date(Date.parse(today) + AHEAD_DAYS * 86_400_000).toISOString().slice(0, 10);
/** Those of a list that the question allows as worked out and the server holds, in its order. */
function choosable(q: Question, asked: AskedState, listed: Listed): string[] {
  const shut = new Set([...(asked.greyed ?? []), ...(asked.notOffered ?? [])]);
  return q.answers.map((a) => a.concept).filter((c) => !shut.has(c) && listed.holds(c));
}

/** An answer's own date, by its address (`date_<the answer's address>`). */
export const isOwnDate = (address: string): boolean => address.startsWith('date_');
/** The encounter's date can be set by her: drawn as a date, and not locked. */
export const canBeDated = (q: Question, asked: QuestionState): boolean =>
  q.save === 'encounterDatetime' && q.kind === 'date' && asked.enterable;

/** Every answer the rule tries for a question, in order. Empty: there is nothing to give. */
export function triesFor(q: Question, asked: AskedState, listed: Listed, days: Days): Value[] {
  if (isOwnDate(asked.address) && q.save !== 'encounterDatetime')
    return once([days.yesterday, days.today, days.visitBegan]);
  if (q.save === 'encounterDatetime') return canBeDated(q, asked) ? [days.yesterday] : [];
  if (q.save === 'encounterProvider') return listed.providers.slice(0, 1);
  if (q.save === 'encounterLocation') return listed.places.slice(0, 1);
  const several = q.valueType === 'codedList' || q.kind === 'repeating';
  const as = (concepts: string[]): Value[] => concepts.map((c) => (several ? [c] : c));
  if (q.save === 'diagnosis') return as(listed.diagnosis.slice(0, 1));
  const choices = q.settings['numberChoices'] as { value: number }[] | undefined;
  if (choices) return choices.map((c) => c.value);
  switch (q.kind) {
    case 'number':
    case 'decimal':
      return numbers(q);
    case 'date':
      // A day ahead is tried last: a day to come back on.
      return once([days.yesterday, days.today, days.visitBegan, ahead(days.today)]);
    case 'datetime':
      return [`${days.yesterday}T10:30`];
    case 'time':
      return ['10:30'];
    case 'text':
    case 'textarea':
      // The box will say that the answer is kept as a number (S10-Gc), and a nurse reads the box.
      return listed.datatypes[q.concept ?? ''] === 'Numeric' ? ['30'] : [SENTENCE, '30', PHONE];
    case 'file':
      return [PICTURE];
    case 'encounter-location':
      return listed.places.slice(0, 1);
  }
  if (q.answers.length > 0) return as(choosable(q, asked, listed));
  switch (q.kind) {
    case 'drug':
      return as(listed.drug.slice(0, 1));
    case 'problem':
      return as(listed.problem.slice(0, 1));
    case 'remote-select':
      return as(listed.diagnosis.slice(0, 1));
    case 'ui-select-extended':
      // The one kind of a person's detail drawn so is a place (section 20, item 4).
      return q.save === 'personAttribute' ? listed.places.slice(0, 1) : [];
  }
  return as((listed.conceptAnswers[q.concept ?? ''] ?? []).slice(0, 1));
}
/** The next answer after those tried, or none. */
export const nextAnswer = (
  q: Question,
  asked: AskedState,
  listed: Listed,
  days: Days,
  tried: number,
): Value | undefined => triesFor(q, asked, listed, days)[tried];

// ---- A form answered, pass after pass.

export type Answers = Record<string, Value>;
export interface Core {
  workOut(model: FormModel, input: Record<string, unknown>): FormState;
  dropHidden(answers: Answers, state: FormState): Answers;
  questionKeys(model: FormModel): Map<Question, string>;
}
export interface Filling {
  model: FormModel;
  core: Core;
  listed: Listed;
  days: Days;
  /** What the core is handed beside the answers and the encounter's date: the patient, the visit … */
  input: Record<string, unknown>;
}
export interface Filled {
  state: FormState;
  answers: Answers;
  /** What the machine answered, by address, of the questions shown at the end. */
  given: Map<string, Value>;
  /** The day of the encounter: yesterday, or today where the form cannot be dated. */
  day: string;
  datedTodayOnly: boolean;
  passes: number;
}
export type AnswerFailure =
  | { cause: 'neverSettles'; address: string }
  | { cause: 'noAnswerTaken'; address: string; tried: Value[]; said: string };
/** How many passes may answer something not answered before. Trying again is bounded by the tries. */
export const PASSES = 20;

export const calendar = (day: string): CalendarDate => {
  const [year = 0, month = 0, date = 0] = day.split('-').map(Number);
  return { year, month, day: date };
};
/** Each question of the form by what an address calls it. */
export function byKey(model: FormModel, core: Core): Map<string, Question> {
  return new Map([...core.questionKeys(model)].map(([q, key]) => [key, q]));
}
/** The question an address stands for: itself, its row's, or the one whose own date it is. */
export function questionAt(keys: Map<string, Question>, address: string): Question | undefined {
  const key = address.replace(/(?:#\d+)+$/, '');
  return keys.get(key) ?? keys.get(key.replace(/^date_/, ''));
}
export const isEmpty = (value: unknown): boolean =>
  value === null || value === undefined || value === '' || (Array.isArray(value) && !value.length);
/** A group and a row hold questions and take no answer; a list of diagnoses or of tests does. */
export const takesAnAnswer = (q: Question): boolean =>
  q.save !== 'obsGroup' && !['group', 'workspace-launcher'].includes(q.kind);

/**
 * The addresses a nurse sees. The state says of a question in a hidden group that it is shown, and of
 * the group that it is not: so a question is seen where it is shown and every group it stands in is.
 */
export function seen(state: FormState, keys: Map<string, Question>): Set<string> {
  const groupOf = new Map<Question, Question>();
  const keyOf = new Map([...keys].map(([key, q]) => [q, key]));
  for (const q of keys.values()) for (const inside of q.questions) groupOf.set(inside, q);
  const at = new Map(state.questions.map((s) => [s.address, s]));
  const out = new Set<string>();
  for (const s of state.questions) {
    let isSeen = s.shown;
    const own = questionAt(keys, s.address);
    // An answer's own date is seen where the answer is.
    if (own && isOwnDate(s.address))
      isSeen &&= at.get(s.address.slice('date_'.length))?.shown ?? true;
    for (let g = own && groupOf.get(own); g && isSeen; g = groupOf.get(g)) {
      const key = keyOf.get(g) ?? g.id;
      isSeen = (at.get(key) ?? at.get(`${key}#${String(s.row ?? 0)}`))?.shown ?? true;
    }
    if (isSeen) out.add(s.address);
  }
  return out;
}

/** One row for every question that repeats: the row a form opens with, or one added. */
export function oneRowEach(model: FormModel, core: Core): Record<string, number[]> {
  const rows: Record<string, number[]> = {};
  for (const [q, key] of core.questionKeys(model))
    if (q.kind === 'repeating' && q.save === 'obsGroup') rows[key] = rows[q.id] = [0];
  // A repeating group inside a row is told by its id and that row (`inner#0`).
  const within = (list: Question[], inRow: boolean): void => {
    for (const q of list) {
      const repeats = q.kind === 'repeating' && q.save === 'obsGroup';
      if (repeats && inRow) rows[`${q.id}#0`] = [0];
      within(q.questions, inRow || repeats);
    }
  };
  for (const page of model.pages)
    for (const section of page.sections) within(section.questions, false);
  return rows;
}

/**
 * Answers every question that is shown and can be typed in, in the form's own order, works the form
 * out again, and answers what is newly asked, until nothing new is asked. An answer that the
 * question itself refuses gives way to the next try; one it does not refuse is never changed. A
 * question whose tries run out goes through them once more, since the answer that refused an earlier
 * one may have changed since (two answers that the form says exclude each other).
 */
export function answerForm(f: Filling): Filled | AnswerFailure {
  const { model, core, listed, days } = f;
  const keys = byKey(model, core);
  const dateKeys = [...keys].filter(([, q]) => q.save === 'encounterDatetime').map(([key]) => key);
  // As it begins on the screen: the question of the encounter's date holds today.
  let answers: Answers = Object.fromEntries(dateKeys.map((key) => [key, days.today]));
  const given = new Map<string, Value>();
  const tried = new Map<string, number>();
  const rows = oneRowEach(model, core);
  const dayOf = (): string => (dateKeys.some((k) => given.has(k)) ? days.yesterday : days.today);
  const work = (): FormState => {
    const state = core.workOut(model, {
      ...f.input,
      rows,
      encounterDate: calendar(dayOf()),
      answers: { ...answers },
    });
    answers = core.dropHidden(answers, state);
    const emptied = (state.questions as AskedState[])
      .filter((s) => s.emptied)
      .map((s) => s.address);
    answers = Object.fromEntries(Object.entries(answers).filter(([a]) => !emptied.includes(a)));
    // Hidden again, it is not answered any more; asked again, it begins at the first try.
    for (const address of [...given.keys()])
      if (!(address in answers)) {
        given.delete(address);
        tried.delete(address);
      }
    return state;
  };
  let state = work();
  let last = '';
  let asking = 0;
  for (let pass = 0; ; pass += 1) {
    const set: [string, Value][] = [];
    const inSight = seen(state, keys);
    for (const asked of state.questions as AskedState[]) {
      const q = questionAt(keys, asked.address);
      if (!q || !inSight.has(asked.address) || !asked.enterable || !takesAnAnswer(q)) continue;
      const { address } = asked;
      const refusals = asked.refused.filter((r) => r.kind !== 'required');
      const answered = given.has(address);
      if (answered && refusals.length === 0) continue;
      if (!answered && !isEmpty(asked.value) && !canBeDated(q, asked)) continue;
      const tries = triesFor(q, asked, listed, days);
      const n = tried.get(address) ?? 0;
      if (n >= tries.length * 2) {
        // A date that is a list, or locked, is not answered: the form is dated today only.
        if (q.save === 'encounterDatetime' && !canBeDated(q, asked)) continue;
        return {
          cause: 'noAnswerTaken',
          address,
          tried: tries,
          said: refusals[0]?.message ?? 'there is nothing to choose',
        };
      }
      tried.set(address, n + 1);
      set.push([address, tries[n % tries.length] ?? null]);
    }
    if (set.length === 0) {
      // Answered while the form could not work it out, and worked out since: no longer hers.
      const workedOut = new Set(
        state.questions.filter((s) => s.calculation?.outcome === 'value').map((s) => s.address),
      );
      return {
        state,
        answers,
        given: new Map([...given].filter(([a]) => inSight.has(a) && !workedOut.has(a))),
        day: dayOf(),
        datedTodayOnly: dayOf() === days.today,
        passes: pass,
      };
    }
    if (set.some(([address]) => !given.has(address)) && (asking += 1) > PASSES + 1) break;
    for (const [address, value] of set) {
      answers[address] = value;
      given.set(address, value);
      last = address;
    }
    state = work();
  }
  return { cause: 'neverSettles', address: last };
}

/** Whether what is held is what was entered. A number and the same digits held as text are the same
 * (S10-Ia, Ib); a list is the same whatever its order; a time is read to the minute. */
export function sameAnswer(entered: Value, held: unknown): boolean {
  if (isEmpty(held)) return isEmpty(entered);
  if (Array.isArray(entered))
    return (
      Array.isArray(held) &&
      JSON.stringify([...entered].sort()) === JSON.stringify([...(held as string[])].sort())
    );
  if (typeof entered === 'number' || typeof held === 'number')
    return String(held).trim() !== '' && Number(held) === Number(entered);
  return entered === held;
}
