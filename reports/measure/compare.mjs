// Sitting E1: the tables as the rounds left them (`kept`) beside the same tables built from nothing
// on the same records (`etl`), row for row and column for column. Reads only. MADE-UP DATA ONLY.
//
//   node reports/measure/compare.mjs held|unheld     run through reports/measure/e1.sh compare
//
// Left out of the comparison: the time a row was written (`date_created` of the summary and of the
// monthly dataset), which is another every time.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const server = process.argv[2] ?? "held";
const ask = (sql) =>
  execFileSync(
    "docker",
    [
      "exec",
      "-i",
      `o4-measure-${server}-1`,
      "mysql",
      "-uroot",
      "-pmade-up",
      "--batch",
      "--skip-column-names",
    ],
    {
      input: sql,
      encoding: "utf8",
      stdio: ["pipe", "pipe", "ignore"],
      maxBuffer: 1 << 28,
    },
  )
    .split("\n")
    .filter(Boolean)
    .map((line) => line.split("\t"));

const changes = readFileSync(
  new URL(`./.out/changes-${server}.tsv`, import.meta.url),
  "utf8",
)
  .split("\n")
  .filter(Boolean)
  .map((line) => line.split("\t"));
const caseOf = new Map(
  changes.map(([what, run, person, key]) => [
    person,
    `${what} ${run} (${key})`,
  ]),
);

const TABLES = [
  ["flat_obs", "encounter_id", []],
  ["flat_lab_obs", "encounter_id", []],
  ["flat_orders", "encounter_id", []],
  ["flat_hiv_summary_v15b", "encounter_id", ["date_created"]],
  ["hiv_monthly_report_dataset_v1_2", "elastic_id", ["date_created"]],
];
const tell = (rows) => {
  const by = new Map();
  let others = 0;
  for (const [person, n] of rows)
    if (caseOf.has(person)) by.set(caseOf.get(person), n);
    else others += Number(n);
  return (
    [...by]
      .map(([name, n]) => `${name}: ${n}`)
      .concat(others ? [`patients not changed: ${others}`] : [])
      .join("; ") || "none"
  );
};

let different = 0;
for (const [table, key, left] of TABLES) {
  const columns = ask(
    `select column_name from information_schema.columns where table_schema='etl' and table_name='${table}' order by ordinal_position`,
  )
    .map(([name]) => name)
    .filter((name) => !left.includes(name) && name !== key);
  const [[kept]] = ask(`select count(*) from kept.${table}`);
  const [[fresh]] = ask(`select count(*) from etl.${table}`);
  const only = (a, b) =>
    ask(
      `select x.person_id, count(*) from ${a}.${table} x left join ${b}.${table} y using (${key}) where y.${key} is null group by 1`,
    );
  const onlyKept = only("kept", "etl");
  const onlyFresh = only("etl", "kept");
  const same = columns.map((c) => `x.\`${c}\` <=> y.\`${c}\``).join(" and ");
  const rows = ask(
    `select x.person_id, count(*) from kept.${table} x join etl.${table} y using (${key}) where not (${same}) group by 1`,
  );
  console.log(`\n${table}: ${kept} rows as kept, ${fresh} from nothing`);
  console.log(`  only as kept:      ${tell(onlyKept)}`);
  console.log(`  only from nothing: ${tell(onlyFresh)}`);
  console.log(`  rows that differ:  ${tell(rows)}`);
  different += onlyKept.length + onlyFresh.length + rows.length;
  if (!rows.length) continue;
  const [counts] = ask(
    `select ${columns.map((c) => `sum(not (x.\`${c}\` <=> y.\`${c}\`))`).join(",")} from kept.${table} x join etl.${table} y using (${key}) where not (${same})`,
  );
  columns.forEach((c, i) => {
    if (counts[i] === "0") return;
    const who = ask(
      `select x.person_id, count(*) from kept.${table} x join etl.${table} y using (${key}) where not (x.\`${c}\` <=> y.\`${c}\`) group by 1`,
    );
    const [[a, b]] = ask(
      `select x.\`${c}\`, y.\`${c}\` from kept.${table} x join etl.${table} y using (${key}) where not (x.\`${c}\` <=> y.\`${c}\`) order by x.person_id, ${key} limit 1`,
    );
    console.log(
      `    ${c}: ${counts[i]} rows [${tell(who)}]; for example ${String(a).slice(0, 60)} as kept, ${String(b).slice(0, 60)} from nothing`,
    );
  });
}
console.log(different ? "\nDIFFERENT" : "\nEQUAL");
