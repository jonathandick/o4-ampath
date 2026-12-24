// What sprint 9's core checks need (specs/o4-forms-s9-amendment.md as mended in its part 0a;
// the design note, section 22e, item 4), typed from those two alone; the
// engine's code was not read, but for the names and parameters of the functions a check calls.
//
// NINE, the amendment's made-up form, is made a piece at a time: `eightOf(...)` with the questions
// given, lifted word for word from the AMPATH form a row names, or made up. Every person is made up.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import {
  dictionary,
  forms,
  numberQuestion,
  repoRoot,
  type FormModel,
  type FormReport,
} from './forms.js';
import type { Comparison, HeldObservation } from './save.js';
import {
  NOW,
  engine,
  held6,
  type Answers,
  type EditResult6,
  type Held6,
  type Plan6,
  type Work,
} from './s6.js';
import { fill7, openedAgain, without, type Json, type State7, type With } from './s7.js';
import { allLifted } from './s8.js';

export const SIGN_IN = 'poc surgical safety checklist (sign in) form v1.0.json';
export const SIGN_OUT = 'poc surgical safety checklist (sign out) form v1.0.json';
export const DIALYSIS = 'poc intra-dialytic monitoring tool v1.0.json';
export const SGBV = 'poc sgbv encounter form v1.0.json';
export const DISCHARGE = 'poc inpatient discharge form v1.0.json';
export const NCD = 'poc ncd encounter form v1.1.json';
export const ANC_INITIAL = 'poc anc initial visit form v1.0.json';
export const DEFAULTER = 'poc defaulter tracing form v1.2.json';

/** One question of an AMPATH form, word for word. */
export function oneOf(file: string, id: string): Json {
  const [found] = allLifted(file, id);
  if (!found) throw new Error(`${file} has no ${id}`);
  return found;
}

// ---- A time of day.

/** AMPATH's "START TIME" and "END TIME", both held as times in its dictionary. */
export const START_TIME = 'a89ece64-1350-11df-a1f1-0026b9348838';
export const END_TIME = 'a89ecf22-1350-11df-a1f1-0026b9348838';
export const NOT_A_TIME = 'Enter a time from 00:00 to 23:59, for example 14:05.';
export const timeQuestion = (id: string, concept = START_TIME, extra: Json = {}): Json => ({
  label: `Made-up time ${id}`,
  type: 'obs',
  id,
  questionOptions: { rendering: 'time', concept },
  ...extra,
});
/** What the server gives for a time it was sent: the time after a day that means nothing. */
export const asServerWrites = (time: string, offset = '+0000'): string =>
  `1970-01-01T${time}:00.000${offset}`;
/** What the server would hold for a plan, its times as the server writes them (trials 7 and 9). */
export function heldWithTimes(plan: Plan6, offset?: string): Held6 {
  const held = held6(plan);
  held.observations = held.observations.map((o): HeldObservation =>
    [START_TIME, END_TIME].includes(o.concept) && typeof o.value === 'string'
      ? { ...o, value: asServerWrites(o.value.slice(0, 5), offset) }
      : o,
  );
  return held;
}
/** Runs `fn` with the clock of the process in each of three zones, as a browser's would be. */
export async function inZones(fn: (zone: string) => Promise<void> | void): Promise<void> {
  const was = process.env['TZ'];
  try {
    for (const zone of ['UTC', 'Africa/Nairobi', 'America/New_York']) {
      process.env['TZ'] = zone;
      const here = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (here !== zone) throw new Error(`the clock is in ${here}, not ${zone}`);
      await fn(zone);
    }
  } finally {
    if (was === undefined) delete process.env['TZ'];
    else process.env['TZ'] = was;
  }
}

// ---- A note of the same visit.

/** The clinical addendum's encounter type, and "Investigation results received". */
export const ADDENDUM = '4e346fd8-d326-4399-aa4f-a0c0b489f029';
export const RESULTS = '7b64016c-ae2d-4ec1-bdc1-e920b0e94b9d';
export const RESULTS_ID = 'investigationResultsReceived';
export const HISTORICAL = 'pages.sections.questions.historicalExpression';
export interface NoteGiven {
  text: string;
  instant: string;
  from: string;
}
export type State9 = State7 & { note?: NoteGiven | 'failed' };

// ---- A text question, for rules that ask about a text.

export const textQuestion = (id: string, extra: Json = {}): Json => ({
  label: `Made-up text ${id}`,
  type: 'obs',
  id,
  questionOptions: { rendering: 'text', concept: RESULTS },
  ...extra,
});

// ---- Ids of any shape.

/** An id of a length, made up for these checks; none is the beginning of another. */
export const idOf = (length: number, mark: string): string =>
  `${mark}${String(length)}-${'o4nine-'.repeat(6)}`.slice(0, length);
export type Entry = Record<string, unknown>;
/** The dictionary's concepts and the made-up ones given. */
export const withConcepts = (more: Record<string, Entry>): unknown => ({
  ...(dictionary as Json),
  concepts: { ...(dictionary as { concepts: Record<string, Entry> }).concepts, ...more },
});
export const NUMBER_ENTRY: Entry = { source: 'server', datatype: 'Numeric', allowDecimal: false };
export const numberOn = (id: string, concept: string): Json =>
  numberQuestion(id, { questionOptions: { rendering: 'number', concept } });
export function readWith(
  form: unknown,
  handed: unknown,
): { model: FormModel | null; report: FormReport } {
  return forms.readForm(JSON.stringify(form), handed);
}
/** `conceptsNamed(fileText)`, named by section 22e, item 4. */
export function conceptsNamed(text: string): string[] {
  const f = (forms as unknown as { conceptsNamed?: (text: string) => string[] }).conceptsNamed;
  if (typeof f !== 'function') throw new Error('@o4/forms has no conceptsNamed (section 22e, 4)');
  return f(text);
}

/** The id as the form writes it, to the server's own. */
export type ConceptIds = Record<string, string>;
/**
 * The three functions that read what is held, each handed `conceptIds`. Section 22e says that they
 * take it and not where: here it is the last thing handed (e2e/forms/README.md, sprint 9).
 */
interface WithIds {
  readAnswers(model: FormModel, held: Held6, conceptIds: ConceptIds): Answers;
  compareSaved(plan: Plan6, held: Held6, conceptIds: ConceptIds): Comparison;
  planEdit(
    model: FormModel,
    state: Work['state'],
    answers: Answers,
    held: Held6,
    now: typeof NOW,
    details: Record<string, string> | undefined,
    conceptIds: ConceptIds,
  ): EditResult6;
}
export const byIds = engine as unknown as WithIds;
/** The held encounter opened to edit, `sets` laid over it, and planned, the ids handed throughout. */
export function editByIds(
  model: FormModel,
  held: Held6,
  sets: Answers[],
  conceptIds: ConceptIds,
  enc: Answers,
  how: With & { now?: typeof NOW } = {},
): { opened: Answers; result: EditResult6 } {
  const opened = { ...byIds.readAnswers(model, held, conceptIds), ...enc };
  const work = fill7(model, [opened, ...sets], { ...how, facts: { ...how.facts, conceptIds } });
  const now = how.now ?? NOW;
  return {
    opened,
    result: byIds.planEdit(model, work.state, work.answers, held, now, undefined, conceptIds),
  };
}

// ---- The forms in use, by the survey's own table.

const SURVEY = 'docs/proposals/survey-ampath-forms-in-use-22-dec.md';
/** The files of the forms the survey found likely in use. */
export function formsInUse(): string[] {
  const rows = readFileSync(path.join(repoRoot, SURVEY), 'utf8')
    .split('\n')
    .map((line) => line.split('|').map((cell) => cell.trim()))
    .filter((cells) => /^\d+$/.test(cells[1] ?? '') && cells[7] === 'Likely in use');
  return rows.map((cells) => `${cells[2] ?? ''}.json`);
}
export { openedAgain, without };
