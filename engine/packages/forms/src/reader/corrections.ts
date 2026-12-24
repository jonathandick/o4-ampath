// A site's file corrections (the design note, section 18a, item 2): a
// section's or question's text, whole but for what is inside it, and what stands in its place.
// Applied to the form as read, never to the file, and never by position. Not to be confused with
// `FormInput.corrections`, which reads two of triage's rules differently.
import type { Dictionary } from '../model/model.js';
import { readForm, type ReadResult } from './read.js';

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
type JsonObject = { [key: string]: Json };

export interface FileCorrection {
  id: string;
  /** The form's name, exactly as its file gives it. */
  form: string;
  kind: 'section' | 'question';
  /** The section or question as the file writes it, less its `questions`. */
  old: JsonObject;
  new: JsonObject;
  why: string;
}

export interface CorrectionRefusal {
  id: string;
  why: string;
}

export interface CorrectionsDone {
  applied: Pick<FileCorrection, 'id' | 'kind' | 'old' | 'new' | 'why'>[];
  /** Present when an entry for this form was not applied: the form does not open. */
  failed?: CorrectionRefusal;
}

export type CorrectedResult = ReadResult & { corrections: CorrectionsDone };

const isObject = (value: unknown): value is JsonObject =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const listOf = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

/** Equal as read JSON, key for key; the order of keys does not matter. */
function equal(a: unknown, b: unknown): boolean {
  if (Array.isArray(a))
    return Array.isArray(b) && a.length === b.length && a.every((each, i) => equal(each, b[i]));
  if (!isObject(a)) return a === b;
  if (!isObject(b)) return false;
  const keys = Object.keys(a);
  return (
    keys.length === Object.keys(b).length &&
    keys.every((key) => Object.hasOwn(b, key) && equal(a[key], b[key]))
  );
}

const withoutQuestions = (object: JsonObject): JsonObject =>
  Object.fromEntries(Object.entries(object).filter(([key]) => key !== 'questions'));

/** Every section, or every question (inside groups too), of a form as read JSON. */
function places(form: unknown, kind: 'section' | 'question'): JsonObject[] {
  const sections = listOf(isObject(form) ? form['pages'] : undefined)
    .flatMap((page) => listOf(isObject(page) ? page['sections'] : undefined))
    .filter(isObject);
  if (kind === 'section') return sections;
  const inside = (list: unknown): JsonObject[] =>
    listOf(list)
      .filter(isObject)
      .flatMap((question) => [question, ...inside(question['questions'])]);
  return sections.flatMap((section) => inside(section['questions']));
}

function parsed(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}

const isShaped = (entry: unknown): entry is FileCorrection =>
  isObject(entry) &&
  typeof entry['id'] === 'string' &&
  entry['id'] !== '' &&
  typeof entry['form'] === 'string' &&
  (entry['kind'] === 'section' || entry['kind'] === 'question') &&
  isObject(entry['old']) &&
  isObject(entry['new']) &&
  typeof entry['why'] === 'string';

const idOf = (entry: unknown): string =>
  isObject(entry) && typeof entry['id'] === 'string' ? entry['id'] : '(no id)';

/** What is wrong with the list by itself: an entry's shape, or one id on two entries. */
function malformed(list: readonly unknown[]): CorrectionRefusal[] {
  const refused: CorrectionRefusal[] = [];
  const seen = new Set<string>();
  for (const entry of list) {
    if (!isShaped(entry))
      refused.push({ id: idOf(entry), why: 'The entry is not of the shape a correction has.' });
    else if (seen.has(entry.id)) refused.push({ id: entry.id, why: 'Two entries have this id.' });
    else seen.add(entry.id);
  }
  return refused;
}

/** Run once when a site's list is loaded; `forms` are the site's form files. A refused list corrects nothing. */
export function checkCorrections(
  list: unknown,
  forms: readonly string[],
): { ok: true } | { ok: false; refused: CorrectionRefusal[] } {
  if (!Array.isArray(list))
    return {
      ok: false,
      refused: [{ id: '(no id)', why: 'The file is not a list of corrections.' }],
    };
  const refused = malformed(list);
  const read = forms.map(parsed);
  for (const entry of list.filter(isShaped)) {
    const named = read.filter((form) => isObject(form) && form['name'] === entry.form);
    if (named.length === 0) {
      refused.push({ id: entry.id, why: `There is no form named "${entry.form}".` });
      continue;
    }
    const matches = named.map(
      (form) =>
        places(form, entry.kind).filter((each) => equal(withoutQuestions(each), entry.old)).length,
    );
    if (matches.some((count) => count > 1))
      refused.push({ id: entry.id, why: 'Its old text stands in two places in the form.' });
  }
  return refused.length === 0 ? { ok: true } : { ok: false, refused };
}

/**
 * `readForm` with the site's corrections for this form put in first. All of a form's entries are
 * applied, or none: with one that cannot be, the file is read as written, the result has `failed`,
 * and the form does not open.
 */
export function readCorrected(
  fileText: string,
  dictionary: Dictionary,
  list: readonly unknown[],
): CorrectedResult {
  const asWritten = (failed?: CorrectionRefusal): CorrectedResult => ({
    ...readForm(fileText, dictionary),
    corrections: { applied: [], ...(failed ? { failed } : {}) },
  });
  const form = parsed(fileText);
  const name = isObject(form) ? form['name'] : undefined;
  const mine = list.filter((entry) => isObject(entry) && entry['form'] === name);
  if (mine.length === 0) return asWritten();
  const check = checkCorrections(list, [fileText]);
  // An entry for a form that is not this one is not this call's to judge.
  const refused = check.ok
    ? []
    : [
        ...malformed(list),
        ...check.refused.filter((each) => mine.some((entry) => idOf(entry) === each.id)),
      ];
  const [first] = refused;
  if (first)
    return asWritten({
      id: first.id,
      why: `Correction ${first.id} was not applied: the list of corrections is refused. ${first.why}`,
    });
  const found: { entry: FileCorrection; place: JsonObject }[] = [];
  for (const entry of mine.filter(isShaped)) {
    const place = places(form, entry.kind).find((each) => equal(withoutQuestions(each), entry.old));
    if (!place || found.some((other) => other.place === place))
      return asWritten({
        id: entry.id,
        why: `Correction ${entry.id} was not applied: the form no longer has the text it was written for`,
      });
    found.push({ entry, place });
  }
  for (const { entry, place } of found) {
    for (const key of Object.keys(place))
      if (key !== 'questions') Reflect.deleteProperty(place, key);
    Object.assign(place, withoutQuestions(entry.new));
  }
  return {
    ...readForm(JSON.stringify(form), dictionary),
    corrections: {
      applied: found.map(({ entry }) => ({
        id: entry.id,
        kind: entry.kind,
        old: entry.old,
        new: entry.new,
        why: entry.why,
      })),
    },
  };
}
