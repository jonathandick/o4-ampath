// Step 2b: the comparison, from the snapshots reports/2b.sh keeps in reports/step-2b/.out/mysql/
// (or mysql80/, mysql56/, mariadb/, where O4_REPLICA says so).
// Reads those files, step 1a's list of records and the page's patients file. Asks the database
// nothing and changes nothing.
//
//   node reports/step-2b/compare.mjs
//
// 1. The table of the patients file's patients for MOH 731 line 3.2: the page, then AMPATH's programs four ways: the
//    older summary (generate_hiv_summary_v15_12, FIFTEEN EMPTY COLUMNS ADDED BY US so that the
//    monthly program would run) and the newer (build_flat_hiv_summary, nothing added), each under
//    both readings of the antenatal kind of visit's number, 10 and 265. Neither reading is called
//    the answer. A patient with no row for the month is printed "no row", never "No": it is counted
//    as agreeing with nothing, and where the page says No it is marked NOT TESTED.
// 2. Every cell that differs between the two summaries: in the summary's rows for the visit
//    records of step 1a's list, and in the monthly rows for the month.
// 3. The second run over its own output: did any row or answer change?
//
// "The programs say yes" means the month's row has on_art_this_month = 1 (the monthly program's
// lines 418 to 425). That the report's definition reads that column is the page's word.
//
// Exit 0: the newer summary's snapshots are there for both readings, none is without monthly rows,
// and the second run changed no row and no answer. 1 otherwise.
import { existsSync, readFileSync } from "node:fs";
import { SERVER } from "../step-1b/db.mjs";

const here = (name) => new URL(name, import.meta.url);
const read = (name) => JSON.parse(readFileSync(here(name), "utf8"));
const records = read("../step-1a/records.json");
const page = read("../../docs/reports/moh-731/currently-on-art.patients.json");
const READINGS = ["10", "265"];
const snapshot = (name) =>
  existsSync(here(`.out/${SERVER}/${name}.json`))
    ? read(`.out/${SERVER}/${name}.json`)
    : null;
const snaps = {};
for (const reading of READINGS) {
  for (const kind of ["older", "newer", "newer-again"]) {
    snaps[`${kind}-${reading}`] = snapshot(`${kind}-${reading}`);
  }
}
const missing = Object.entries(snaps)
  .filter(([, s]) => !s)
  .map(([name]) => name);
if (missing.length) {
  console.log(
    `step 2b: NO SNAPSHOT for ${missing.join(", ")}: run reports/2b.sh${SERVER === "mysql" ? "" : ` --${SERVER}`} whole`,
  );
  process.exit(1);
}

const [year, month] = records.month.split("-").map(Number);
const monthEnd = new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);
const letterOfPerson = new Map(
  records.patients.map((p) => [p.uuid, p.patient]),
);
const visitName = new Map();
for (const p of records.patients) {
  p.visits.forEach((v, i) =>
    visitName.set(
      v.encounter,
      p.visits.length > 1
        ? `${p.patient}, ${i === 0 ? "first" : "second"}`
        : p.patient,
    ),
  );
}
const show = (v) =>
  v === undefined ? "no row" : v === "NULL" ? "none" : v === "" ? "empty" : v;

const print = (head, lines) => {
  const width = head.map((h, i) =>
    Math.max(h.length, ...lines.map((l) => String(l[i]).length)),
  );
  const line = (cells) =>
    `| ${cells.map((c, i) => String(c).padEnd(width[i])).join(" | ")} |`;
  console.log(line(head));
  console.log(line(width.map((w) => "-".repeat(w))));
  for (const l of lines) console.log(line(l));
};

/** The month's row of each patient, by letter. */
const monthRows = (snap) => {
  const rows = new Map();
  for (const row of snap.monthlyRows.rows) {
    const letter = letterOfPerson.get(row.o4_person);
    if (letter && row.endDate.slice(0, 10) === monthEnd) rows.set(letter, row);
  }
  return rows;
};
/** The summary's row of each visit record of the list, by name. */
const visitRows = (snap) => {
  const rows = new Map();
  for (const row of snap.summaryRows.rows) {
    const name = visitName.get(row.o4_visit_record);
    if (name) rows.set(name, row);
  }
  return rows;
};

console.log(page.mark);
console.log(
  "Made-up patients. AMPATH's programs at commit f2c02d9, unchanged; not shown equal to what AMPATH runs.",
);
console.log(
  SERVER === "mysql"
    ? "Run on the replica's own MySQL 5.7.44."
    : SERVER === "mysql80"
      ? "Run on MySQL 8.0.46, beside the replica's own 5.7.44."
      : SERVER === "mysql56"
        ? "Run on an old MySQL, 5.6.51, FOR COMPARISON ONLY."
        : "Run on the test backend's MariaDB, KEPT FOR COMPARISON ONLY: there one patient's value can cross to the next.",
);
console.log(
  "OLDER: generate_hiv_summary_v15_12, then FIFTEEN EMPTY COLUMNS ADDED BY US to its table, then the monthly program v1_4.",
);
console.log(
  "NEWER: build_flat_hiv_summary, nothing added, then the monthly program v1_4.",
);
console.log(
  "The antenatal kind of visit's number at AMPATH is not known from public code: both readings, 10 and 265, are shown and neither is the answer.",
);

// 1. The figures and the table of patients.
const PATIENTS = page.patients.length;
const VISITS = visitName.size;
/** Do the programs say what the page says? No row says nothing, so it never agrees. */
const agrees = (row, p) =>
  row !== undefined && (row.on_art_this_month === "1") === p.counted;
/**
 * The page's answer for the older program. Where the patients file leaves it open (H: it turns on
 * the antenatal number), the page's own answer.
 */
const saidOfOlder = (p) => p.counted_by_older_program ?? p.counted;
const agreesOlder = (row, p) =>
  row !== undefined && (row.on_art_this_month === "1") === saidOfOlder(p);
const unlisted = page.patients
  .map((p) => p.patient)
  .filter((x) => !records.patients.some((p) => p.patient === x));
if (unlisted.length)
  console.log(
    `\nNO RECORDS for ${unlisted.join(", ")}: the patients file has them and step 1a's list has not. Nothing below tests them.`,
  );
const COLUMNS = [
  ["older", "10"],
  ["newer", "10"],
  ["older", "265"],
  ["newer", "265"],
];
const figures = [];
const agree = {};
for (const [kind, reading] of COLUMNS) {
  const snap = snaps[`${kind}-${reading}`];
  const rows = visitRows(snap);
  const month = monthRows(snap);
  agree[`${kind}-${reading}`] = page.patients.filter((p) =>
    agrees(month.get(p.patient), p),
  ).length;
  figures.push([
    `${kind}, antenatal as ${reading}`,
    `${rows.size} of ${VISITS}`,
    `${[...rows.values()].filter((r) => r.is_clinical_encounter === "1").length}`,
    `${snap.summaryRows.rows.length}`,
    `${month.size} of ${PATIENTS}`,
    `${snap.monthlyRows.rows.length}`,
    `${agree[`${kind}-${reading}`]} of ${PATIENTS}`,
  ]);
}
console.log("\nThe measure:\n");
print(
  [
    "Summary program, reading",
    "Summary rows for the visit records",
    "Counted clinical",
    "Summary rows in all",
    `Monthly rows for ${monthEnd}`,
    "Monthly rows in all",
    "Agreeing with the page",
  ],
  figures,
);

const answer = (row) =>
  row === undefined ? "no row" : row.on_art_this_month === "1" ? "Yes" : "No";
const table = page.patients.map((p) => {
  const cells = COLUMNS.map(([kind, reading]) => {
    const row = monthRows(snaps[`${kind}-${reading}`]).get(p.patient);
    const mark = agrees(row, p)
      ? ""
      : row === undefined && !p.counted
        ? " NOT TESTED"
        : kind === "older" && row !== undefined && agreesOlder(row, p)
          ? " DIFFER, as the page says of the older"
          : " DIFFER";
    return `${answer(row)}${mark}`;
  });
  const older =
    saidOfOlder(p) === p.counted
      ? ""
      : ` (older program: ${saidOfOlder(p) ? "Yes" : "No"})`;
  return [p.patient, `${p.counted ? "Yes" : "No"}${older}: ${p.why}`, ...cells];
});
table.push([
  "Agreeing",
  "",
  ...COLUMNS.map(
    ([kind, reading]) => `${agree[`${kind}-${reading}`]} of ${PATIENTS}`,
  ),
]);
table.push([
  "As the page says of that program",
  "",
  ...COLUMNS.map(([kind, reading]) => {
    const month = monthRows(snaps[`${kind}-${reading}`]);
    const right = kind === "older" ? agreesOlder : agrees;
    return `${page.patients.filter((p) => right(month.get(p.patient), p)).length} of ${PATIENTS}`;
  }),
]);
console.log(
  `\nThe table of ${PATIENTS} for the month ending ${monthEnd} (the page's March 2030, moved four years). Each cell: what the programs say, and DIFFER where that is not the page's answer:\n`,
);
print(
  [
    "Patient",
    "The page: counted on line 3.2, and why",
    ...COLUMNS.map(([k, r]) => `${k}, as ${r}`),
  ],
  table,
);

console.log("\nWhat the month's row holds under the NEWER summary:\n");
const HOLD = [
  "status",
  "encounter_date",
  "rtc_date",
  "days_since_rtc_date",
  "cur_arv_meds",
  "death_date",
  "on_art_this_month",
  "gender",
  "age",
];
for (const reading of READINGS) {
  const month = monthRows(snaps[`newer-${reading}`]);
  print(
    [`Patient (as ${reading})`, ...HOLD],
    page.patients.map((p) => [
      p.patient,
      ...HOLD.map((c) =>
        month.has(p.patient) ? show(month.get(p.patient)[c]) : "no row",
      ),
    ]),
  );
  console.log();
}

// 2. The cells that differ between the two summaries.
const NOT_COMPARED = new Set(["date_created", "o4_visit_record", "o4_person"]);
const differences = (older, newer, columnsOlder, columnsNewer) => {
  const out = [];
  const names = [...new Set([...older.keys(), ...newer.keys()])];
  for (const name of names) {
    const a = older.get(name);
    const b = newer.get(name);
    if (!a || !b) {
      out.push([
        name,
        "(the whole row)",
        a ? "a row" : "no row",
        b ? "a row" : "no row",
      ]);
      continue;
    }
    for (const column of columnsNewer) {
      if (NOT_COMPARED.has(column) || !columnsOlder.includes(column)) continue;
      if (a[column] !== b[column])
        out.push([name, column, show(a[column]), show(b[column])]);
    }
  }
  return out;
};
let differingCells = 0;
for (const reading of READINGS) {
  const older = snaps[`older-${reading}`];
  const newer = snaps[`newer-${reading}`];
  const onlyOlder = older.summaryRows.columns.filter(
    (c) => !newer.summaryRows.columns.includes(c),
  );
  const onlyNewer = newer.summaryRows.columns.filter(
    (c) => !older.summaryRows.columns.includes(c),
  );
  console.log(
    `CELLS THAT DIFFER between the two summaries, antenatal as ${reading}. The summary's table: ${older.summaryRows.columns.length - 1} columns older (fifteen of them added empty by us), ${newer.summaryRows.columns.length - 1} newer.`,
  );
  console.log(
    `  columns only the older has: ${onlyOlder.join(", ") || "none"}`,
  );
  console.log(
    `  columns only the newer has: ${onlyNewer.join(", ") || "none"}`,
  );
  const inSummary = differences(
    visitRows(older),
    visitRows(newer),
    older.summaryRows.columns,
    newer.summaryRows.columns,
  );
  console.log(
    `\n  In the summary's rows for the ${VISITS} visit records: ${inSummary.length} cells\n`,
  );
  if (inSummary.length)
    print(["Visit record", "Column", "Older", "Newer"], inSummary);
  const inMonth = differences(
    monthRows(older),
    monthRows(newer),
    older.monthlyRows.columns,
    newer.monthlyRows.columns,
  );
  console.log(
    `\n  In the monthly rows for ${monthEnd}: ${inMonth.length} cells\n`,
  );
  if (inMonth.length) print(["Patient", "Column", "Older", "Newer"], inMonth);
  // Every month, not only this one: how many monthly cells differ in all, and in which columns.
  const key = (row) =>
    `${letterOfPerson.get(row.o4_person) ?? row.o4_person} ${row.endDate.slice(0, 10)}`;
  const all = differences(
    new Map(older.monthlyRows.rows.map((r) => [key(r), r])),
    new Map(newer.monthlyRows.rows.map((r) => [key(r), r])),
    older.monthlyRows.columns,
    newer.monthlyRows.columns,
  );
  const byColumn = new Map();
  for (const [, column] of all)
    byColumn.set(column, (byColumn.get(column) ?? 0) + 1);
  console.log(
    `\n  In the monthly rows of every month: ${all.length} cells` +
      (all.length
        ? `: ${[...byColumn].map(([c, n]) => `${c} ${n}`).join(", ")}`
        : ""),
  );
  const onArt = all.filter(
    ([, column]) =>
      column === "on_art_this_month" || column === "(the whole row)",
  );
  console.log(
    `  of them on_art_this_month, or a row one has and the other has not: ${onArt.length}` +
      (onArt.length ? `: ${onArt.map(([name]) => name).join("; ")}` : ""),
  );
  console.log();
  differingCells += inSummary.length + inMonth.length;
}

// 3. The second run over its own output.
let secondRunChanged = 0;
for (const reading of READINGS) {
  const first = snaps[`newer-${reading}`];
  const second = snaps[`newer-again-${reading}`];
  const rowsOf = (t, id) => new Map(t.rows.map((r) => [id(r), r]));
  const sKey = (r) => r.encounter_id;
  const mKey = (r) => `${r.person_id} ${r.endDate}`;
  const s = differences(
    rowsOf(first.summaryRows, sKey),
    rowsOf(second.summaryRows, sKey),
    first.summaryRows.columns,
    second.summaryRows.columns,
  );
  const m = differences(
    rowsOf(first.monthlyRows, mKey),
    rowsOf(second.monthlyRows, mKey),
    first.monthlyRows.columns,
    second.monthlyRows.columns,
  );
  const stamped = (a, b, id) => {
    const before = rowsOf(a, id);
    return b.rows.filter(
      (r) => before.get(id(r))?.date_created !== r.date_created,
    ).length;
  };
  const answers = page.patients.filter(
    (p) =>
      answer(monthRows(first).get(p.patient)) !==
      answer(monthRows(second).get(p.patient)),
  ).length;
  console.log(
    `THE SECOND RUN over its own output, newer summary, antenatal as ${reading}:`,
  );
  console.log(
    `  summary rows ${first.summaryRows.rows.length} then ${second.summaryRows.rows.length}; cells changed, the time of writing apart: ${s.length}; rows written again (a new time of writing): ${stamped(first.summaryRows, second.summaryRows, sKey)}`,
  );
  console.log(
    `  monthly rows ${first.monthlyRows.rows.length} then ${second.monthlyRows.rows.length}; cells changed, the time of writing apart: ${m.length}; rows written again: ${stamped(first.monthlyRows, second.monthlyRows, mKey)}`,
  );
  console.log(`  answers of the ${PATIENTS} changed: ${answers}`);
  const logged = (x) => {
    const count = new Map();
    for (const r of x.log)
      count.set(r.table_name, (count.get(r.table_name) ?? 0) + 1);
    return [...count].map(([name, n]) => `${name} ${n}`).join(", ");
  };
  console.log(`  rows in the log after the first run:  ${logged(first)}`);
  console.log(`  rows in the log after the second run: ${logged(second)}`);
  console.log(
    `  patients left in the summary's queue: ${first.queue} then ${second.queue}; flat rows ${first.flatRows} then ${second.flatRows}`,
  );
  if (s.length)
    print(
      ["Visit record", "Column", "First run", "Second run"],
      s.slice(0, 40),
    );
  if (m.length)
    print(
      ["Patient and month", "Column", "First run", "Second run"],
      m.slice(0, 40),
    );
  secondRunChanged += s.length + m.length + answers;
  console.log();
}

console.log(
  `step 2b FIGURES ${COLUMNS.map(([k, r]) => `${k}_${r}_agree=${agree[`${k}-${r}`]}`).join(" ")} differing_cells=${differingCells} second_run_changed=${secondRunChanged}`,
);
// A monthly program that is refused, or that finds nobody to do, leaves its table empty: that is no
// replica of a report, whatever the exit code of the program was.
const empty = Object.keys(snaps).filter(
  (name) => snaps[name].monthlyRows.rows.length === 0,
);
if (empty.length) {
  console.log(
    `step 2b: NO MONTHLY DATASET in ${empty.join(", ")}: every "no row" above comes of that. The summary alone was made`,
  );
  process.exit(1);
}
console.log(
  secondRunChanged === 0
    ? "step 2b: the newer summary and the monthly program ran unchanged with no column added, and the second run changed no row's content and no answer"
    : "step 2b: THE SECOND RUN CHANGED SOMETHING: see above",
);
process.exit(secondRunChanged === 0 ? 0 : 1);
