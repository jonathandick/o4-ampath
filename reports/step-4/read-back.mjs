#!/usr/bin/env node
// Step 4's read-back: line 3.1's ten patients, read from the backend with plain requests, beside
// what the patients file's own words say. As reports/step-1a/read-back.mjs does for line 3.2, the
// expected facts are taken from those words, not from patients.mjs, so that a slip there is seen.
// It works out no answer of the report's.
//   reports/4.sh --read      Exit: 0 all as the patients file says; 1 not.
import process from 'node:process';
import { numberOf, ok, readJson } from '../step-1a/backend.mjs';
import { FORMS, LIST, PATIENTS_FILE, QUESTIONS, YEARS_BACK } from './patients.mjs';

const list = readJson(LIST.recordsFile);
const { patients: page } = readJson(PATIENTS_FILE);
const PLANS = {
  Continue: 1257,
  'Start ARVs': 1256,
  'Not on ARVs': 1107,
  'Change regimen': 1259,
};
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DATE = `(\\d{1,2}) (${MONTHS.join('|')}) (\\d{4})`;
const moved = (m) =>
  m
    ? `${Number(m[3]) - YEARS_BACK}-${String(MONTHS.indexOf(m[2]) + 1).padStart(2, '0')}-${m[1].padStart(2, '0')}`
    : null;
/** What the file's words say of one visit; null for what they do not speak of. */
function inWords(text) {
  const get = (pattern) => new RegExp(pattern).exec(text);
  return {
    day: moved(get(`(?:Seen|First visit) ${DATE}`)),
    plan: PLANS[get('plan "([^"]+)"')?.[1]] ?? null,
    returnDate: moved(get(`return date (?:typed as )?${DATE}`)),
    startDate: moved(get(`(?<!no )start date (?:entered as )?${DATE}`)),
    regimenStarted: /"ART regimen started" answered/.test(text),
    regimenCurrent: /current regimen answered/.test(text),
    reportedPast: /2157 answered with a regimen/.test(text),
    reportedCurrent: false,
  };
}

const formName = new Map(Object.values(FORMS).map((f) => [f.record, f.file.replace(/^poc /, '')]));
const rows = [];
const wrong = [];
for (const stated of page) {
  const p = list.patients.find((x) => x.patient === stated.patient);
  if (!p) {
    wrong.push(`patient ${stated.patient}: no record`);
    continue;
  }
  const bad = (what, held, file) => {
    if (held !== file)
      wrong.push(
        `patient ${p.patient}: ${what}: the backend holds ${held}, the patients file says ${file}`,
      );
  };
  const person = await ok('GET', `/person/${p.uuid}?v=custom:(gender,birthdate,dead)`);
  bad('sex', person.gender, stated.sex);
  bad('date of birth', person.birthdate.slice(0, 10), moved(new RegExp(DATE).exec(stated.born)));
  bad('dead', person.dead, false);
  const encounters = (
    await ok(
      'GET',
      `/encounter?patient=${p.uuid}&limit=100&v=custom:(uuid,encounterDatetime,visit:(uuid),form:(uuid),encounterType:(uuid),voided,obs:(uuid,concept:(uuid),value,voided,groupMembers:(uuid,concept:(uuid),value,voided)))`,
    )
  ).results
    .filter((e) => !e.voided)
    .sort((a, b) => a.encounterDatetime.localeCompare(b.encounterDatetime));
  const visits = stated.facts.split(/\. (?=Seen )/).map(inWords);
  bad('visit records', encounters.length, visits.length);
  for (const [n, e] of encounters.entries()) {
    const file = visits[n];
    if (!file) continue;
    const made = p.visits.find((v) => v.encounter === e.uuid);
    if (!made || made.visit !== e.visit?.uuid || made.form !== (e.form?.uuid ?? null))
      wrong.push(`patient ${p.patient}: visit record ${e.uuid} is not the list's`);
    const held = (question) =>
      e.obs
        .flatMap((o) => [o, ...(o.groupMembers ?? [])]) // an answer may be saved inside a group
        .filter((o) => !o.voided && o.concept.uuid === QUESTIONS[question])
        .map((o) =>
          typeof o.value === 'object'
            ? (numberOf(o.value.uuid) ?? o.value.uuid)
            : String(o.value).slice(0, 10),
        )
        .join(', ') || null;
    const f = Object.fromEntries(Object.keys(QUESTIONS).map((q) => [q, held(q)]));
    const which = visits.length > 1 ? ` at visit ${n + 1}` : '';
    const day = e.encounterDatetime.slice(0, 10);
    bad(`day seen${which}`, day, file.day);
    bad(`ART plan${which}`, f.plan && Number(f.plan), file.plan);
    for (const q of ['returnDate', 'startDate']) bad(`${q}${which}`, f[q], file[q]);
    for (const q of ['regimenStarted', 'regimenCurrent', 'reportedPast', 'reportedCurrent'])
      bad(`${q} on record${which}`, f[q] !== null, file[q]);
    rows.push([
      p.patient + (visits.length > 1 ? `, ${['first', 'second'][n]}` : ''),
      day,
      e.form ? formName.get(e.form.uuid) : 'none: written directly',
      Object.keys(PLANS).find((k) => String(PLANS[k]) === f.plan) ?? 'none',
      ['regimenCurrent', 'regimenStarted', 'reportedPast']
        .filter((q) => f[q])
        .map(
          (q) =>
            `${{ regimenCurrent: 1088, regimenStarted: 1250, reportedPast: 2157 }[q]}: ${f[q]}`,
        )
        .join('; ') || 'none',
      f.startDate ?? 'none',
      f.returnDate ?? 'none',
      f.transferIn ?? 'not answered',
      f.takenBefore ?? 'not answered',
      wrong.some((w) => w.startsWith(`patient ${p.patient}:`)) ? 'NO' : 'yes',
    ]);
  }
}
const head = [
  'Patient',
  'Seen',
  'Form',
  'ART plan (1255)',
  'Regimen answers',
  'Start date (1499)',
  'Return date (5096)',
  'Transfer in (7015)',
  'Taken before (1633)',
  'As the file says',
];
const widths = head.map((h, i) => Math.max(h.length, ...rows.map((r) => String(r[i]).length)));
const line = (cells) => `| ${cells.map((c, i) => String(c).padEnd(widths[i])).join(' | ')} |\n`;
process.stdout.write(
  `\n${line(head)}${line(widths.map((w) => '-'.repeat(w)))}${rows.map(line).join('')}\n`,
);
const through = list.patients.filter((p) => p.enteredThrough === 'form').map((p) => p.patient);
process.stdout.write(
  `step 4: ${rows.length} visit records of ${list.patients.length} patients; through the forms: ${through.length} of ${page.length} (${through.join(', ')})\n`,
);
for (const each of wrong) process.stdout.write(`step 4: NOT AS THE FILE SAYS: ${each}\n`);
process.stdout.write(
  wrong.length === 0
    ? 'step 4: every fact read back is as the patients file says\n'
    : `step 4: FAILED: ${wrong.length} difference(s)\n`,
);
process.exit(wrong.length === 0 ? 0 : 1);
