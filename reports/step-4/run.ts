// Step 4's one command (reports/4.sh): for one month, line 3.1 for each of the made-up patients
// that `reports/4.sh --records` put on the Docker test backend. Prints the patients who met the
// line and those who did not, each with the reason, the facts read and an address for the chart;
// then the table of all the page's patients: the page's answer, the replica's under AMPATH's two
// summaries where asked for, the calculator's, and whether they agree. A patient with no record or
// no row is said to have none, never "No".
//
//   node reports/step-4/run.ts [--replica] [--month 2026-03] [--json <file>]
import { writeFileSync } from "node:fs";
import type { Month } from "../step-3/facts.ts";
import { KINDS, REGIMENS, json } from "../step-3/handed.ts";
import { SITE, say, show, yn, type Answered } from "../step-3/print.ts";
import { BACKEND_ADDRESS, readPatient } from "../step-3/reader.ts";
import { lastDay } from "../step-3/shared-rules.ts";
import { readReplica, type ReplicaRow, type Summary } from "./replica.ts";
import {
  LINE,
  MARK,
  NOT_JUDGED,
  PAGE,
  RULE_VERSION,
  startingArt,
  type StartingAnswer,
} from "./starting-art.ts";

const args = process.argv.slice(2);
const option = (name: string): string | undefined => {
  const at = args.indexOf(name);
  return at < 0 ? undefined : args[at + 1];
};
const monthSaid = option("--month") ?? "2026-03";
const parts = /^(\d{4})-(\d{2})$/.exec(monthSaid);
if (!parts) throw new Error("--month wants YYYY-MM");
const month: Month = { year: Number(parts[1]), month: Number(parts[2]) };
const iso = (d: { year: number; month: number; day: number } | null): string =>
  d
    ? `${String(d.year)}-${String(d.month).padStart(2, "0")}-${String(d.day).padStart(2, "0")}`
    : "none";

const stated = json<{
  patients: {
    patient: string;
    counted: boolean;
    why: string;
    cells: string | null;
    counted_by_older_program: boolean | null;
  }[];
}>("docs/reports/moh-731/starting-art.patients.json").patients;
const list = json<{
  month: string;
  standsFor: string;
  patients: { patient: string; uuid: string; identifier: string }[];
}>("reports/step-4/records.json");

const replica = args.includes("--replica")
  ? readReplica(
      list.patients.map((p) => p.uuid),
      iso(lastDay(month)),
    )
  : undefined;
if (replica === null) {
  say(
    "step 4: no snapshot of what AMPATH's programs made: run reports/2b.sh whole first",
  );
  process.exit(1);
}

say(`> ${MARK}`);
say(
  `> The page: ${PAGE}. The rule: ${LINE}, version ${RULE_VERSION}, written from the page.`,
);
say(
  `> Made-up patients only, read from the test backend at ${BACKEND_ADDRESS}. Their letters are line 3.1's: not the people of line 3.2.`,
);
say("");
say(
  `MOH 731 line 3.1, Starting ART, for the month ${monthSaid}` +
    (monthSaid === list.month
      ? ` (the page's ${list.standsFor}, every date moved four years).`
      : "."),
);
say("Not judged by this rule:");
for (const n of NOT_JUDGED) say(`  - ${n}`);
say("");

const answers: Answered<StartingAnswer>[] = [];
for (const p of list.patients)
  answers.push({
    letter: p.patient,
    identifier: p.identifier,
    answer: startingArt(await readPatient(p.uuid), month, KINDS, REGIMENS),
  });
show("Met line 3.1 (counted)", answers, true);
show("Did not meet line 3.1 (not counted)", answers, false);
say(
  `The chart addresses are the distribution's site as ./start serves it (${SITE}); they were not opened in this run, and the page name "Visits" is a guess.`,
);
say("");

// ---- The table: every patient the page has.

/** The replica's answer. No row is an answer only where the patient's first row is of a later month. */
const replicaSays = (row: ReplicaRow | undefined): boolean | null =>
  row?.month
    ? row.month.started
    : row?.firstMonth && row.firstMonth > monthSaid
      ? false
      : null;
const replicaWords = (row: ReplicaRow | undefined): string =>
  row?.month
    ? yn(row.month.started)
    : row?.firstMonth
      ? `no row (first: ${row.firstMonth})`
      : "no row";

const columns: readonly Summary[] = replica ? ["newer", "older"] : [];
const rows: string[][] = [];
const dates: string[][] = [];
const tally = { all: 0, page: 0, newer: 0, older: 0, cells: 0 };
for (const page of stated) {
  const found = answers.find((a) => a.letter === page.patient)?.answer;
  const says = found?.counted ?? null;
  const row = (s: Summary): ReplicaRow | undefined =>
    found ? replica?.[s].get(found.patient) : undefined;
  const older = page.counted_by_older_program ?? page.counted;
  const differ = [
    ...(says === page.counted ? [] : ["the calculator"]),
    ...(replica && replicaSays(row("newer")) !== page.counted
      ? ["the newer summary"]
      : []),
    ...(replica && replicaSays(row("older")) !== older
      ? ["the older summary, against what the page says of it"]
      : []),
  ];
  const cell = found?.cell ? `${found.cell.sex}, ${found.cell.ageBand}` : null;
  if (says === page.counted) tally.page += 1;
  if (replica && replicaSays(row("newer")) === page.counted) tally.newer += 1;
  if (replica && replicaSays(row("older")) === older) tally.older += 1;
  if (
    says === page.counted &&
    (!replica || replicaSays(row("newer")) === page.counted)
  )
    tally.all += 1;
  if (cell === page.cells) tally.cells += 1;
  rows.push([
    page.patient,
    `${yn(page.counted)}${page.cells ? ` (${page.cells})` : ""}${older === page.counted ? "" : `; older program ${yn(older)}`}`,
    ...columns.map((s) => replicaWords(row(s))),
    says === null ? "no record" : `${yn(says)}${cell ? ` (${cell})` : ""}`,
    differ.length === 0 ? "agree" : `**DIFFER**: ${differ.join("; ")}`,
  ]);
  dates.push([
    page.patient,
    ...columns.map((s) => {
      const at = row(s)?.month;
      return at ? `${at.start ?? "none"}; ${at.status}` : "no row";
    }),
    found ? iso(found.startDate) : "no record",
  ]);
}
const print = (heads: string[], body: string[][]): void => {
  say(`| ${heads.join(" | ")} |`);
  say(`| ${heads.map(() => "---").join(" | ")} |`);
  for (const line of body) say(`| ${line.join(" | ")} |`);
  say("");
};
const replicaHeads = columns.map((s) => `Replica: ${s} summary`);
print(
  ["Patient", "The page", ...replicaHeads, "The calculator", "Agree"],
  rows,
);
say(
  `The start date each holds at the month's visit${replica ? ", and the replica's status" : ""} (1900-01-01: on treatment, start not known):`,
);
say("");
print(["Patient", ...replicaHeads, "The calculator"], dates);

const total = String(stated.length);
say(
  `step 4: the calculator agrees with the page on ${String(tally.page)} of ${total}; the cell is the page's for ${String(tally.cells)} of ${total}.`,
);
if (replica) {
  say(
    `step 4: AMPATH's programs, newer summary, agree with the page on ${String(tally.newer)} of ${total}; older summary, with what the page says of the older program, on ${String(tally.older)} of ${total}.`,
  );
  say(
    `step 4: page, replica (newer summary) and calculator all agree on ${String(tally.all)} of ${total}.`,
  );
  say(
    "step 4: the replica is AMPATH's programs at a fixed commit; not shown equal to what AMPATH runs.",
  );
}
const out = option("--json");
if (out) writeFileSync(out, `${JSON.stringify(answers, null, 2)}\n`);
process.exitCode =
  tally.page === stated.length &&
  tally.cells === stated.length &&
  (!replica || (tally.newer === stated.length && tally.older === stated.length))
    ? 0
    : 1;
