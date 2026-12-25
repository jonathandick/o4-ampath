#!/usr/bin/env node
// Does the test backend refuse a visit dated in the future? Asked of the backend itself, through its
// ordinary interface, with one made-up patient: patient E's day as the patients file has it, 10
// March 2030. It leaves that patient behind, so reports/1a.sh runs it before it resets
// (`reports/1a.sh --future`).
import process from 'node:process';
import { fixtures, sprint7Fixtures } from '../../engine/harness/forms-fixtures.mjs';
import { call, ok, wordsOf } from './backend.mjs';
import { QUESTIONS } from './patients.mjs';

const found = await fixtures();
const { returnEncounterType } = await sprint7Fixtures();
const { identifier } = await ok('POST', `/idgen/identifiersource/${found.source}/identifier`, {});
const { uuid: patient } = await ok('POST', '/patient', {
  person: {
    names: [{ givenName: 'Synthetic', familyName: 'Reportline Trial', preferred: true }],
    gender: 'F',
    birthdate: '1990-11-23',
  },
  identifiers: [
    { identifier, identifierType: found.idType, location: found.location.uuid, preferred: true },
  ],
});
const visitType = (await ok('GET', '/visittype?v=custom:(uuid,name)')).results.find(
  (t) => t.name === 'Facility Visit',
).uuid;
const location = found.location.uuid;
const encounter = (encounterDatetime, more = {}) => ({
  patient,
  encounterType: returnEncounterType,
  location,
  encounterDatetime,
  encounterProviders: [{ provider: found.provider.uuid, encounterRole: found.role.uuid }],
  ...more,
});
const FUTURE = '2030-03-10';
/** The visits made, by the day they begin. */
const visits = {};
const visitOf = (startDatetime, stopDatetime) => ({
  patient,
  visitType,
  location,
  startDatetime,
  ...(stopDatetime ? { stopDatetime } : {}),
});
const PAST = '2026-03-10';
const trials = [
  ['a visit that begins 10 March 2030', '/visit', () => visitOf(`${FUTURE}T00:00:00.000+0000`)],
  [
    'a visit record (encounter) of 10 March 2030, under no visit',
    '/encounter',
    () => encounter(FUTURE),
  ],
  [
    'a visit record of 10 March 2030, under the visit of that day',
    '/encounter',
    () => encounter(FUTURE, { visit: visits[FUTURE] }),
  ],
  [
    'for comparison, a visit of 10 March 2026',
    '/visit',
    () => visitOf(`${PAST}T00:00:00.000+0000`, `${PAST}T17:00:00.000+0000`),
  ],
  [
    'and its visit record of 10 March 2026, with a return date of 10 April 2030',
    '/encounter',
    () =>
      encounter(PAST, {
        visit: visits[PAST],
        obs: [{ concept: QUESTIONS.returnDate, value: '2030-04-10' }],
      }),
  ],
];
process.stdout.write(
  `step 1a, dates in the future, asked of the backend on ${new Date().toISOString().slice(0, 10)}:\n`,
);
for (const [what, path, body] of trials) {
  const r = await call('POST', path, body());
  if (path === '/visit' && r.status < 300) visits[r.json.startDatetime.slice(0, 10)] = r.json.uuid;
  process.stdout.write(
    `  ${what}: ${r.status < 300 ? `TAKEN (${r.status}), held as ${r.json.startDatetime ?? r.json.encounterDatetime}` : `REFUSED (${r.status}): ${wordsOf(r)}`}\n`,
  );
}
