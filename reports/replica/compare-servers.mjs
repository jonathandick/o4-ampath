// The two replicas side by side: AMPATH's HIV summary (flat_hiv_summary_v15b) as built on MySQL and
// as built on MariaDB, every row and every column, from the snapshots reports/2b.sh keeps. Then
// the monthly dataset the same way, for this month's answers and for all months. Asks no database.
//
//   reports/2b.sh; reports/2b.sh --mariadb; reports/2b.sh --servers
//   reports/2b.sh; reports/2b.sh --mysql56; reports/2b.sh --servers mysql56   an old MySQL instead
//   reports/2b.sh; reports/2b.sh --mysql80; reports/2b.sh --servers mysql80   MySQL 8.0.46 instead,
//                 and there the two builds made a second time over their own output as well
//
// Both must have been run over the same records (one reports/1a.sh); it stops if they were not.
//
// EACH DIFFERING CELL IS JUDGED, by the MariaDB (or other server's) value:
//   a crossing            it is another patient's: MySQL gives this patient that value in no row, and
//                         gives it to a patient before this one in the program's order. The nearest
//                         such is named, and how many patients back: a variable that is not set
//                         again keeps a value for as long as that lasts
//   something else: none  MariaDB has no value where MySQL has one
//   something else        any other
// Not compared: date_created, the time of writing.
// Exit 0: the comparison was made, whatever it found. 1: it, or a part of it, could not be.
import { existsSync, readFileSync } from 'node:fs';

const OTHER = process.argv[2] || 'mariadb';
if (!['mariadb', 'mysql56', 'mysql80'].includes(OTHER)) {
  console.log('Usage: node reports/replica/compare-servers.mjs [mariadb | mysql56 | mysql80]');
  process.exit(64);
}
const NAME = { mariadb: 'MariaDB', mysql56: 'MySQL 5.6', mysql80: 'MySQL 8.0' }[OTHER];
const at = (server, name) => new URL(`../step-2b/.out/${server}/${name}.json`, import.meta.url);
const read = (file) => JSON.parse(readFileSync(file, 'utf8'));
const records = read(new URL('../step-1a/records.json', import.meta.url));
// Line 3.2's patients by letter; line 3.1's, whose letters are the same, with their line.
const letters = new Map([
  ...records.patients.map((p) => [p.uuid, p.patient]),
  ...read(new URL('../step-4/records.json', import.meta.url)).patients.map((p) => [
    p.uuid,
    `${p.patient} of line 3.1`,
  ]),
]);
const KINDS = ['older', 'newer', ...(OTHER === 'mysql80' ? ['newer-again'] : [])];
const NAMES = ['10', '265'].flatMap((reading) => KINDS.map((kind) => `${kind}-${reading}`));
const NOT_COMPARED = new Set(['date_created', 'o4_visit_record', 'o4_person']);
const show = (v) => (v === 'NULL' ? 'none' : v === '' ? 'empty' : v);
const print = (head, lines) => {
  const width = head.map((h, i) => Math.max(h.length, ...lines.map((l) => String(l[i]).length)));
  const line = (cells) => `| ${cells.map((c, i) => String(c).padEnd(width[i])).join(' | ')} |`;
  console.log(line(head));
  console.log(line(width.map((w) => '-'.repeat(w))));
  for (const l of lines) console.log(line(l));
};

let failed = false;
let cells = 0;
let compared = 0;
let monthly = 0;
let monthlyCompared = 0;
let crossings = 0;
const totals = new Map();
for (const reading of ['10', '265']) {
  for (const kind of KINDS) {
    const name = `${kind}-${reading}`;
    if (!existsSync(at('mysql', name)) || !existsSync(at(OTHER, name))) {
      console.log(
        `servers: NO SNAPSHOT of ${name} for both: run reports/2b.sh and reports/2b.sh --${OTHER}`,
      );
      process.exit(1);
    }
    const my = read(at('mysql', name));
    const maria = read(at(OTHER, name));
    // The person's number is the same in both when the records are; the monthly rows tie it to a letter.
    const who = new Map(my.monthlyRows.rows.map((r) => [r.person_id, letters.get(r.o4_person)]));
    const say = (person) => who.get(person) ?? `person ${person}`;
    const byRecord = new Map(
      my.summaryRows.rows.map((r) => [r.o4_visit_record + r.encounter_id, r]),
    );
    const same =
      my.summaryRows.rows.length === maria.summaryRows.rows.length &&
      maria.summaryRows.rows.every((r) => byRecord.has(r.o4_visit_record + r.encounter_id)) &&
      my.summaryRows.columns.join() === maria.summaryRows.columns.join() &&
      (maria.monthlyRows.rows.length === 0 ||
        my.monthlyRows.columns.join() === maria.monthlyRows.columns.join());
    if (!same) {
      console.log(`servers: ${name}: THE TWO HAVE NOT THE SAME ROWS AND COLUMNS: not compared`);
      failed = true;
      continue;
    }
    const columns = maria.summaryRows.columns.filter((c) => !NOT_COMPARED.has(c));
    const people = [...new Set(maria.summaryRows.rows.map((r) => r.person_id))]; // in the program's order
    compared += maria.summaryRows.rows.length * columns.length;
    const lines = [];
    for (const row of maria.summaryRows.rows) {
      const mine = byRecord.get(row.o4_visit_record + row.encounter_id);
      for (const column of columns) {
        if (row[column] === mine[column]) continue;
        cells++;
        const showing = (person) =>
          my.summaryRows.rows.some((r) => r.person_id === person && r[column] === row[column]);
        let from = null;
        const index = people.indexOf(row.person_id);
        if (row[column] !== 'NULL' && !showing(row.person_id))
          for (let i = index - 1; i >= 0 && from === null; i--)
            if (showing(people[i])) from = [people[i], index - i];
        if (from) crossings++;
        const verdict = from
          ? 'a crossing'
          : row[column] === 'NULL'
            ? 'something else: none'
            : 'something else';
        const key = `${column}\t${verdict}`;
        if (!totals.has(key)) totals.set(key, {});
        totals.get(key)[name] = (totals.get(key)[name] ?? 0) + 1;
        lines.push([
          say(row.person_id),
          `${row.encounter_datetime.slice(0, 10)}${row.encounter_type === '99999' ? ' (laboratory)' : ''}`,
          column,
          show(mine[column]),
          show(row[column]),
          from ? `a crossing: ${say(from[0])}'s, ${from[1]} patient(s) before` : verdict,
        ]);
      }
    }
    console.log(
      `\nTHE SUMMARY, ${kind} program, antenatal as ${reading}: ${maria.summaryRows.rows.length} rows of ${people.length} patients, ${columns.length} columns compared, ${maria.summaryRows.rows.length * columns.length} cells; ${lines.length} differ`,
    );
    if (lines.length) {
      console.log();
      print(['Patient', 'Row of', 'Column', 'MySQL 5.7', NAME, `The ${NAME} value is`], lines);
    }

    if (maria.monthlyRows.rows.length === 0) {
      console.log(
        `\n  THE MONTHLY DATASET: NOT COMPARED. ${NAME} has no row of it, MySQL 5.7 has ${my.monthlyRows.rows.length}`,
      );
      failed = true;
      continue;
    }
    const key = (r) => `${r.person_id} ${r.endDate}`;
    const months = new Map(my.monthlyRows.rows.map((r) => [key(r), r]));
    const byColumn = new Map();
    let missing = months.size;
    for (const row of maria.monthlyRows.rows) {
      const mine = months.get(key(row));
      if (!mine) {
        byColumn.set(
          `(a row only ${NAME} has)`,
          (byColumn.get(`(a row only ${NAME} has)`) ?? 0) + 1,
        );
        continue;
      }
      missing--;
      for (const column of maria.monthlyRows.columns) {
        if (NOT_COMPARED.has(column)) continue;
        monthlyCompared++;
        if (row[column] !== mine[column]) {
          monthly++;
          byColumn.set(column, (byColumn.get(column) ?? 0) + 1);
        }
      }
    }
    if (missing) byColumn.set('(a row only MySQL 5.7 has)', missing);
    console.log(
      `\n  The monthly dataset after it: ${maria.monthlyRows.rows.length} rows, ${maria.monthlyRows.columns.filter((c) => !NOT_COMPARED.has(c)).length} columns compared; cells that differ: ` +
        ([...byColumn].map(([c, n]) => `${c} ${n}`).join(', ') || 'none'),
    );
  }
}

console.log(`\nTHE SUMMARY, all ${NAMES.length} builds: differing cells by column\n`);
if (totals.size)
  print(
    ['Column', `The ${NAME} value is`, ...NAMES],
    [...totals].map(([k, n]) => [...k.split('\t'), ...NAMES.map((x) => n[x] ?? 0)]),
  );
console.log(
  `\nservers FIGURES compared_cells=${compared} differing_cells=${cells} crossings=${crossings} something_else=${cells - crossings} monthly_compared_cells=${monthlyCompared} monthly_differing_cells=${monthly}`,
);
process.exit(failed ? 1 : 0);
