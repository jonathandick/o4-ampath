// What sprint 3's checks need of saving, typed from the amendment (specs/o4-forms-s3-amendment.md)
// and the stated interface (the design note, section 14) alone. The slice's
// code (packages/forms/src/save/, packages/core/src/data/encounters.ts,
// packages/forms/bin/save-case.mjs) is not read: the packages are imported by name at run time,
// and the shapes below are section 14's words, not its source. Where section 14 names a function
// that is not built yet (its point 6, "Named, not built"), the checks ask for it by that name and
// are on e2e/forms/pending.json until it is there. Every patient is made up.
import { readFileSync } from 'node:fs';
import { forms, formText, TRIAGE } from './forms.js';
import {
  BOY_OF_4,
  BOY_OF_5,
  GIRL_OF_12,
  WOMAN_OF_27,
  CASE_FILES,
  date,
  holdAndWork,
  readCase,
  triage,
  type CalendarDate,
  type FormState,
  type Patient,
  type Step,
  type Value,
} from './state.js';
import type { FormModel } from './forms.js';

// ---- Section 14, points 1 to 5: the shapes.

export type ObservationKind = 'number' | 'date' | 'text' | 'coded' | 'group';
export interface PlannedObservation {
  question: string;
  row?: number;
  path: string;
  concept: string;
  kind: ObservationKind;
  value: number | string | null;
  members?: PlannedObservation[];
}
export interface SavePlan {
  patient: string;
  encounterType: string;
  form: string;
  location: string;
  provider: string;
  providerRole: string;
  date: { kind: 'instant' | 'day'; sent: string };
  observations: PlannedObservation[];
}
export interface SaveStop {
  question?: string;
  row?: number;
  address?: string;
  kind: string;
  message: string;
}
export type PlanResult = { planned: true; plan: SavePlan } | { planned: false; stops: SaveStop[] };
export interface EncounterFields {
  patient: string;
  form: string;
  providerRole: string;
  encounterType?: string;
}
export interface Now {
  day: string;
  instant: string;
}
export interface HeldObservation {
  uuid: string;
  namespace: string | null;
  path: string | null;
  concept: string;
  value: number | string | null;
  group: string | null;
  members?: string[];
}
export interface HeldEncounter {
  uuid: string;
  instant: string;
  encounterType: string | null;
  form: string | null;
  location: string | null;
  visit: string | null;
  providers: { provider: string; role: string }[];
  observations: HeldObservation[];
}
export interface SaveDifference {
  kind: 'plannedNotHeld' | 'heldNotPlanned' | 'otherValue' | 'otherGroup' | 'encounterField';
  field?: string;
  [more: string]: unknown;
}
export type Comparison = { same: true } | { same: false; differences: SaveDifference[] };
export interface BackendRefusal {
  ok: false;
  reached: boolean;
  status?: number;
  message?: string;
  nothingRecorded: boolean;
}
export interface Backend {
  base: string;
  authorization?: string;
}

/** The edit's plan (section 14, point 6, `planEdit`): its words, not yet its fields' names. */
export interface EditPlan {
  void: unknown[];
  replace: unknown[];
  add: PlannedObservation[];
  keep: unknown[];
  [more: string]: unknown;
}
export type EditResult =
  | { planned: true; edit: EditPlan }
  | { planned: false; stops: SaveStop[] }
  | { nothingChanged: true };

interface SaveApi {
  planSave(
    model: FormModel,
    state: FormState,
    answers: Record<string, Value>,
    fields: EncounterFields,
    now: Now,
  ): PlanResult;
  dropHidden(answers: Record<string, Value>, state: FormState): Record<string, Value>;
  compareSaved(plan: SavePlan, held: HeldEncounter): Comparison;
  describeDifference(d: SaveDifference): string;
  pathOf(question: string, row?: number): string;
  // Named in section 14, point 6; not built by the slice.
  readAnswers?(model: FormModel, held: HeldEncounter): Record<string, Value>;
  planEdit?(
    model: FormModel,
    state: FormState,
    answers: Record<string, Value>,
    saved: HeldEncounter,
    now: Now,
  ): EditResult;
  nameRefused?(model: FormModel, plan: SavePlan): SaveStop[];
  saveOnce?(plan: SavePlan, send: (plan: SavePlan) => Promise<unknown>): Promise<unknown>;
}
export const save = forms as unknown as SaveApi;

/** A function section 14 names but the slice does not build: red, for want of code, until it is. */
export function named<K extends keyof SaveApi>(name: K): NonNullable<SaveApi[K]> {
  const f = save[name];
  if (typeof f !== 'function') throw new Error(`@o4/forms has no ${name} (section 14, 6)`);
  return f;
}

// ---- The form's own words: each question's concept and way of saving.

interface RawQuestion {
  id?: string;
  type?: string;
  questions?: RawQuestion[];
  questionOptions?: { concept?: string; rendering?: string };
}
const triageFile = JSON.parse(formText(TRIAGE)) as {
  encounterType: string;
  pages: { sections: { questions: RawQuestion[] }[] }[];
};
export const TRIAGE_ENCOUNTER_TYPE = triageFile.encounterType;
const rawById = new Map<string, RawQuestion>();
{
  const walk = (x: RawQuestion): void => {
    if (x.id) rawById.set(x.id, x);
    for (const inner of x.questions ?? []) walk(inner);
  };
  for (const p of triageFile.pages)
    for (const s of p.sections) for (const x of s.questions) walk(x);
}
export function conceptOf(question: string): string {
  const concept = rawById.get(question)?.questionOptions?.concept;
  if (!concept) throw new Error(`triage's ${question} has no concept`);
  return concept;
}

/** The path a question is saved under (the amendment, part 2; section 14, point 1). */
export function pathFor(question: string, row?: number): string {
  return row === undefined ? `o4-forms-${question}` : `o4-forms-${question}-${String(row)}`;
}

// ---- The four cases (the amendment, part 3), held through sprint 2's holder.

export type CaseName = '1' | '1b' | '2' | '3';
export const CASE_PATIENT: Record<CaseName, Patient> = {
  '1': BOY_OF_5,
  '1b': BOY_OF_4,
  '2': WOMAN_OF_27,
  '3': GIRL_OF_12,
};
const CASE_FILE: Record<CaseName, string> = {
  '1': CASE_FILES.boyOf5,
  '1b': CASE_FILES.boyOf4,
  '2': CASE_FILES.womanOf27,
  '3': CASE_FILES.girlOf12,
};
/** The day every case file is entered on (2026-12-21). */
export const CASE_DAY = readCase(CASE_FILES.womanOf27).encounterDate;
export const CASE_DATE: CalendarDate = date(CASE_DAY);

/**
 * The steps of a case up to and including `step`. Case 1b borrows case 1's steps 1.2 and 1.3 first
 * (the amendment, part 3, "Case 1b"): without them the engine rightly refuses.
 */
export function stepsTo(name: CaseName, step: string): Step[] {
  const upTo = (file: string, last: string): Step[] => {
    const steps = readCase(file).steps;
    const i = steps.findIndex((s) => s.name.split(' ')[0] === last);
    if (i < 0) throw new Error(`${file} has no step ${last}`);
    return steps.slice(0, i + 1);
  };
  if (name !== '1b') return upTo(CASE_FILE[name], step);
  const borrowed = readCase(CASE_FILES.boyOf5).steps.filter((s) =>
    ['1.2', '1.3'].includes(s.name.split(' ')[0] ?? ''),
  );
  return [...borrowed, ...upTo(CASE_FILE['1b'], step)];
}

/**
 * The steps to the case's save (part 3), then `extra`. An edit follows the save, so case 2's
 * step 2.5c (the last period emptied, which sprint 2's file has before 2.6) is not among them.
 */
export function afterSave(name: CaseName, extra: Step[]): Step[] {
  return [...stepsTo(name, SAVED_AFTER[name]), ...extra];
}
/** Case 2's edits as sprint 2's case file writes them. */
export const STEP_2_6: Step = { name: '2.6', set: { weightForBMI: null } };
export const STEP_2_7A: Step = {
  name: '2.7a',
  set: { weightForBMI: 60, mobilityAdult: 'cc96cdb5-c62b-4d29-805d-3f48d5a285cb' },
};

export interface EncounterAnswers {
  encDate: string;
  encLocation: string;
  encProvider: string;
}

export interface Held {
  state: FormState;
  answers: Record<string, Value>;
}
/** Answers held after the steps, then the extra steps (each laid over, hidden ones dropped). */
export function hold(
  name: CaseName,
  steps: Step[],
  enc: EncounterAnswers,
  encounterDate: CalendarDate = CASE_DATE,
): Held {
  const all: Step[] = [{ name: 'encounter', set: { ...enc } }, ...steps];
  const worked = holdAndWork(triage, CASE_PATIENT[name], all, encounterDate);
  const last = worked[worked.length - 1];
  if (!last) throw new Error('no steps');
  return { state: last.state, answers: last.answers };
}
/** The case's answers after `step`, with the three encounter answers. */
export function caseAt(name: CaseName, step: string, enc: EncounterAnswers): Held {
  return hold(name, stepsTo(name, step), enc);
}
/** Plans a held state with the encounter's fields. */
export function plan(held: Held, fields: EncounterFields, now: Now): PlanResult {
  return save.planSave(triage, held.state, held.answers, fields, now);
}
export function planned(result: PlanResult): SavePlan {
  if (!result.planned)
    throw new Error(`the engine refused to plan: ${JSON.stringify(result.stops, null, 1)}`);
  return result.plan;
}

/** Every planned observation: each top-level one and each member. */
export function flat(observations: PlannedObservation[]): PlannedObservation[] {
  return observations.flatMap((o) => [o, ...(o.members ?? [])]);
}

// ---- What each case must plan (the amendment, part 3's tables). A coded answer is written by
// the first eight characters of its concept's id, as the tables write it; a group by its members.

export type Expected = number | string | { group: Record<string, number | string> };
const CASE_1_VITALS: Record<string, Expected> = {
  temperature: 37.2,
  pulseRate: 110,
  respRate: 24,
  sysBP: 95,
  diasBP: 60,
  oxygenSat: 98,
  satMode: '40f55914',
  mobilityChild: 'a899e7b4',
  traumaInjury: 'a899b42e',
  avpuLevelAdult: '04f9358a',
};
export const EXPECTED: Record<CaseName, Record<string, Expected>> = {
  '1': {
    ...CASE_1_VITALS,
    weight: 17.5,
    height: 108,
    bmiScore: -1,
    bmiZScoreDiagnosis: 'a899e7b4',
    heightLengthScore: -1,
    HeightLengthDiagnosis: 'a899e7b4',
    tewsScore: 4,
    tewsCategory: '4bee29de',
  },
  '1b': {
    ...CASE_1_VITALS,
    weight: 14,
    height: 102,
    WeightheightScore: -2,
    weightHeightDiagnosis: '83b589e1',
    heightLengthScore: -2,
    HeightLengthDiagnosis: '2fc2c915',
    tewsScore: 4,
    tewsCategory: '4bee29de',
  },
  '2': {
    'ComplaintLodgeByClient-0': { group: { 'cOmplaIntField-0': 'a8932f00' } },
    'ComplaintLodgeByClient-1': {
      group: { 'cOmplaIntField-1': 'a8aaf3e2', 'OtherSpecificComplaints-1': 'Back pain' },
    },
    temperature: 38.6,
    pulseRate: 96,
    respRate: 18,
    sysBP: 120,
    diasBP: 64,
    oxygenSat: 95,
    satMode: '40f55914',
    mobilityAdult: '128c543a',
    traumaInjury: 'a899b42e',
    avpuLevelAdult: '7ca3ba0c',
    weightForBMI: 60,
    heightForBMI: 160,
    bmi: 23.4,
    waistCircumference: 85,
    waistCicumDiagnosisFemale: '83b589e1',
    bmiCategorization: 'a899e7b4',
    lmpDate: '2026-12-01',
    tewsScore: 5,
    tewsCategory: '2df4bf62',
  },
  '3': {
    mobilityAdult: '47e7d083',
    mobilityChild: 'a899e7b4',
    weightForBMI: 32,
    heightForBMI: 145,
    bmi: 15.2,
    bmiScore: -2,
    bmiZScoreDiagnosis: 'a89efccc',
    heightLengthScore: -1,
    HeightLengthDiagnosis: 'a899e7b4',
    temperature: 36.8,
    pulseRate: 88,
    respRate: 18,
    sysBP: 105,
    diasBP: 70,
    oxygenSat: 99,
    avpuLevelAdult: '04f9358a',
    traumaInjury: 'a899b35c',
    tewsScore: 2,
    tewsCategory: 'bbd99c12',
    clientHpvVaccinated: 'a899b35c',
    doseGiven: 2,
    vaccineDate: '2026-03-10',
    muac: 20.5,
  },
};
/** The step each case is saved after (the amendment, part 3). */
export const SAVED_AFTER: Record<CaseName, string> = {
  '1': '1.4',
  '1b': '1b.1',
  '2': '2.5b',
  '3': '3.5c',
};
/** How many observations each case's table counts (groups and members included). */
export const COUNT: Record<CaseName, number> = { '1': 18, '1b': 18, '2': 24, '3': 23 };

/** Each expected path (without `o4-forms-`) with its value, members as their own entries. */
export function expectedByPath(
  expected: Record<string, Expected>,
): Map<string, number | string | null> {
  const out = new Map<string, number | string | null>();
  for (const [key, value] of Object.entries(expected)) {
    if (typeof value === 'object') {
      out.set(key, null);
      for (const [member, v] of Object.entries(value.group)) out.set(member, v);
    } else out.set(key, value);
  }
  return out;
}
/** A value as the tables write it: a coded answer by the first eight characters. */
export function valueMatches(actual: unknown, expected: number | string | null): boolean {
  if (expected === null) return actual === null;
  if (typeof expected === 'number') return typeof actual === 'number' && actual === expected;
  if (typeof actual !== 'string') return false;
  if (/^[0-9a-f]{8}$/.test(expected)) return actual.startsWith(expected) && actual.length === 36;
  return actual === expected;
}

// ---- A held encounter made up from a plan, for the comparison's checks with no backend.

let counter = 0;
const madeUpId = (): string => `00000000-0000-4000-8000-${String(++counter).padStart(12, '0')}`;
/** The instant as the backend writes it (`2026-12-21T06:59:36.000+0000`). */
export function backendInstant(iso: string): string {
  return iso.replace(/Z$/, '+0000');
}
/** What the backend would hold for a plan, faithfully (section 14, point 4). */
export function heldFrom(p: SavePlan): HeldEncounter {
  const observations: HeldObservation[] = [];
  for (const o of p.observations) {
    const uuid = madeUpId();
    const members = (o.members ?? []).map((m) => ({ m, uuid: madeUpId() }));
    observations.push({
      uuid,
      namespace: 'o4-forms',
      path: o.path,
      concept: o.concept,
      value: o.value,
      group: null,
      ...(o.kind === 'group' ? { members: members.map((x) => x.uuid) } : {}),
    });
    for (const { m, uuid: id } of members)
      observations.push({
        uuid: id,
        namespace: 'o4-forms',
        path: m.path,
        concept: m.concept,
        value: m.value,
        group: uuid,
      });
  }
  return {
    uuid: madeUpId(),
    instant:
      p.date.kind === 'instant' ? backendInstant(p.date.sent) : `${p.date.sent}T00:00:00.000+0000`,
    encounterType: p.encounterType,
    form: p.form,
    location: p.location,
    visit: null,
    providers: [{ provider: p.provider, role: p.providerRole }],
    observations,
  };
}

/**
 * D8's trial (session 3E, 21 Dec 2026, on the Docker backend): each text as typed, and as the
 * backend gave it back, by the encounter and by `GET /obs/{uuid}` alike. Only `&`, `<` and `>` are
 * escaped (as `&amp;`, `&lt;`, `&gt;`); a typed `&lt;` comes back `&amp;lt;`, not as a typed `<`
 * does, so the escaping can be undone exactly.
 */
export const D8_TRIAL: [typed: string, held: string][] = [
  ['a & b', 'a &amp; b'],
  ['typed &lt; here', 'typed &amp;lt; here'],
  ['SpO2 < 90', 'SpO2 &lt; 90'],
  ['x > y', 'x &gt; y'],
  ['&amp;', '&amp;amp;'],
  ['&lt;b&gt;', '&amp;lt;b&amp;gt;'],
  ['<b>tags</b>', '&lt;b&gt;tags&lt;/b&gt;'],
  [`"quoted" 'single'`, `"quoted" 'single'`],
  ['&#60;', '&amp;#60;'],
  ['A&B&lt;C<D', 'A&amp;B&amp;lt;C&lt;D'],
  ['&', '&amp;'],
  ['Back pain', 'Back pain'],
  ['ünïcode', 'ünïcode'],
];

export function readText(file: string): string {
  return readFileSync(file, 'utf8');
}
