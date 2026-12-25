// reports/4.sh --months: the calculators of lines 3.1 and 3.2 beside AMPATH's programs (the newer
// summary, the antenatal kind as 10) for all of both lines' made-up patients, in every month of
// 2026. The pages give no answer for these: it compares two readings of the code with each other.
// Reads the backend and the snapshots of `reports/2b.sh`; changes nothing.
// Exit: 0 no answer, start date or missing row differs; 1 otherwise.
import { existsSync, readFileSync } from "node:fs";
import { currentlyOnArt } from "../step-3/currently-on-art.ts";
import { KINDS, REGIMENS, json } from "../step-3/handed.ts";
import { yn } from "../step-3/print.ts";
import { readPatient } from "../step-3/reader.ts";
import { monthsVisit } from "../step-3/shared-rules.ts";
import { FOLDER } from "./replica.ts";
import { startingArt } from "./starting-art.ts";

const file = new URL("newer-10.json", FOLDER);
if (!existsSync(file)) {
  console.log("step 4: no snapshot of the replica: run reports/2b.sh first");
  process.exit(1);
}
const { monthlyRows } = JSON.parse(readFileSync(file, "utf8")) as {
  monthlyRows: { rows: Record<string, string>[] };
};
const lists = [
  ["3.2", "reports/step-1a/records.json"],
  ["3.1", "reports/step-4/records.json"],
] as const;
const people = lists.flatMap(([line, name]) =>
  json<{ patients: { patient: string; uuid: string }[] }>(name).patients.map(
    (p) => ({ who: `${p.patient} of line ${line}`, uuid: p.uuid }),
  ),
);
const wrong: string[] = [];
const tally = { months: 0, onArt: 0, starting: 0, noRow: 0 };
for (const { who, uuid } of people) {
  const facts = await readPatient(uuid);
  for (let number = 1; number <= 12; number += 1) {
    const month = { year: 2026, month: number };
    const name = `2026-${String(number).padStart(2, "0")}`;
    const row = monthlyRows.rows.find(
      (r) => r["o4_person"] === uuid && r["endDate"]?.startsWith(name),
    );
    const art = currentlyOnArt(facts, month, KINDS, REGIMENS);
    const start = startingArt(facts, month, KINDS, REGIMENS);
    const differ = (
      what: string,
      calculator: string,
      replica: string,
    ): void => {
      if (calculator !== replica)
        wrong.push(
          `patient ${who}, ${name}: ${what}: the calculator ${calculator}, the replica ${replica}`,
        );
    };
    tally.months += 1;
    const seen = monthsVisit(facts, month, KINDS) !== null;
    differ("has a month's visit", yn(seen), yn(row !== undefined));
    if (!row) {
      tally.noRow += 1;
      continue;
    }
    tally.onArt += art.counted ? 1 : 0;
    tally.starting += start.counted ? 1 : 0;
    differ("on ART", yn(art.counted), yn(row["on_art_this_month"] === "1"));
    differ(
      "starting",
      yn(start.counted),
      yn(row["started_art_this_month"] === "1"),
    );
    const d = start.startDate;
    const held = row["arv_first_regimen_start_date"] ?? "NULL";
    differ(
      "start date",
      d
        ? `${String(d.year)}-${String(d.month).padStart(2, "0")}-${String(d.day).padStart(2, "0")}`
        : "none",
      held === "NULL" ? "none" : held.slice(0, 10),
    );
  }
}
for (const w of wrong) console.log(`step 4: DIFFER: ${w}`);
console.log(
  `step 4: ${String(people.length)} patients by twelve months of 2026 are ${String(tally.months)}, ${String(tally.noRow)} of them before a first visit; ` +
    `on ART in ${String(tally.onArt)}, starting in ${String(tally.starting)}; differing: ${String(wrong.length)}`,
);
process.exitCode = wrong.length === 0 ? 0 : 1;
