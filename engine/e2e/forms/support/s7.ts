// What sprint 7's checks need (specs/o4-forms-s7-amendment.md as mended by sitting 7C;
// the design note, section 21, item 4), typed from those two alone. Written by
// session 7D; the code of packages/forms, packages/forms-ui and packages/core/src/data was not read.
//
// SEVEN, the amendment's made-up form, is made here a piece at a time: `seven([...])` is the three
// encounter questions and the pieces asked for, each lifted word for word from AMPATH's adult HIV
// return form v2.1 (`from21`) or made up. A name section 21 states and nobody has built yet is asked
// for as section 21 writes it, and its check is on e2e/forms/pending.json. Every person is made up.
import {
  allQuestions,
  forms,
  madeUp,
  read,
  readFile,
  type Finding,
  type FormModel,
  type FormReport,
  type Question,
} from './forms.js';
import { heldFrom, type HeldObservation, type SaveDifference } from './save.js';
import { api, date, q, type Patient, type QuestionState, type Value } from './state.js';
import {
  DAY,
  ENC,
  FIELDS,
  NOW,
  WOMAN_A,
  changed,
  engine,
  held6,
  sliceJson,
  type Answers,
  type EditResult6,
  type Held6,
  type Json,
  type Plan6,
  type Work,
} from './s6.js';
import { lifted, type Facts } from './s5.js';

export { lifted, type Json, type Answers };

export const V21 = 'poc adult return encounter form v2.1.json';
/** "General consultation v1.2", by its file's name. */
export const CONSULTATION = 'poc clinical encounter form v1.2.json';
/** The picker's four forms (the amendment, part 6). */
export const PICKER_FORMS = [
  CONSULTATION,
  'poc clinical review notes v1.0.json',
  'poc physiotherapy clinic form v1.0.json',
  'poc physical wellness check form v1.0.json',
];

// ---- Ids the amendment or the form file names.

/** The kind of visit in which "Positive Health Dignity & Prevention Services" is shown. */
export const KIND_PHDP = 'd164c76c-cc91-4ac2-89e9-ab7c29152ee0';
/** The one kind in which v2.1 asks how a patient collects her medicines (`deliveryModel`'s rule). */
export const KIND_ASKS_DELIVERY = 'd4ac2aa5-2899-42fb-b08a-d40161815b48';
/** A kind of visit the form does not name: made up. */
export const KIND_UNNAMED = '7d000000-0000-4000-8000-00000000f1f1';
export const YES = 'a899b35c-1350-11df-a1f1-0026b9348838';
export const NO = 'a899b42e-1350-11df-a1f1-0026b9348838';
export const ON_ART = 'a89ae254-1350-11df-a1f1-0026b9348838';
export const ART_PLAN = 'a89b75d4-1350-11df-a1f1-0026b9348838';
export const FP_GROUP = '767e8060-5272-4927-ab78-97534a4499ef';
export const FP_METHOD = 'a894b1cc-1350-11df-a1f1-0026b9348838';
export const REGIMEN_STARTED = 'a89b6a62-1350-11df-a1f1-0026b9348838';
export const REGIMEN = 'a899cf5e-1350-11df-a1f1-0026b9348838';
/** The concept typed "N/A" that the regimen's rule only tests for being empty (shape B). */
export const NOT_A_VALUE = 'a8a08344-1350-11df-a1f1-0026b9348838';
export const TB_PROPHY_GROUP = '3a69cfcf-f129-4702-a8dd-d061d2a16b9d';
export const TB_PROPHY_ADHERENCE = 'ebfdb93a-9292-4245-9a27-0faf49545720';
export const PICKER_CONCEPT = '2722deae-f4e6-42f4-8259-f7e47d425d61';
export const HEALTH_CENTER = '8d87236c-c2cc-11de-8d13-0010c6dffd0f';

/** One question of v2.1, word for word. */
export const from21 = (id: string): Json => lifted(V21, id);
/** The concept of an answer of v2.1, by the label the form gives it. */
export function answer21(id: string, label: string): string {
  const o = from21(id)['questionOptions'] as Record<
    'answers' | 'selectableOrders',
    { concept: string; label: string }[] | undefined
  >;
  const found = (o.answers ?? o.selectableOrders)?.find((a) => a.label.trim() === label);
  if (!found) throw new Error(`v2.1's ${id} has no answer "${label}"`);
  return found.concept;
}
/** A question less some of its settings (a rule that names a question SEVEN has not). */
export function without(question: Json, ...keys: string[]): Json {
  return Object.fromEntries(Object.entries(question).filter(([key]) => !keys.includes(key)));
}

// ---- The forms.

const encounterQuestions = (): Json[] => {
  const pages = structuredClone(sliceJson['pages']) as { sections: { questions: Json[] }[] }[];
  return pages[0]?.sections[0]?.questions ?? [];
};
/** SEVEN, with the pieces given. */
export const seven = (questions: Json[]): Json =>
  madeUp('SEVEN', [...encounterQuestions(), ...questions], {
    encounterType: sliceJson['encounterType'],
  });
export function opened(form: Json): { model: FormModel; report: FormReport } {
  const r = read(form);
  if (r.report.held.length > 0 || !r.model)
    throw new Error(`the form is held: ${JSON.stringify(r.report.held).slice(0, 900)}`);
  return { model: r.model, report: r.report };
}
let v21: { model: FormModel; report: FormReport } | undefined;
export function open21(): { model: FormModel; report: FormReport } {
  if (v21) return v21;
  const r = readFile(V21);
  if (r.report.held.length > 0 || !r.model)
    throw new Error(`v2.1 is held: ${JSON.stringify(r.report.held).slice(0, 900)}`);
  return (v21 = { model: r.model, report: r.report });
}
/** An observation group holding the questions given; `repeating` for one that repeats. */
export const groupOf = (
  id: string,
  label: string,
  concept: string,
  questions: Json[],
  rendering = 'group',
): Json => ({ label, type: 'obsGroup', id, questionOptions: { rendering, concept }, questions });
/** The question of a model by id; the first, where several carry it. */
export function question(model: FormModel, id: string): Question {
  const found = allQuestions(model).find((x) => x.id === id);
  if (!found) throw new Error(`the model has no question ${id}`);
  return found;
}
/** A finding's words: where it is and what it says. */
export const wordsOf = (f: Finding): string => JSON.stringify(f);
/** The findings of a cause whose words hold every text given. */
export const findingsWith = (found: Finding[], cause: string, ...texts: string[]): Finding[] =>
  found.filter((f) => f.cause === cause && texts.every((t) => wordsOf(f).includes(t)));

// ---- The last visit, as section 21 gives it: each observation with `uuid`, `concept`, `value` and
// `group`, the group observation's `uuid` or null; a group's own row has the value null.

export interface LastObs {
  uuid: string;
  namespace: string | null;
  path: string | null;
  concept: string;
  value: unknown;
  group: string | null;
}
let made = 0;
const madeUpId = (): string => `7d000000-0000-4000-8000-${String(++made).padStart(12, '0')}`;
export const lastObs = (concept: string, value: unknown, group: string | null = null): LastObs => ({
  uuid: madeUpId(),
  namespace: null,
  path: null,
  concept,
  value,
  group,
});
/** A group's row and its members, in that order. */
export function lastGroup(concept: string, members: [string, unknown][]): LastObs[] {
  const row = lastObs(concept, null);
  return [row, ...members.map(([c, v]) => lastObs(c, v, row.uuid))];
}
export const LAST_DAY = '2026-11-21';
export const lastVisit = (...observations: (LastObs | LastObs[])[]): Json => ({
  uuid: madeUpId(),
  instant: `${LAST_DAY}T10:15:00.000+0000`,
  encounterType: 'encounter-type-made-up',
  form: 'form-made-up',
  location: 'location-made-up',
  visit: 'visit-made-up-earlier',
  providers: [],
  observations: observations.flat(),
});

// ---- Working out, with the facts section 21 names (`visitTypeUuid`, `lastVisit`,
// `conceptAnswers`), each handed on the input and inside `fetched`.

export interface With {
  patient?: Patient;
  facts?: Facts;
  day?: string;
}
export function fill7(model: FormModel, sets: Answers[], how: With = {}): Work {
  const facts = how.facts ?? {};
  let answers: Answers = {};
  let state: Work['state'] | undefined;
  for (const set of sets) {
    answers = Object.fromEntries(
      Object.entries({ ...answers, ...set }).filter(([, value]) => value !== null),
    );
    const input = {
      ...facts,
      fetched: facts,
      patient: how.patient ?? WOMAN_A,
      encounterDate: date(how.day ?? DAY),
      answers: { ...answers },
    };
    state = api.workOut(model, input);
    answers = api.dropHidden(answers, state);
  }
  if (!state) throw new Error('nothing was filled');
  return { model, state, answers };
}
/** One question's state, with what section 21 adds to it. */
export type State7 = QuestionState & {
  fill?: { value: Value; date: string };
  lastValue?: { value: Value; date: string } | null;
  emptied?: boolean;
  answersFrom?: string;
  noAnswers?: boolean;
  shownNotSaved?: boolean;
  notAPlace?: boolean;
  answers?: { concept: string; label: string }[];
};
export const at7 = (w: Work, address: string): State7 => q(w.state, address);
export const refusals = (w: Work, address: string): string[] =>
  at7(w, address).refused.map((r) => r.message);
/** Every state of a question id: its rows, and its places where several questions share the id. */
export const statesOf = (w: Work, id: string): State7[] =>
  w.state.questions.filter((x) => x.id === id);

// ---- A plan, what the server would hold for it, and an edit.

export const plan7 = (
  w: Work,
  details?: Record<string, string>,
): ReturnType<typeof engine.planSave> =>
  engine.planSave(w.model, w.state, w.answers, details ? { ...FIELDS, details } : FIELDS, NOW);
export function planned7(w: Work, details?: Record<string, string>): Plan6 {
  const r = plan7(w, details);
  if (!r.planned) throw new Error(`the engine refused to plan: ${JSON.stringify(r.stops)}`);
  return r.plan;
}
export { held6, heldFrom };
/** A saved encounter opened: what `readAnswers` gives, the encounter's three laid over. */
export const openedAgain = (model: FormModel, held: Held6, enc: Answers = ENC): Answers => ({
  ...engine.readAnswers(model, held),
  ...enc,
});
export function edit7(
  model: FormModel,
  held: Held6,
  sets: Answers[],
  how: With & { enc?: Answers; details?: Record<string, string> } = {},
): { work: Work; result: EditResult6 } {
  const work = fill7(model, [openedAgain(model, held, how.enc), ...sets], how);
  return {
    work,
    result: engine.planEdit(model, work.state, work.answers, held, NOW, how.details),
  };
}
export const differences7 = (plan: Plan6, held: Held6): SaveDifference[] => {
  const c = engine.compareSaved(plan, held);
  return c.same ? [] : c.differences;
};
/** Every planned observation, members beside their groups. */
export const flat7 = (plan: Plan6): Plan6['observations'] =>
  plan.observations.flatMap((o) => [o, ...(o.members ?? [])]);

// ---- The picker, as general consultation v1.2 writes it: the two questions, and the place's id.

const referral = (): Json => without(lifted(CONSULTATION, 'referralTo'), 'hide');
export const OTHER_FACILITY = 'ab396b67-273c-4c97-9f90-f858d79b13b1';
export const COMMUNITY_UNIT = '1d54b745-0afc-4568-a9ba-17ba3fc1dda0';
/** SEVEN with a pulse, "Referred to?" and "Facility referred to:". */
export const pickerForm = (): Json => {
  const pulse = lifted(V21, 'pulse');
  return seven([pulse, referral(), lifted(CONSULTATION, 'transferToFacility')]);
};
/** A held encounter whose place comes back as the server gives it (trial 11): `{ uuid, display }`. */
export function heldWithPlace(plan: Plan6, place: { uuid: string; display: string }): Held6 {
  const held = held6(plan);
  held.observations = held.observations.map((o): HeldObservation =>
    o.concept === PICKER_CONCEPT ? ({ ...o, value: place } as unknown as HeldObservation) : o,
  );
  return held;
}
export const INPATIENT = {
  uuid: '7d000000-0000-4000-8000-0000000000a1',
  display: 'Inpatient Ward',
};
export const PHARMACY = { uuid: '7d000000-0000-4000-8000-0000000000a2', display: 'Main Pharmacy' };

/** `returnDate(visitDate, n, unit)`, named by section 21 at S7-Kf. */
export function returnDate(
  visit: string,
  n: number,
  unit: 'days' | 'weeks',
): { year: number; month: number; day: number } {
  const f = (forms as unknown as Record<string, unknown>)['returnDate'];
  if (typeof f !== 'function') throw new Error('@o4/forms has no returnDate (section 21, S7-Kf)');
  return (f as (...args: unknown[]) => { year: number; month: number; day: number })(
    date(visit),
    n,
    unit,
  );
}

// ---- v2.1 filled as a nurse would who finds little: every shown question that refuses is given an
// answer, by the labels below in this order, until nothing refuses. It is the checks' own filling,
// from the form file's labels; the engine only says what refuses.

const PLAIN = [/^No$/, /^None$/, /^N\/A$/, /^Not /, /^Continue/, /^Postmenopausal$/, /./];
const answersIn = (x: Question): { concept: string; label: string }[] =>
  x.answers.map((a) => ({ concept: a.concept, label: a.label.trim() }));
/** An answer a nurse could give a question, in the question's own kind; null when it takes none. */
export function plainAnswer(x: Question, day = DAY): Value {
  const list = answersIn(x);
  const pick = PLAIN.map((p) => list.find((a) => p.test(a.label))).find((a) => a !== undefined);
  if (x.valueType === 'codedList') return pick ? [pick.concept] : null;
  if (pick) return pick.concept;
  if (x.kind === 'date') return day;
  if (['number', 'decimal'].includes(x.kind)) return 0;
  if (['text', 'textarea'].includes(x.kind)) return 'Synthetic text';
  return null;
}
/** The encounter's three answers under v2.1's own ids. */
export const ENC_21: Answers = {
  encDate: DAY,
  provider: ENC['encProvider'] ?? null,
  location: ENC['encLocation'] ?? null,
};
export function fillWhatRefuses(
  model: FormModel,
  start: Answers[],
  how: With & { given?: Answers } = {},
): Work {
  const byId = new Map(allQuestions(model).map((x) => [x.id, x]));
  let w = fill7(model, start, how);
  for (let turn = 0; turn < 40; turn += 1) {
    const set: Answers = {};
    for (const s of w.state.questions) {
      if (!s.shown || s.refused.length === 0 || !s.enterable) continue;
      const has = w.answers[s.address];
      if (has !== undefined && has !== null) continue;
      const x = byId.get(s.id);
      const value = how.given?.[s.address] ?? (x ? plainAnswer(x, how.day) : null);
      if (value !== null) set[s.address] = value;
    }
    if (Object.keys(set).length === 0) return w;
    w = fill7(model, [w.answers, set], how);
  }
  throw new Error('forty turns, and something still refuses');
}

// ---- v2.1 filled whole (S7-H7): every question that takes an answer, and is not hidden with all the
// others at their first answer, given one, from the form file itself.

export interface Whole {
  work: Work;
  /** Questions shown that no answer tried here satisfied, left empty. */
  leftEmpty: string[];
}
export interface Real {
  /** A place, a diagnosis and a concept a search could have found: on the backend, or made up. */
  place: string;
  diagnosis: string;
  searched: string;
  /** The server's answers for `select-concept-answers`, by concept. */
  conceptAnswers: Record<string, { concept: string; label: string }[]>;
}
/** The answers to try for a question, the form's own first answer before the others. */
function candidates(x: Question, real: Real, day: string): Value[] {
  const listed = x.answers.map((a) => a.concept);
  if (x.save === 'diagnosis')
    return x.valueType === 'codedList' ? [[real.diagnosis]] : [real.diagnosis];
  if (x.save === 'personAttribute') return [real.place];
  if (['drug', 'problem'].includes(x.kind)) return [real.searched];
  if (x.kind === 'select-concept-answers')
    return (real.conceptAnswers[x.concept ?? '']?.map((a) => a.concept) ?? []).slice(0, 1);
  if (x.valueType === 'codedList') return listed.map((c) => [c]);
  if (listed.length > 0) return listed;
  const later = new Date(Date.parse(day) + 30 * 86_400_000).toISOString().slice(0, 10);
  const earlier = new Date(Date.parse(day) - 21 * 86_400_000).toISOString().slice(0, 10);
  if (x.kind === 'date') return [earlier, later, day];
  if (['number', 'decimal'].includes(x.kind)) return [1, 20, 50, 100, 37, 160, 3, 0, 2000, 2020];
  if (['text', 'textarea'].includes(x.kind)) return [`Synthetic text for ${x.id}`.slice(0, 60)];
  return [];
}
/** Kinds with nothing to give: files were struck out of sprint 6; the button takes no answer. */
const GIVEN_NOTHING = ['file', 'workspace-launcher', 'group', 'repeating'];
const takesNothing = (x: Question): boolean =>
  GIVEN_NOTHING.includes(x.kind) && !['testOrder', 'diagnosis'].includes(x.save);
/**
 * One answer is not the form's first: at "Convulsive disease" the whole NCD page is hidden, and the
 * row asks for a change on each page. These three open it, and the three groups that share two ids.
 */
export const comorbid = (): Answers => ({
  comorbidIllness: ['Mental health disorders', 'Diabetes', 'Hypertension'].map((label) =>
    answer21('comorbidIllness', label),
  ),
});
export function fillWhole(model: FormModel, enc: Answers, real: Real, how: With): Whole {
  const byId = new Map(allQuestions(model).map((x) => [x.id, x]));
  const members = allQuestions(model)
    .filter((x) => x.kind === 'repeating' && x.save !== 'testOrder' && x.save !== 'diagnosis')
    .flatMap((g) => g.questions);
  const day = how.day ?? DAY;
  const tried = new Map<string, number>();
  const leftEmpty = new Set<string>();
  let w = fill7(model, [enc], how);
  const next = (address: string, id: string): Value => {
    const x = byId.get(id);
    if (!x || takesNothing(x)) return null;
    // A date beside an answer has the answer's own id in its address; the day itself always fits.
    if (address.startsWith('date_')) return day;
    const i = tried.get(address) ?? 0;
    tried.set(address, i + 1);
    // Tried round and round, three times: what one answer allows may change with another.
    const list = candidates(x, real, day);
    const value = i < 3 * list.length ? list[i % list.length] : undefined;
    if (value === undefined) leftEmpty.add(address);
    return value ?? null;
  };
  for (let turn = 0; turn < 60; turn += 1) {
    const set: Answers = {};
    for (const s of w.state.questions) {
      if (!s.shown || !s.enterable || s.address in enc || leftEmpty.has(s.address)) continue;
      const has = w.answers[s.address] !== undefined;
      const wrong = s.refused.some((r) => r.kind !== 'required') || (s.refused.length > 0 && has);
      if (s.address.startsWith('date_') ? !has : !has || wrong)
        set[s.address] = next(s.address, s.id.replace(/^date_/, ''));
    }
    // A row begins with its first answer; a question with several places is met once its row is there.
    if (turn === 0)
      for (const m of members)
        if (allQuestions(model).filter((x) => x.id === m.id).length === 1)
          set[`${m.id}#0`] = next(`${m.id}#0`, m.id);
    if (Object.values(set).every((v) => v === null))
      return { work: fill7(model, [w.answers, set], how), leftEmpty: [...leftEmpty] };
    w = fill7(model, [w.answers, set], how);
  }
  throw new Error(`sixty turns, and something still refuses: ${JSON.stringify(stillRefusing(w))}`);
}
/** S7-H7's eleven changes, one on each page of v2.1: each is of a question that no rule names, so
 * that nothing follows from it. The first page's is the provider: the server saves every answer again
 * when an encounter's date or location changes (sprint 3, D3), so neither can be one of eleven. */
export function elevenChanges(w: Work, otherProvider: string): Answers {
  const other = (id: string): Value => {
    const x = question(w.model, id.replace(/#.*/, ''));
    const now = w.answers[id];
    if (now === undefined) throw new Error(`${id} was not answered`);
    if (x.answers.length === 0)
      return typeof now === 'number' ? now + 1 : `${String(now)}, changed`;
    const differs = x.answers.map((a) => a.concept).find((c) => ![now].flat().includes(c));
    return differs === undefined ? null : Array.isArray(now) ? [differs] : differs;
  };
  const ids = [
    'nhifStatus', // Pre-Clinic Review
    '__typtqLHrK', // Clinical History: civil status
    'certainityOfReaction', // Medication History
    'satuation', // Vitals
    'depression', // Current Symptoms
    'bloodGroup_test', // Test Results
    'assNote', // Assessment
    '__LL5nztFEJ#0', // Medication Plan: tablets, in the first additional medication's row
    'dietCons', // NCD Section
    'condomDispensed', // Plan
  ];
  return { provider: otherProvider, ...Object.fromEntries(ids.map((id) => [id, other(id)])) };
}

/** What still refuses, by address, with its words: `{}` when the form can be saved. */
export const stillRefusing = (w: Work): Record<string, string[]> =>
  Object.fromEntries(
    w.state.questions
      .filter((x) => x.shown && x.refused.length > 0)
      .map((x) => [x.address, x.refused.map((r) => r.message)]),
  );
export { changed };
