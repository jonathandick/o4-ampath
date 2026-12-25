// Made-up forms and a made-up dictionary for the faults to plant. No patient, no real clinic, no
// real concept: every id below is made up here.
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { checker, newFolder, type CheckGiven, type FormCheck } from './tool.js';
import type { Json } from './files.js';

/** An id of 36 characters that is plainly made up. */
export const madeUpId = (n: number): string =>
  `f0c00000-0000-4000-8000-${String(n).padStart(12, '0')}`;
export const HOLDS = {
  number: madeUpId(1),
  list: madeUpId(2),
  text: madeUpId(3),
  date: madeUpId(4),
  dateAndTime: madeUpId(5),
  time: madeUpId(6),
  nothing: madeUpId(7),
  standIn: madeUpId(8),
};
export const ANSWERS = [21, 22, 23, 24].map(madeUpId);
/** A concept no made-up dictionary has. */
export const LACKED = madeUpId(99);
export const NAME = 'the made-up dictionary';

export interface Dictionary {
  concepts: Record<string, Json>;
}
export function dictionaryOf(changes: Record<string, Json | null> = {}): Dictionary {
  const held = (datatype: string, more: Json = {}): Json => ({
    source: 'made-up',
    datatype,
    ...more,
  });
  const concepts: Record<string, Json> = {
    [HOLDS.number]: held('Numeric'),
    [HOLDS.list]: held('Coded', { answers: ANSWERS }),
    [HOLDS.text]: held('Text'),
    [HOLDS.date]: held('Date'),
    [HOLDS.dateAndTime]: held('Datetime'),
    [HOLDS.time]: held('Time'),
    [HOLDS.nothing]: held('N/A'),
    ...Object.fromEntries(ANSWERS.map((id) => [id, held('N/A')])),
  };
  for (const [id, change] of Object.entries(changes))
    if (change === null) delete concepts[id];
    else concepts[id] = change;
  return { concepts };
}

export function question(id: string, rendering: string, concept: string, more: Json = {}): Json {
  const { questionOptions, ...rest } = more;
  return {
    label: `Made-up ${id}`,
    type: 'obs',
    id,
    questionOptions: { rendering, concept, ...((questionOptions ?? {}) as Json) },
    ...rest,
  };
}
export const listQuestion = (id: string, concept = HOLDS.list, more: Json = {}): Json =>
  question(id, 'select', concept, {
    questionOptions: {
      answers: ANSWERS.map((answer, i) => ({
        concept: answer,
        label: `Made-up answer ${String(i + 1)}`,
      })),
    },
    ...more,
  });
export const group = (id: string, concept: string, questions: Json[]): Json => ({
  label: `Made-up ${id}`,
  type: 'obsGroup',
  id,
  questionOptions: { rendering: 'group', concept },
  questions,
});
const visitField = (type: string, id: string, rendering: string, label: string): Json => ({
  label,
  type,
  id,
  questionOptions: { rendering },
});
/** The visit's date, place and provider, drawn as they should be. */
export const VISIT = [
  visitField('encounterDatetime', 'visitDate', 'date', 'Made-up date'),
  visitField('encounterLocation', 'visitPlace', 'ui-select-extended', 'Made-up place'),
  visitField('encounterProvider', 'visitProvider', 'ui-select-extended', 'Made-up provider'),
];
/** A form that asks for the visit's date, place and provider, then the questions given. */
export const formOf = (questions: Json[], more: Json = {}): Json => ({
  name: 'Made-up form for the checks of the form checker',
  uuid: madeUpId(1000),
  version: '1',
  encounterType: madeUpId(1001),
  processor: 'EncounterFormProcessor',
  pages: [
    { label: 'Visit', sections: [{ label: 'The visit', questions: VISIT }] },
    { label: 'Questions', sections: [{ label: 'The questions', questions }] },
  ],
  ...more,
});
/** Where a question given to formOf lies in the file. */
export const pointerTo = (n: number): string => `/pages/1/sections/0/questions/${String(n)}`;

export const check = (
  form: unknown,
  dictionary: Dictionary = dictionaryOf(),
  given: CheckGiven = {},
): FormCheck =>
  checker.checkForm(typeof form === 'string' ? form : JSON.stringify(form, null, 2), dictionary, {
    dictionaryName: NAME,
    ...given,
  });

/** The form and the dictionary written to files, for the command. */
export function written(
  form: unknown,
  dictionary: Dictionary = dictionaryOf(),
): { folder: string; form: string; dictionary: string } {
  const folder = newFolder();
  const files = {
    folder,
    form: path.join(folder, 'made-up form.json'),
    dictionary: path.join(folder, 'made-up-dictionary.json'),
  };
  writeFileSync(files.form, typeof form === 'string' ? form : JSON.stringify(form, null, 2));
  writeFileSync(files.dictionary, JSON.stringify(dictionary));
  return files;
}

// ---- Marks. A check whose id is on pending.json holds what is not built yet.

const pendingIds = new Set(
  (
    JSON.parse(readFileSync(path.join(import.meta.dirname, '..', 'pending.json'), 'utf8')) as {
      pending: { id: string }[];
    }
  ).pending.map((entry) => entry.id),
);
/** The tags of a check: piece, and form-checker-pending while its id is on the list. */
export const marks = (id: string): { tags: string[] } => ({
  tags: pendingIds.has(id) ? ['piece', 'form-checker-pending'] : ['piece'],
});
export const pendingList = (): string[] => [...pendingIds];
