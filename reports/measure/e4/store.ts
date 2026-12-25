// Sitting E4 of docs/design/extraction.md, part 5: the single-file column store's stages, each timed
// by the clock, with the processor time it used and the most memory the process ever held. An
// EXPERIMENT: nothing in the product reads it. MADE-UP DATA ONLY.
//
//   node store.ts copy      the exported files into the store (copy.sql)
//   node store.ts narrow    the narrow table (narrow.sql)
//   node store.ts flat      AMPATH's packed table from it (flat.sql)
//   node store.ts narrow-stretch | flat-stretch   the same two, ten thousand patients at a time
//   node store.ts walk      the wide table by sitting E3's walk, UNCHANGED, over the store's rows
//   node store.ts wide      the same table by the store's own words (wide.sql), as wide_by_sql
//   node store.ts give      the packed and wide tables as files MySQL can read back; give-narrow, the narrow
//   node store.ts equal-narrow | equal-visits | equal-flat | equal-wide | equal-widesql
//                           beside E3's and AMPATH's tables, exported from MySQL
//   node store.ts sums-store | sums-packed-store | equal-writings   the large size's comparisons
//   node store.ts plant     a small fault in each table, the comparisons again, and the faults taken back
//   node store.ts sizes     rows and bytes
//
// Held to 4 GB and 2 threads by the store's own settings; e4.sh holds the process to two of the
// machine's processors as well. The folder is O4_E4_FOLDER (e4.sh sets it; under .out/).
import { DuckDBInstance, type DuckDBConnection } from "@duckdb/node-api";
import {
  appendFileSync,
  closeSync,
  openSync,
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync,
  writeSync,
} from "node:fs";
import {
  KINDS_BY_NUMBER,
  NUMBERS_READ,
  REGIMENS,
  WIDE_COLUMNS,
  cells,
  patientsOf,
} from "../e3/database.ts";
import { walk } from "../e3/walk.ts";

const folder = process.env["O4_E4_FOLDER"];
if (folder === undefined) throw new Error("run me through e4.sh");
process.chdir(folder);
const TIMES = new URL("../.out/e4-times.tsv", import.meta.url);
const now = (): number => Number(process.hrtime.bigint()) / 1e9;
const processor = (): number => {
  const { user, system } = process.cpuUsage();
  return (user + system) / 1e6;
};
const size = process.env["O4_E4_SIZE"] ?? "?";
/** The most room the store's overflow files took, looked at four times a second. */
let overflow = 0;
setInterval(() => {
  try {
    const held = readdirSync("store.tmp").reduce(
      (sum, name) =>
        sum +
        (statSync(`store.tmp/${name}`, { throwIfNoEntry: false })?.size ?? 0),
      0,
    );
    overflow = Math.max(overflow, held);
  } catch {
    // no such folder: nothing has overflowed
  }
}, 250).unref();

async function timed(
  label: string,
  work: () => Promise<unknown>,
): Promise<void> {
  const from = now();
  const used = processor();
  let failed = "";
  await work().catch((error: unknown) => {
    failed = String(error).split("\n")[0] ?? "failed";
  });
  const took = now() - from;
  const line = `${label}${failed === "" ? "" : " STOPPED"}\t${took.toFixed(2)}\t${(processor() - used).toFixed(2)}\t${(process.resourceUsage().maxRSS / 1024).toFixed(0)}\t${(overflow / 1e6).toFixed(0)}`;
  appendFileSync(TIMES, `${size}\t${line}\t${new Date().toISOString()}\n`);
  console.log(
    `E4 (${size}): ${label}${failed === "" ? "" : " STOPPED"}: ${took.toFixed(2)} s; processor ${(processor() - used).toFixed(2)} s; memory at most ${(process.resourceUsage().maxRSS / 1024).toFixed(0)} MB; overflow at most ${(overflow / 1e6).toFixed(0)} MB`,
  );
  if (failed !== "")
    throw new Error(`${label} STOPPED after ${took.toFixed(2)} s: ${failed}`);
}

/** One file of statements, and all it wrote put safely in the store's file before the clock stops. */
async function done(db: DuckDBConnection, name: string): Promise<void> {
  await db.run(words(name));
  await db.run("checkpoint");
}
const words = (name: string): string =>
  readFileSync(new URL(`./${name}.sql`, import.meta.url), "utf8");
/** Each row's one cell, a line of text with tabs, as the database's client gives E3's walk. */
async function lines(db: DuckDBConnection, sql: string): Promise<string[]> {
  const out: string[] = [];
  const result = await db.stream(sql);
  for (;;) {
    const chunk = await result.fetchChunk();
    if (!chunk || chunk.rowCount === 0) return out;
    for (const value of chunk.getColumnValues(0)) out.push(String(value));
  }
}
async function show(db: DuckDBConnection, sql: string): Promise<void> {
  const reader = await db.runAndReadAll(sql);
  for (const row of reader.getRowObjectsJson())
    console.log(
      `E4 (${size}):   ${Object.entries(row)
        .map(([k, v]) => `${k} ${String(v)}`)
        .join("; ")}`,
    );
}

const PATIENTS_AT_A_TIME = 10_000;
/** A table made a stretch of patients at a time: NAME-stretch-empty, NAME-stretch for each, NAME-stretch-end. */
async function stretched(db: DuckDBConnection, name: string): Promise<void> {
  await db.run(words(`${name}-empty`));
  const [most] = await lines(db, "select max(person_id) from record_person");
  for (let after = 0; after <= Number(most); after += PATIENTS_AT_A_TIME) {
    await db.run(
      `set variable after = ${String(after)}; set variable up_to = ${String(after + PATIENTS_AT_A_TIME)}`,
    );
    await db.run(words(name));
  }
  await done(db, `${name}-end`);
}

/**
 * The wide table by E3's walk, ten thousand patients at a time, so that the program never holds
 * more than those: the narrow table lies in patients' order, so a stretch of them is read alone.
 */
async function walked(db: DuckDBConnection): Promise<void> {
  const laps = new Map<string, number>();
  let at = now();
  const lap = (label: string): void => {
    const t = now();
    laps.set(label, (laps.get(label) ?? 0) + t - at);
    at = t;
  };
  const [most] = await lines(db, "select max(person_id) from record_person");
  const file = openSync("wide.tsv", "w");
  for (let from = 0; from <= Number(most); from += PATIENTS_AT_A_TIME) {
    const whose = `person_id > ${String(from)} and person_id <= ${String(from + PATIENTS_AT_A_TIME)}`;
    const given = {
      visits: await lines(
        db,
        `select concat_ws(chr(9), person_id, encounter_id, encounter_datetime, ifnull(encounter_type::varchar, 'NULL'), ifnull(location_id::varchar, 'NULL')) from visit_record where ${whose} order by person_id, encounter_datetime, encounter_id`,
      ),
      answers: await lines(
        db,
        `select concat_ws(chr(9), person_id, encounter_id, obs_id, concept_id, ifnull(value_coded::varchar, 'NULL'), ifnull(value_datetime::varchar, 'NULL')) from answer where ${whose} and concept_id in (${NUMBERS_READ}) order by person_id, encounter_datetime, encounter_id, obs_id`,
      ),
      persons: await lines(
        db,
        `select concat_ws(chr(9), person_id, ifnull(gender, 'NULL'), ifnull(birthdate::varchar, 'NULL'), dead, ifnull(death_date::varchar, 'NULL'), voided) from record_person where ${whose} order by person_id`,
      ),
    };
    lap("reading the rows");
    const patients = patientsOf(given);
    lap("making patients of the lines");
    let held: string[] = [];
    const flush = (): void => {
      if (held.length > 0) writeSync(file, `${held.join("\n")}\n`);
      held = [];
    };
    for (const [person, facts] of patients) {
      for (const row of walk(facts, KINDS_BY_NUMBER, REGIMENS))
        held.push(
          cells(person, row)
            .map((c) => (c.startsWith("'") ? c.slice(1, -1) : c))
            .join("\t"),
        );
      if (held.length > 10_000) flush();
    }
    flush();
    lap("the walk itself, and its rows as a file");
  }
  closeSync(file);
  await done(db, "wide-table");
  lap("writing the rows");
  for (const [label, took] of laps) {
    appendFileSync(TIMES, `${size}\twalk: ${label}\t${took.toFixed(2)}\n`);
    console.log(`E4 (${size}):   ${label}: ${took.toFixed(2)} s`);
  }
}

/** AMPATH's numbers for the coded answers that are no regimen its program knows, as E3's walk is handed them. */
const { concepts } = JSON.parse(
  readFileSync(
    new URL(
      "../../../engine/harness/forms-dictionary/ampath-dictionary.json",
      import.meta.url,
    ),
    "utf8",
  ),
) as { concepts: Record<string, { exportConceptId?: number | null }> };
const notKnown = Object.entries(concepts).flatMap(([id, c]) =>
  typeof c.exportConceptId === "number" && REGIMENS.notKnown.has(id)
    ? [String(c.exportConceptId)]
    : [],
);

const store = await DuckDBInstance.create("store.duckdb", {
  threads: "2",
  memory_limit: "4GB",
  temp_directory: "store.tmp",
  preserve_insertion_order: "false",
});
const db = await store.connect();
if (!WIDE_COLUMNS.startsWith("encounter_id, person_id"))
  throw new Error("E3's wide table is not the one wide-table.sql expects");
for (const what of process.argv.slice(2)) {
  if (["copy", "narrow", "flat", "give", "give-narrow"].includes(what))
    await timed(what, () => done(db, what));
  else if (["narrow-stretch", "flat-stretch"].includes(what))
    await timed(what, () => stretched(db, what));
  else if (what === "walk") await timed("walk, in all", () => walked(db));
  else if (what === "wide") {
    writeFileSync("not-known.tsv", notKnown.map((n) => `${n}\n`).join(""));
    await timed("wide, by the store's own words", () => done(db, what));
  } else if (what === "sizes") {
    await db.run("checkpoint");
    await show(
      db,
      "select table_name, estimated_size as row_count from duckdb_tables() order by 1",
    );
    console.log(
      `E4 (${size}):   the store's file ${(statSync("store.duckdb").size / 1e6).toFixed(0)} MB`,
    );
  } else if (what === "plant") {
    await db.run(words("plant"));
    for (const one of ["equal-narrow", "equal-flat", "equal-wide"]) {
      await db.run(words(one));
      await show(db, "select * from equality");
    }
    await db.run("rollback");
  } else if (/^(equal|sums)-[a-z-]+$/.test(what)) {
    await timed(what, () => db.run(words(what)));
    await show(db, "select * from equality");
  } else throw new Error(`no such stage: ${what}`);
}
db.closeSync();
store.closeSync();
