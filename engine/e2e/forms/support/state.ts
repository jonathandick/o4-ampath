// What sprint 2's checks need of `@o4/forms` and `@o4/clinical`, typed from the stated interface
// alone (the design note, section 12, with its part "As built by sitting
// 2C-2"). The slice's code is not read: the packages are imported by name at run time, and the
// shapes below are the interface's words, not its source.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { TRIAGE, dictionary, forms, formText, repoRoot, type FormModel } from './forms.js';

export interface CalendarDate {
  year: number;
  month: number;
  day: number;
}
export type Value = number | string | string[] | null;
export interface Patient {
  sex: 'M' | 'F' | null;
  birthDate: CalendarDate | null;
}
export interface Correction {
  id: string;
  question: string;
  what: string;
}
export interface FormInput {
  patient: Patient;
  encounterDate: CalendarDate;
  answers: Record<string, Value>;
  corrections?: Correction[];
}
export interface Place {
  page?: string;
  section?: string;
  question?: string;
  answer?: string;
  key?: string;
}
export interface Refusal {
  kind: string;
  message: string;
}
export interface QuestionState {
  address: string;
  id: string;
  row?: number;
  shown: boolean;
  hiddenBy?: string;
  enterable: boolean;
  value: Value;
  calculation?: { outcome: 'value' | 'notCalculated'; because?: string };
  refused: Refusal[];
}
export interface RuleOutcome {
  where: Place;
  row?: number;
  site: string;
  outcome: 'yes' | 'no' | 'value' | 'cannotBeSaid';
  value?: unknown;
  because?: string;
}
export interface Difference {
  id: string;
  where: Place;
  what: string;
}
export interface FormState {
  questions: QuestionState[];
  rules: RuleOutcome[];
  differences: Difference[];
  findings: unknown[];
  canSave: boolean;
}
export interface Scope {
  myValue?: Value;
  values: Record<string, Value | Value[]>;
  patient: { age: number | null; sex: 'M' | 'F' | null };
  encounterDate: CalendarDate;
}
export type Outcome =
  | { kind: 'value'; value: Value | boolean; because?: string }
  | { kind: 'cannotBeSaid'; because: string };

interface StateApi {
  workOut(model: FormModel, input: FormInput): FormState;
  evaluateRule(tree: unknown, scope: Scope): Outcome;
  printState(state: FormState, model?: FormModel): string;
  typeRule(
    tree: unknown,
    context: unknown,
  ): { tree: unknown; findings: { cause: string; what: string }[] };
  TRIAGE_CORRECTIONS?: Correction[];
  dropHidden(answers: Record<string, Value>, state: FormState): Record<string, Value>;
}
export const api = forms as unknown as StateApi;

interface ClinicalApi {
  bodyMassIndex(
    heightCm: number,
    weightKg: number,
  ): { ok: true; value: number } | { ok: false; reason: string };
  roundHalfUpToOneDecimal(value: number): number;
}
const clinicalName = '@o4/clinical';
export const clinical = (await import(clinicalName)) as ClinicalApi;

export function date(text: string): CalendarDate {
  const [year, month, day] = text.split('-').map(Number);
  return { year: year ?? 0, month: month ?? 0, day: day ?? 0 };
}
export const ENCOUNTER = date('2026-12-21');

const triageRead = forms.readForm(formText(TRIAGE), dictionary);
if (!triageRead.model) throw new Error('triage v1.2 has no model');
export const triage: FormModel = triageRead.model;
export const triageReport = triageRead.report;
export const triageJson = JSON.parse(formText(TRIAGE)) as Record<string, unknown>;

// ---- The patients of the amendment's part 2. Made up.
export const BOY_OF_5: Patient = { sex: 'M', birthDate: date('2021-10-21') };
export const WOMAN_OF_27: Patient = { sex: 'F', birthDate: date('1999-06-15') };
export const GIRL_OF_12: Patient = { sex: 'F', birthDate: date('2014-12-21') };
export const BOY_OF_4: Patient = { sex: 'M', birthDate: date('2022-06-21') };

// ---- Concepts of triage v1.2's answers (the form file's own ids).
export const C = {
  normal: 'a899e7b4-1350-11df-a1f1-0026b9348838',
  yes: 'a899b35c-1350-11df-a1f1-0026b9348838',
  no: 'a899b42e-1350-11df-a1f1-0026b9348838',
  alert: '04f9358a-226d-4fe1-9cd7-d47eabab15db',
  voice: '7ca3ba0c-7c11-418e-b7e0-4200c96107be',
  walking: '47e7d083-eafd-4fb4-b8c6-7f91fbaa0d3f',
  withHelp: '128c543a-717e-4697-a7d7-a1627586d4b3',
  stretcher: 'cc96cdb5-c62b-4d29-805d-3f48d5a285cb',
  roomAir: '40f55914-ce71-40f4-b636-190efb9733b8',
  oral: 'db0c5937-3874-4eae-9566-9a645ad7ac65',
  abdominalPain: 'a8932f00-1350-11df-a1f1-0026b9348838',
  otherComplaint: 'a8aaf3e2-1350-11df-a1f1-0026b9348838',
  emergency: 'cf29c4d3-4c69-44f2-b1ac-3a4e3d8c112c',
  veryUrgent: '2df4bf62-52c3-46e5-9a86-86a830de1b1a',
  urgent: '4bee29de-f909-4fff-af43-e498b44d2b7c',
  routine: 'bbd99c12-67e9-4381-8b4c-1f231e86f8e2',
  increasedRisk: '83b589e1-ea64-4ed5-8c73-de78f674dda2',
  atRisk: '83b589e1-ea64-4ed5-8c73-de78f674dda2',
  mildAcuteMalnutrition: 'a89efccc-1350-11df-a1f1-0026b9348838',
  mildStunting: '2fc2c915-9d20-4753-b226-730a8a0ffdb2',
  moderateStunting: 'f8b800a7-1888-4159-80b1-6c45c223a3d2',
} as const;

/** The mobility concept both mobility questions save to (the amendment's case 3.0). */
export const MOBILITY_CONCEPT = 'e64230be-5bf1-4f1e-800d-d2a510e65530';

// ---- Working out, and holding the answers between changes (section 12, item 8): workOut does
// not remember, so the holder drops every address the state shows hidden, as the command does,
// through the core's `dropHidden` (section 14, point 2) since sprint 3.

export interface Step {
  name: string;
  set: Record<string, Value>;
}
export interface Worked {
  name: string;
  state: FormState;
  answers: Record<string, Value>;
}
export function holdAndWork(
  model: FormModel,
  patient: Patient,
  steps: Step[],
  encounterDate: CalendarDate = ENCOUNTER,
): Worked[] {
  let answers: Record<string, Value> = {};
  const out: Worked[] = [];
  for (const step of steps) {
    const merged = { ...answers, ...step.set };
    answers = Object.fromEntries(Object.entries(merged).filter(([, value]) => value !== null));
    const state = api.workOut(model, { patient, encounterDate, answers: { ...answers } });
    // The core's one function (section 14, point 2), as the plan uses it; pointed at by session 3E.
    answers = api.dropHidden(answers, state);
    out.push({ name: step.name, state, answers: { ...answers } });
  }
  return out;
}

export interface CaseFile {
  form: string;
  dictionary?: string;
  patient: { sex: 'M' | 'F' | null; birthDate: string | null };
  encounterDate: string;
  steps: Step[];
}
export const casesDir = path.join(repoRoot, 'harness/forms/cases');
export const CASE_FILES = {
  boyOf5: 'case-1-boy-of-5.json',
  boyOf4: 'case-1b-boy-of-4.json',
  womanOf27: 'case-2-woman-of-27.json',
  girlOf12: 'case-3-girl-of-12.json',
} as const;
export function readCase(file: string): CaseFile {
  return JSON.parse(readFileSync(path.join(casesDir, file), 'utf8')) as CaseFile;
}
/** A case file worked out through `workOut` and the holder, step by step. */
export function workCase(file: string): Map<string, Worked> {
  const c = readCase(file);
  const patient: Patient = {
    sex: c.patient.sex,
    birthDate: c.patient.birthDate === null ? null : date(c.patient.birthDate),
  };
  const worked = holdAndWork(triage, patient, c.steps, date(c.encounterDate));
  const byStep = new Map<string, Worked>();
  for (const w of worked) byStep.set(w.name.split(' ')[0] ?? w.name, w);
  return byStep;
}
/** The state at a step, by its number as the amendment writes it ("2.4", "2.7a"). */
export function at(cases: Map<string, Worked>, step: string): FormState {
  const w = cases.get(step);
  if (!w) throw new Error(`no step ${step}`);
  return w.state;
}

/** `npm run --silent forms:case -- <file> [--json]`, its standard output. */
export function caseCommand(file: string, json: boolean): string {
  return execFileSync(
    'npm',
    [
      'run',
      '--silent',
      'forms:case',
      '--',
      path.join('harness/forms/cases', file),
      ...(json ? ['--json'] : []),
    ],
    { cwd: repoRoot, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 },
  );
}

// ---- Reading a state.

export function q(state: FormState, address: string): QuestionState {
  const found = state.questions.find((x) => x.address === address);
  if (!found) throw new Error(`the state has no question at ${address}`);
  return found;
}
/** The addresses shown, outside repeating groups' rows. */
export function shownOutsideRows(state: FormState): string[] {
  return state.questions.filter((x) => x.shown && !x.address.includes('#')).map((x) => x.address);
}
export function refusalKinds(state: FormState, address: string): string[] {
  return q(state, address).refused.map((r) => r.kind);
}
/** Every shown question with a refusal, and the kinds. */
export function refusing(state: FormState): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const x of state.questions)
    if (x.shown && x.refused.length > 0) out[x.address] = x.refused.map((r) => r.kind).sort();
  return out;
}
export function differenceIds(state: FormState, question?: string): string[] {
  return state.differences
    .filter((d) => question === undefined || d.where.question === question)
    .map((d) => d.id);
}
export function lower(value: Value): Value {
  if (typeof value === 'string') return value.toLowerCase();
  if (Array.isArray(value)) return value.map((v) => v.toLowerCase());
  return value;
}
/** A calculated question's outcome: its value, or "Not calculated" with the cause. */
export function calculated(state: FormState, address: string): QuestionState['calculation'] {
  const x = q(state, address);
  if (!x.calculation) throw new Error(`${address} has no calculation in the state`);
  return x.calculation;
}

// ---- The form file's own words.

interface RawQuestion {
  id?: string;
  hide?: { hideWhenExpression?: string };
  questions?: RawQuestion[];
  questionOptions?: { calculate?: { calculateExpression?: string } };
  readOnly?: unknown;
}
export function rawQuestions(form: Record<string, unknown>): RawQuestion[] {
  const out: RawQuestion[] = [];
  const walk = (x: RawQuestion): void => {
    out.push(x);
    for (const inner of x.questions ?? []) walk(inner);
  };
  const pages = form['pages'] as { sections: { questions: RawQuestion[] }[] }[];
  for (const p of pages) for (const s of p.sections) for (const x of s.questions) walk(x);
  return out;
}
export const triageRaw = rawQuestions(triageJson);
export function hideText(id: string): string | undefined {
  return triageRaw.find((x) => x.id === id)?.hide?.hideWhenExpression;
}

/** The twelve questions of triage v1.2 with a calculation (the amendment, S2-13). */
export const MARKED_READ_ONLY = [
  'waistCicumDiagnosisFemale',
  'waistCicumDiagnosisMale',
  'weightHeightDiagnosis',
  'bmiZScoreDiagnosis',
  'HeightLengthDiagnosis',
  'heightLengthScore',
  'tewsScore',
];
export const CALCULATED_NOT_MARKED = [
  'bmi',
  'WeightheightScore',
  'bmiScore',
  'bmiCategorization',
  'tewsCategory',
];

// ---- What shows at step 0 for each patient (the amendment's part 4, steps 1.0, 1b.0, 2.0, 3.0).
const BOY_SHOWN = [
  'encDate',
  'encProvider',
  'encLocation',
  'ComplaintLodgeByClient',
  'mobilityChild',
  'traumaInjury',
  'avpuLevelAdult',
  'temperature',
  'pulseRate',
  'sysBP',
  'diasBP',
  'respRate',
  'oxygenSat',
  'weight',
  'height',
  'muac',
  'bmiScore',
  'heightLengthScore',
  'tewsScore',
  'tewsCategory',
  'triageNotes',
];
const WOMAN_SHOWN = [
  'encDate',
  'encProvider',
  'encLocation',
  'ComplaintLodgeByClient',
  'mobilityAdult',
  'traumaInjury',
  'avpuLevelAdult',
  'temperature',
  'pulseRate',
  'sysBP',
  'diasBP',
  'respRate',
  'oxygenSat',
  'weightForBMI',
  'heightForBMI',
  'bmi',
  'muac',
  'waistCircumference',
  'lmpDate',
  'tewsScore',
  'tewsCategory',
  'triageNotes',
];
const GIRL_SHOWN = [
  'encDate',
  'encProvider',
  'encLocation',
  'ComplaintLodgeByClient',
  'mobilityAdult',
  'mobilityChild',
  'traumaInjury',
  'avpuLevelAdult',
  'temperature',
  'pulseRate',
  'sysBP',
  'diasBP',
  'respRate',
  'oxygenSat',
  'weightForBMI',
  'heightForBMI',
  'muac',
  'bmiScore',
  'heightLengthScore',
  'lmpDate',
  'clientHpvVaccinated',
  'tewsScore',
  'tewsCategory',
  'triageNotes',
];
export const SHOWN_AT_START = {
  boy: BOY_SHOWN,
  boy4: [...BOY_SHOWN.filter((x) => x !== 'bmiScore'), 'WeightheightScore'],
  woman: WOMAN_SHOWN,
  girl: GIRL_SHOWN,
};
