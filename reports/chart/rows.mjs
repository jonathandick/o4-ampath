// reports/chart.sh, its last step: each made-up patient's newest clinical row of the site's
// replica, printed. Reads only. The columns are those AMPATH's two reminders of the first slice
// read, and three the design asks to be looked at (status, return date, regimen).
//
// NOT DONE HERE, and the design asks for it: laying these beside what "Patients I to N" records,
// date for date after the shift.
import { existsSync, readFileSync } from 'node:fs';
import { query } from '../step-1b/db.mjs';

const made = new URL('./.made/records.json', import.meta.url);
const letters = new Map(
  existsSync(made)
    ? JSON.parse(readFileSync(made, 'utf8')).patients.map((p) => [p.uuid, `patient ${p.patient}`])
    : [],
);
const COLUMNS = [
  'date(t.encounter_datetime)',
  't.patient_care_status',
  'date(t.rtc_date)',
  't.cur_arv_meds',
  't.is_pregnant',
  't.contraceptive_method',
  't.on_ipt',
  'date(t.ipt_start_date)',
  't.on_tb_tx',
  'date(t.tb_tx_start_date)',
];
const rows = query(`
  select p.uuid, p.gender, timestampdiff(year, p.birthdate, curdate()),
         ${COLUMNS.join(', ')}
  from etl.flat_hiv_summary_v15b t join amrs.person p on p.person_id = t.person_id
  where t.is_clinical_encounter = 1
    and t.encounter_datetime = (select max(n.encounter_datetime) from etl.flat_hiv_summary_v15b n
                                where n.person_id = t.person_id and n.is_clinical_encounter = 1)
  order by p.person_id`);
const head = ['who', 'sex', 'age', 'newest visit', 'status', 'return', 'regimen', 'pregnant', 'method', 'on TPT', 'TPT start', 'on TB tx', 'TB tx start'];
const table = [
  head,
  ...rows.map(([uuid, ...rest]) => [
    letters.get(uuid) ?? "one of the site's own",
    ...rest.map((v) => (v === 'NULL' ? '-' : v)),
  ]),
];
const widths = head.map((_, i) => Math.max(...table.map((r) => String(r[i]).length)));
console.log('chart: the newest clinical row of each patient in the replica (made-up patients):');
for (const r of table) console.log(`  ${r.map((v, i) => String(v).padEnd(widths[i])).join('  ')}`);
if (rows.length === 0) {
  console.error('chart: STOPPED: the summary table has no clinical row');
  process.exit(1);
}
