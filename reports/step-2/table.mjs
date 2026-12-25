// Step 2: the two tables. Reads only.
//
// 1. The visit records of step 1a's list (reports/step-1a/records.json, as the run that is on
//    the backend wrote it): does AMPATH's HIV summary hold a row for each, and does it count it
//    as clinical?
// 2. The patients file's patients, for the month: the page's answer for MOH 731 line 3.2 (read from the
//    patients file beside the page, never from this step's scripts) beside what the monthly row
//    of AMPATH's programs says.
//
//   node reports/step-2/table.mjs <antenatal>   the number the antenatal kind is shown under,
//                                               only to head the output
//
// What "the programs say" is: counted, if the month's row has on_art_this_month = 1, which the
// monthly program sets when the status is "active" and cur_arv_meds is not empty (its lines 418
// to 423). The page says the report's definition reads that column; the report server's
// repository was not opened in this step, so that is the page's word.
//
// Exit 0: a line of figures was printed. The figures themselves are judged by reports/2.sh.
import { readFileSync } from 'node:fs';
import { query } from '../step-1b/db.mjs';

const antenatal = process.argv[2] ?? '?';
const records = JSON.parse(
  readFileSync(new URL('../step-1a/records.json', import.meta.url), 'utf8'),
);
const page = JSON.parse(
  readFileSync(
    new URL('../../docs/reports/moh-731/currently-on-art.patients.json', import.meta.url),
    'utf8',
  ),
);
const monthEnd = query(`select last_day('${records.month}-01')`)[0][0];
const day = (text) => (text === 'NULL' ? 'none' : text.slice(0, 16).replace(/ 00:00$/, ''));
const nothing = (text) => (text === 'NULL' ? 'none' : text);

const print = (head, lines) => {
  const width = head.map((h, i) => Math.max(h.length, ...lines.map((l) => String(l[i]).length)));
  const show = (cells) => `| ${cells.map((c, i) => String(c).padEnd(width[i])).join(' | ')} |`;
  console.log(show(head));
  console.log(show(width.map((w) => '-'.repeat(w))));
  for (const line of lines) console.log(show(line));
};

console.log(`\n${page.mark}`);
console.log(
  "Made-up patients. AMPATH's programs at commit f2c02d9, unchanged; not shown equal to what AMPATH runs.",
);
console.log(
  `The adult return kind of visit is shown as AMPATH's 2 and the paediatric return as 4 (read); the antenatal kind as ${antenatal} (${antenatal === '265' ? 'the likeliest, a guess' : 'the other candidate'}).`,
);

// 1. The visit records.
const visitLines = [];
let summaryRows = 0;
let clinical = 0;
let onTheList = 0;
for (const patient of records.patients) {
  for (const visit of patient.visits) {
    const [found] = query(
      `select f.encounter_type, s.encounter_id, s.is_clinical_encounter, s.rtc_date, s.cur_arv_meds,
              s.death_date, s.encounter_datetime = e.encounter_datetime
       from openmrs.encounter e
         left join etl.flat_obs f using (encounter_id)
         left join etl.flat_hiv_summary_v15b s using (encounter_id)
       where e.uuid = '${visit.encounter}'`,
    );
    if (!found) {
      visitLines.push([patient.patient, visit.day, 'NOT ON THE BACKEND', '', '', '', '', '']);
      continue;
    }
    const [kind, id, isClinical, rtc, meds, death, sameWhen] = found;
    if (kind === '2' || kind === '4' || kind === '10') onTheList++;
    if (id !== 'NULL') summaryRows++;
    if (isClinical === '1') clinical++;
    visitLines.push([
      patient.patient,
      visit.day,
      kind,
      id === 'NULL' ? 'no row' : sameWhen === '1' ? 'made' : "made, NOT AT THE RECORD'S TIME",
      id === 'NULL' ? '' : isClinical === '1' ? 'yes' : 'no',
      id === 'NULL' ? '' : day(rtc),
      id === 'NULL' ? '' : nothing(meds),
      id === 'NULL' ? '' : day(death),
    ]);
  }
}
console.log('\nThe visit records in the HIV summary (flat_hiv_summary_v15b):\n');
print(
  [
    'Patient',
    'Seen',
    'Kind, as shown',
    'Summary row',
    'Clinical',
    'Return date',
    'Regimen on record (cur_arv_meds)',
    'Death',
  ],
  visitLines,
);

// 2. The patients for the month.
const patientLines = [];
let monthlyRows = 0;
let agree = 0;
for (const patient of records.patients) {
  const said = page.patients.find((p) => p.patient === patient.patient);
  const rows = query(
    `select m.status, m.days_since_rtc_date, m.cur_arv_meds, m.on_art_this_month, m.death_date,
            m.encounter_date, m.rtc_date, m.gender, m.age
     from openmrs.person p
       join etl.hiv_monthly_report_dataset_v1_2 m on m.person_id = p.person_id
     where p.uuid = '${patient.uuid}' and date(m.endDate) = '${monthEnd}'`,
  );
  monthlyRows += rows.length;
  let programs;
  let holds;
  if (rows.length === 0) {
    programs = 'no row';
    holds = 'NO ROW for the month: nothing is said of this patient';
  } else if (rows.length > 1) {
    programs = null;
    holds = `${rows.length} ROWS for the month`;
  } else {
    const [status, since, meds, onArt, death, seen, rtc, sex, age] = rows[0];
    programs = onArt === '1';
    holds =
      `status ${status}; seen ${seen}; return date ${nothing(rtc)}` +
      (since === 'NULL'
        ? ''
        : Number(since) < 0
          ? ` (${-Number(since)} days after the month's end)`
          : ` (${since} days before the month's end)`) +
      `; cur_arv_meds ${nothing(meds)}; on_art_this_month ${onArt}` +
      (death === 'NULL' ? '' : `; death ${death}`) +
      `; ${sex}, ${age}`;
  }
  const same = programs === said.counted;
  if (same) agree++;
  patientLines.push([
    patient.patient,
    `${said.counted ? 'Yes' : 'No'}: ${said.why}`,
    programs === null ? '?' : typeof programs === 'string' ? programs : programs ? 'Yes' : 'No',
    same ? 'agree' : programs === 'no row' && !said.counted ? 'NOT TESTED' : 'DIFFER',
    holds,
  ]);
}
console.log(
  `\nThe ${page.patients.length} patients for the month ending ${monthEnd} (the page's March 2030, moved four years):\n`,
);
print(
  [
    'Patient',
    'The page: counted on line 3.2, and why',
    "AMPATH's programs",
    '',
    'What the monthly row holds (hiv_monthly_report_dataset_v1_2)',
  ],
  patientLines,
);

// 3. The numbers the summary looks for on this line: does the layer hold each under AMPATH's number?
const WANTED = [5096, 1255, 1107, 1260, 1250, 1088, 2154, 2157, 1066, 1257, 1850, 6964];
const held = new Set(
  query(
    `select ampath_number from amrs.o4_concept_pairs
     where made_up = 0 and ampath_number in (${WANTED.join(',')})`,
  ).map(([n]) => Number(n)),
);
const missing = WANTED.filter((n) => !held.has(n));
console.log(
  `\nstep 2: of the ${WANTED.length} numbers the summary looks for on this line, the layer holds ${held.size} under AMPATH's own number` +
    (missing.length ? `; NOT HELD, so never found: ${missing.join(', ')}` : ''),
);
const [[all, people, months]] = query(
  `select (select count(*) from etl.flat_hiv_summary_v15b),
          (select count(distinct person_id) from etl.hiv_monthly_report_dataset_v1_2),
          (select count(*) from etl.hiv_monthly_report_dataset_v1_2)`,
);
console.log(
  `step 2: the summary holds ${all} rows in all; the monthly dataset ${months} rows for ${people} patients`,
);
console.log(
  `step 2 FIGURES antenatal=${antenatal} visits=${visitLines.length} patients=${page.patients.length} kinds_on_the_list=${onTheList} summary_rows=${summaryRows} clinical=${clinical} monthly_rows=${monthlyRows} agree=${agree}`,
);
