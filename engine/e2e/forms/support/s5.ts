// What sprint 5's core checks share (specs/o4-forms-s5-amendment.md; docs/design/
// the design note.md, section 18 and the interfaces before it). Written by session 5D from
// those texts alone; the engine's code was not read. Every patient and form is made up, but for
// questions lifted word for word from AMPATH's files, which say so.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, vi } from 'vitest';
import {
  dictionary,
  formText,
  forms,
  read,
  repoRoot,
  type FormModel,
  type FormReport,
  type Rule,
} from './forms.js';
import {
  ENCOUNTER,
  api,
  q,
  type FormState,
  type Outcome,
  type Patient,
  type Value,
} from './state.js';

export type Json = Record<string, unknown>;

export const SECOND = 'poc newborn and infant review form v1.0.json';
export const TRIAGE_1_1 = 'poc triage encounter form v1.1.json';
export const ADULT_INITIAL = 'poc adult initial encounter form v1.8.json';

/** Every question written in a form file, wherever it stands, as written. */
export function writtenQuestions(value: unknown): Json[] {
  if (Array.isArray(value)) return value.flatMap(writtenQuestions);
  if (value === null || typeof value !== 'object') return [];
  const record = value as Json;
  return [
    ...(record['questionOptions'] !== undefined ? [record] : []),
    ...Object.values(record).flatMap(writtenQuestions),
  ];
}
/** One question of an AMPATH file, word for word. */
export function lifted(file: string, id: string): Json {
  const found = writtenQuestions(JSON.parse(formText(file))).find((x) => x['id'] === id);
  if (!found) throw new Error(`${file} has no question ${id}`);
  return JSON.parse(JSON.stringify(found)) as Json;
}
/** The concept of a question's answer, by the label the form gives it. */
export function answerOf(file: string, id: string, label: string): string {
  const options = lifted(file, id)['questionOptions'] as {
    answers?: { concept: string; label: string }[];
  };
  const found = options.answers?.find((a) => a.label === label);
  if (!found) throw new Error(`${file}: ${id} has no answer "${label}"`);
  return found.concept;
}

/** The made-up form of section 18, item 4, as the checks' site carries it. */
export const sliceForm: unknown = JSON.parse(
  readFileSync(
    path.join(repoRoot, 'sites/forms-checks/o4-form/forms/s5-exclusive-hidden.json'),
    'utf8',
  ),
);

/** A form that must not be held, and its model. */
export function openModel(form: unknown): { model: FormModel; report: FormReport } {
  const { model, report } = read(form);
  expect(report.held, 'the form is held').toEqual([]);
  if (!model) throw new Error('no model');
  return { model, report };
}

// ---- One rule, typed and worked out (section 12's `typeRule` and `evaluateRule`).

export const TYPES: Record<string, string> = {
  n1: 'number',
  n2: 'number',
  d1: 'date',
  d2: 'date',
  c1: 'coded',
  l1: 'codedList',
};
export interface Given {
  values?: Record<string, Value>;
  /** `R1` for a yes or no (the default), `R6` for a value. */
  site?: string;
  patient?: { age: number | null; sex: 'M' | 'F' | null };
  day?: { year: number; month: number; day: number };
}
/** The rule's outcome. The rule must parse and type with no cause of held: a form with it opens. */
export function outcome(text: string, given: Given = {}): Outcome {
  const parsed = forms.parseRule(text);
  if (!parsed.ok) throw new Error(`${text} is held (${parsed.cause}): ${parsed.reason}`);
  const typed = api.typeRule(parsed.tree, {
    site: given.site ?? 'R1',
    myValueType: null,
    questionTypes: new Map(Object.entries(TYPES)),
    dictionary,
  });
  const held = typed.findings.filter((f) => f.cause.startsWith('H'));
  expect(held, `${text} is held for type`).toEqual([]);
  const values: Record<string, Value> = Object.fromEntries(
    Object.keys(TYPES).map((name) => [name, null]),
  );
  return api.evaluateRule(typed.tree, {
    values: { ...values, ...given.values },
    patient: given.patient ?? { age: 27, sex: 'F' },
    encounterDate: given.day ?? ENCOUNTER,
  });
}
/** The rule gives exactly this value (yes and no are `true` and `false`; empty is `null`). */
export function gives(text: string, expected: Value | boolean, given: Given = {}): void {
  const got = outcome(text, given);
  const where = `${text} with ${JSON.stringify(given.values ?? {})}`;
  expect(got.kind, `${where}: ${JSON.stringify(got)}`).toBe('value');
  if (got.kind !== 'value') return;
  // -0 is 0 to a nurse and to a form.
  expect(typeof got.value === 'number' ? got.value + 0 : got.value, where).toEqual(expected);
}
/** The rule cannot be said, for a cause that is not "not built". */
export function cannotBeSaid(text: string, given: Given = {}): void {
  const got = outcome(text, given);
  const where = `${text} with ${JSON.stringify(given.values ?? {})}: ${JSON.stringify(got)}`;
  expect(got.kind, where).toBe('cannotBeSaid');
  if (got.kind === 'cannotBeSaid') expect(got.because, where).not.toMatch(/not built/);
}
/** Runs `fn` with the clock at two days, neither the encounter's: no rule may read it. */
export function underTwoClocks(fn: () => void): void {
  try {
    for (const clock of ['2001-02-03T04:05:06Z', '2039-11-12T13:14:15Z']) {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(clock));
      fn();
    }
  } finally {
    vi.useRealTimers();
  }
}

// ---- A whole form worked out.

export interface Facts {
  encounterDate?: { year: number; month: number; day: number };
  visitTypeUuid?: string;
  [fetched: string]: unknown;
}
/**
 * `workOut` with facts the interface names no field for (the visit's type; what was fetched). As
 * session 4D did for the ranges, each is handed beside `patient`, inside `patient` and inside
 * `fetched`, so that whichever place the builder chooses is met. README, "What 5D's checks assume".
 */
export function work(
  model: FormModel,
  patient: Patient,
  answers: Record<string, Value>,
  facts: Facts = {},
): FormState {
  const { encounterDate, ...rest } = facts;
  const input = {
    ...rest,
    fetched: rest,
    patient: { ...patient, ...rest },
    encounterDate: encounterDate ?? ENCOUNTER,
    answers,
  };
  return api.workOut(model, input);
}
export const messages = (state: FormState, address: string): string[] =>
  q(state, address).refused.map((r) => r.message);
/** The concepts greyed, `[]` when the state has no `greyed` (section 18, item 1). */
export const greyed = (state: FormState, address: string): string[] =>
  (q(state, address) as unknown as { greyed?: string[] }).greyed ?? [];
export const hiddenIn = (state: FormState, address: string): string | undefined =>
  (q(state, address) as unknown as { hiddenIn?: string }).hiddenIn;

// ---- A model as its checks compare it: what the form says, not where it was written.

const rulesOf = (rules: Rule[]): unknown[] =>
  rules.map((r) => ({ site: r.site, text: r.text, message: r.message, tree: r.tree }));
/** Everything the model says of the form, less each rule's place in the file (`where`). */
export function saysOf(model: FormModel): unknown {
  const strip = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(strip);
    if (value === null || typeof value !== 'object') return value;
    return Object.fromEntries(
      Object.entries(value as Json)
        .filter(([key]) => key !== 'where')
        .map(([key, inner]) => [
          key,
          key === 'rules' && Array.isArray(inner) ? rulesOf(inner as Rule[]) : strip(inner),
        ]),
    );
  };
  return strip(model.pages);
}
