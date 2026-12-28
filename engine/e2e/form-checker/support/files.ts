// AMPATH's form files as these checks read them: plain JSON, walked by the checks' own few lines.
// Neither the tool nor the engine's reader is asked. The counts of scenarios 1, 4, 5, 13 and 17 are
// made here from the spec's words, and the tool must agree with them.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { dictionary, formFiles, formText } from '../../forms/support/forms.js';

export type Json = Record<string, unknown>;
export interface RawQuestion {
  raw: Json;
  pointer: string;
  page: string | undefined;
  section: string | undefined;
  id: string | undefined;
  label: string | undefined;
  type: string | undefined;
  rendering: string | undefined;
  concept: string | undefined;
  answers: Json[];
}

const list = (value: unknown): Json[] => (Array.isArray(value) ? (value as Json[]) : []);
const words = (value: unknown): string | undefined =>
  typeof value === 'string' ? value : undefined;

/** Every question of a file, inside groups too, in the file's order. */
export function rawQuestions(form: Json): RawQuestion[] {
  const out: RawQuestion[] = [];
  const walk = (raw: Json, pointer: string, page?: string, section?: string): void => {
    const options = (raw['questionOptions'] ?? {}) as Json;
    out.push({
      raw,
      pointer,
      page,
      section,
      id: words(raw['id']),
      label: words(raw['label']),
      type: words(raw['type']),
      rendering: words(options['rendering']),
      concept: words(options['concept']),
      answers: list(options['answers']),
    });
    list(raw['questions']).forEach((inner, i) =>
      walk(inner, `${pointer}/questions/${String(i)}`, page, section),
    );
  };
  list(form['pages']).forEach((page, p) =>
    list(page['sections']).forEach((section, s) =>
      list(section['questions']).forEach((question, q) =>
        walk(
          question,
          `/pages/${String(p)}/sections/${String(s)}/questions/${String(q)}`,
          words(page['label']),
          words(section['label']),
        ),
      ),
    ),
  );
  return out;
}
export const parsed = (file: string): Json => JSON.parse(formText(file)) as Json;
/** The part of a file that a JSON pointer names. */
export function at(form: unknown, pointer: string): unknown {
  return pointer
    .split('/')
    .slice(1)
    .reduce<unknown>(
      (part, key) => (part as Json | undefined)?.[key.replaceAll('~1', '/').replaceAll('~0', '~')],
      form,
    );
}
/** Files by a test of their own: the names of those that hold a question it accepts. */
export const filesWhere = (holds: (questions: RawQuestion[]) => boolean): string[] =>
  formFiles().filter((file) => holds(rawQuestions(parsed(file))));

export const VISIT_FIELDS = ['encounterDatetime', 'encounterLocation', 'encounterProvider'];
/** The visit's date written as anything but a date (scenario 4). */
export const datesDrawnOtherwise = (questions: RawQuestion[]): RawQuestion[] =>
  questions.filter(
    (q) => q.type === 'encounterDatetime' && !['date', 'datetime'].includes(q.rendering ?? ''),
  );
/** The second and later questions of the visit's date, place or provider (scenario 17). */
export const secondVisitFields = (questions: RawQuestion[]): RawQuestion[] =>
  VISIT_FIELDS.flatMap((type) => questions.filter((q) => q.type === type).slice(1));

// ---- Kind 1's five pairs, by the spec's words and the dictionary file, for scenario 1.

interface Held {
  source: string;
  datatype?: string;
}
const concepts = new Map(
  Object.entries((dictionary as { concepts: Record<string, Held> }).concepts).map(
    ([id, held]) => [id.toLowerCase(), held] as const,
  ),
);
const DRAWS: Record<string, 'number' | 'text' | 'date' | 'time' | 'list'> = {
  number: 'number',
  numeric: 'number',
  decimal: 'number',
  text: 'text',
  textarea: 'text',
  date: 'date',
  datetime: 'date',
  time: 'time',
  Time: 'time',
  select: 'list',
  radio: 'list',
  checkbox: 'list',
  multiCheckbox: 'list',
  drug: 'list',
  problem: 'list',
  'select-concept-answers': 'list',
  'ui-select-extended': 'list',
};
/** A date marked `timer`: on a concept that holds a time of day it asks the time, and is no fault. */
const asksTheTime = (q: RawQuestion): boolean =>
  q.rendering === 'date' && q.raw['datePickerFormat'] === 'timer';
export function isOneOfTheFive(q: RawQuestion): boolean {
  const held = concepts.get((q.concept ?? '').toLowerCase());
  const drawn = q.answers.some((a) => typeof a['concept'] === 'number')
    ? 'number'
    : DRAWS[q.rendering ?? ''];
  if (q.type !== 'obs' || held === undefined || held.source === 'stand-in' || drawn === undefined)
    return false;
  const holds = held.datatype?.toLowerCase();
  return (
    holds === 'n/a' ||
    (holds === 'coded' && (drawn === 'text' || drawn === 'number')) ||
    (holds === 'time' && drawn === 'date' && !asksTheTime(q)) ||
    (holds === 'numeric' && drawn === 'text')
  );
}

// ---- Copies, so that no check can harm AMPATH's own files.

/** A copy of every file, byte for byte, made in the order given. */
export function copyForms(folder: string, backwards = false): string {
  mkdirSync(folder, { recursive: true });
  const files = formFiles();
  for (const file of backwards ? files.reverse() : files)
    writeFileSync(path.join(folder, file), formText(file));
  return folder;
}
/** The name and fingerprint of everything in a folder. */
export const fingerprints = (folder: string): Record<string, string> =>
  Object.fromEntries(
    readdirSync(folder)
      .sort()
      .map((name) => [
        name,
        createHash('sha256')
          .update(readFileSync(path.join(folder, name)))
          .digest('hex'),
      ]),
  );
