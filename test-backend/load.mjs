#!/usr/bin/env node
// node test-backend/load.mjs
// Loads the made-up data the site needs onto the test backend. Synthetic data only. It can be
// run twice without harm: each thing is added only if it is not there.
//
// The slice's version: the test dictionary and the form records come from the pinned
// foundation's own scripts; one made-up clinic and one made-up patient are added here. The five
// patients with their history, the names of the kinds of visit and a record for each form
// offered are still to be written.
//
// OPENMRS_URL: where the backend answers (default http://localhost:8080/openmrs).
import console from 'node:console';
import process from 'node:process';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const foundation = new URL('../foundation/', import.meta.url);
const { fixtures, sprint6Fixtures, sprint7Fixtures, BACKEND } = await import(
  new URL('harness/forms-fixtures.mjs', foundation).href
);
const rest = `${BACKEND.base}/ws/rest/v1`;

async function call(method, path, body) {
  const res = await fetch(`${rest}${path}`, {
    method,
    headers: { Authorization: BACKEND.authorization, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  if (res.status >= 300) throw new Error(`${method} ${path} answered ${res.status}: ${text.slice(0, 300)}`);
  return text ? JSON.parse(text) : undefined;
}

// 1. The test dictionary (about a minute the first time).
const concepts = spawnSync(
  process.execPath,
  [fileURLToPath(new URL('harness/add-concepts.mjs', foundation))],
  { stdio: ['ignore', 'pipe', 'inherit'], env: process.env, encoding: 'utf8' },
);
if (concepts.status !== 0) {
  console.error('load: the test dictionary could not be loaded');
  process.exit(1);
}
console.log(`load: ${concepts.stdout.trim().split('\n').pop()}`);

// 2. The encounter types, form records and kinds of visit the forms need.
const found = await fixtures();
await sprint6Fixtures();
await sprint7Fixtures();
console.log('load: form records, encounter types and kinds of visit are there');

// 3. One made-up clinic, offered at login.
const CLINIC = 'Mto Clinic (made up)';
const places = (await call('GET', `/location?q=${encodeURIComponent('Mto Clinic')}&v=custom:(uuid,name)`)).results;
let clinic = places.find((p) => p.name === CLINIC);
if (!clinic) {
  const tags = (await call('GET', '/locationtag?v=custom:(uuid,name)')).results;
  const wanted = tags.filter((t) => t.name === 'Login Location' || t.name === 'Visit Location');
  clinic = await call('POST', '/location', {
    name: CLINIC,
    description: 'Made up for the demonstration. Not a real clinic.',
    tags: wanted.map((t) => t.uuid),
  });
}
console.log(`load: clinic "${CLINIC}" ${clinic.uuid}`);

// 4. One made-up patient.
const GIVEN = 'Wanjiru';
const FAMILY = 'Sample';
const people = (await call('GET', `/patient?q=${GIVEN}%20${FAMILY}&v=custom:(uuid,person:(display))`)).results;
let patient = people.find((p) => p.person.display === `${GIVEN} ${FAMILY}`);
if (!patient) {
  const { identifier } = await call('POST', `/idgen/identifiersource/${found.source}/identifier`, {});
  const born = new Date();
  born.setFullYear(born.getFullYear() - 34);
  patient = await call('POST', '/patient', {
    person: {
      names: [{ givenName: GIVEN, familyName: FAMILY, preferred: true }],
      gender: 'F',
      birthdate: born.toISOString().slice(0, 10),
      birthdateEstimated: false,
    },
    identifiers: [
      { identifier, identifierType: found.idType, location: clinic.uuid, preferred: true },
    ],
  });
}
console.log(`load: patient "${GIVEN} ${FAMILY}" ${patient.uuid}`);
