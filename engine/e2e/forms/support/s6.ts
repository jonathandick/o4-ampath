// What sprint 6's checks need (specs/o4-forms-s6-amendment.md as mended in its part 0a;
// the design note, section 20), typed from those two alone. Written by session
// 6D; the code of packages/forms, packages/forms-ui and packages/core/src/data was not read.
//
// Item 1 of section 20 is built, on the made-up form `s6-slice`. Items 2 to 7 are named: where a
// name is not there yet, the checks ask for it as section 20 writes it, and are on
// e2e/forms/pending.json. Every person is made up.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { read, readFile, repoRoot, type FormModel, type FormReport } from './forms.js';
import {
  heldFrom,
  save,
  type EncounterFields,
  type HeldEncounter,
  type HeldObservation,
  type Now,
  type PlannedObservation,
  type SaveDifference,
  type SavePlan,
  type SaveStop,
} from './save.js';
import { api, date, type CalendarDate, type FormState, type Patient, type Value } from './state.js';

// ---- Section 20's shapes, beside section 14's.

export interface PlannedDiagnosis {
  question: string;
  row?: number;
  path: string;
  concept: string;
  rank: number;
  certainty: string;
}
export interface HeldDiagnosis {
  uuid: string;
  namespace: string | null;
  path: string | null;
  concept: string | null;
  rank: number | null;
  certainty: string | null;
  display?: string;
}
export interface PlannedOrder {
  question: string;
  concept: string;
  type: string;
  careSetting: string;
  orderer: string;
}
export interface HeldOrder {
  uuid: string;
  concept: string;
  display: string;
  orderNumber: string;
  orderer: string;
  careSetting: string;
  dateActivated: string;
  begun: boolean;
  stopped: boolean;
}
export interface PlannedDetail {
  question: string;
  attributeType: string;
  value: string;
}
export interface Plan6 extends SavePlan {
  diagnoses?: PlannedDiagnosis[];
  orders?: PlannedOrder[];
  orderTests?: string[];
  details?: PlannedDetail[];
}
export interface Held6 extends HeldEncounter {
  diagnoses?: HeldDiagnosis[];
  orders?: HeldOrder[];
}
export interface Edit6 {
  void: unknown[];
  replace: unknown[];
  add: PlannedObservation[];
  keep: unknown[];
  encounter?: Record<string, unknown>;
  diagnoses?: { void: { uuid: string; path: string; concept: string }[]; add: PlannedDiagnosis[] };
  orders?: { void: { uuid: string; concept: string }[]; add: PlannedOrder[] };
  details?: PlannedDetail[];
  [more: string]: unknown;
}
export type EditResult6 =
  { planned: true; edit: Edit6 } | { planned: false; stops: SaveStop[] } | { nothingChanged: true };
export type Details = Record<string, string>;
export type Answers = Record<string, Value>;

interface Api6 {
  DIAGNOSIS_CERTAINTY: string;
  planSave(
    model: FormModel,
    state: FormState,
    answers: Answers,
    fields: EncounterFields & { details?: Details },
    now: Now,
  ): { planned: true; plan: Plan6 } | { planned: false; stops: SaveStop[] };
  planEdit(
    model: FormModel,
    state: FormState,
    answers: Answers,
    saved: Held6,
    now: Now,
    details?: Details,
  ): EditResult6;
  readAnswers(model: FormModel, held: Held6): Answers;
  compareSaved(
    plan: Plan6,
    held: Held6,
  ): { same: true } | { same: false; differences: SaveDifference[] };
  describeDifference(difference: SaveDifference): string;
  lookFor(plan: Plan6, found: Held6[]): { outcome: string; encounter?: Held6 };
}
export const engine = save as unknown as Api6;

// ---- The forms.

const siteText = (file: string): string =>
  readFileSync(path.join(repoRoot, 'sites/forms-checks/o4-form/forms', file), 'utf8');
export type Json = Record<string, unknown>;
export const sliceJson = JSON.parse(siteText('s6-slice.json')) as Json;
export const fourJson = JSON.parse(siteText('s6-four.json')) as Json;
export const LAB = 'poc lab order encounter form v1.3.json';

const opened = (what: string, r: { model: FormModel | null; report: FormReport }): FormModel => {
  if (r.report.held.length > 0 || !r.model)
    throw new Error(`${what} is held: ${JSON.stringify(r.report.held).slice(0, 900)}`);
  return r.model;
};
export const openForm = (what: string, form: unknown): FormModel => opened(what, read(form));
let slice: FormModel | undefined;
let four: FormModel | undefined;
let lab: FormModel | undefined;
/** `s6-slice`, the built form: a pulse and one diagnosis, required, rank 2. */
export const sliceModel = (): FormModel => (slice ??= openForm('s6-slice', sliceJson));
/** FOUR: held until K1 is read, so every check on it is pending on that at the least. */
export const fourModel = (): FormModel => (four ??= openForm('FOUR', fourJson));
/** "Lab": POC Lab Order v1.3, the third form. */
export const labModel = (): FormModel => (lab ??= opened('lab order v1.3', readFile(LAB)));

interface Raw extends Json {
  id?: string;
  label?: string;
  type?: string;
  questionOptions?: {
    attributeType?: string;
    orderSettingUuid?: string;
    concept?: string;
    answers?: { concept: string; label: string }[];
    selectableOrders?: { concept: string; label: string }[];
  };
}
function* questionsIn(x: unknown): Generator<Raw> {
  if (Array.isArray(x)) for (const each of x) yield* questionsIn(each);
  else if (x && typeof x === 'object') {
    if ('questionOptions' in x) yield x as Raw;
    for (const each of Object.values(x)) yield* questionsIn(each);
  }
}
/** One question of a form's file, to be read, or changed in a copy. */
export function rawIn(form: Json, id: string): Raw {
  const found = [...questionsIn(form['pages'])].find((x) => x.id === id);
  if (!found) throw new Error(`no question ${id}`);
  return found;
}
/** A copy of a form with one thing changed. */
export function changed(form: Json, change: (copy: Json) => void): Json {
  const copy = structuredClone(form);
  change(copy);
  return copy;
}
export const labJson = JSON.parse(
  readFileSync(path.join(repoRoot, 'harness/forms/ampath', LAB), 'utf8'),
) as Json;
/** The concept of an answer or a test, by its label in the form's file. */
export function choice(form: Json, id: string, label: string): string {
  const o = rawIn(form, id).questionOptions;
  const found = (o?.answers ?? o?.selectableOrders)?.find((a) => a.label.trim() === label);
  if (!found) throw new Error(`${id} has no "${label}"`);
  return found.concept;
}

/** The slice with some of FOUR's questions added, so that one kind is looked at by itself. */
export function sliceWith(ids: string[], change: (copy: Json) => void = () => undefined): Json {
  return changed(sliceJson, (f) => {
    const page = (f['pages'] as { sections: { questions: unknown[] }[] }[])[0];
    for (const id of ids) page?.sections[1]?.questions.push(structuredClone(rawIn(fourJson, id)));
    change(f);
  });
}

// ---- Concepts and ids. All existing: CIEL's own on the backend, and the test dictionary's.

export const MALARIA = '116128AAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'; // CIEL 116128
export const HYPERTENSION = '117399AAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'; // CIEL 117399
export const ANAEMIA = '121629AAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'; // CIEL 121629
export const SEVERE_MALARIA = '160155AAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'; // CIEL 160155
export const PULSE = 'a8a65f12-1350-11df-a1f1-0026b9348838'; // AMPATH's, on CIEL 5087
export const VIRAL_LOAD = choice(labJson, 'order1', 'Viral load'); // CIEL 856
export const CREATININE = choice(labJson, 'order1', 'Creatinine'); // CIEL 790
export const CD4 = choice(labJson, 'order1', 'CD4'); // CIEL 657
export const HPV = choice(labJson, 'order1', 'HPV'); // CIEL 159859
export const CARE_SETTING = '6f0c9a92-6f24-11e3-af88-005056821db0';
export const DETECTED = choice(fourJson, 'genexpertResult', 'Detected'); // CIEL 703, "Positive"
export const NOT_DETECTED = choice(fourJson, 'genexpertResult', 'Not detected'); // CIEL 664
/** The person's details FOUR asks for, by the type each names. */
export const NAME_TYPE = '573af09d-4c3e-47c2-9a9d-4d78aff35312';
export const RELATIONSHIP_TYPE = '1c5a58a8-fb62-48ff-ada1-1f70dcaf350a';
export const CLINIC_TYPE = '8d87236c-c2cc-11de-8d13-0010c6dffd0f';
export const MOTHER = choice(fourJson, 'supporterRela', 'Mother');

// ---- Working out, planning and what the server would hold.

export const WOMAN_A: Patient = { sex: 'F', birthDate: date('1992-04-01') };
export const WOMAN_B: Patient = { sex: 'F', birthDate: date('1985-08-02') };
export const DAY = '2026-12-22';
export const NOW: Now = { day: DAY, instant: `${DAY}T09:30:00.000Z` };
export const FIELDS = {
  patient: '5e6d0000-0000-4000-8000-0000000000a1',
  form: 'b7a1f2e0-03a3-4c1e-9d0f-0f4a5e3c2a1c',
  providerRole: '5e6d0000-0000-4000-8000-0000000000a2',
};
export const PROVIDER = '5e6d0000-0000-4000-8000-0000000000b1';
export const OTHER_PROVIDER = '5e6d0000-0000-4000-8000-0000000000b2';
export const PLACE = '5e6d0000-0000-4000-8000-0000000000c1';
export const OTHER_PLACE = '5e6d0000-0000-4000-8000-0000000000c2';
export const ENC: Answers = { encDate: DAY, encProvider: PROVIDER, encLocation: PLACE };
/** Lab names its three encounter questions otherwise. */
export const LAB_ENC: Answers = { encDate: DAY, provider: PROVIDER, location: PLACE };

export interface Work {
  model: FormModel;
  state: FormState;
  answers: Answers;
}
/** Sets laid over one another, each worked out and its hidden answers dropped, as a form is filled. */
export function fill(
  model: FormModel,
  sets: Answers[],
  patient: Patient = WOMAN_A,
  day: CalendarDate = date(DAY),
): Work {
  let answers: Answers = {};
  let state: FormState | undefined;
  for (const set of sets) {
    answers = Object.fromEntries(
      Object.entries({ ...answers, ...set }).filter(([, value]) => value !== null),
    );
    state = api.workOut(model, { patient, encounterDate: day, answers: { ...answers } });
    answers = api.dropHidden(answers, state);
  }
  if (!state) throw new Error('nothing was filled');
  return { model, state, answers };
}
export const planOf = (w: Work, more: { details?: Details } = {}): ReturnType<Api6['planSave']> =>
  engine.planSave(w.model, w.state, w.answers, { ...FIELDS, ...more }, NOW);
export function planned6(w: Work, more: { details?: Details } = {}): Plan6 {
  const r = planOf(w, more);
  if (!r.planned) throw new Error(`the engine refused to plan: ${JSON.stringify(r.stops)}`);
  return r.plan;
}
export function stopsOf(r: ReturnType<Api6['planSave']> | EditResult6): SaveStop[] {
  if (!('planned' in r) || r.planned) throw new Error(`not stopped: ${JSON.stringify(r)}`);
  return r.stops;
}

let counter = 0;
const madeUpId = (): string => `6d000000-0000-4000-8000-${String(++counter).padStart(12, '0')}`;
export const heldDiagnosis = (d: PlannedDiagnosis): HeldDiagnosis => ({
  uuid: madeUpId(),
  namespace: 'o4-forms',
  path: d.path,
  concept: d.concept,
  rank: d.rank,
  certainty: d.certainty,
});
export const heldOrder = (
  o: Pick<PlannedOrder, 'concept' | 'careSetting' | 'orderer'>,
): HeldOrder => ({
  uuid: madeUpId(),
  concept: o.concept,
  display: `Test ${o.concept.slice(0, 8)}`,
  orderNumber: `ORD-${String(counter)}`,
  orderer: o.orderer,
  careSetting: o.careSetting,
  dateActivated: `${DAY}T09:30:05.000+0000`,
  begun: false,
  stopped: false,
});
/** What the server would hold for a plan, faithfully; a kind the plan has not is left out. */
export function held6(plan: Plan6): Held6 {
  const held: Held6 = heldFrom(plan);
  held.providers = held.providers.map((p) => ({ ...p, uuid: madeUpId() }));
  const dates = new Map(
    plan.observations.map((o) => [o.path, (o as { date?: string }).date] as const),
  );
  held.observations = held.observations.map((o): HeldObservation => {
    const own = o.path === null ? undefined : dates.get(o.path);
    return own === undefined ? o : ({ ...o, date: own } as HeldObservation);
  });
  if (plan.diagnoses) held.diagnoses = plan.diagnoses.map(heldDiagnosis);
  if (plan.orders) held.orders = plan.orders.map(heldOrder);
  return held;
}
/**
 * The saved encounter opened, `sets` laid over what it gives, and planned as an edit. `readAnswers`
 * gives no date, provider or place (as sprint 3's checks have it), so `enc` is laid over it first.
 */
export function editOf(
  model: FormModel,
  held: Held6,
  sets: Answers[],
  more: { details?: Details; patient?: Patient; enc?: Answers } = {},
): { work: Work; result: EditResult6 } {
  const opened = { ...engine.readAnswers(model, held), ...(more.enc ?? ENC) };
  const work = fill(model, [opened, ...sets], more.patient);
  return {
    work,
    result: engine.planEdit(model, work.state, work.answers, held, NOW, more.details),
  };
}
export function edited(r: { result: EditResult6 }): Edit6 {
  if (!('planned' in r.result) || !r.result.planned)
    throw new Error(`no edit was planned: ${JSON.stringify(r.result).slice(0, 600)}`);
  return r.result.edit;
}
export const differencesOf = (plan: Plan6, held: Held6): SaveDifference[] => {
  const c = engine.compareSaved(plan, held);
  return c.same ? [] : c.differences;
};
/** What a difference of the new kinds says, without the ids of the made-up rows. */
export const inShort = (d: SaveDifference): string => `${d.kind}:${String(d['what'])}`;
export const shownIds = (state: FormState): string[] =>
  state.questions.filter((x) => x.shown).map((x) => x.id);
