#!/usr/bin/env node
// What the engine's harness finds ready on the current test backend and AMPATH's image lacks: a
// clinic to log in at, a patient number called "OpenMRS ID" with something that issues it, and a
// nurse to record as the provider. Made up, every one. The harness itself is not changed.
// What is already there is left alone, so it can be run again.
//   node trials/ampath-backend/prepare.mjs   (OPENMRS_URL, default http://localhost:8090/openmrs)
import { Buffer } from 'node:buffer';
import console from 'node:console';
import process from 'node:process';

const { fetch, AbortSignal, URL } = globalThis;
const base = process.env.OPENMRS_URL ?? 'http://localhost:8090/openmrs';
if (!['localhost', '127.0.0.1'].includes(new URL(base).hostname))
  throw new Error(`${base} is not a backend on this computer: nothing is written`);
const auth = `Basic ${Buffer.from('admin:Admin123').toString('base64')}`;
async function rest(method, path, body) {
  const res = await fetch(`${base}/ws/rest/v1${path}`, {
    method,
    headers: { Authorization: auth, 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(60_000),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${path}: ${res.status} ${text.slice(0, 400)}`);
  return JSON.parse(text);
}
async function once(what, found, make) {
  const there = await found();
  console.log(`${what}: ${there ? 'already there' : 'added'}`);
  return there ?? (await make());
}
const all = async (path) => (await rest('GET', path)).results;

const tag = await once(
  'the tag "Login Location"',
  async () => (await all('/locationtag')).find((t) => t.display === 'Login Location'),
  () => rest('POST', '/locationtag', { name: 'Login Location', description: 'Made-up test data' }),
);
await once(
  'a clinic to log in at',
  async () =>
    (await all('/location?v=full&limit=100')).find((l) => l.tags.some((t) => t.uuid === tag.uuid)),
  () =>
    rest('POST', '/location', {
      name: 'Mto Clinic (made up)',
      description: 'Made-up test data',
      tags: [tag.uuid],
    }),
);
const number = await once(
  'the patient number "OpenMRS ID"',
  async () => (await all('/patientidentifiertype')).find((t) => t.display === 'OpenMRS ID'),
  () =>
    rest('POST', '/patientidentifiertype', {
      name: 'OpenMRS ID',
      description: 'Made-up test data',
    }),
);
await once(
  'something that issues it',
  async () =>
    (await all('/idgen/identifiersource?v=full')).find(
      (s) => s.identifierType.uuid === number.uuid,
    ),
  () =>
    rest('POST', '/idgen/identifiersource', {
      sourceType: 'SequentialIdentifierGenerator',
      name: 'Made-up numbers',
      description: 'Made-up test data',
      identifierType: number.uuid,
      baseCharacterSet: '0123456789',
      firstIdentifierBase: '100000',
      prefix: 'TRIAL',
      minLength: '11',
      maxLength: '20',
    }),
);
await once(
  'a nurse to record as the provider',
  async () => (await all('/provider?q=nurse'))[0],
  async () => {
    const person = await rest('POST', '/person', {
      names: [{ givenName: 'Synthetic', familyName: 'Nurse' }],
      gender: 'F',
    });
    return rest('POST', '/provider', { person: person.uuid, identifier: 'nurse' });
  },
);
