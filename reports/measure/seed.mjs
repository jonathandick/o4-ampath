// Sitting E1 of docs/design/extraction.md, part 5: the seed. Reads, from the replica's
// MySQL (reports/replica/, fed by a copy of the test backend's tables), the records that the real
// forms saved for the invented patients of MOH 731 line
// 3.2 (reports/1a.sh), as the layer of steps 1b and 2 shows them to AMPATH's programs, and writes
// them as one file. MADE-UP DATA ONLY. It reads only.
//
//   node reports/measure/seed.mjs > reports/measure/.made/seed.json
//
// Stops if a patient in the seed is not one of the invented patients of reports/step-1a/records.json.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { CLIENT, query } from "../step-1b/db.mjs";

const { patients } = JSON.parse(
  readFileSync(new URL("../step-1a/records.json", import.meta.url), "utf8"),
);
const invented = new Map(patients.map((p) => [p.uuid, p.patient]));

/** The rows of a table as objects, each value a text or null. */
function rows(table, where) {
  const columns = query(
    `select column_name from information_schema.columns
     where table_schema='amrs' and table_name='${table}' order by ordinal_position`,
  ).map(([name]) => name);
  const pairs = columns
    .map((name) => `'${name}', cast(\`${name}\` as char)`)
    .join(",");
  const text = execFileSync(
    "docker",
    [
      ...CLIENT,
      "--batch",
      "--raw",
      "--skip-column-names",
      "-e",
      `select json_object(${pairs}) from amrs.${table} where ${where}`,
    ],
    { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 },
  );
  return text
    .split("\n")
    .filter((line) => line !== "")
    .map((line) => JSON.parse(line));
}

/** The backend's own words for a table, without what ties it to tables that are not brought. */
function shape(table) {
  const [[, words]] = query(`show create table openmrs.${table}`);
  const kept = words
    .replaceAll("\\n", "\n")
    .split("\n")
    .filter((line) => !/^\s*(CONSTRAINT|KEY|UNIQUE KEY)/.test(line))
    .join("\n")
    .replace(/,\n\)/, "\n)")
    .replace(/\) ENGINE=.*/s, ") ENGINE=InnoDB DEFAULT CHARSET=utf8")
    .replace(/ (CHARACTER SET|COLLATE) \w+/g, "");
  return kept;
}

const list = [...invented.keys()].map((uuid) => `'${uuid}'`).join(",");
const mine = `person_id in (select person_id from openmrs.person where uuid in (${list}))`;
const person = rows("person", mine);
if (person.length !== invented.size)
  throw new Error("not every invented patient is on the replica");
for (const one of person) one.seed = invented.get(one.uuid);

const seed = {
  what: "Sitting E1: the seed. Made-up patients only. Written by reports/measure/seed.mjs.",
  shapes: Object.fromEntries(
    [
      "obs",
      "encounter",
      "visit",
      "person",
      "person_attribute",
      "person_address",
      "orders",
      "location",
    ].map((table) => [table, shape(table)]),
  ),
  person,
  encounter: rows("encounter", mine.replace("person_id in", "patient_id in")),
  obs: rows("obs", mine),
  orders: rows("orders", mine.replace("person_id in", "patient_id in")),
  location: rows("location", "1=1"),
};
const places = new Set(seed.encounter.map((e) => e.location_id));
seed.location = seed.location.filter((l) => places.has(l.location_id));
process.stdout.write(JSON.stringify(seed));
const answered = seed.obs.filter((o) => o.voided === "0").length;
console.error(
  `E1 seed: ${person.length} patients, ${seed.encounter.length} visit records, ${seed.obs.length} answers ` +
    `(${answered} standing), ${seed.orders.length} orders, ${seed.location.length} place(s)`,
);
