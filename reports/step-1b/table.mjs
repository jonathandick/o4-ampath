// Step 1b: the table of visit records. For each visit record of step 1a's list (reports/step-1a/records.json,
// as the run that is on the backend wrote it): did AMPATH's flattening program make a row for it,
// and do the columns MOH 731 line 3.2's page cares about say what the list says?
// Reads only. Exit 0: a row for each, and every fact as the list says. 1 otherwise.
import { readFileSync } from 'node:fs';
import { query } from './db.mjs';

const MADE_UP_FROM = 9_000_000;
const records = JSON.parse(
  readFileSync(new URL('../step-1a/records.json', import.meta.url), 'utf8'),
);
const N = Object.fromEntries(Object.entries(records.numbers).map(([k, v]) => [k, v.number]));
const REGIMENS = ['regimenCurrent', 'regimenStarted', 'reportedCurrent', 'reportedPast'];

// "!!5096=2026-03-01!! ## !!1255=1257!!"  ->  [[5096, '2026-03-01'], [1255, '1257']]
const unpack = (text) =>
  text === 'NULL'
    ? []
    : text.split(' ## ').map((piece) => {
        const [, number, value] = /^!!(\d+)=([\s\S]*)!!$/.exec(piece) ?? [];
        return [Number(number), value];
      });

const lines = [];
let rows = 0;
let returnDates = 0;
let wrong = 0;
const visits = records.patients.flatMap((p) => p.visits);
const withReturnDate = visits.filter((v) =>
  v.observations.some((o) => o.question === 'returnDate'),
).length;
for (const patient of records.patients) {
  for (const visit of patient.visits) {
    const [found] = query(
      `select f.encounter_id, f.person_id, f.encounter_datetime, f.encounter_type, f.visit_id,
              replace(replace(f.obs, '\\n', ' '), '\\t', ' '),
              e.encounter_datetime = f.encounter_datetime, e.patient_id = f.person_id
       from openmrs.encounter e left join etl.flat_obs f using (encounter_id)
       where e.uuid = '${visit.encounter}'`,
    );
    if (!found) {
      lines.push([patient.patient, visit.day, 'NOT ON THE BACKEND', '', '', '', '', '', 'NO']);
      wrong++;
      continue;
    }
    const [id, , when, kind, , obs, sameWhen, samePerson] = found;
    if (id === 'NULL') {
      lines.push([patient.patient, visit.day, 'no row', '', '', '', '', '', 'NO']);
      wrong++;
      continue;
    }
    rows++;
    const flat = unpack(obs);
    const valuesOf = (number) => flat.filter(([n]) => n === number).map(([, v]) => v);
    const said = (question) => visit.observations.filter((o) => o.question === question);
    const cell = (question) => {
      const got = valuesOf(N[question]).sort().join(' and ') || 'none';
      const want =
        said(question)
          .map((o) => String(o.valueNumber ?? o.value))
          .sort()
          .join(' and ') || 'none';
      if (got !== want) wrong++;
      return got === want ? got : `${got} (THE LIST SAYS ${want})`;
    };
    const returnDate = cell('returnDate');
    if (valuesOf(N.returnDate).length > 0) returnDates++;
    const plan = cell('plan');
    const regimen =
      REGIMENS.map((q) => [q, cell(q)])
        .filter(([, text]) => text !== 'none')
        .map(([q, text]) => `${N[q]}=${text}`)
        .join('; ') || 'none';
    if (sameWhen !== '1' || samePerson !== '1') wrong++;
    lines.push([
      patient.patient,
      visit.day,
      'made',
      when.slice(0, 16) + (sameWhen === '1' ? '' : " (NOT THE RECORD'S)"),
      returnDate,
      plan,
      regimen,
      `${flat.length}, ${flat.filter(([n]) => n >= MADE_UP_FROM).length} under a made-up number`,
      kind,
    ]);
  }
}

const head = [
  'Patient',
  'Seen (the list)',
  'Flat row',
  'Its time of visit',
  `Return date (${N.returnDate})`,
  `ART plan (${N.plan})`,
  'Regimen',
  'Answers packed',
  'Kind of visit, as shown',
];
const width = head.map((h, i) => Math.max(h.length, ...lines.map((l) => String(l[i]).length)));
const show = (cells) => `| ${cells.map((c, i) => String(c).padEnd(width[i])).join(' | ')} |`;
console.log(
  "\nMade-up patients. AMPATH's program at the fixed commit; not shown equal to what AMPATH runs.",
);
console.log(
  "Each cell is what the flat row holds; it is marked where step 1a's list says otherwise.\n",
);
console.log(show(head));
console.log(show(width.map((w) => '-'.repeat(w))));
for (const line of lines) console.log(show(line));

const [[all, noRecord, log]] = query(
  `select (select count(*) from etl.flat_obs),
          (select count(*) from etl.flat_obs where encounter_type = 99999),
          (select count(*) from etl.flat_log)`,
);
console.log(
  `\nstep 1b: flat rows for the visit records: ${rows} of ${visits.length}` +
    `\nstep 1b: of them, holding the return date under ${N.returnDate}: ${returnDates} (the list has ${withReturnDate})` +
    `\nstep 1b: ${wrong === 0 ? "every fact in the rows is as step 1a's list says" : `${wrong} DIFFERENCE(S) from step 1a's list`}` +
    `\nstep 1b: the flat table holds ${all} rows in all (${noRecord} for answers under no visit record); the program's log holds ${log} row(s)`,
);
process.exit(rows === visits.length && returnDates === withReturnDate && wrong === 0 ? 0 : 1);
