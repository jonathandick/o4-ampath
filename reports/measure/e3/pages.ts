// Sitting E3: the walk beside the calculators of lines 3.2 and 3.1 for the definition pages'
// twenty-four made-up patients, in every month of 2026. The calculators read each patient through
// the backend's ordinary interface, as they always have; the walk is run for one patient at a time
// with no table, twice: from the same facts the calculators were given, and straight from the
// replica's copy of the record. Reads only. MADE-UP PATIENTS ONLY.
//
//   O4_E3_SERVER=replica node reports/measure/e3/pages.ts     after reports/4.sh --records and reports/2b.sh
//
// Exit: 0 nothing differs; 1 otherwise.
import { currentlyOnArt } from "../../step-3/currently-on-art.ts";
import type { PatientFacts } from "../../step-3/facts.ts";
import { KINDS, REGIMENS, json } from "../../step-3/handed.ts";
import { readPatient } from "../../step-3/reader.ts";
import { monthsVisit } from "../../step-3/shared-rules.ts";
import { startingArt } from "../../step-4/starting-art.ts";
import { KINDS_BY_NUMBER, Session } from "./database.ts";
import { readOne } from "./fill.ts";
import { activeAt, monthsRow, walk, type VisitState } from "./walk.ts";

const people = (
  [
    ["3.2", "reports/step-1a/records.json"],
    ["3.1", "reports/step-4/records.json"],
  ] as const
).flatMap(([line, name]) =>
  json<{ patients: { patient: string; uuid: string }[] }>(name).patients.map(
    (p) => ({ who: `${p.patient} of line ${line}`, uuid: p.uuid }),
  ),
);
const session = new Session();
const numberOf = new Map<string, number>();
for (const line of await session.ask(
  `select uuid, person_id from openmrs.person where uuid in (${people
    .map((p) => p.uuid)
    .filter((u) => /^[0-9a-f-]{36}$/.test(u))
    .map((u) => `'${u}'`)
    .join(",")})`,
)) {
  const [uuid, id] = line.split("\t");
  if (uuid !== undefined) numberOf.set(uuid, Number(id));
}

const day = (d: { year: number; month: number; day: number } | null): string =>
  d ? `${String(d.year)}-${String(d.month)}-${String(d.day)}` : "none";
const wrong: string[] = [];
const tally = { months: 0, noVisit: 0, onArt: 0, withStart: 0, visits: 0 };
for (const { who, uuid } of people) {
  const facts: PatientFacts = await readPatient(uuid);
  const id = numberOf.get(uuid);
  if (id === undefined) {
    wrong.push(`patient ${who} is not on the replica`);
    continue;
  }
  const ways: [string, VisitState[]][] = [
    ["given the calculators' own facts", walk(facts, KINDS, REGIMENS)],
    [
      "straight from the copy of the record",
      walk(await readOne(session, "record", id), KINDS_BY_NUMBER, REGIMENS),
    ],
  ];
  tally.visits += ways[0]?.[1].length ?? 0;
  for (let number = 1; number <= 12; number += 1) {
    const month = { year: 2026, month: number };
    const name = `2026-${String(number).padStart(2, "0")}`;
    const seen = monthsVisit(facts, month, KINDS) !== null;
    const art = currentlyOnArt(facts, month, KINDS, REGIMENS);
    const start = startingArt(facts, month, KINDS, REGIMENS);
    tally.months += 1;
    tally.noVisit += seen ? 0 : 1;
    tally.onArt += art.counted ? 1 : 0;
    tally.withStart += start.startDate ? 1 : 0;
    for (const [way, rows] of ways) {
      const row = monthsRow(rows, month);
      const differ = (what: string, calculator: string, mine: string): void => {
        if (calculator !== mine)
          wrong.push(
            `patient ${who}, ${name}, ${what}: the calculator ${calculator}; the walk (${way}) ${mine}`,
          );
      };
      differ("has a month's visit", String(seen), String(row !== null));
      differ(
        "line 3.2: active with a regimen on record",
        String(art.counted),
        String(
          !facts.person.voided &&
            row !== null &&
            activeAt(row, month) &&
            row.regimenOnRecord,
        ),
      );
      differ(
        "line 3.1: the start date",
        day(start.startDate),
        day(facts.person.voided ? null : (row?.startDate ?? null)),
      );
    }
  }
}
session.close();
for (const w of wrong) console.log(`E3: DIFFER: ${w}`);
console.log(
  `E3: ${String(people.length)} patients with ${String(tally.visits)} visit records, by twelve months of 2026: ${String(tally.months)} patient-months, ` +
    `${String(tally.noVisit)} before a first visit, counted on ART in ${String(tally.onArt)}, a start date in ${String(tally.withStart)}; ` +
    `the walk, run both ways, differs from the calculators in ${String(wrong.length)}`,
);
process.exitCode = wrong.length === 0 ? 0 : 1;
