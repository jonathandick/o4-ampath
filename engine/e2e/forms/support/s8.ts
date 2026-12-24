// What sprint 8's core checks need (specs/o4-forms-s8-amendment.md as mended in its part 0c;
// the design note, section 22, item 6), typed from those two alone; the engine's
// code was not read.
//
// EIGHT, the amendment's made-up form, is made here a piece at a time: `eight([...])` is the three
// encounter questions and the sections given, their questions lifted word for word from the AMPATH
// form a row names (`allLifted`), less the rules that name questions EIGHT has not, or made up.
// Every person is made up.
import { formText, numberQuestion, readFile, type FormModel, type FormReport } from './forms.js';
import type { FormState, QuestionState } from './state.js';
import { writtenQuestions } from './s5.js';
import { changed, type Work } from './s6.js';
import { findingsWith, seven, without, wordsOf, type Json, type State7 } from './s7.js';
import { expect } from 'vitest';

export const PAEDIATRIC = 'poc pediatric initial encounter form v2.0.json';
export const PAEDIATRIC_AHD = 'poc pediatric ahd visit form v1.3.json';
export const YOUTH_INITIAL = 'poc youth initial encounter form v2.1.json';
export const DENTAL = 'poc dental clinical form v1.0.json';
export const PNC_RETURN = 'poc pnc return visit form v1.1.json';
export const IMMUNIZATION = 'poc immunization encounter form v1.0.json';

/** Every question of an AMPATH file with an id, in the form's order, word for word. */
export function allLifted(file: string, id: string): Json[] {
  const found = writtenQuestions(JSON.parse(formText(file))).filter((x) => x['id'] === id);
  if (found.length === 0) throw new Error(`${file} has no question ${id}`);
  return structuredClone(found);
}
/** The two (or the first two) questions of a file that share an id. */
export function twoLifted(file: string, id: string): [Json, Json] {
  const [first, second] = allLifted(file, id);
  if (!first || !second) throw new Error(`${file} has one ${id} only`);
  return [first, second];
}
/** A question less its rules, all of which may name questions that EIGHT has not. */
export const bare = (question: Json, ...more: string[]): Json =>
  without(question, 'hide', 'validators', 'alert', 'historicalExpression', ...more);

/** The address of the second of two questions side by side with one id (section 22, item 6). */
export const twinOf = (id: string): string => `${id}^2`;
/**
 * Its place in the record, given its key less the mark, with a row where it has one (section 22a, 1):
 * the server refuses `^` in a place, and takes `:` alone and with a group and a row.
 */
export const twinPlace = (key: string, row?: number): string =>
  `o4-forms-${key}:2${row === undefined ? '' : `-${String(row)}`}`;

/** A version 7 UUID of the check's own making (RFC 9562), made at a time: its last part is made up. */
export const madeAt = (ms: number): string => {
  const time = ms.toString(16).padStart(12, '0');
  return `${time.slice(0, 8)}-${time.slice(8)}-7a5c-8b3e-0123456789ab`;
};
/** The time a version 7 UUID says it was made at. */
export const timeOf = (id: string): number => parseInt(id.replace('-', '').slice(0, 12), 16);
export const VERSION_7 = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export interface SectionOf {
  label: string;
  questions: Json[];
  [setting: string]: unknown;
}
/** EIGHT, with the sections given, all on one page, after the encounter's three questions. */
export const eight = (sections: SectionOf[]): Json =>
  changed(seven([]), (form) => {
    form['name'] = 'Made-up form for the forms checks: EIGHT';
    (form['pages'] as { sections: unknown[] }[])[0]?.sections.push(...structuredClone(sections));
  });
/** EIGHT with one section of the questions given. */
export const eightOf = (...questions: Json[]): Json => eight([{ label: 'Section 2', questions }]);
/** A made-up number, with a rule or two. */
export const num = (id: string, extra: Json = {}): Json => numberQuestion(id, extra);
export const hiddenWhen = (rule: string): Json => ({ hide: { hideWhenExpression: rule } });
export const refusedWhen = (rule: string, message: string): Json => ({
  validators: [{ type: 'js_expression', failsWhenExpression: rule, message }],
});

// ---- What section 22 adds to the state and to the report.

export type State8 = State7 & { eitherWay?: true };
export interface RuleCount {
  where: Json;
  site: string;
  text: string;
  address: string;
  times: number;
  readings: number;
}
export function workedOut(state: FormState): RuleCount[] {
  const counts = (state as unknown as { workedOut?: RuleCount[] }).workedOut;
  if (!counts) throw new Error('the state has no workedOut (section 22, item 6)');
  return counts;
}
export const find8 = (w: Work, address: string): State8 | undefined =>
  w.state.questions.find((x: QuestionState) => x.address === address);
export function at8(w: Work, address: string): State8 {
  const found = find8(w, address);
  if (!found)
    throw new Error(
      `no question at ${address}: ${w.state.questions.map((x) => x.address).join(', ')}`,
    );
  return found;
}
/** Of the addresses given, those whose question is shown. */
export const shownOf = (w: Work, addresses: string[]): string[] =>
  addresses.filter((a) => find8(w, a)?.shown === true);
/** Shown, and with the line that says it is shown whenever either calls for it. */
export const withTheLine = (w: Work, address: string): [shown: boolean, line: boolean] => {
  const x = at8(w, address);
  return [x.shown, x.eitherWay === true];
};

export const TO_DO = "For the form's author: give each question an id of its own.";
export const NO_RULE = 'No rule names the id; each question keeps its own answer.';
export const ITSELF = (n: number): string =>
  `taken to mean its own question (question ${String(n)})`;
export const IN_ITS = (place: 'group' | 'section', n: number): string =>
  `taken to mean question ${String(n)}, the only one in its own ${place}`;
export const CANNOT_BE_TOLD = 'cannot be told by place: worked out once for each of ';
/** The one line of a report that names a shared id, and no cause H8 for it. */
export function sharedLine(report: FormReport, id: string): string {
  const quoted = JSON.stringify(id);
  const found = findingsWith(report.reported, 'P9').filter((f) =>
    f.what.startsWith(`The id ${quoted} is on `),
  );
  expect(found.map(wordsOf), `one line for ${id}`).toHaveLength(1);
  expect(found[0]?.toDo).toBe(TO_DO);
  return found[0]?.what ?? '';
}
/** What the report says of one rule on the question with a label: how its shared name was told. */
export function toldOf(line: string, rule: string, label: string): string {
  const start = `Rule \`${rule}\`, on ${JSON.stringify(label)}: `;
  const at = line.indexOf(start);
  if (at < 0) throw new Error(`the report does not speak of ${start}: ${line}`);
  const rest = line.slice(at + start.length);
  return rest.slice(0, rest.search(/\.( Rule `|$)/));
}
/** An AMPATH form that must open as it is written. */
export function openedFile(file: string): { model: FormModel; report: FormReport } {
  const { model, report } = readFile(file);
  expect(report.held.map(wordsOf), `${file} is held`).toEqual([]);
  if (!model) throw new Error(`${file} has no model`);
  return { model, report };
}
/** A file's ids that are on two questions or more, and on how many: questions where a form has them. */
export function sharedIds(file: string): Map<string, number> {
  const counts = new Map<string, number>();
  const walk = (questions: Json[] = []): void => {
    for (const x of questions) {
      const id = x['id'];
      if (typeof id === 'string' && id !== '') counts.set(id, (counts.get(id) ?? 0) + 1);
      walk(x['questions'] as Json[] | undefined);
    }
  };
  const { pages } = JSON.parse(formText(file)) as { pages: { sections?: Json[] }[] };
  for (const page of pages)
    for (const section of page.sections ?? []) walk(section['questions'] as Json[] | undefined);
  return new Map([...counts].filter(([, n]) => n > 1));
}
