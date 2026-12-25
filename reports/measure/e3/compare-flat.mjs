// Sitting E3: AMPATH's own packed table (etl.flat_obs) beside the one made from the narrow table
// (o4.flat_obs): row for row and letter for letter, every difference put under a kind.
// MADE-UP DATA ONLY. Reads only.
import { execFileSync } from "node:child_process";

const ask = (statement) =>
  execFileSync(
    "docker",
    [
      "exec",
      "-e",
      "MYSQL_PWD=made-up",
      "o4-measure-held-1",
      "mysql",
      "-uroot",
      "--batch",
      "--skip-column-names",
      "--default-character-set=utf8",
      "-e",
      statement,
    ],
    { encoding: "utf8", maxBuffer: 2 ** 31 - 1 },
  )
    .split("\n")
    .slice(0, -1)
    .map((line) => line.split("\t"));

const [[theirs, mine, both]] = ask(
  `select (select count(*) from etl.flat_obs), (select count(*) from o4.flat_obs),
          (select count(*) from etl.flat_obs a join o4.flat_obs b using (encounter_id))`,
);
console.log(
  `E3: packed rows: AMPATH's ${theirs}, from the narrow table ${mine}, the same visit record in both ${both}`,
);
const columns = [
  "person_id",
  "visit_id",
  "encounter_datetime",
  "encounter_type",
  "location_id",
  "max_date_created",
];
const [counts] = ask(
  `select ${columns.map((c) => `sum(not (a.${c} <=> b.${c}))`).join(", ")},
     sum(not (binary a.obs <=> binary b.obs)), sum(not (binary a.obs_datetimes <=> binary b.obs_datetimes)),
     sum(length(a.obs)), sum(length(b.obs))
   from etl.flat_obs a join o4.flat_obs b using (encounter_id)`,
);
columns.forEach((c, i) =>
  console.log(`E3:   ${c}: differing rows ${counts[i]}`),
);
console.log(
  `E3:   obs (the packed answers): rows not the same letter for letter ${counts[6]}; letters in all ${counts[8]} and ${counts[9]}`,
);
console.log(
  `E3:   obs_datetimes: rows not the same letter for letter ${counts[7]}`,
);

// Each differing text, put under a kind.
const kinds = new Map();
const put = (kind, id) =>
  kinds.set(kind, [...(kinds.get(kind) ?? []), id].slice(0, 5)) &&
  tally.set(kind, (tally.get(kind) ?? 0) + 1);
const tally = new Map();
for (const column of ["obs", "obs_datetimes"]) {
  const rows = ask(
    `select encounter_id, replace(replace(a.${column}, '\\t', ' '), '\\n', ' '), replace(replace(b.${column}, '\\t', ' '), '\\n', ' ')
     from etl.flat_obs a join o4.flat_obs b using (encounter_id) where not (binary a.${column} <=> binary b.${column})`,
  );
  for (const [id, a, b] of rows) {
    const one = a.split(" ## ");
    const two = b.split(" ## ");
    const sorted = (list) => [...list].sort().join(" ## ");
    if (sorted(one) === sorted(two)) {
      // The same answers in another order: is it only among answers the program gives no order to?
      const key = (piece) => piece.slice(0, piece.indexOf("="));
      const ties = one.every((piece, i) => key(piece) === key(two[i]));
      put(
        ties
          ? `${column}: the same answers, in another order among answers to one question (an order AMPATH's program does not ask for)`
          : `${column}: the same answers, in another order across questions`,
        id,
      );
    } else if (one.length === two.length)
      put(`${column}: the same number of answers, some written otherwise`, id);
    else put(`${column}: another number of answers`, id);
  }
}
for (const [kind, n] of tally)
  console.log(
    `E3:   ${n} rows: ${kind}. Visit records, the first few: ${kinds.get(kind).join(", ")}`,
  );
const equal =
  theirs === mine &&
  mine === both &&
  counts.slice(0, 8).every((n) => n === "0");
console.log(
  equal
    ? "E3: the packed table made from the narrow table is AMPATH's own, row for row and letter for letter"
    : "E3: the packed tables DIFFER, as listed",
);
process.exitCode = equal ? 0 : 1;
