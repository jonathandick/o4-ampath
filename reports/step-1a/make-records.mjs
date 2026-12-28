#!/usr/bin/env node
// Step 1a of docs/design/reports-and-etl.md: the fourteen invented patients of line 3.2 become records
// on the Docker test backend, and the list of what was made is written to records.json beside this
// file. Run it through reports/1a.sh, which resets the backend first.
//
// A visit with a `form` is filled in that form by the forms engine and saved as the engine's screen
// saves it: the engine's plan, the data layer's request. A visit with `direct` is written through
// the backend's ordinary interface, names no form, and is marked "direct" with the reason; what the
// form says when it is offered the same facts is asked first, each time.
//
//   node reports/step-1a/make-records.mjs                              line 3.2's fourteen
//   node reports/step-1a/make-records.mjs reports/step-4/patients.mjs  another line's, by a file of
//                                    the same shape that also says, in LIST, what is its own
//   node reports/step-1a/make-records.mjs reports/chart/patients.mjs   the site's, for the chart
//                                    (reports/chart.sh): LIST also says the kind of visit, the
//                                    clinic, a shift of every date in days, and who is on no page
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import process from 'node:process';
import { fixtures, sprint7Fixtures } from '../../engine/harness/forms-fixtures.mjs';
import {
  BACKEND,
  DICTIONARY,
  RECORDS_FILE,
  call,
  createEncounter,
  formDictionary,
  forms,
  fromRoot,
  numberOf,
  ok,
  readEncounter,
  readJson,
} from './backend.mjs';

const { FORMS, PATIENTS, PATIENTS_FILE, QUESTIONS, YEARS_BACK, LIST } = await import(
  process.argv[2] ? fromRoot(process.argv[2]).href : './patients.mjs'
);
/** What is one list's own: the words it is spoken of in, its ids, its names, its file, its command. */
const {
  step = 'step 1a',
  idOf = (what) => what,
  familyName = 'Reportline',
  recordsFile = RECORDS_FILE,
  /** The backend's kind of visit; the site's loader retires "Facility Visit". */
  visitTypeName = 'Facility Visit',
  /** A clinic by its name; without one, the first the fixtures find. */
  clinic = null,
  /** Every date, birthdays included, moved by so many days once it has been held to the page. */
  shiftDays = 0,
  /** Patients of this list that the patients file does not have, by letter. */
  onNoPage = [],
  /** What to say when the patients are there already; without it the run stops. */
  alreadyThere = null,
  /** Test forms of this run, by record, that no chart may offer once the records are made. */
  withdrawnForms = [],
  what: whatList = 'Step 1a: the fourteen invented patients of MOH 731 line 3.2 as records on the Docker test backend. Made-up data. Written by reports/1a.sh; not edited by hand.',
} = LIST ?? {};

const { readForm, workOut, planSave, compareSaved, conceptsNamed } = forms;
const calendar = (day) => {
  const [year, month, date] = day.split('-').map(Number);
  return { year, month, day: date };
};
/** An id that is the same on every run, for what may be given one: a patient and a visit. */
const fixedId = (what) => {
  const h = createHash('sha1')
    .update(`o4 reports step 1a: ${idOf(what)}`)
    .digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
};
const stopNow = (why) => {
  process.stderr.write(`${step}: STOPPED: ${why}\n`);
  process.exit(1);
};

// ---- The patients file's own dates, moved, against patients.mjs.

const MONTHS = Object.fromEntries(
  ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map(
    (name, i) => [name, String(i + 1).padStart(2, '0')],
  ),
);
/** "4 Jul 1990", moved. */
const dayOfWords = (words) => {
  const [d, m, y] = words.split(' ');
  return `${Number(y) - YEARS_BACK}-${MONTHS[m]}-${d.padStart(2, '0')}`;
};
const page = readJson(PATIENTS_FILE);
for (const p of PATIENTS) {
  if (onNoPage.includes(p.patient)) continue;
  const paged = page.patients.find((x) => x.patient === p.patient);
  if (!paged) stopNow(`the patients file has no patient ${p.patient}`);
  const { facts } = paged;
  if (paged.sex !== p.sex || dayOfWords(paged.born) !== p.birthdate)
    stopNow(`patient ${p.patient} is not of the sex and birthday of the patients file`);
  const said = [...facts.matchAll(/(\d{1,2}) (Jan|Feb|Mar|Apr) (\d{4})/g)].map(
    ([, d, m, y]) => `${Number(y) - YEARS_BACK}-${MONTHS[m]}-${d.padStart(2, '0')}`,
  );
  const inherited = p.as ? [PATIENTS.find((x) => x.patient === p.as).visits[0].day] : [];
  const chosen = p.visits.flatMap((v) => v.chosenDates ?? []);
  const used = p.visits
    .flatMap((v) => [v.day, v.facts.returnDate, v.facts.startDate])
    .concat(p.died);
  const mine = [...new Set(used.filter(Boolean))].sort();
  const theirs = [...new Set([...said, ...inherited, ...chosen])].sort();
  if (JSON.stringify(mine) !== JSON.stringify(theirs))
    stopNow(`patient ${p.patient}'s dates, ${mine}, are not the patients file's, ${theirs}`);
}
if (page.patients.length !== PATIENTS.length - onNoPage.length)
  stopNow('the patients file has other patients');

// The dates, held to the page above, are now moved, all by the same number of days.
if (shiftDays !== 0) {
  const moved = (day) =>
    new Date(Date.parse(`${day}T00:00:00Z`) + shiftDays * 86_400_000).toISOString().slice(0, 10);
  const move = (value) => {
    if (typeof value === 'string') return /^\d{4}-\d{2}-\d{2}$/.test(value) ? moved(value) : value;
    if (Array.isArray(value)) return value.map(move);
    if (value !== null && typeof value === 'object')
      return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, move(v)]));
    return value;
  };
  PATIENTS.splice(0, PATIENTS.length, ...PATIENTS.map(move));
}

// ---- What the backend must hold first.

const session = await ok('GET', '/session');
if (!Array.isArray(session.allowedLocales) || session.allowedLocales.some((x) => x === null))
  stopNow('the backend came up with a broken list of languages: reset it again');
/** Unpublished and retired, so that the chart's forms list does not offer them. The encounters made
 * through them stay. */
async function withdrawForms() {
  for (const uuid of withdrawnForms) {
    await ok('POST', `/form/${uuid}`, { published: false });
    await ok('DELETE', `/form/${uuid}?reason=a+test+form%2C+not+one+of+the+distribution`);
  }
}
const there = [];
for (const p of PATIENTS)
  if ((await call('GET', `/person/${fixedId(`patient ${p.patient}`)}`)).status === 200)
    there.push(p.patient);
if (there.length === PATIENTS.length && alreadyThere) {
  await withdrawForms(); // a run of an earlier commit left them published
  process.stdout.write(`${step}: ${alreadyThere}\n`);
  process.exit(0);
}
if (there.length > 0)
  stopNow(
    alreadyThere
      ? `patients ${there.join(', ')} are there and the others are not: ./start-over, then this again`
      : `patient ${there[0]} is there already: run reports/1a.sh, which resets the backend, first`,
  );
const found = await fixtures();
await sprint7Fixtures(); // makes the adult return form's record and its kind of visit
if (clinic) {
  const named = (await ok('GET', '/location?v=custom:(uuid,display,retired)&limit=100')).results.find(
    (l) => !l.retired && l.display === clinic,
  );
  if (!named) stopNow(`the backend has no clinic called "${clinic}"`);
  found.location = { uuid: named.uuid, display: named.display };
}

/** The concepts a form names that the backend lacks, from our copy of AMPATH's 2020 dictionary. */
async function loadConcepts(text) {
  const wanted = conceptsNamed(text).filter((id) => DICTIONARY[id]);
  const { concepts } = await formDictionary(wanted, BACKEND);
  const there = new Set(Object.keys(concepts));
  const kinds = new Map(
    (await ok('GET', '/conceptdatatype?v=custom:(uuid,name)&limit=100')).results.map((x) => [
      x.name,
      x.uuid,
    ]),
  );
  const classes = new Map(
    (await ok('GET', '/conceptclass?v=custom:(uuid,name)&limit=100')).results.map((x) => [
      x.name,
      x.uuid,
    ]),
  );
  const offered = new Map();
  const walk = (node) => {
    if (Array.isArray(node)) return node.forEach(walk);
    if (node === null || typeof node !== 'object') return undefined;
    const o = node.questionOptions;
    if (o?.concept && Array.isArray(o.answers))
      offered.set(o.concept, [
        ...new Set([...(offered.get(o.concept) ?? []), ...o.answers.map((a) => a.concept)]),
      ]);
    return Object.values(node).forEach(walk);
  };
  walk(JSON.parse(text));
  const added = [];
  const leftOut = [];
  const add = async (id) => {
    if (there.has(id)) return;
    there.add(id);
    const entry = DICTIONARY[id];
    const answers = (offered.get(id) ?? []).filter((a) => wanted.includes(a));
    for (const a of answers) await add(a);
    const kind =
      entry.datatype === 'Number'
        ? 'Numeric'
        : entry.datatype === 'Boolean' && answers.length > 0
          ? 'Coded'
          : entry.datatype;
    const name = (entry.names?.fullySpecified ?? id).trim();
    const body = (called) => ({
      uuid: id,
      names: [
        { name: called, locale: 'en', localePreferred: true, conceptNameType: 'FULLY_SPECIFIED' },
      ],
      datatype: kinds.get(kind),
      conceptClass: classes.get(entry.class) ?? classes.get('Misc'),
      ...(kind === 'Coded' ? { answers } : {}),
      ...(kind === 'Numeric' ? { ...(entry.limits ?? {}), allowDecimal: entry.allowDecimal } : {}),
    });
    let r = await call('POST', '/concept', body(name));
    if (r.status >= 400 && /duplicate|already/i.test(r.text))
      r = await call('POST', '/concept', body(`${name} [${id.slice(0, 8)}] (AMPATH test data)`));
    if (r.status >= 300) leftOut.push(`${name} (${id}): ${r.status}`);
    else added.push(id);
  };
  for (const id of wanted) await add(id);
  return { added, leftOut };
}

const opened = {};
for (const [key, form] of Object.entries(FORMS)) {
  const text = readFileSync(fromRoot(`forms/files/${form.file}.json`), 'utf8');
  const written = JSON.parse(text);
  const { added, leftOut } = await loadConcepts(text);
  if ((await call('GET', `/encountertype/${written.encounterType}`)).status !== 200)
    await ok('POST', '/encountertype', {
      uuid: written.encounterType,
      name: `${key} visit (AMPATH test data)`,
      description: `Synthetic test data: the encounter type identifier of AMPATH's ${form.file}`,
    });
  if ((await call('GET', `/form/${form.record}`)).status !== 200)
    await ok('POST', '/form', {
      uuid: form.record,
      name: `${written.name} (AMPATH test data)`,
      version: written.version,
      encounterType: written.encounterType,
      published: true,
    });
  const asked = await formDictionary(conceptsNamed(text), BACKEND);
  if (!asked.ok) stopNow(`the backend gave no dictionary for ${form.file}: ${asked.message}`);
  const { model, report } = readForm(text, { concepts: asked.concepts });
  if (!model || report.held.length > 0)
    stopNow(`${form.file} does not open: ${JSON.stringify(report.held).slice(0, 400)}`);
  opened[key] = {
    ...form,
    model,
    encounterType: written.encounterType,
    ids: Object.fromEntries(Object.entries(asked.concepts).map(([id, c]) => [id, c.uuid])),
    datatypes: Object.fromEntries(
      Object.entries(asked.concepts).flatMap(([id, c]) => (c.datatype ? [[id, c.datatype]] : [])),
    ),
  };
  process.stdout.write(
    `${step}: ${form.file}: opens; ${added.length} concepts added${leftOut.length ? `, refused: ${leftOut.join('; ')}` : ''}\n`,
  );
}
/** A kind of visit that neither form names in a rule. */
const visitType = (await ok('GET', '/visittype?v=custom:(uuid,name,retired)')).results.find(
  (t) => !t.retired && t.name === visitTypeName,
);
if (!visitType) stopNow(`the backend has no kind of visit called "${visitTypeName}"`);

// ---- Filling a form.

/** The state of a form with these answers; the form's `rest` fills only what it insists on. */
function fill(form, person, day, given, visitStart) {
  const answers = {
    ...given,
    [form.fields.date]: day,
    [form.fields.provider]: found.provider.uuid,
    [form.fields.place]: found.location.uuid,
  };
  const work = () =>
    workOut(form.model, {
      patient: { sex: person.sex, birthDate: calendar(person.birthdate) },
      encounterDate: calendar(day),
      answers,
      visitStart,
      visitTypeUuid: visitType.uuid,
      fetched: {
        visitTypeUuid: visitType.uuid,
        conceptDatatypes: form.datatypes,
        conceptIds: form.ids,
      },
    });
  let state = work();
  for (let pass = 0; pass < 10; pass += 1) {
    const next = state.questions.filter(
      (q) =>
        q.shown &&
        q.refused.length > 0 &&
        answers[q.address] === undefined &&
        q.address in form.rest,
    );
    if (next.length === 0) break;
    for (const q of next) answers[q.address] = form.rest[q.address];
    state = work();
  }
  return { answers, state };
}
const plan = (form, filled, patient, visit, visitStart) =>
  planSave(
    form.model,
    filled.state,
    filled.answers,
    {
      patient,
      form: form.record,
      providerRole: found.role.uuid,
      ...(visit ? { visit, visitStart } : {}),
      details: {},
    },
    { day: new Date().toISOString().slice(0, 10), instant: new Date().toISOString() },
  );

// ---- Every form is filled before anything is written, so that a refusal leaves no half-made list.

const prepared = new Map();
for (const p of PATIENTS)
  for (const [n, v] of p.visits.entries()) {
    const patient = fixedId(`patient ${p.patient}`);
    const visit = fixedId(`visit ${p.patient} ${n + 1}`);
    // A past day's form is saved as that day at 00:00 by the backend's clock, so the visit begins
    // then; a patient with a time in the patients file has a visit that begins at that time.
    const start = `${v.day}T${v.time ?? '00:00'}:00.000+0000`;
    const form = opened[v.form ?? v.tried.form];
    const given = { ...(v.answers ?? v.tried.answers) };
    if (v.facts.returnDate) given[form.returnDate] = v.facts.returnDate;
    const planned = plan(form, fill(form, p, v.day, given, start), patient, visit, start);
    const said = planned.planned ? [] : planned.stops.map((s) => `${s.address}: ${s.message}`);
    if (v.form && !planned.planned)
      stopNow(`patient ${p.patient}, ${v.day}: ${form.file} refuses: ${said.join('; ')}`);
    if (v.direct && planned.planned)
      stopNow(`patient ${p.patient}, ${v.day}: the form takes it after all: enter it through it`);
    prepared.set(v, { patient, visit, start, form, plan: planned.plan, said });
  }

// ---- The records.

/** The observations of an encounter that the line reads, in QUESTIONS' order. */
async function observations(encounter) {
  const { obs: top } = await ok(
    'GET',
    `/encounter/${encounter}?v=custom:(obs:(uuid,concept:(uuid),value,voided,groupMembers:(uuid,concept:(uuid),value,voided)))`,
  );
  // An answer may be saved inside a group (the initial forms' "Transfer in from other centre").
  const obs = top.flatMap((o) => [o, ...(o.groupMembers ?? [])]);
  return Object.entries(QUESTIONS).flatMap(([question, concept]) =>
    obs
      .filter((o) => o.concept.uuid === concept && !o.voided)
      .map((o) => {
        const coded = typeof o.value === 'object' && o.value !== null;
        const value = coded ? o.value.uuid : String(o.value).slice(0, 10);
        return {
          question,
          concept,
          number: numberOf(concept),
          uuid: o.uuid,
          value,
          ...(coded ? { valueNumber: numberOf(value), valueName: o.value.display } : {}),
        };
      }),
  );
}

const made = [];
for (const [index, p] of PATIENTS.entries()) {
  const uuid = fixedId(`patient ${p.patient}`);
  const { identifier } = await ok('POST', `/idgen/identifiersource/${found.source}/identifier`, {});
  // The backend lets a person be given an id, and not a patient: the patient is made of the person.
  await ok('POST', '/person', {
    uuid,
    names: [{ givenName: 'Synthetic', familyName: `${familyName} ${p.patient}`, preferred: true }],
    gender: p.sex,
    birthdate: p.birthdate,
    birthdateEstimated: false,
  });
  await ok('POST', '/patient', {
    person: uuid,
    identifiers: [
      { identifier, identifierType: found.idType, location: found.location.uuid, preferred: true },
    ],
  });
  const visits = [];
  for (const [n, v] of p.visits.entries()) {
    const { visit, start, form, plan: planned, said } = prepared.get(v);
    await ok('POST', '/visit', {
      uuid: visit,
      patient: uuid,
      visitType: visitType.uuid,
      location: found.location.uuid,
      startDatetime: start,
      stopDatetime: `${v.day}T17:00:00.000+0000`,
    });
    const where = `patient ${p.patient}, ${v.day}`;
    const entry = { visit, day: v.day, how: v.form ? 'form' : 'direct' };
    if (v.form) {
      const sent = await createEncounter(planned, BACKEND);
      if (!sent.ok) stopNow(`${where}: the backend refused the form: ${sent.message}`);
      const held = await readEncounter(sent.uuid, BACKEND);
      if (!held.ok) stopNow(`${where}: saved and not read back: ${held.message}`);
      const compared = compareSaved(planned, held.encounter, form.ids);
      if (!compared.same)
        stopNow(`${where}: held otherwise than sent: ${JSON.stringify(compared.differences)}`);
      Object.assign(entry, {
        encounter: sent.uuid,
        encounterType: form.encounterType,
        form: form.record,
        formFile: form.file,
        answersSaved: planned.observations.length,
      });
    } else {
      const { uuid: encounter } = await ok('POST', '/encounter', {
        patient: uuid,
        visit,
        encounterType: form.encounterType, // the kind the form tried would have given
        location: found.location.uuid,
        encounterDatetime: start,
        encounterProviders: [{ provider: found.provider.uuid, encounterRole: found.role.uuid }],
        obs: Object.entries(v.facts).map(([q, value]) => ({ concept: QUESTIONS[q], value })),
      });
      Object.assign(entry, {
        encounter,
        encounterType: form.encounterType,
        form: null,
        whyDirect: v.direct,
        formTried: form.file,
        formSaid: said,
      });
    }
    if (v.added) entry.notInThePatientsFile = v.added;
    entry.observations = await observations(entry.encounter);
    visits.push(entry);
  }
  // A death is on the person's record, not on a form of this step: written directly.
  if (p.died)
    await ok('POST', `/person/${uuid}`, {
      dead: true,
      deathDate: `${p.died}T00:00:00.000+0000`,
      causeOfDeath: 'a899b50a-1350-11df-a1f1-0026b9348838', // "UNKNOWN": the page gives no cause
    });
  const through = visits.every((v) => v.how === 'form');
  made.push({
    patient: p.patient,
    uuid,
    identifier,
    sex: p.sex,
    birthdate: p.birthdate,
    ...(p.died ? { died: p.died, deathWritten: 'direct, on the person’s record' } : {}),
    enteredThrough: through ? 'form' : 'direct',
    visits,
  });
  process.stdout.write(
    `${step}: ${index + 1} of ${PATIENTS.length}: patient ${p.patient}: ${visits.map((v) => `${v.day} ${v.how}`).join(', ')}\n`,
  );
}

// ---- The list, for the next steps.

const serverMade = new Set(['encounter', 'uuid', 'identifier', 'sameEachTime']);
const content = (list) =>
  JSON.stringify(list, (key, value) => (serverMade.has(key) ? undefined : value));
const list = {
  what: whatList,
  from: PATIENTS_FILE,
  month: '2026-03',
  standsFor: page.month,
  numbers: Object.fromEntries(
    Object.entries(QUESTIONS).map(([question, concept]) => [
      question,
      { concept, number: numberOf(concept), name: DICTIONARY[concept].names.fullySpecified },
    ]),
  ),
  sameEachTime: createHash('sha256').update(content(made)).digest('hex'),
  patients: made,
};
const listed = existsSync(fromRoot(recordsFile)) ? readJson(recordsFile) : null;
const before = listed?.sameEachTime ?? null;
const kept = made.flatMap((p) => {
  const was = listed?.patients.find((x) => x.patient === p.patient);
  return was ? [[p.patient, content(was) === content(p)]] : [];
});
await withdrawForms();
writeFileSync(fromRoot(recordsFile), `${JSON.stringify(list, null, 2)}\n`);
process.stdout.write(
  `${step}: ${made.filter((p) => p.enteredThrough === 'form').length} of ${made.length} patients through the forms; list in ${recordsFile}\n` +
    `${step}: the records, but for the ids the backend makes, are ${before === null ? 'listed for the first time' : before === list.sameEachTime ? 'the same as in the list that was there' : 'NOT the same as in the list that was there'} (${list.sameEachTime.slice(0, 12)})\n` +
    `${step}: patients who were in the list that was there: ${kept.length}; the same as they were: ${kept.filter(([, same]) => same).length}` +
    `${kept.some(([, same]) => !same) ? `; NOT THE SAME: ${kept.flatMap(([who, same]) => (same ? [] : [who])).join(', ')}` : ''}\n`,
);
