// One form in use taken through the new count's nine steps (the design note,
// section 22i, item 3): opened, filled by the rule of answering, saved on the Docker backend, read
// back and opened to edit. The core and the data layer are called by the names they export; their
// code was not read. The patient is made up and removed, pass or fail.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { BACKEND, fixture, restOk, type DataResult } from '../../forms/support/backend.js';
import { forms, repoRoot, type FormModel, type FormReport } from '../../forms/support/forms.js';
import { okOf } from '../../forms/support/s6-backend.js';
import type { Held6, Plan6 } from '../../forms/support/s6.js';
import type { Comparison, Now, PlannedObservation, SaveStop } from '../../forms/support/save.js';
import type { FormState, Value } from '../../forms/support/state.js';
import {
  answerForm,
  byKey,
  calendar,
  isOwnDate,
  oneRowEach,
  questionAt,
  sameAnswer,
  type Answers,
  type Core,
  type Days,
  type Filled,
  type Listed,
} from './answer.js';

export const CAUSES = [
  'testData',
  'doesNotOpen',
  'neverSettles',
  'noAnswerTaken',
  'heldAtSave',
  'notSent',
  'refusedByServer',
  'notTheSame',
  'wrongDay',
  'notReadBack',
  'tookTooLong',
] as const;
export type Cause = (typeof CAUSES)[number];
export interface Failure {
  cause: Cause;
  /** The question's label, or empty where no one question failed. */
  question: string;
  /** Whether the question was required when it failed; null where no one question failed. */
  required: boolean | null;
  words: string;
}
export interface Result {
  form: string;
  /** Null: filled, saved and read back. */
  failure: Failure | null;
  datedTodayOnly: boolean;
  answered: number;
  seconds: number;
}

// ---- What the core and the data layer export, as this file calls them.

type Ids = Record<string, string>;
interface CoreApi extends Core {
  readForm(text: string, dictionary: unknown): { model: FormModel | null; report: FormReport };
  conceptsNamed(text: string): string[];
  pathOf(question: string, row?: number): string;
  encounterDay(instant: string): string;
  planSave(
    model: FormModel,
    state: FormState,
    answers: Answers,
    fields: Record<string, unknown>,
    now: Now,
  ): { planned: true; plan: Plan6 } | { planned: false; stops: SaveStop[] };
  compareSaved(plan: Plan6, held: Held6, ids: Ids): Comparison;
  readAnswers(model: FormModel, held: Held6, ids: Ids): Answers;
}
export const core = forms as unknown as CoreApi;

interface Named {
  uuid: string;
  display: string;
}
interface Entry {
  uuid?: string;
  datatype?: string;
}
type B = typeof BACKEND;
interface DataLayer {
  formSession(b: B): Promise<DataResult<{ session: { provider: Named | null } }>>;
  formDictionary(ids: string[], b: B): Promise<DataResult<{ concepts: Record<string, Entry> }>>;
  formLocations(b: B): Promise<DataResult<{ locations: Named[] }>>;
  formProviders(b: B): Promise<DataResult<{ providers: Named[] }>>;
  searchDiagnoses(words: string, b: B): Promise<DataResult<{ found: Named[] }>>;
  searchConcepts(w: string, classes: string[], b: B): Promise<DataResult<{ results: Named[] }>>;
  conceptAnswers(
    concepts: string[],
    b: B,
  ): Promise<DataResult<{ answers: Record<string, { concept: string; label: string }[]> }>>;
  visitOf(
    handed: { visitUuid: string },
    b: B,
  ): Promise<DataResult<{ visit: { type: Named } | null }>>;
  referenceRanges(p: string, concepts: string[], b: B): Promise<DataResult<{ ranges: unknown[] }>>;
  createEncounter(plan: Plan6, b: B): Promise<DataResult<{ uuid: string }>>;
  readEncounter(uuid: string, b: B): Promise<DataResult<{ encounter: Held6 }>>;
  personDetails(
    patient: string,
    types: string[],
    b: B,
  ): Promise<DataResult<{ details: { attributeType: string; value: string }[] }>>;
  saveDetails(
    patient: string,
    set: { attributeType: string; value: string }[],
    b: B,
  ): Promise<DataResult<object>>;
}
const layer = (await import(
  path.join(repoRoot, 'packages/core/src/data/index.ts')
)) as unknown as DataLayer;

// ---- Asked once for the whole run.

const DAY_MS = 86_400_000;
/** A day by the run's clock, which is Nairobi's (harness/check-forms-count.sh). */
export const dayOf = (at: Date): string =>
  [at.getFullYear(), at.getMonth() + 1, at.getDate()]
    .map((n) => String(n).padStart(2, '0'))
    .join('-');
/** The classes the screen's searches ask for (sprint 7, S7-Ka, Kb). */
const DRUGS = ['Drug'];
const PROBLEMS = ['Diagnosis', 'Finding', 'Symptom', 'Symptom/Finding'];
const LETTER = 'a';

export interface Run {
  place: Named;
  provider: Named | null;
  role: string;
  visitType: string;
  lists: Pick<Listed, 'providers' | 'places' | 'drug' | 'problem' | 'diagnosis'>;
  leftOut: { uuid: string; name: string }[];
}
export async function prepare(): Promise<Run> {
  const f = await fixture.fixtures();
  const ids = (list: Named[]): string[] => list.map((x) => x.uuid);
  const kinds = await restOk<{ results: { uuid: string; name: string; retired: boolean }[] }>(
    'GET',
    '/visittype?v=custom:(uuid,name,retired)',
  );
  // Not one of the test kinds that sprint 7's checks made: which kind it is changes what is shown.
  const first = kinds.results.find((t) => !t.retired && !t.name.startsWith('Test kind of visit'));
  if (!first) throw new Error('the backend has no kind of visit');
  const file = path.join(repoRoot, 'e2e/forms-count/.results/left-out.json');
  if (!existsSync(file))
    throw new Error('run harness/forms-count-concepts.mjs first (npm run check:forms-count does)');
  return {
    place: f.location,
    provider: okOf(await layer.formSession(BACKEND)).session.provider,
    role: f.role.uuid,
    visitType: first.uuid,
    lists: {
      providers: ids(okOf(await layer.formProviders(BACKEND)).providers),
      places: ids(okOf(await layer.formLocations(BACKEND)).locations),
      drug: ids(okOf(await layer.searchConcepts(LETTER, DRUGS, BACKEND)).results),
      problem: ids(okOf(await layer.searchConcepts(LETTER, PROBLEMS, BACKEND)).results),
      diagnosis: ids(okOf(await layer.searchDiagnoses(LETTER, BACKEND)).found),
    },
    leftOut: (JSON.parse(readFileSync(file, 'utf8')) as Pick<Run, 'leftOut'>).leftOut,
  };
}

// ---- The made-up woman and her visit.

const WHO = 'formsCount';
async function withWoman<T>(
  run: Run,
  fn: (who: { patient: string; birthDate: string; visit: string; began: Date }) => Promise<T>,
): Promise<T> {
  const now = new Date();
  const birthDate = dayOf(
    new Date(now.getFullYear() - 30, now.getMonth(), now.getDate() - 100, 12),
  );
  const cases = (fixture as unknown as { CASE_PATIENTS: Record<string, unknown> }).CASE_PATIENTS;
  cases[WHO] = {
    givenName: 'Synthetic',
    familyName: 'Formscasecount',
    gender: 'F',
    birthdate: birthDate,
  };
  const patient = await fixture.newPatient(WHO);
  try {
    const began = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 3, 8);
    const { uuid } = await restOk<Named>('POST', '/visit', {
      patient,
      visitType: run.visitType,
      location: run.place.uuid,
      startDatetime: began.toISOString(),
    });
    return await fn({ patient, birthDate, visit: uuid, began });
  } finally {
    await fixture.removePatient(patient);
  }
}

// ---- The words.

const cut = (text: string, most = 220): string =>
  text.length > most ? `${text.slice(0, most)}…` : text;
const plain = (text: string): string => text.replace(/\s+/g, ' ').trim();
const shown = (v: unknown): string =>
  v === null || v === undefined ? 'nothing' : cut(JSON.stringify(v), 90);

const allObservations = (list: PlannedObservation[]): PlannedObservation[] =>
  list.flatMap((o) => [o, ...allObservations(o.members ?? [])]);

/** The kinds of answer that each kind of concept can hold, by the server's own names for them. */
const CANNOT_HOLD: Record<string, (o: PlannedObservation, isConcept: boolean) => string | null> = {
  'N/A': () => 'its concept takes no answer',
  Coded: (_, isConcept) => (isConcept ? null : 'its concept holds a list of answers'),
  Numeric: (o) => (isNaN(Number(o.value)) ? 'its concept holds a number' : null),
  Time: (o) =>
    /^\d{4}-\d\d-\d\d/.test(String(o.value)) ? 'its concept holds a time of day' : null,
  Date: (o) => (/^\d{4}-\d\d-\d\d/.test(String(o.value)) ? null : 'its concept holds a date'),
};

// ---- The nine steps.

export async function takeThrough(
  form: { file: string; text: string; record: string; dated: boolean },
  run: Run,
): Promise<Omit<Result, 'seconds' | 'form'>> {
  // As the form is written: said of a form that fails before it is filled, too.
  let datedTodayOnly = !form.dated;
  let answered = 0;
  const end = (failure: Failure | null): Omit<Result, 'seconds' | 'form'> => ({
    failure,
    datedTodayOnly,
    answered,
  });
  const noQuestion = (cause: Cause, words: string): ReturnType<typeof end> =>
    end({ cause, question: '', required: null, words });

  // 1. Every concept the form names is on the server.
  const named = core.conceptsNamed(form.text);
  const lacking = run.leftOut.filter((c) => named.includes(c.uuid));
  if (lacking.length > 0)
    return noQuestion(
      'testData',
      `The test backend has no ${lacking.map((c) => `“${plain(c.name)}”`).join(' and no ')}, which the form names: our dictionary file's fault, not shown to be the form's or the engine's.`,
    );
  const { concepts } = okOf(await layer.formDictionary(named, BACKEND));

  // 2. It opens with the server's dictionary.
  const { model, report } = core.readForm(form.text, { concepts });
  if (!model || report.held.length > 0)
    return noQuestion(
      'doesNotOpen',
      `The form does not open with the server's dictionary: ${cut(plain(report.held[0]?.what ?? 'it is not a form'))}`,
    );
  const keys = byKey(model, core);
  const label = (address: string): string => {
    const q = questionAt(keys, address);
    return plain(q?.label ?? '') || address;
  };

  return withWoman(run, async (who) => {
    const datatypes = Object.fromEntries(
      Object.entries(concepts).flatMap(([id, c]) => (c.datatype ? [[id, c.datatype]] : [])),
    );
    const conceptIds: Ids = Object.fromEntries(
      Object.entries(concepts).flatMap(([id, c]) => (c.uuid ? [[id, c.uuid]] : [])),
    );
    const questions = [...keys.values()];
    const fromServer = questions
      .filter((q) => q.answers.length === 0 && q.settings['numberChoices'] === undefined)
      .filter((q) =>
        ['select', 'radio', 'checkbox', 'multiCheckbox', 'select-concept-answers'].includes(q.kind),
      )
      .flatMap((q) => (q.concept ? [q.concept] : []));
    const conceptAnswers =
      fromServer.length > 0
        ? okOf(await layer.conceptAnswers([...new Set(fromServer)], BACKEND)).answers
        : {};
    const ranged = questions.flatMap((q) =>
      q.concept && datatypes[q.concept] === 'Numeric' ? [q.concept] : [],
    );
    // A form that asks for no number has no range to ask for.
    const { ranges } =
      ranged.length > 0
        ? okOf(await layer.referenceRanges(who.patient, [...new Set(ranged)], BACKEND))
        : { ranges: [] };
    const visit = okOf(await layer.visitOf({ visitUuid: who.visit }, BACKEND)).visit;
    const { startDatetime } = await restOk<{ startDatetime: string }>(
      'GET',
      `/visit/${who.visit}?v=custom:(startDatetime)`,
    );
    const visitTypeUuid = visit?.type.uuid ?? null;
    const facts = { ranges, lastVisit: null, visitTypeUuid, conceptAnswers, conceptIds };
    const today = new Date();
    const days: Days = {
      today: dayOf(today),
      yesterday: dayOf(new Date(today.getTime() - DAY_MS)),
      visitBegan: dayOf(who.began),
    };
    const input = {
      ...facts,
      fetched: { ...facts, conceptDatatypes: datatypes },
      patient: { sex: 'F', birthDate: calendar(who.birthDate) },
      visitStart: startDatetime,
      // Section 22i, item 4: handed though the core does not read it yet.
      login: {
        place: { uuid: run.place.uuid, name: run.place.display },
        ...(run.provider
          ? { provider: { uuid: run.provider.uuid, name: run.provider.display } }
          : {}),
      },
    };

    // 3. The answering ends.
    const filled = answerForm({
      model,
      core,
      days,
      input,
      listed: {
        ...run.lists,
        datatypes,
        conceptAnswers: Object.fromEntries(
          Object.entries(conceptAnswers).map(([id, list]) => [id, list.map((a) => a.concept)]),
        ),
        holds: (id) => id in concepts,
      },
    });
    if ('cause' in filled) {
      if (filled.cause === 'neverSettles')
        return end({
          cause: 'neverSettles',
          question: label(filled.address),
          required: null,
          words: `After twenty passes the form still asks something new, last “${label(filled.address)}”.`,
        });
      return end({
        cause: 'noAnswerTaken',
        question: label(filled.address),
        required: questionAt(keys, filled.address)?.settings['required'] === true,
        words: `“${label(filled.address)}” takes none of the answers tried (${filled.tried.map(shown).join(', ') || 'none'}): ${plain(filled.said)}`,
      });
    }
    ({ datedTodayOnly } = filled);
    answered = filled.given.size;
    /** Whether the question is required: as written, or as the form stands (taken away, it is asked for). */
    const isRequired = (address: string): boolean => {
      if (questionAt(keys, address)?.settings['required'] === true) return true;
      const answers = Object.fromEntries(
        Object.entries(filled.answers).filter(([a]) => a !== address),
      );
      const state = core.workOut(model, {
        ...input,
        rows: oneRowEach(model, core),
        encounterDate: calendar(filled.day),
        answers,
      });
      const asked = state.questions.find((s) => s.address === address);
      return asked?.refused.some((r) => r.kind === 'required') ?? false;
    };
    const at = (cause: Cause, address: string, words: string): ReturnType<typeof end> =>
      end({ cause, question: label(address), required: isRequired(address), words });

    // 4. Nothing holds Save.
    const sending = new Date(Date.now() - 5_000);
    const now: Now = { day: dayOf(sending), instant: sending.toISOString() };
    const planned = core.planSave(
      model,
      filled.state,
      filled.answers,
      {
        patient: who.patient,
        form: form.record,
        providerRole: run.role,
        visit: who.visit,
        visitStart: startDatetime,
        details: {},
      },
      now,
    );
    if (!planned.planned) {
      const [stop] = planned.stops;
      const address = stop?.address ?? stop?.question;
      const words = `Save is held: ${plain(stop?.message ?? 'no reason is given')}`;
      return address === undefined
        ? noQuestion('heldAtSave', words)
        : at('heldAtSave', address, `“${label(address)}”: ${words}`);
    }
    const { plan } = planned;

    // 5. Every question shown and answered is in the plan.
    const lost = notSent(model, plan, filled);
    if (lost !== undefined)
      return at(
        'notSent',
        lost,
        `What is answered at “${label(lost)}”${isOwnDate(lost) ? ' (its own date)' : ''} is not in what is sent, and the form does not say so.`,
      );

    // 6. The server takes it.
    const sent = await layer.createEncounter(plan, BACKEND);
    if (!sent.ok) return refused(plan, plain(sent.message ?? 'no answer came'));
    if (plan.details && plan.details.length > 0) {
      const set = await layer.saveDetails(who.patient, plan.details, BACKEND);
      if (!set.ok)
        return noQuestion(
          'refusedByServer',
          `The server refuses the person's details: ${cut(plain(set.message ?? 'no answer came'))}`,
        );
    }

    // 7. Read back, nothing differs.
    const { encounter: held } = okOf(await layer.readEncounter(sent.uuid, BACKEND));
    const compared = core.compareSaved(plan, held, conceptIds);
    if (!compared.same) return differs(plan, compared.differences[0] ?? {}, compared.differences);

    // 8. The day is the day chosen.
    const day = core.encounterDay(held.instant);
    if (day !== filled.day)
      return noQuestion(
        'wrongDay',
        `The form was dated ${filled.day}, and what the server holds is of ${day}.`,
      );

    // 9. Opened to edit, every answered question holds what was entered.
    const types = (plan.details ?? []).map((d) => d.attributeType);
    const { details } =
      types.length > 0
        ? okOf(await layer.personDetails(who.patient, types, BACKEND))
        : { details: [] };
    const opened: Answers = core.readAnswers(model, held, conceptIds);
    for (const [key, q] of keys) {
      if (q.save === 'encounterDatetime') opened[key] = day;
      if (q.save === 'encounterLocation' && held.location) opened[key] = held.location;
      if (q.save === 'encounterProvider' && held.providers[0])
        opened[key] = held.providers[0].provider;
      const detail = details.find((d) => d.attributeType === q.settings['attributeType']);
      if (q.save === 'personAttribute' && detail) opened[key] = detail.value;
    }
    const saved = { observations: held.observations };
    const edit = core.workOut(model, {
      ...input,
      encounterDate: calendar(day),
      answers: opened,
      saved,
      fetched: { ...input.fetched, saved },
    });
    for (const [address, value] of filled.given) {
      if (questionAt(keys, address)?.save === 'notSaved') continue;
      const box = edit.questions.find((s) => s.address === address);
      if (!box?.shown || !sameAnswer(value, box.value))
        return at(
          'notReadBack',
          address,
          `Opened to edit, “${label(address)}” ${box?.shown ? `shows ${shown(box.value)}` : 'is not shown'}, where ${shown(value)} was entered.`,
        );
    }
    return end(null);

    /** The server does not say which answer it refused; what kinds of answer its concepts hold does. */
    async function refused(whole: Plan6, said: string): Promise<ReturnType<typeof end>> {
      // Named by the form, or found by the server for a searched list.
      const isConcept = (id: string): boolean =>
        id in concepts ||
        [...run.lists.drug, ...run.lists.problem, ...run.lists.diagnosis].includes(id) ||
        Object.values(conceptAnswers).some((list) => list.some((a) => a.concept === id));
      const wrong = allObservations(whole.observations).flatMap((o) => {
        if (o.kind === 'group' || o.value === null) return [];
        const why = CANNOT_HOLD[datatypes[o.concept] ?? '']?.(o, isConcept(String(o.value)));
        return why ? [{ o, why }] : [];
      });
      // Sent once more without them, so that the page can say whether they are the whole of it.
      const without = (list: PlannedObservation[]): PlannedObservation[] =>
        list
          .filter((o) => !wrong.some((w) => w.o === o))
          .map((o) => (o.members ? { ...o, members: without(o.members) } : o))
          .filter((o) => o.members === undefined || o.members.length > 0);
      const rest =
        wrong.length > 0
          ? await layer.createEncounter(
              { ...whole, observations: without(whole.observations) },
              BACKEND,
            )
          : undefined;
      const [first] = wrong;
      if (!first)
        return noQuestion(
          'refusedByServer',
          `The server refuses the form and does not say which answer: “${cut(said)}”`,
        );
      const others = wrong.length - 1;
      return at(
        'refusedByServer',
        addressOf(first.o),
        `The server refuses what is entered at “${label(addressOf(first.o))}” (${shown(first.o.value)}): ${first.why}.${
          others > 0
            ? ` So too ${wrong
                .slice(1)
                .map((w) => `“${label(addressOf(w.o))}” (${w.why})`)
                .join(', ')}.`
            : ''
        } ${rest?.ok ? 'Without that the form is taken.' : `Without that it is still refused: “${cut(plain(rest?.message ?? ''))}”`}`,
      );
    }
    function addressOf(o: PlannedObservation): string {
      const found = [...filledAddresses()].find((a) => pathAt(a) === o.path);
      return found ?? (o.row === undefined ? o.question : `${o.question}#${String(o.row)}`);
    }
    function filledAddresses(): Iterable<string> {
      return (filled as Filled).given.keys();
    }
    function differs(
      whole: Plan6,
      first: Record<string, unknown>,
      all: unknown[],
    ): ReturnType<typeof end> {
      const o = allObservations(whole.observations).find((x) => x.path === first['path']);
      const more = all.length > 1 ? ` ${String(all.length - 1)} more differ.` : '';
      if (!o)
        return noQuestion(
          'notTheSame',
          `What the server holds is not what was sent: ${cut(JSON.stringify(first))}.${more}`,
        );
      const address = addressOf(o);
      const words =
        first['kind'] === 'otherValue'
          ? `“${label(address)}”: ${shown(first['planned'])} was sent, the server holds ${shown(first['held'])}, and O4 calls the form not confirmed.${more}`
          : `“${label(address)}”: what the server holds is not what was sent (${String(first['kind'])}).${more}`;
      return at('notTheSame', address, words);
    }
  });
}

/** Whether the form asks for its date as a date that she can set. */
export const canBeDatedAsWritten = (model: FormModel): boolean =>
  [...core.questionKeys(model).keys()].some(
    (q) =>
      q.save === 'encounterDatetime' &&
      q.kind === 'date' &&
      q.settings['readOnly'] !== true &&
      q.settings['disabled'] !== true,
  );

/** The path in the record of what is answered at an address. */
function pathAt(address: string): string {
  const [, key = address, row] = /^(.*?)(?:#(\d+))?$/.exec(address) ?? [];
  return row === undefined ? core.pathOf(key) : core.pathOf(key, Number(row));
}

/** The first answered question, in the form's order, that is nowhere in the plan (S10-Qf). */
export function notSent(model: FormModel, plan: Plan6, filled: Filled): string | undefined {
  const keys = byKey(model, core);
  const observations = allObservations(plan.observations);
  // A saved form has one date, one place and one provider of its own: the first question's.
  const one = new Set<string>();
  const inPlan = (address: string, value: Value): boolean => {
    const q = questionAt(keys, address);
    if (!q || q.save === 'notSaved') return true;
    const choices = Array.isArray(value) ? value : [value];
    switch (q.save) {
      case 'encounterDatetime':
      case 'encounterLocation':
      case 'encounterProvider': {
        if (one.has(q.save)) return false;
        one.add(q.save);
        return q.save === 'encounterDatetime'
          ? plan.date.sent.startsWith(String(value))
          : value === (q.save === 'encounterLocation' ? plan.location : plan.provider);
      }
      case 'diagnosis':
        return choices.every((c) =>
          (plan.diagnoses ?? []).some((d) => d.question === q.id && d.concept === c),
        );
      case 'testOrder':
        return choices.every((c) =>
          (plan.orders ?? []).some((o) => o.question === q.id && o.concept === c),
        );
      case 'personAttribute':
        return (plan.details ?? []).some(
          (d) => d.attributeType === q.settings['attributeType'] && d.value === value,
        );
    }
    if (isOwnDate(address) && !keys.has(address.replace(/#\d+$/, '')))
      return observations.some(
        (o) =>
          o.path === pathAt(address.slice('date_'.length)) &&
          (o as { date?: string }).date?.startsWith(String(value)),
      );
    return observations.some((o) => o.path === pathAt(address) && o.value !== null);
  };
  const order = filled.state.questions.map((s) => s.address).filter((a) => filled.given.has(a));
  return order.find((address) => !inPlan(address, filled.given.get(address) ?? null));
}
