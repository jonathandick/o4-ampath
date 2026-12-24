// What the forms checks need of `@o4/forms`, typed from the stated interface alone
// (the design note, section 10). The slice's code is not read: the package is
// imported by name at run time, and the shapes below are the interface's words, not its source.
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

export const repoRoot = path.resolve(import.meta.dirname, '../../..');
export const formsDir = path.join(repoRoot, 'harness/forms/ampath');
export const dictionaryFile = path.join(
  repoRoot,
  'harness/forms-dictionary/ampath-dictionary.json',
);
export const amendmentFile = path.join(repoRoot, 'specs/o4-forms-s1-amendment.md');

export const TRIAGE = 'poc triage encounter form v1.2.json';
/** The adult clinical encounter form v1.4 the spike read (it holds motherEnrolled). */
export const V14 = 'poc clinical encounter form v1.4.json';

export interface Place {
  page?: string;
  section?: string;
  question?: string;
  answer?: string;
  key?: string;
}
export interface Finding {
  cause: string;
  where: Place;
  what: string;
  toDo?: string;
  ruleText?: string;
}
export interface NotBuilt {
  where: Place;
  what: string;
  ruleText?: string;
}
export interface Counts {
  pages: number;
  sections: number;
  questions: number;
  rules: number;
  rulesBySite: Record<string, number>;
  rulesTyped: number;
  rulesWavedThrough: number;
  tickBoxComparisons: number;
  keysMet: Record<string, number> | [string, number][] | { key: string; count: number }[];
  conceptsNamed: number;
  standInConcepts: number;
}
export interface FormReport {
  form: { name: string; uuid?: string; version?: string };
  state: string;
  held: Finding[];
  reported: Finding[];
  notBuilt: NotBuilt[];
  counts: Counts;
}
export interface TreeNode {
  kind: string;
  types: string[];
  [field: string]: unknown;
}
export interface Rule {
  site: string;
  text: string;
  where: Place;
  acts: boolean;
  tree: TreeNode | null;
  message?: string;
}
export interface Answer {
  concept: string;
  label: string;
  rules: Rule[];
}
export interface Question {
  id: string;
  label: string;
  kind: string;
  save: string;
  valueType: string;
  concept?: string;
  answers: Answer[];
  settings: Record<string, unknown>;
  rules: Rule[];
  questions: Question[];
  [field: string]: unknown;
}
export interface Section {
  label: string;
  rules: Rule[];
  questions: Question[];
}
export interface Page {
  label: string;
  rules: Rule[];
  sections: Section[];
}
export interface FormModel {
  name: string;
  pages: Page[];
  [field: string]: unknown;
}
export interface KeyRow {
  key: string;
  class: 'actedOn' | 'notActedOn' | 'unknown';
  reported: boolean;
  note: string;
}
export interface FormsApi {
  readForm(fileText: string, dictionary: unknown): { model: FormModel | null; report: FormReport };
  printReport(report: FormReport): string;
  parseRule(
    text: string,
  ): { ok: true; tree: TreeNode } | { ok: false; cause: string; reason: string };
  findConcept(dictionary: unknown, id: string): unknown;
  RULE_KINDS: readonly string[];
  RULE_SITES: readonly string[];
  QUESTION_KINDS: readonly string[];
  HELD_CAUSES: readonly string[];
  REPORTED_CAUSES: readonly string[];
  KEY_TABLE: readonly KeyRow[];
}

const packageName = '@o4/forms';
export const forms = (await import(packageName)) as FormsApi;
export const dictionary: unknown = JSON.parse(readFileSync(dictionaryFile, 'utf8'));

export function formFiles(): string[] {
  return readdirSync(formsDir)
    .filter((name) => name.endsWith('.json'))
    .sort();
}
export function formText(file: string): string {
  return readFileSync(path.join(formsDir, file), 'utf8');
}
export function readFile(file: string): { model: FormModel | null; report: FormReport } {
  return forms.readForm(formText(file), dictionary);
}
export function read(form: unknown): { model: FormModel | null; report: FormReport } {
  return forms.readForm(
    typeof form === 'string' ? form : JSON.stringify(form, null, 2),
    dictionary,
  );
}

/** Every rule of a model: pages', sections', questions' (inside groups too) and answers'. */
export function allRules(model: FormModel): Rule[] {
  const out: Rule[] = [];
  const ofQuestion = (q: Question): void => {
    out.push(...q.rules);
    for (const a of q.answers) out.push(...a.rules);
    for (const inner of q.questions) ofQuestion(inner);
  };
  for (const page of model.pages) {
    out.push(...page.rules);
    for (const section of page.sections) {
      out.push(...section.rules);
      for (const q of section.questions) ofQuestion(q);
    }
  }
  return out;
}
export function allQuestions(model: FormModel): Question[] {
  const out: Question[] = [];
  const walk = (q: Question): void => {
    out.push(q);
    for (const inner of q.questions) walk(inner);
  };
  for (const page of model.pages)
    for (const s of page.sections) for (const q of s.questions) walk(q);
  return out;
}
export function allNodes(node: unknown): TreeNode[] {
  const out: TreeNode[] = [];
  const walk = (value: unknown): void => {
    if (Array.isArray(value)) {
      for (const item of value) walk(item);
      return;
    }
    if (value === null || typeof value !== 'object') return;
    const record = value as Record<string, unknown>;
    if (typeof record['kind'] === 'string' && Array.isArray(record['types'])) {
      out.push(record as TreeNode);
    }
    for (const [field, inner] of Object.entries(record)) if (field !== 'types') walk(inner);
  };
  walk(node);
  return out;
}

/** The keys a report says it met, as one record, whichever of the plain shapes it is given in. */
export function keysMet(report: FormReport): Record<string, number> {
  const raw = report.counts.keysMet;
  if (Array.isArray(raw)) {
    const out: Record<string, number> = {};
    for (const item of raw) {
      if (Array.isArray(item)) out[item[0]] = item[1];
      else out[item.key] = item.count;
    }
    return out;
  }
  return raw;
}

// ---- Made-up forms. Plainly synthetic: no patient, no real clinic; concepts from the dictionary.

/** A numeric concept in the dictionary (height). */
export const NUMERIC = 'a8a6619c-1350-11df-a1f1-0026b9348838';
/** A coded concept in the dictionary, with three of its answers. */
export const CODED = '000eb88f-4968-4bee-91be-81c21117c094';
export const ANSWER_A = 'a899b35c-1350-11df-a1f1-0026b9348838';
export const ANSWER_B = 'a899b42e-1350-11df-a1f1-0026b9348838';
export const ANSWER_C = 'bb1637fd-dd30-4938-a7a7-30dcef155f38';
/** A concept whose dictionary source is "stand-in". */
export const STAND_IN = '0074b2e5-c138-487a-8446-fab65882572f';
/** A concept id that is in no dictionary: made up for these checks. */
export const MISSING = 'f0f0f0f0-0000-4000-8000-00000000c0de';

type Json = Record<string, unknown>;

export function numberQuestion(id: string, extra: Json = {}): Json {
  return {
    label: `Made-up number ${id}`,
    type: 'obs',
    id,
    questionOptions: { rendering: 'number', concept: NUMERIC },
    ...extra,
  };
}
export function codedQuestion(id: string, rendering = 'select', extra: Json = {}): Json {
  return {
    label: `Made-up choice ${id}`,
    type: 'obs',
    id,
    questionOptions: {
      rendering,
      concept: CODED,
      answers: [
        { concept: ANSWER_A, label: 'Made-up answer A' },
        { concept: ANSWER_B, label: 'Made-up answer B' },
      ],
    },
    ...extra,
  };
}
/** A whole made-up form: one page, one section, the questions given. */
export function madeUp(name: string, questions: Json[], top: Json = {}, section: Json = {}): Json {
  return {
    name: `Made-up form for the forms checks: ${name}`,
    uuid: '00000000-0000-4000-8000-0000000f0f00',
    version: '1',
    encounterType: '00000000-0000-4000-8000-0000000e0e00',
    processor: 'EncounterFormProcessor',
    pages: [{ label: 'Page 1', sections: [{ label: 'Section 1', questions, ...section }] }],
    ...top,
  };
}

export const causesOf = (findings: Finding[]): string[] => [
  ...new Set(findings.map((f) => f.cause)),
];

// ---- Marks. A test whose id is on pending.json checks what the slice does not build yet.

interface PendingEntry {
  id: string;
}
const pendingIds = new Set(
  (
    JSON.parse(readFileSync(path.join(import.meta.dirname, '..', 'pending.json'), 'utf8')) as {
      pending: PendingEntry[];
    }
  ).pending.map((entry) => entry.id),
);
/** The tags of a check: @piece, and forms-pending while its id is on the list. */
export function marks(id: string): { tags: string[] } {
  return pendingIds.has(id) ? { tags: ['piece', 'forms-pending'] } : { tags: ['piece'] };
}
export function pendingList(): string[] {
  return [...pendingIds];
}
