#!/usr/bin/env node
// Step 1a's read-back: each patient's visits, forms and line 3.2's facts, read from the backend with
// plain requests, beside what the patients file's own words say. The expected facts are taken from
// those words here, and not from patients.mjs, so that a slip there is seen. It works out no answer
// of the report's: whether a patient is counted is the page's to say and later steps' to find.
//   reports/1a.sh --read      Exit: 0 all as the patients file says; 1 not.
import process from 'node:process';
import { RECORDS_FILE, numberOf, ok, readJson } from './backend.mjs';
import { FORMS, PATIENTS_FILE, QUESTIONS, YEARS_BACK } from './patients.mjs';

const list = readJson(RECORDS_FILE);
const { patients: page } = readJson(PATIENTS_FILE);
const PLANS = { Continue: 1257, 'Stop all': 1260, Restart: 1850 };
const MONTHS = { Jan: '01', Feb: '02', Mar: '03', Apr: '04' };
const DATE = '(\\d{1,2}) (Jan|Feb|Mar|Apr) (\\d{4})';
const moved = (m, at = 1) =>
  m ? `${Number(m[at + 2]) - YEARS_BACK}-${MONTHS[m[at + 1]]}-${m[at].padStart(2, '0')}` : null;

/** What the file's words say of a patient: null for what they say is not there or do not speak of. */
function said(letter) {
  const { facts } = page.find((p) => p.patient === letter);
  const as = /^As ([A-Z]), but (.*)$/.exec(facts);
  const base = as ? said(as[1]) : {};
  const text = as ? as[2] : facts;
  const get = (pattern) => new RegExp(pattern).exec(text);
  const plans = [...text.matchAll(/"(Continue|Stop all|Restart)"/g)].map((m) => PLANS[m[1]]);
  const own = {
    day: moved(get(`(?:[Ss]een|First visit) ${DATE}`)),
    time: get('at (\\d\\d:\\d\\d)')?.[1] ?? null,
    // The last visit's plan is the last named; one named before it is an earlier visit's.
    plan: plans.at(-1) ?? null,
    earlier: get('"Stop all" in Jan 2030') ? { month: '2026-01', plan: PLANS['Stop all'] } : null,
    returnDate: moved(get(`return date ${DATE}`)),
    died: moved(get(`died ${DATE}`)),
    regimenCurrent:
      /regimen (question is also )?answered/.test(text) && !/past treatment/.test(text),
    reportedPast: /past treatment" answered/.test(text),
  };
  return Object.fromEntries(Object.keys(own).map((k) => [k, own[k] || base[k] || null]));
}

const CUSTOM =
  'custom:(uuid,encounterDatetime,visit:(uuid),form:(uuid),encounterType:(uuid,display),voided,' +
  'obs:(uuid,concept:(uuid),value,voided))';
const rows = [];
const wrong = [];
const formName = new Map(Object.values(FORMS).map((f) => [f.record, f.file.replace(/^poc /, '')]));
for (const p of list.patients) {
  const words = said(p.patient);
  const bad = (what, held, file) => {
    if (held !== file)
      wrong.push(
        `patient ${p.patient}: ${what}: the backend holds ${held}, the patients file says ${file}`,
      );
  };
  const person = await ok(
    'GET',
    `/person/${p.uuid}?v=custom:(gender,birthdate,dead,deathDate,voided)`,
  );
  const visits = (
    await ok(
      'GET',
      `/visit?patient=${p.uuid}&includeInactive=true&v=custom:(uuid,startDatetime,stopDatetime)`,
    )
  ).results.sort((a, b) => a.startDatetime.localeCompare(b.startDatetime));
  const encounters = (
    await ok('GET', `/encounter?patient=${p.uuid}&v=${CUSTOM}&limit=100`)
  ).results.filter((e) => !e.voided);
  bad('visits', visits.length, words.earlier ? 2 : 1);
  bad('visit records', encounters.length, visits.length);
  const died = person.dead ? person.deathDate.slice(0, 10) : null;
  bad('day of death', died, words.died);
  if (person.gender !== p.sex || person.birthdate.slice(0, 10) !== p.birthdate)
    wrong.push(`patient ${p.patient}: the person is not the list's`);
  for (const [n, visit] of visits.entries()) {
    const last = n === visits.length - 1;
    const e = encounters.find((x) => x.visit?.uuid === visit.uuid);
    if (!e) {
      wrong.push(`patient ${p.patient}: the visit of ${visit.startDatetime} has no visit record`);
      continue;
    }
    const made = p.visits.find((v) => v.encounter === e.uuid);
    if (!made || made.visit !== visit.uuid)
      wrong.push(`patient ${p.patient}: visit record ${e.uuid} is not the list's`);
    if ((e.form?.uuid ?? null) !== (made?.form ?? null))
      wrong.push(`patient ${p.patient}: visit record ${e.uuid} is of another form than the list's`);
    const held = (question) =>
      e.obs
        .filter((o) => !o.voided && o.concept.uuid === QUESTIONS[question])
        .map((o) =>
          typeof o.value === 'object'
            ? (numberOf(o.value.uuid) ?? o.value.uuid)
            : o.value.slice(0, 10),
        )
        .join(', ') || null;
    const facts = Object.fromEntries(Object.keys(QUESTIONS).map((q) => [q, held(q)]));
    const day = e.encounterDatetime.slice(0, 10);
    const time = e.encounterDatetime.slice(11, 16);
    if (last) {
      bad('day seen', day, words.day);
      if (words.time) bad('time seen', time, words.time);
      bad('return date', facts.returnDate, words.returnDate);
      bad('ART plan', facts.plan && Number(facts.plan), words.plan);
      bad(
        'current regimen on record',
        facts.regimenCurrent !== null,
        Boolean(words.regimenCurrent),
      );
      bad('past treatment on record', facts.reportedPast !== null, Boolean(words.reportedPast));
    } else {
      bad('month of the earlier visit', day.slice(0, 7), words.earlier?.month);
      bad('ART plan at the earlier visit', facts.plan && Number(facts.plan), words.earlier?.plan);
    }
    bad('regimen started or reported current', facts.regimenStarted ?? facts.reportedCurrent, null);
    const plan = Object.entries(PLANS).find(([, number]) => String(number) === facts.plan)?.[0];
    rows.push([
      p.patient,
      `${day} ${time}`,
      e.form ? formName.get(e.form.uuid) : 'none: written directly',
      plan ?? 'none',
      facts.regimenCurrent
        ? `current (1088): ${facts.regimenCurrent}`
        : facts.reportedPast
          ? `past (2157): ${facts.reportedPast}`
          : 'none',
      facts.returnDate ?? 'none',
      last ? (died ?? '') : '',
      last ? (words.returnDate ?? 'none') : 'not said',
      last ? page.find((x) => x.patient === p.patient).answer : '',
      wrong.some((w) => w.startsWith(`patient ${p.patient}:`)) ? 'NO' : 'yes',
    ]);
  }
}

const head = [
  'Patient',
  'Seen (backend)',
  'Form',
  'ART plan',
  'Regimen on record',
  'Return date (backend)',
  'Died',
  'Return date (patients file, moved)',
  'Page’s answer',
  'As the file says',
];
const widths = head.map((h, i) => Math.max(h.length, ...rows.map((r) => String(r[i]).length)));
const line = (cells) => `| ${cells.map((c, i) => String(c).padEnd(widths[i])).join(' | ')} |\n`;
process.stdout.write(
  `\n${line(head)}${line(widths.map((w) => '-'.repeat(w)))}${rows.map(line).join('')}\n`,
);
const through = list.patients.filter((p) => p.enteredThrough === 'form').map((p) => p.patient);
process.stdout.write(
  `step 1a: ${rows.length} visit records of ${list.patients.length} patients; ${rows.filter((r) => r[5] !== 'none').length} hold a return date\n` +
    `step 1a: through the forms: ${through.length} of ${list.patients.length} (${through.join(', ')}); predicted 5 (A, B, E, G, H)\n`,
);
for (const each of wrong) process.stdout.write(`step 1a: NOT AS THE FILE SAYS: ${each}\n`);
process.stdout.write(
  wrong.length === 0
    ? 'step 1a: every fact read back is as the patients file says\n'
    : `step 1a: FAILED: ${wrong.length} difference(s)\n`,
);
process.exit(wrong.length === 0 ? 0 : 1);
