// Sitting E3: the wide table the walk fills (o4.visit_state) beside AMPATH's newer summary
// (etl.flat_hiv_summary_v15b, made by AMPATH's program unchanged), column by column, every visit.
// MADE-UP DATA ONLY. Reads only.
//
//   node reports/measure/e3/compare-summary.mjs [container] [password]
//
// The pairs of columns, AMPATH's first:
//   is_clinical_encounter          is_clinical         the visit can be "the month's visit"
//   rtc_date                       return_date         the return date in force
//   death_date                     death_date          the date of death as known at the visit
//   cur_arv_meds is not empty      regimen_on_record   a regimen on record
//   arv_first_regimen_start_date   art_start_date      line 3.1's start date
import { execFileSync } from "node:child_process";

const [container = "o4-measure-held-1", password = "made-up"] =
  process.argv.slice(2);
const ask = (statement) =>
  execFileSync(
    "docker",
    [
      "exec",
      "-e",
      `MYSQL_PWD=${password}`,
      container,
      "mysql",
      "-uroot",
      "--batch",
      "--skip-column-names",
      "-e",
      statement,
    ],
    { encoding: "utf8", maxBuffer: 2 ** 30 },
  )
    .split("\n")
    .slice(0, -1)
    .map((line) => line.split("\t"));

const PAIRS = [
  ["is_clinical_encounter", "s.is_clinical_encounter", "w.is_clinical"],
  ["rtc_date", "date(s.rtc_date)", "w.return_date"],
  ["death_date", "date(s.death_date)", "w.death_date"],
  [
    "cur_arv_meds (empty or not)",
    "(s.cur_arv_meds is not null)",
    "w.regimen_on_record",
  ],
  [
    "arv_first_regimen_start_date",
    "date(s.arv_first_regimen_start_date)",
    "w.art_start_date",
  ],
];
const [[theirs, mine, both]] = ask(
  `select (select count(*) from etl.flat_hiv_summary_v15b), (select count(*) from o4.visit_state),
     (select count(*) from etl.flat_hiv_summary_v15b s join o4.visit_state w using (encounter_id) where s.person_id = w.person_id)`,
);
console.log(
  `E3: rows: AMPATH's summary ${theirs}, the walk's table ${mine}, the same visit record of the same patient in both ${both}`,
);
let differing = 0;
for (const [name, a, b] of PAIRS) {
  const kinds = ask(
    `select case when ${a} is null then 'AMPATH''s empty, the walk''s not'
                 when ${b} is null then 'the walk''s empty, AMPATH''s not' else 'both there, and different' end,
       count(*), count(distinct s.person_id), min(s.encounter_id),
       substring_index(group_concat(concat(s.person_id, ':', s.encounter_id, ' ', ifnull(${a}, 'empty'), ' / ', ifnull(${b}, 'empty')) order by s.encounter_id separator '; '), '; ', 3)
     from etl.flat_hiv_summary_v15b s join o4.visit_state w using (encounter_id)
     where not (${a} <=> ${b}) group by 1`,
  );
  const cellsOff = kinds.reduce((sum, k) => sum + Number(k[1]), 0);
  differing += cellsOff;
  console.log(
    `E3: ${name}: ${cellsOff === 0 ? `equal in all ${both} rows` : `${cellsOff} cells differ`}`,
  );
  for (const [kind, n, people, , examples] of kinds)
    console.log(
      `E3:     ${n} (${people} patients): ${kind}. Patient:visit record, AMPATH's / the walk's: ${examples}`,
    );
}
console.log(`E3: differing cells in all: ${differing}`);
process.exitCode = differing === 0 && theirs === mine && mine === both ? 0 : 1;
