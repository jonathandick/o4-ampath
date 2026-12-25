// Does a patient's row of AMPATH's newer HIV summary depend on which patient the program did before?
// The program does its patients in batches, their number handed to it, and empties its variables
// between two batches. reports/2b.sh hands it 20, so all the made-up patients are one batch. This
// calls it once more with 1, compares every cell with what is there, and puts back what was there.
//
//   reports/2b.sh --alone             after reports/2b.sh, on MySQL
//   reports/2b.sh --mariadb --alone   after reports/2b.sh --mariadb
//
// A cell that differs is one the neighbour had a say in: on a server that lets values through, or
// by the wording of the program itself. Exit 0: the comparison was made, whatever it found.
import { readFileSync } from 'node:fs';
import { query, SERVER } from '../step-1b/db.mjs';

const T = 'etl.flat_hiv_summary_v15b';
const records = JSON.parse(
  readFileSync(new URL('../step-1a/records.json', import.meta.url), 'utf8'),
);
const names = new Map(
  records.patients.flatMap((p) =>
    p.visits.map((v, i) => [
      v.encounter,
      p.visits.length > 1 ? `${p.patient}, ${i ? 'second' : 'first'}` : p.patient,
    ]),
  ),
);
const columns = query(
  `select column_name from information_schema.columns where table_schema = 'etl'
     and table_name = 'flat_hiv_summary_v15b' and column_name <> 'date_created' order by ordinal_position`,
).map(([c]) => c);
const rows = () =>
  new Map(
    query(
      `select e.uuid, ${columns.map((c) => `s.${c}`).join(', ')}
       from ${T} s join openmrs.encounter e using (encounter_id) order by s.person_id, s.encounter_datetime`,
    ).map(([uuid, ...cells]) => [uuid, cells]),
  );

const together = rows();
let alone;
query(`drop table if exists etl.o4_together; create table etl.o4_together as select * from ${T}`);
try {
  query(`truncate table ${T}; ${SERVER === 'mysql56' ? '' : 'set session explicit_defaults_for_timestamp = 0;'}
         use etl; call build_flat_hiv_summary("sync", 1, 15000, 1)`);
  alone = rows();
} finally {
  query(`truncate table ${T}; insert into ${T} select * from etl.o4_together;
         drop table etl.o4_together`);
}
let cells = 0;
const byColumn = new Map();
const show = (v) => (v === 'NULL' ? 'none' : v.replace(' 00:00:00', ''));
for (const [uuid, mine] of together) {
  const other = alone.get(uuid);
  if (!other) throw new Error(`no row for ${names.get(uuid) ?? uuid} when done one at a time`);
  columns.forEach((column, i) => {
    if (mine[i] === other[i]) return;
    cells++;
    if (!byColumn.has(column)) byColumn.set(column, []);
    byColumn
      .get(column)
      .push(`${names.get(uuid) ?? uuid}: ${show(mine[i])}, alone ${show(other[i])}`);
  });
}
console.log(
  `alone (${SERVER}): ${together.size} rows, ${columns.length} columns; ${cells} cells depend on the patients done before`,
);
for (const [column, list] of byColumn)
  console.log(`alone (${SERVER}):   ${column}, ${list.length}: ${list.join('; ')}`);
