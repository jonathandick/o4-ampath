// O4's forms engine under Node, from the pinned foundation: a form opened, answered, planned and
// saved by the same code the form's screen in the chart uses (its reader, its store, its plan and
// its backend calls). So what a script here saves is what the form would save.
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { BACKEND } from './backend.mjs';

const root = new URL('../../', import.meta.url);
const foundation = new URL('foundation/packages/', root);

// The foundation's sources import each other as './x.js'; run from source, the file is './x.ts'.
registerHooks({
  resolve(specifier, context, next) {
    const ours = /\/foundation\/packages\/(forms|forms-ui|clinical|core)\/src\//;
    return next(
      specifier.startsWith('.') && specifier.endsWith('.js') && ours.test(context.parentURL ?? '')
        ? `${specifier.slice(0, -3)}.ts`
        : specifier,
      context,
    );
  },
});
const source = (path) => import(new URL(path, foundation).href);
const { readForm, planSave, compareSaved, describeDifference } = await source('forms/src/index.ts');
const { createFormStore } = await source('forms-ui/src/store.ts');
const { createEncounter, readEncounter, lastVisit, referenceRanges, saveDetails } = await source(
  'core/src/data/encounters.ts',
);
const { conceptAnswers, formDictionary } = await source('core/src/data/form-needs.ts');

export const formText = (file) => readFileSync(new URL(`forms/files/${file}`, root), 'utf8');

const ID = /^[0-9a-f-]{36}$/i;
/** Every concept a form file names, as the form's screen collects them before it opens a form. */
export function conceptsIn(text) {
  const found = new Set();
  const walk = (value, key) => {
    if (key === 'concept' && typeof value === 'string' && ID.test(value)) found.add(value);
    else if (typeof value === 'string')
      for (const match of value.matchAll(
        /getValue\(\s*['"]([0-9a-f-]{36})(?:\.([0-9a-f-]{36}))?['"]/gi,
      ))
        for (const id of [match[1], match[2]]) if (id) found.add(id);
    if (Array.isArray(value)) for (const each of value) walk(each, '');
    else if (typeof value === 'object' && value !== null)
      for (const [name, inner] of Object.entries(value)) walk(inner, name);
  };
  walk(JSON.parse(text), '');
  return [...found];
}

/** An answer of the backend calls, or an error with the server's words. */
function got(answer, what) {
  if (answer.ok) return answer;
  throw new Error(`${what}: ${answer.reached ? `${answer.status}: ${answer.message}` : 'no answer'}`);
}

/** Which of these concepts the server has, each as the form's reader needs it. */
export async function serverConcepts(ids) {
  const pages = [];
  for (let i = 0; i < ids.length; i += 100) pages.push(ids.slice(i, i + 100));
  const all = {};
  for (const answer of await Promise.all(pages.map((page) => formDictionary(page, BACKEND))))
    Object.assign(all, got(answer, 'the dictionary').concepts);
  return all;
}

/** The form read against a dictionary. `held` is why it cannot be opened, empty when it can. */
export function read(text, concepts) {
  const { model, report } = readForm(text, { concepts });
  const opens = model && report.state !== 'held' && report.state !== 'not judged';
  return { model: opens ? model : null, held: report.held };
}

const inside = (questions) => questions.flatMap((q) => [q, ...inside(q.questions)]);
export const questionsOf = (model) =>
  inside(model.pages.flatMap((page) => page.sections.flatMap((section) => section.questions)));

/** A form open for a patient on a day, in a visit, as the screen opens it. */
export async function open({ model, concepts, patient, sex, birthDate, now, visitKind, clinician, clinic }) {
  const all = questionsOf(model);
  const idOf = (save) => all.find((q) => q.save === save)?.id;
  const numeric = [
    ...new Set(all.flatMap((q) => (q.concept && q.valueType === 'number' ? [q.concept] : []))),
  ];
  const asked = [
    ...new Set(
      all.flatMap((q) =>
        q.kind === 'select-concept-answers' && q.answers.length === 0 && q.concept ? [q.concept] : [],
      ),
    ),
  ];
  const [last, ranges, listed] = await Promise.all([
    model.encounterType ? lastVisit(patient, model.encounterType, now.instant, BACKEND) : { ok: true, encounter: null },
    numeric.length ? referenceRanges(patient, numeric, BACKEND) : { ok: true, ranges: [] },
    asked.length ? conceptAnswers(asked, BACKEND) : { ok: true, answers: {} },
  ]);
  const [year, month, day] = birthDate.split('-').map(Number);
  const date = idOf('encounterDatetime');
  const provider = idOf('encounterProvider');
  const location = idOf('encounterLocation');
  const store = createFormStore({
    model,
    patient: { sex, birthDate: { year, month, day } },
    today: now.day,
    ranges: got(ranges, 'the ranges').ranges,
    lastVisit: got(last, 'the last visit').encounter,
    visitTypeUuid: visitKind,
    fetched: {
      conceptAnswers: got(listed, 'the answers').answers,
      conceptDatatypes: Object.fromEntries(
        all.flatMap((q) =>
          q.valueType === 'date' && q.concept && concepts[q.concept]?.datatype
            ? [[q.concept, concepts[q.concept].datatype]]
            : [],
        ),
      ),
    },
    ...(date ? { dateQuestion: date } : {}),
    answers: {
      ...(date ? { [date]: now.day } : {}),
      ...(provider ? { [provider]: clinician } : {}),
      ...(location ? { [location]: clinic } : {}),
    },
  });
  return { model, store, questions: new Map(all.map((q) => [q.id, q])) };
}

/**
 * An answer as patients.json writes it
 * (a label, a list of labels, concepts found by a search, days from the visit, or a plain value),
 * as the engine takes it.
 */
function valueOf(question, written, day) {
  const chosen = (label) => {
    const answer = question.answers.find((each) => each.label.trim() === label);
    if (!answer) throw new Error(`${question.id} "${question.label}" has no answer "${label}"`);
    return answer.concept;
  };
  if (typeof written === 'object' && 'concepts' in written) return written.concepts;
  if (typeof written === 'object' && 'days' in written)
    return new Date(Date.parse(day) + written.days * 86_400_000).toISOString().slice(0, 10);
  if (Array.isArray(written)) return written.map(chosen);
  return question.answers.length > 0 ? chosen(written) : written;
}

/** Gives the form its answers, by question. One that the form does not ask is an error, named. */
export function answer({ model, store, questions }, answers, day) {
  const waiting = new Map(Object.entries(answers));
  const groups = questionsOf(model).filter((q) => q.kind === 'repeating');
  // Round again while anything was taken: an answer may show the question of an earlier one.
  for (let taken = true; taken && waiting.size > 0; ) {
    taken = false;
    for (const [address, written] of waiting) {
      const [id, row] = address.split(/[#@]/);
      const question = questions.get(id.replace(/^date_/, ''));
      if (!question) throw new Error(`the form has no question ${id}`);
      if (address.includes('#')) {
        const group = groups.find((g) => g.questions.some((q) => q.id === id));
        if (group && !store.rows(group.id).includes(Number(row)) && store.state().questions.find((q) => q.id === group.id)?.shown !== false)
          store.addRow(group.id);
      }
      if (!store.question(address)?.shown) continue;
      store.set(address, valueOf(question, written, day));
      waiting.delete(address);
      taken = true;
    }
  }
  if (waiting.size > 0) throw new Error(`the form does not ask ${[...waiting.keys()].join(', ')}`);
}

/** What still stops the save: each question shown that refuses, with the form's own words. */
export const refusing = ({ store, questions }) =>
  store
    .state()
    .questions.filter((q) => q.shown && q.refused.length > 0)
    .map((q) => ({
      address: q.address,
      label: questions.get(q.id)?.label ?? q.id,
      words: q.refused.map((r) => r.message),
    }));

/** Planned by the engine, sent in one request, read back, and compared by the engine. */
export async function save({ model, store }, fields, now) {
  const planned = planSave(model, store.state(), store.answers(), fields, now);
  if (!planned.planned)
    throw new Error(
      `the engine refuses to save: ${planned.stops.map((s) => `${s.address ?? 'the encounter'}: ${s.message}`).join('; ')}`,
    );
  const { plan } = planned;
  const { uuid } = got(await createEncounter(plan, BACKEND), 'the encounter');
  const { encounter } = got(await readEncounter(uuid, BACKEND), 'the encounter read back');
  const compared = compareSaved(plan, encounter);
  if (!compared.same)
    throw new Error(
      `encounter ${uuid} is not as it was sent: ${compared.differences.map((d) => describeDifference(d)).join('; ')}`,
    );
  if (plan.details?.length) got(await saveDetails(fields.patient, plan.details, BACKEND), 'the details');
  return { uuid, observations: encounter.observations.length, orders: plan.orders?.length ?? 0 };
}
