#!/usr/bin/env node
// What the forms engine's saving needs on the Docker backend, as test data: triage's encounter
// type and a form record under AMPATH's identifier, a made-up patient for a case, and the
// cleaning up. Lifted from trial 12 of harness/forms-trials/trials.mjs, so that no check depends
// on the trials script (the design note, sections 13 (6a) and 14).
//
// Against the Docker backend in harness/ only (OPENMRS_URL, default http://localhost:8080/openmrs);
// never the public dev3 server. The backend is not changed: no module, no setting. Everything
// added is synthetic: patients named "Synthetic Formscase…", and one encounter type and one form
// record marked "(AMPATH test data)". harness/reset.sh removes all of it.
//
//   node harness/forms-fixtures.mjs          loads the encounter types, form records and detail
//                                            types, and the test range on pulse; prints them
//   import { fixtures, newPatient, removePatient, loadTestRanges, BACKEND } from './forms-fixtures.mjs'
import console from 'node:console';
import process from 'node:process';
import { Buffer } from 'node:buffer';
import { readFileSync } from 'node:fs';
import { URL, fileURLToPath } from 'node:url';

const { fetch, AbortSignal } = globalThis;

/** Where the Docker backend is, in the shape the data layer's calls take. */
export const BACKEND = {
  base: process.env.OPENMRS_URL ?? 'http://localhost:8080/openmrs',
  authorization: `Basic ${Buffer.from('admin:Admin123').toString('base64')}`,
};
const rest = `${BACKEND.base}/ws/rest/v1`;

const TRIAGE_FILE = new URL('./forms/ampath/poc triage encounter form v1.2.json', import.meta.url);
/** Made for the test backend: the form file's own uuid is "". The same id as the trials used. */
export const TRIAGE_FORM_RECORD = 'b7a1f2e0-03a3-4c1e-9d0f-0f4a5e3c2a01';

/** The made-up patients of the four cases (specs/o4-forms-s2-amendment.md, part 2). */
export const CASE_PATIENTS = {
  1: { givenName: 'Synthetic', familyName: 'Formscaseone', gender: 'M', birthdate: '2021-10-21' },
  '1b': {
    givenName: 'Synthetic',
    familyName: 'Formscaseoneb',
    gender: 'M',
    birthdate: '2022-06-21',
  },
  2: { givenName: 'Synthetic', familyName: 'Formscasetwo', gender: 'F', birthdate: '1999-06-15' },
  3: { givenName: 'Synthetic', familyName: 'Formscasethree', gender: 'F', birthdate: '2014-12-21' },
  // Sprint 6 (added by session 6D): the third form's cases A and B (specs/o4-forms-s6-amendment.md,
  // part 5), and the woman of the made-up form FOUR.
  A: { givenName: 'Synthetic', familyName: 'Formscaselaba', gender: 'F', birthdate: '1992-04-01' },
  B: { givenName: 'Synthetic', familyName: 'Formscaselabb', gender: 'F', birthdate: '1985-08-02' },
  four: {
    givenName: 'Synthetic',
    familyName: 'Formscasefour',
    gender: 'F',
    birthdate: '1992-04-01',
  },
};

async function call(method, path, body) {
  const res = await fetch(`${rest}${path}`, {
    method,
    headers: { Authorization: BACKEND.authorization, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(120_000),
  });
  const text = await res.text();
  let json;
  try {
    json = text ? JSON.parse(text) : undefined;
  } catch {
    json = undefined;
  }
  return { status: res.status, json, text };
}
async function ok(method, path, body) {
  const r = await call(method, path, body);
  if (r.status >= 300)
    throw new Error(`${method} ${path} answered ${r.status}: ${r.text.slice(0, 400)}`);
  return r.json;
}

let loaded;
/**
 * Loads triage's encounter type and form record if they are not there, and finds a location, a
 * provider and a role that the backend already has. The same answer every time it is asked.
 */
export async function fixtures() {
  if (loaded) return loaded;
  const form = JSON.parse(readFileSync(TRIAGE_FILE, 'utf8'));
  const encounterType = form.encounterType; // AMPATH's identifier, 8a43b09b…
  if ((await call('GET', `/encountertype/${encounterType}`)).status !== 200)
    await ok('POST', '/encountertype', {
      uuid: encounterType,
      name: 'OPD Triage (AMPATH test data)',
      description: 'Synthetic test data: AMPATH triage encounter type identifier',
    });
  if ((await call('GET', `/form/${TRIAGE_FORM_RECORD}`)).status !== 200)
    await ok('POST', '/form', {
      uuid: TRIAGE_FORM_RECORD,
      name: `${form.name} (AMPATH test data)`,
      version: form.version,
      encounterType,
      published: true,
    });
  const types = (await ok('GET', '/patientidentifiertype?v=full')).results;
  const idType = types.find((t) => t.name === 'OpenMRS ID' && !t.retired);
  const source = (await ok('GET', '/idgen/identifiersource?v=full')).results.find(
    (s) => s.identifierType.uuid === idType.uuid && s.retired !== true,
  );
  const locations = (await ok('GET', '/location?v=full&limit=100')).results;
  const location = locations.find((l) => l.tags?.some((t) => t.display === 'Login Location'));
  const provider = (await ok('GET', '/provider?q=nurse&v=full')).results[0];
  const role = (await ok('GET', '/encounterrole?v=full')).results.find(
    (r) => r.name === 'Clinician',
  );
  loaded = {
    encounterType,
    form: TRIAGE_FORM_RECORD,
    location: { uuid: location.uuid, display: location.display },
    provider: { uuid: provider.uuid, display: provider.display },
    role: { uuid: role.uuid, display: role.display },
    idType: idType.uuid,
    source: source.uuid,
  };
  return loaded;
}

/** A new, clean, made-up patient for a case (1, '1b', 2 or 3). Gives the patient's id. */
export async function newPatient(caseName) {
  const who = CASE_PATIENTS[caseName];
  if (!who) throw new Error(`no made-up patient for case "${caseName}"`);
  const { idType, source, location } = await fixtures();
  const { identifier } = await ok('POST', `/idgen/identifiersource/${source}/identifier`, {});
  const patient = await ok('POST', '/patient', {
    person: {
      names: [{ givenName: who.givenName, familyName: who.familyName, preferred: true }],
      gender: who.gender,
      birthdate: who.birthdate,
      birthdateEstimated: false,
    },
    identifiers: [{ identifier, identifierType: idType, location: location.uuid, preferred: true }],
  });
  return patient.uuid;
}

/**
 * An active visit for a made-up patient, at the fixtures' location, begun `minutesAgo` minutes
 * ago (default 60), so that a form opened from the chart has a visit to be saved under (added by
 * session 4C). Gives the visit's id. `removePatient` ends and removes the patient's visits.
 */
export async function newVisit(patient, minutesAgo = 60) {
  const { location } = await fixtures();
  // Never one of sprint 7's test kinds: which kind a visit is changes what v2.1 shows.
  const type = (await ok('GET', '/visittype?v=custom:(uuid,name,retired)')).results.find(
    (t) => t.retired !== true && !t.name.startsWith(TEST_KIND),
  );
  const visit = await ok('POST', '/visit', {
    patient,
    visitType: type.uuid,
    location: location.uuid,
    startDatetime: new Date(Date.now() - minutesAgo * 60_000).toISOString(),
  });
  return visit.uuid;
}

/**
 * Cleans up after a case: voids the patient's encounters (and with each its observations), then
 * the patient. Only a patient this script's names mark as made up is touched.
 */
export async function removePatient(patient) {
  const person = await ok('GET', `/patient/${patient}?v=custom:(uuid,person:(display))`);
  if (!/^Synthetic Formscase/.test(person.person.display))
    throw new Error(`${patient} is not one of this script's made-up patients; left alone`);
  const encounters = (await ok('GET', `/encounter?patient=${patient}&v=custom:(uuid)&limit=100`))
    .results;
  for (const each of encounters) await ok('DELETE', `/encounter/${each.uuid}`);
  const visits = (await ok('GET', `/visit?patient=${patient}&v=custom:(uuid)&limit=100`)).results;
  for (const each of visits) await ok('DELETE', `/visit/${each.uuid}`);
  await ok('DELETE', `/patient/${patient}`);
}

/**
 * The one test range (specs/o4-forms-s3-amendment.md, D11; added by session 3E): a normal and a
 * critical range on the test pulse concept only (AMPATH's `a8a65f12…`, which stands on CIEL 5087).
 * The values are CIEL 5087 "Pulse"'s own concept-level ones, looked up on Open Concept Lab on
 * 21 Dec 2026 (`/orgs/CIEL/sources/CIEL/v2026-11-25/concepts/5087/`: low_normal 60, hi_normal 100,
 * low_critical 45, hi_critical 110, beats/min). Test data on a test concept, not a clinical claim
 * and not a setting; harness/reset.sh removes it with the rest.
 */
export const TEST_PULSE_RANGE = {
  concept: 'a8a65f12-1350-11df-a1f1-0026b9348838',
  source: 'CIEL 5087 Pulse, Open Concept Lab, CIEL v2026-11-25',
  lowNormal: 60,
  hiNormal: 100,
  lowCritical: 45,
  hiCritical: 110,
};

/** Sets the test range of TEST_PULSE_RANGE on the backend's pulse concept. The same every time. */
export async function loadTestRanges() {
  const { concept, lowNormal, hiNormal, lowCritical, hiCritical } = TEST_PULSE_RANGE;
  await ok('POST', `/concept/${concept}`, { lowNormal, hiNormal, lowCritical, hiCritical });
  const held = await ok(
    'GET',
    `/concept/${concept}?v=custom:(uuid,lowNormal,hiNormal,lowCritical,hiCritical)`,
  );
  return held;
}

// ---- Sprint 6 (specs/o4-forms-s6-amendment.md, parts 3 and 5; added by session 6D). Test data all.

/** The form records of the checks' site's sprint 6 forms, by the ids its forms/forms.json names. */
export const SLICE_FORM_RECORD = 'b7a1f2e0-03a3-4c1e-9d0f-0f4a5e3c2a1b';
export const FOUR_FORM_RECORD = 'b7a1f2e0-03a3-4c1e-9d0f-0f4a5e3c2a1c';
/** The third form's, the same id as the trial `thirdForm` used. */
export const LAB_FORM_RECORD = 'b7a1f2e0-03a3-4c1e-9d0f-0f4a5e3c2a06';
const LAB_FILE = new URL('./forms/ampath/poc lab order encounter form v1.3.json', import.meta.url);
const FORMS_CHECKS = '../sites/forms-checks/o4-form/forms';

/** The person's details AMPATH's forms name: "Health Center" is the backend's own, and the three
 * it lacks are added as test data (part 0a, Q10; the same names' formats as trial `personDetail`). */
export const HEALTH_CENTER = '8d87236c-c2cc-11de-8d13-0010c6dffd0f';
export const DETAIL_TYPES = {
  transferredInFrom: {
    uuid: '7ef225db-94db-4e40-9dd8-fb121d9dc370',
    name: 'Transferred in from (AMPATH test data)',
    format: 'org.openmrs.Location',
  },
  supporterName: {
    uuid: '573af09d-4c3e-47c2-9a9d-4d78aff35312',
    name: 'Supporter name (AMPATH test data)',
    format: 'java.lang.String',
  },
  supporterRelationship: {
    uuid: '1c5a58a8-fb62-48ff-ada1-1f70dcaf350a',
    name: 'Supporter relationship (AMPATH test data)',
    format: 'org.openmrs.Concept',
  },
};

let sprint6Loaded;
/**
 * What sprint 6's checks need beside `fixtures()`: the form records of `s6-slice`, FOUR and lab
 * order v1.3, lab order's encounter type, and the three detail types. Each is added only if it is
 * not there. Gives `fixtures()`'s answer with `slice`, `four`, `lab` and `labEncounterType`.
 */
export async function sprint6Fixtures() {
  if (sprint6Loaded) return sprint6Loaded;
  const found = await fixtures();
  const lab = JSON.parse(readFileSync(LAB_FILE, 'utf8'));
  if ((await call('GET', `/encountertype/${lab.encounterType}`)).status !== 200)
    await ok('POST', '/encountertype', {
      uuid: lab.encounterType,
      name: 'Lab order encounter (AMPATH test data)',
      description: 'Synthetic test data: AMPATH lab order encounter type identifier',
    });
  const madeUp = (file) =>
    JSON.parse(readFileSync(new URL(`${FORMS_CHECKS}/${file}`, import.meta.url), 'utf8'));
  for (const [uuid, form, mark] of [
    [SLICE_FORM_RECORD, madeUp('s6-slice.json'), 'test data'],
    [FOUR_FORM_RECORD, madeUp('s6-four.json'), 'test data'],
    [LAB_FORM_RECORD, lab, 'AMPATH test data'],
  ])
    if ((await call('GET', `/form/${uuid}`)).status !== 200)
      await ok('POST', '/form', {
        uuid,
        name: `${form.name} (${mark})`,
        version: form.version,
        encounterType: form.encounterType,
        published: true,
      });
  for (const { uuid, name, format } of Object.values(DETAIL_TYPES))
    if ((await call('GET', `/personattributetype/${uuid}`)).status !== 200)
      await ok('POST', '/personattributetype', {
        uuid,
        name,
        description: 'Synthetic test data: AMPATH person attribute type identifier',
        format,
      });
  sprint6Loaded = {
    ...found,
    slice: SLICE_FORM_RECORD,
    four: FOUR_FORM_RECORD,
    lab: LAB_FORM_RECORD,
    labEncounterType: lab.encounterType,
  };
  return sprint6Loaded;
}

// ---- Sprint 7 (specs/o4-forms-s7-amendment.md, part 5; added by session 7A). Test data all. The
// concepts are harness/data/concepts/o4-s7-ampath-return-v2.1.json, loaded by harness/add-concepts.mjs.

/** The form record of AMPATH's adult HIV return form v2.1; an id of the harness's own. */
export const RETURN_FORM_RECORD = 'b7a1f2e0-03a3-4c1e-9d0f-0f4a5e3c2a07';
const RETURN_FILE = new URL(
  './forms/ampath/poc adult return encounter form v2.1.json',
  import.meta.url,
);
/** How the test kinds of visit are named: this and the id's first eight characters. AMPATH's own
 * names for them are not in the form and were not read. */
export const TEST_KIND = 'Test kind of visit';
/** A kind of visit that v2.1 does not name in any rule. */
export const UNNAMED_VISIT_KIND = 'b7a1f2e0-03a3-4c1e-9d0f-0f4a5e3c2b01';
/** The concept the transfer-to-facility picker saves on (four forms in use). */
export const PICKER_CONCEPT = '2722deae-f4e6-42f4-8259-f7e47d425d61';

/** The kinds of visit that a form's rules name, read from its file. */
export function visitKindsNamed(form) {
  const text = JSON.stringify(form);
  const kinds = new Set();
  const id = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g;
  for (const list of text.matchAll(/\[([^\]]*)\]\s*,\s*visitType(?:Uuid|\.uuid)/g))
    for (const kind of list[1].match(id) ?? []) kinds.add(kind);
  for (const one of text.matchAll(/visitType(?:Uuid|\.uuid)\s*[!=]==?\s*'([0-9a-f-]{36})'/g))
    kinds.add(one[1]);
  return [...kinds];
}

let sprint7Loaded;
/**
 * What v2.1 needs beside its concepts: its encounter type, a form record, and the kinds of visit
 * its rules name with one that they do not. Each is added only if it is not there. Gives
 * `fixtures()`'s answer with `returnForm`, `returnEncounterType`, `visitKinds` and `unnamedKind`.
 */
export async function sprint7Fixtures() {
  if (sprint7Loaded) return sprint7Loaded;
  const found = await fixtures();
  const form = JSON.parse(readFileSync(RETURN_FILE, 'utf8'));
  if ((await call('GET', `/encountertype/${form.encounterType}`)).status !== 200)
    await ok('POST', '/encountertype', {
      uuid: form.encounterType,
      name: 'Adult return visit (AMPATH test data)',
      description: 'Synthetic test data: AMPATH adult return encounter type identifier',
    });
  if ((await call('GET', `/form/${RETURN_FORM_RECORD}`)).status !== 200)
    await ok('POST', '/form', {
      uuid: RETURN_FORM_RECORD,
      name: `${form.name} (AMPATH test data)`,
      version: form.version,
      encounterType: form.encounterType,
      published: true,
    });
  const visitKinds = visitKindsNamed(form);
  for (const uuid of [...visitKinds, UNNAMED_VISIT_KIND])
    if ((await call('GET', `/visittype/${uuid}`)).status !== 200)
      await ok('POST', '/visittype', {
        uuid,
        name: `${TEST_KIND} ${uuid === UNNAMED_VISIT_KIND ? 'not named by the form' : uuid.slice(0, 8)}`,
        description: 'Synthetic test data for the forms engine; no name of AMPATH is known',
      });
  sprint7Loaded = {
    ...found,
    returnForm: RETURN_FORM_RECORD,
    returnEncounterType: form.encounterType,
    visitKinds,
    unnamedKind: UNNAMED_VISIT_KIND,
  };
  return sprint7Loaded;
}

/**
 * For S7-Fh: an encounter of a made-up patient that holds, on the facility picker's concept, text
 * that is no place's id. Gives the encounter's id; `removePatient` clears it away with the patient.
 */
export async function encounterWithFacilityText(patient, text = 'Synthetic clinic, typed as text') {
  const { encounterType, location, provider, role } = await fixtures();
  const encounter = await ok('POST', '/encounter', {
    patient,
    encounterType,
    location: location.uuid,
    encounterDatetime: new Date().toISOString().slice(0, 10),
    encounterProviders: [{ provider: provider.uuid, encounterRole: role.uuid }],
    obs: [{ concept: PICKER_CONCEPT, value: text }],
  });
  return encounter.uuid;
}

// ---- Sprint 8 (the design note, section 22, item 9; added by session 8K).
// Test data all. The concepts are harness/data/concepts/o4-s8-sprint-8-forms.json.

/** The forms sprint 8 opens, by their files' names, in the order their test data was made. */
export const SPRINT_8_FORMS = [
  'pediatric initial encounter form v2.0',
  'pediatric ahd visit form v1.3',
  'youth initial encounter form v2.1',
  'youth return encounter form v2.2',
  'youth ahd visit form v1.3',
  'medication refill encounter form v1.6',
  'adult initial encounter form v1.8',
  'pediatric return encounter form v2.1',
  'post exposure prophylaxis encounter form v1.0',
  'pnc return visit form v1.1',
  'dental clinical form v1.0',
  'immunization encounter form v1.0',
  'anc initial visit form v1.0',
  'pnc initial visit form v1.0',
  'haemodialysis encounter form v1.0',
  'mental health treatment form v1.0',
  'age friendly encounter form v1.1',
];

/**
 * The encounter type each of those forms names, under the form's own id. Each is added only if it
 * is not there; two forms may share one. AMPATH's names for them are not in the forms and were not
 * read, so each is named after the first form that asks for it. Gives the types' ids.
 */
export async function sprint8Fixtures() {
  const types = new Set();
  for (const name of SPRINT_8_FORMS) {
    const file = new URL(`./forms/ampath/poc ${name}.json`, import.meta.url);
    const { encounterType } = JSON.parse(readFileSync(file, 'utf8'));
    if (
      !types.has(encounterType) &&
      (await call('GET', `/encountertype/${encounterType}`)).status !== 200
    )
      await ok('POST', '/encountertype', {
        uuid: encounterType,
        // The backend's names end at 50 characters, so the form's name is shortened.
        name: `${name.replace(/ (encounter|visit|clinical|form)(?= )/g, '').replace('pediatric', 'paed')} (AMPATH test data)`,
        description: `Synthetic test data: the encounter type identifier of AMPATH's ${name}`,
      });
    types.add(encounterType);
  }
  return [...types];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const found = await fixtures();
  const sprint6 = await sprint6Fixtures();
  const sprint7 = await sprint7Fixtures();
  const sprint8 = await sprint8Fixtures();
  const range = await loadTestRanges();
  console.log(`encounter type ${found.encounterType}`);
  console.log(`form record    ${found.form}`);
  console.log(`sprint 6       forms ${sprint6.slice}, ${sprint6.four}, ${sprint6.lab}`);
  console.log(`               encounter type ${sprint6.labEncounterType}, three detail types`);
  console.log(
    `sprint 7       form ${sprint7.returnForm}, encounter type ${sprint7.returnEncounterType}`,
  );
  console.log(
    `               ${sprint7.visitKinds.length} kinds of visit the form names, and one it does not`,
  );
  console.log(`sprint 8       ${sprint8.length} encounter types`);
  console.log(`location       ${found.location.uuid} ${found.location.display}`);
  console.log(`provider       ${found.provider.uuid} ${found.provider.display}`);
  console.log(`role           ${found.role.uuid} ${found.role.display}`);
  console.log(
    `pulse range    normal ${range.lowNormal} to ${range.hiNormal}, critical ${range.lowCritical} to ${range.hiCritical} (${TEST_PULSE_RANGE.source})`,
  );
}
