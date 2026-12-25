// The guard run after every build of AMPATH's HIV summary: no row carries a date ART began that
// the patient's own records do not hold. The rule, exactly, is in guard-rule.mjs. Reads only.
//
// It looks at all the summary's rows, not at the made-up patients of the page only.
// Exit 0: no row is refused. 1: some are, each printed.
import { readFileSync } from 'node:fs';
import { query, SERVER } from '../step-1b/db.mjs';
import { PLAN, REGIMENS, TYPED, refused } from './guard-rule.mjs';

// Line 3.2's patients by letter; line 3.1's, whose letters are the same, with their line.
const letters = new Map(
  [
    ['../step-1a/records.json', ''],
    ['../step-4/records.json', ' of line 3.1'],
  ].flatMap(([file, line]) =>
    JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8')).patients.map((p) => [
      p.uuid,
      `${p.patient}${line}`,
    ]),
  ),
);
const none = (text) => (text === 'NULL' ? null : text);

const people = new Map(
  query('select person_id, uuid from amrs.person').map(([id, uuid]) => [
    id,
    letters.has(uuid) ? `patient ${letters.get(uuid)}` : `made-up person ${id}`,
  ]),
);
const rows = query(
  `select person_id, encounter_id, date(encounter_datetime), date(arv_first_regimen_start_date)
   from etl.flat_hiv_summary_v15b`,
).map(([person, record, day, start]) => ({ person, record, day, start: none(start) }));
const answers = query(
  `select o.person_id, date(coalesce(e.encounter_datetime, o.obs_datetime)), o.concept_id,
          o.value_coded, date(o.value_datetime)
   from amrs.obs o left join amrs.encounter e using (encounter_id)
   where o.voided = 0 and coalesce(e.voided, 0) = 0
     and o.concept_id in (${[TYPED, PLAN, ...REGIMENS].join(', ')})`,
).map(([person, day, question, coded, date]) => ({
  person,
  day,
  question: Number(question),
  coded: coded === 'NULL' ? null : Number(coded),
  date: none(date),
}));

const bad = refused(rows, answers);
const dated = rows.filter((r) => r.start !== null).length;
console.log(
  `guard (${SERVER}): ${rows.length} rows of the summary, ${dated} with a date ART began; ` +
    (bad.length === 0
      ? "every one is in the patient's own records"
      : `${bad.length} NOT IN THE PATIENT'S OWN RECORDS:`),
);
for (const r of bad)
  console.log(
    `guard (${SERVER}):   ${people.get(r.person)}, the row of ${r.day}: ${r.start}` +
      (r.typedFor.length
        ? `, typed for ${r.typedFor.map((p) => people.get(p)).join(' and ')}`
        : ''),
  );
process.exit(bad.length === 0 ? 0 : 1);
