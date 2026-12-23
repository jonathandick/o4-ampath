#!/usr/bin/env node
// node test-backend/count.mjs [--write]
// Which of AMPATH's 125 form files open on this test backend, and which can be saved. Prints one
// line a form; with --write it also writes site/forms-here.json, which the "What this is" page
// reads. Run it after test-backend/load.mjs. Three questions are asked of each file:
//
//   engine   does the forms engine open it, given AMPATH's public dictionary?
//   opens    does it open here, given only the concepts this test backend has? (The form's screen
//            opens a form only when the backend has every concept it needs.)
//   saves    tried, not reasoned: the form is filled for a made-up patient, saved in one request,
//            and read back the same. Every concept the form can send is on the backend too.
//
// It invents no concept. The made-up patient is struck out and whatever else it added is removed
// at the end.
import console from 'node:console';
import process from 'node:process';
import crypto from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { call, find } from './lib/backend.mjs';
import * as engine from './lib/engine.mjs';

const at = (path) => new URL(path, import.meta.url);
const json = (path) => JSON.parse(readFileSync(at(path), 'utf8'));
const { forms, providerRole } = json('../forms/forms.json');
const { clinicians, patients } = json('patients.json');
const recordOf = new Map(Object.entries(forms).map(([record, form]) => [form.file, record]));
const publicDictionary = json('../foundation/harness/forms-dictionary/ampath-dictionary.json').concepts;
const files = readdirSync(at('../forms/files/')).sort((a, b) => a.localeCompare(b, 'en'));
const texts = new Map(files.map((file) => [file, engine.formText(file)]));
const all = [...new Set([...texts.values()].flatMap((text) => engine.conceptsIn(text)))];
const here = await engine.serverConcepts(all);

const PATIENT = crypto.randomUUID();
const HIV = '138405AAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'; // CIEL 138405, on the backend already
const VISIT_KIND = patients[0].visits[0].kind;
const now = { day: new Date().toISOString().slice(0, 10), instant: new Date(Date.now() - 60_000).toISOString() };
const place = (await call('GET', '/location?q=Mto%20Clinic&v=custom:(uuid)')).results[0].uuid;
const clinician = Object.values(clinicians)[0].uuid;

/** What to try for a question, in turn. */
function candidates(q) {
  const listed = q.answers.map((a) => a.concept);
  if (q.save === 'diagnosis') return [q.valueType === 'codedList' ? [HIV] : HIV];
  if (q.save === 'personAttribute') return [place];
  if (q.kind === 'encounter-location') return [place];
  if (q.valueType === 'codedList') return listed.map((c) => [c]);
  if (listed.length > 0) return listed;
  if (['drug', 'problem'].includes(q.kind)) return [HIV];
  if (q.valueType === 'date') return [now.day, day(-30), day(30)];
  // A height and a weight that belong together: the forms work the body-mass index out of them.
  if (q.valueType === 'number' && /^height/i.test(q.label.trim())) return [160];
  if (q.valueType === 'number' && /^weight/i.test(q.label.trim())) return [60];
  if (q.valueType === 'number') return [20, 37, 100, 160, 5, 1, 0];
  if (q.valueType === 'text') return ['Made-up text'];
  return [];
}
const day = (days) => new Date(Date.parse(now.day) + days * 86_400_000).toISOString().slice(0, 10);

/** Fills what the form shows, one answer a question, changing those it refuses. */
function fill(form) {
  const { model, store, questions } = form;
  for (const group of engine.questionsOf(model))
    if (group.kind === 'repeating' && store.question(group.id)?.shown !== false && group.questions.length > 0)
      store.addRow(group.id);
  const tried = new Map();
  for (let turn = 0; turn < 8; turn += 1) {
    let changed = false;
    for (const { address } of store.state().questions) {
      const state = store.question(address);
      if (!state?.shown || !state.enterable) continue;
      const answered = store.answers()[address] !== undefined;
      if (answered && state.refused.length === 0) continue;
      const dated = address.startsWith('date_');
      const question = questions.get(address.replace(/^date_/, '').split(/[#@]/)[0]);
      if (!question || ['encounterDatetime', 'encounterProvider', 'encounterLocation', 'notSaved', 'obsGroup'].includes(question.save)) continue;
      const list = dated ? [now.day] : candidates(question);
      const n = tried.get(address) ?? 0;
      if (n >= list.length) {
        // Nothing fits: left empty, unless it is already.
        if (answered) store.set(address, null);
        continue;
      }
      tried.set(address, n + 1);
      store.set(address, list[n]);
      changed = true;
    }
    if (!changed) break;
  }
}

/** Removed for good; or struck out, where the backend keeps what something else still names. */
const remove = (path) =>
  call('DELETE', `${path}?purge=true`).catch(() => call('DELETE', `${path}?reason=counted`));

/** Takes back a number the backend's own limits refuse, though the form takes it. Each is named. */
function outsideLimits({ store, questions }) {
  const named = [];
  for (const [address, value] of Object.entries(store.answers())) {
    const question = questions.get(address.split(/[#@]/)[0]);
    const { lowAbsolute: low, hiAbsolute: high } = here[question?.concept]?.limits ?? {};
    if (typeof value !== 'number' || !(value < low || value > high)) continue;
    store.set(address, null);
    named.push(`"${question.label}": the test server takes only ${low ?? 'anything'} to ${high ?? 'anything'}, and refuses ${value}, which the form takes`);
  }
  return named;
}

async function trySave(file, model) {
  const { encounterType, name, version } = JSON.parse(texts.get(file));
  const listed = recordOf.get(file);
  const record = listed ?? crypto.randomUUID();
  const madeType = !(await find(`/encountertype/${encounterType}`));
  if (madeType)
    await call('POST', '/encountertype', { uuid: encounterType, name: `Counted ${encounterType}`, description: 'Removed at the end of the count' });
  if (!listed)
    await call('POST', '/form', { uuid: record, name, version: String(version), encounterType, published: false });
  let encounter;
  try {
    const form = await engine.open({
      model, concepts: here, patient: PATIENT, sex: 'F', birthDate: '1995-03-01', now,
      visitKind: VISIT_KIND, clinician, clinic: place,
    });
    fill(form);
    const refused = outsideLimits(form);
    const saved = await engine.save(form, { patient: PATIENT, form: record, providerRole }, now);
    encounter = saved.uuid;
    return { saves: true, observations: saved.observations, refused };
  } catch (error) {
    return { saves: false, why: error.message.slice(0, 600) };
  } finally {
    if (encounter) await remove(`/encounter/${encounter}`);
    if (!listed) await remove(`/form/${record}`);
    if (madeType) await remove(`/encountertype/${encounterType}`);
  }
}

const rows = [];
await makePatient();
try {
  for (const file of files) {
    const text = texts.get(file);
    const byEngine = engine.read(text, publicDictionary);
    const byHere = engine.read(text, here);
    const missing = engine.conceptsIn(text).filter((id) => !(id in here)).length;
    const row = {
      file,
      name: JSON.parse(text).name.trim(),
      inTheList: recordOf.has(file),
      engineOpens: byEngine.model !== null,
      opensHere: byHere.model !== null,
      savesHere: false,
      conceptsMissing: missing,
    };
    if (byHere.model) {
      const { saves, observations, why, refused } = await trySave(file, byHere.model);
      if (refused?.length) row.exceptHere = refused;
      row.savesHere = saves && missing === 0;
      if (why) row.whyNot = why;
      else if (missing > 0) row.whyNot = 'some of its answers are on concepts the test server lacks';
      console.log(`${saves ? 'saved ' : 'NOT saved'} ${row.name} (${observations ?? why})`);
    } else
      row.whyNot = !byEngine.model
        ? 'the forms engine does not open it yet'
        : missing > 0
          ? 'the test server lacks concepts the form needs'
          : 'the form file has no real concept for some of its questions';
    rows.push(row);
  }
} finally {
  await remove(`/patient/${PATIENT}`);
}

async function makePatient() {
  const source = (await call('GET', '/idgen/identifiersource?v=full')).results.find((s) => s.identifierType.name === 'OpenMRS ID' && !s.retired);
  const { identifier } = await call('POST', `/idgen/identifiersource/${source.uuid}/identifier`, {});
  await call('POST', '/patient', {
    uuid: PATIENT,
    person: { uuid: PATIENT, names: [{ givenName: 'Count', familyName: 'Sample' }], gender: 'F', birthdate: '1995-03-01' },
    identifiers: [{ identifier, identifierType: source.identifierType.uuid, location: place, preferred: true }],
  });
}

const count = (test) => rows.filter(test).length;
const totals = {
  forms: rows.length,
  engineOpens: count((r) => r.engineOpens),
  opensHere: count((r) => r.opensHere),
  savesHere: count((r) => r.savesHere),
  inTheList: count((r) => r.inTheList),
  inTheListOpensHere: count((r) => r.inTheList && r.opensHere),
  inTheListSavesHere: count((r) => r.inTheList && r.savesHere),
};
console.log(JSON.stringify(totals, null, 2));
if (process.argv.includes('--write'))
  writeFileSync(at('../site/forms-here.json'), `${JSON.stringify({ totals, forms: rows }, null, 2)}\n`);
