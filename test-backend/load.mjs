#!/usr/bin/env node
// node test-backend/load.mjs
// Loads the made-up data the site needs onto the test backend, through its REST API only.
// Synthetic data only: every patient, clinic and clinician here is made up. It can be run twice
// without harm: each thing is added only if it is not there, and nothing entered since is touched.
//
//   names.json      AMPATH's names for the kinds of visit and the encounter types
//   patients.json   the two clinics, the two clinicians, the five patients and their histories
//   ../forms/forms.json   the forms the chart offers
//
// The earlier visits' forms are answered and saved through the forms engine (lib/engine.mjs), so
// they are what the form itself would have saved on that day. A visit whose form the engine
// refuses is left out and named, and the script ends with exit code 1.
//
// OPENMRS_URL: where the backend answers (default http://localhost:8080/openmrs).
import console from 'node:console';
import process from 'node:process';
import { readdirSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { call, every, find, named } from './lib/backend.mjs';

const json = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const { visitKinds, encounterTypes } = json('names.json');
const { clinics, clinicians, patients, results, everyVisit } = json('patients.json');
const { forms, providerRole } = json('../forms/forms.json');
const say = (words) => console.log(`load: ${words}`);

// 1. The test dictionary (about a minute and a half the first time).
const foundation = new URL('../foundation/', import.meta.url);
const concepts = spawnSync(
  process.execPath,
  [fileURLToPath(new URL('harness/add-concepts.mjs', foundation))],
  { stdio: ['ignore', 'pipe', 'inherit'], env: process.env, encoding: 'utf8' },
);
if (concepts.status !== 0) {
  console.error('load: the test dictionary could not be loaded');
  process.exit(1);
}
say(concepts.stdout.trim().split('\n').pop());
await plainNames();

/** The test dictionary marks many names "(AMPATH test data)" or "(stand-in, test data)", and an
 * earlier form, opened, shows them on line after line, as if the data were AMPATH's. Here the mark
 * is taken off. The backend allows a name to one concept only, and often holds the plain one
 * already: the made-up concept then keeps it with a small "·" after. */
async function plainNames() {
  const MARK = / \((AMPATH test data|stand-in, test data)\)$/;
  const folder = new URL('harness/data/concepts/', foundation);
  const uuids = new Set();
  for (const file of readdirSync(folder).filter((f) => f.endsWith('.json')))
    for (const { uuid } of JSON.parse(readFileSync(new URL(file, folder), 'utf8')).concepts)
      uuids.add(uuid);
  let renamed = 0;
  for (const uuid of uuids) {
    const { names } = await call('GET', `/concept/${encodeURIComponent(uuid)}?v=full`);
    for (const held of names.filter((n) => MARK.test(n.display))) {
      const plain = held.display.replace(MARK, '');
      const tries = [plain, `${plain} ·`, `${plain} ··`];
      for (const name of tries) {
        try {
          await call('POST', `/concept/${encodeURIComponent(uuid)}/name/${held.uuid}`, { name });
          renamed += 1;
          break;
        } catch (error) {
          if (!/duplicate/i.test(error.message) || name === tries.at(-1)) throw error;
        }
      }
    }
  }
  say(`${renamed} concept names have their test-data mark taken off`);
}

// 2. The kinds of visit and the encounter types, under this distribution's names; then what else
//    the forms need, from the foundation's own fixtures, which leave alone what is already there.
//    The chart lists the kinds of visit in the order they were made, five to a page, so they are
//    made one after another, the HIV return visit first.
const each = (list, does) => Promise.all(Object.entries(list).map(([uuid, name]) => does(uuid, name)));
for (const [uuid, name] of Object.entries(visitKinds))
  await named('visittype', uuid, name, { description: 'A kind of visit that AMPATH’s HIV forms name' });
await each(encounterTypes, (uuid, name) =>
  named('encountertype', uuid, name, { description: 'An encounter type of AMPATH’s forms' }),
);
const { sprint6Fixtures, sprint7Fixtures } = await import(
  new URL('harness/forms-fixtures.mjs', foundation).href
);
await sprint6Fixtures();
const found = await sprint7Fixtures();
// The backend's own kinds of visit, and the one the engine's checks use, are not offered.
const otherKinds = (await every('/visittype', 'custom:(uuid)')).filter(({ uuid }) => !(uuid in visitKinds));
await Promise.all(
  otherKinds.map(({ uuid }) => call('DELETE', `/visittype/${uuid}?reason=not%20offered%20here`)),
);
say(`${Object.keys(visitKinds).length} kinds of visit and ${Object.keys(encounterTypes).length} encounter types have their names, and no other kind of visit is offered`);

// 3. A form record for each form the chart offers; every other form is taken off the chart's list.
await each(forms, async (uuid, { file, name }) => {
  const form = json(`../forms/files/${file}`);
  const { encounterType } = form;
  await named('form', uuid, name, { version: String(form.version), encounterType, published: true });
});
const others = (await every('/form', 'custom:(uuid,published)')).filter(
  (form) => form.published && !(form.uuid in forms),
);
await Promise.all(others.map(({ uuid }) => call('POST', `/form/${uuid}`, { published: false })));
say(`${Object.keys(forms).length} forms are in the chart's list, and no other`);

// 4. The made-up clinics, offered at login, and the made-up clinicians.
const locationTags = (await call('GET', '/locationtag?v=custom:(uuid,name)')).results;
const tags = locationTags
  .filter((tag) => tag.name === 'Login Location' || tag.name === 'Visit Location')
  .map((tag) => tag.uuid);
const loginTag = locationTags.find((tag) => tag.name === 'Login Location').uuid;
const clinicId = {};
const places = await every('/location', 'custom:(uuid,name)');
for (const [key, name] of Object.entries(clinics)) {
  const place =
    places.find((p) => p.name === name) ??
    (await call('POST', '/location', {
      name,
      description: 'Made up for the demonstration. Not a real clinic.',
      tags,
    }));
  clinicId[key] = place.uuid;
  say(`clinic "${name}" ${place.uuid}`);
}
// The test server's own places ("Site 1" to "Site 50", wards and so on) are no longer offered at
// login: among some sixty of them the made-up clinics were not to be seen.
const otherPlaces = (await every('/location', 'custom:(uuid,tags:(uuid))')).filter(
  ({ uuid, tags: held }) =>
    !Object.values(clinicId).includes(uuid) && held.some((tag) => tag.uuid === loginTag),
);
for (const { uuid, tags: held } of otherPlaces)
  await call('POST', `/location/${uuid}`, {
    tags: held.map((tag) => tag.uuid).filter((tag) => tag !== loginTag),
  });
say(`${otherPlaces.length} other places are no longer offered at login`);
const clinicianId = {};
for (const [key, { uuid, givenName, familyName, gender, identifier }] of Object.entries(clinicians)) {
  if (!(await find(`/provider/${uuid}`))) {
    const person = await call('POST', '/person', { names: [{ givenName, familyName }], gender });
    await call('POST', '/provider', { uuid, person: person.uuid, identifier });
  }
  clinicianId[key] = uuid;
  say(`clinician "${givenName} ${familyName}" ${uuid}`);
}

// 5. The patients and their histories.
const engine = await import('./lib/engine.mjs');
const DAY = 86_400_000;
const dayBefore = (days, from = Date.now()) => new Date(from - days * DAY).toISOString().slice(0, 10);
const opened = new Map();
/** A form's model as this backend's dictionary lets it be read. */
async function formOf(record) {
  if (!opened.has(record)) {
    const text = engine.formText(forms[record].file);
    const dictionary = await engine.serverConcepts(engine.conceptsIn(text));
    const { model, held } = engine.read(text, dictionary);
    if (!model) throw new Error(`${forms[record].name} cannot be opened: ${held[0]?.what}`);
    opened.set(record, { model, concepts: dictionary });
  }
  return opened.get(record);
}

async function saveVisit(patient, birthDate, visit) {
  const day = dayBefore(visit.daysAgo);
  const at = (time) => `${day}T${time}:00.000+0000`;
  const { model, concepts: dictionary } = await formOf(visit.form);
  const now = { day, instant: `${day}T07:40:00.000Z` };
  const clinic = clinicId[visit.clinic];
  const clinician = clinicianId[visit.clinician];
  const form = await engine.open({
    model,
    concepts: dictionary,
    patient: patient.uuid,
    sex: patient.gender,
    birthDate,
    now,
    visitKind: visit.kind,
    clinician,
    clinic,
  });
  engine.answer(form, { ...everyVisit, ...visit.answers }, day);
  const stops = engine.refusing(form);
  if (stops.length > 0)
    throw new Error(
      `the engine refuses to save: ${stops.map((s) => `${s.address} "${s.label}" (${s.words.join(' ')})`).join('; ')}`,
    );
  // The visit is ended only once everything in it is saved: one that is there and still open was
  // cut off, and what it holds is saved afresh.
  if (!(await empty(visit.uuid)))
    await call('POST', '/visit', {
      uuid: visit.uuid,
      patient: patient.uuid,
      visitType: visit.kind,
      location: clinic,
      startDatetime: at('07:00'),
    });
  const fields = { patient: patient.uuid, form: visit.form, providerRole, visit: visit.uuid };
  const saved = await engine.save(form, fields, now);
  // Laboratory results: the form orders the tests and has no question for their results.
  if (visit.results)
    await call('POST', '/encounter', {
      patient: patient.uuid,
      visit: visit.uuid,
      encounterType: results.encounterType,
      location: clinic,
      encounterDatetime: at('08:30'),
      encounterProviders: [{ provider: clinician, encounterRole: providerRole }],
      obs: Object.entries(visit.results).map(([test, value]) => ({
        concept: results.concepts[test],
        value,
        obsDatetime: at('08:30'),
      })),
    });
  await call('POST', `/visit/${visit.uuid}`, { stopDatetime: at('09:00') });
  return `${day}: ${forms[visit.form].name}, ${saved.observations} observations, encounter ${saved.uuid}`;
}

/** Strikes out what a visit of the history holds. The backend cannot purge a form's diagnoses. */
async function empty(uuid) {
  const visit = await find(`/visit/${uuid}?v=custom:(encounters:(uuid))`);
  for (const encounter of visit?.encounters ?? [])
    await call('DELETE', `/encounter/${encounter.uuid}?reason=cut%20off%20while%20loading`);
  return visit !== null;
}

const leftOut = [];
for (const patient of patients) {
  const name = `${patient.givenName} ${patient.familyName}`;
  const born = new Date();
  born.setUTCFullYear(born.getUTCFullYear() - patient.age);
  let birthDate = dayBefore(patient.birthdayDaysAgo, born.getTime());
  const held = await find(`/patient/${patient.uuid}?v=custom:(uuid,person:(birthdate))`);
  if (held) birthDate = held.person.birthdate.slice(0, 10);
  else {
    const { identifier } = await call('POST', `/idgen/identifiersource/${found.source}/identifier`, {});
    await call('POST', '/patient', {
      uuid: patient.uuid,
      person: {
        uuid: patient.uuid,
        names: [{ givenName: patient.givenName, familyName: patient.familyName, preferred: true }],
        gender: patient.gender,
        birthdate: birthDate,
        birthdateEstimated: false,
      },
      identifiers: [
        { identifier, identifierType: found.idType, location: clinicId.mto, preferred: true },
      ],
    });
  }
  say(`patient "${name}" ${patient.uuid}`);
  for (const visit of patient.visits) {
    const there = await find(`/visit/${visit.uuid}?v=custom:(uuid,stopDatetime,voided)`);
    if (there?.voided) say(`  a visit of ${name}'s was left out or deleted; ./start-over makes it again`);
    if (there?.stopDatetime || there?.voided) continue;
    try {
      say(`  ${await saveVisit(patient, birthDate, visit)}`);
    } catch (error) {
      leftOut.push(`${name}, the visit ${visit.daysAgo} days ago: ${error.message}`);
      console.error(`load: LEFT OUT: ${leftOut.at(-1)}`);
      if (await empty(visit.uuid)) await call('DELETE', `/visit/${visit.uuid}?reason=left%20out`);
    }
  }
}
if (leftOut.length > 0) {
  console.error(`load: ${leftOut.length} earlier visit(s) left out, named above`);
  process.exit(1);
}
say('the five patients and their histories are there');
