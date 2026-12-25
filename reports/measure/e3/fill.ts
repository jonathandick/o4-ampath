// Sitting E3: the walk fills the wide table (o4.visit_state), is run for one patient on demand
// with no table, and does one patient again after a change, writing only the rows that came out
// different. MADE-UP DATA ONLY.
//
//   node reports/measure/e3/fill.ts full           the wide table from nothing, each part timed
//   node reports/measure/e3/fill.ts demand [100]   one patient at a time, straight from the
//                                                  database, from the narrow table and from the
//                                                  copy of the record itself; nothing is written
//   node reports/measure/e3/fill.ts replay         every visit of every patient: the walk's row
//                                                  beside what the calculators' own rules
//                                                  (unchanged) give when asked about that visit
import { execFileSync } from "node:child_process";
import { appendFileSync, mkdirSync } from "node:fs";
import { regimenOnRecord } from "../../step-3/currently-on-art.ts";
import type { CalendarDate, PatientFacts } from "../../step-3/facts.ts";
import {
  asAt,
  deathDate,
  monthsVisit,
  returnDateAt,
} from "../../step-3/shared-rules.ts";
import { startDateAt } from "../../step-4/start-date.ts";
import {
  KINDS_BY_NUMBER,
  REGIMENS,
  SERVER,
  Session,
  WIDE_COLUMNS,
  WIDE_TABLE,
  cells,
  patientsOf,
  statements,
  type From,
} from "./database.ts";
import { walk, type VisitState } from "./walk.ts";

const OUT = new URL("../.out/", import.meta.url);
mkdirSync(OUT, { recursive: true });
export const note = (label: string, seconds: number): void => {
  appendFileSync(
    new URL("e3-times.tsv", OUT),
    `${label}\t${seconds.toFixed(3)}\t${new Date().toISOString()}\n`,
  );
  console.log(`E3: ${label}  ${seconds.toFixed(3)} s`);
};
const now = (): number => Number(process.hrtime.bigint()) / 1e9;

const CLIENT = [
  "exec",
  "-i",
  "-e",
  `MYSQL_PWD=${SERVER.password}`,
  SERVER.container,
  "mysql",
  "-uroot",
  "--batch",
  "--skip-column-names",
  "--quick",
  "--default-character-set=utf8",
];
/** One statement by a client of its own: for the large reads and writes. */
export function bulk(statement: string, input?: string): string[] {
  const text = execFileSync(
    "docker",
    input === undefined ? [...CLIENT, "-e", statement] : CLIENT,
    {
      encoding: "utf8",
      maxBuffer: 2 ** 31 - 1,
      ...(input === undefined ? {} : { input }),
    },
  );
  const lines = text.split("\n");
  lines.pop();
  return lines;
}

export function readAll(from: From): Map<number, PatientFacts> {
  const s = statements(from, []);
  return patientsOf({
    visits: bulk(s.visits),
    answers: bulk(s.answers),
    persons: bulk(s.persons),
  });
}

/** One patient, through a session kept open: three statements, one journey. */
export async function readOne(
  session: Session,
  from: From,
  person: number,
): Promise<PatientFacts> {
  const s = statements(from, [person]);
  const lines = await session.ask(
    `${s.visits}; select '<<next>>'; ${s.answers}; select '<<next>>'; ${s.persons}`,
  );
  const first = lines.indexOf("<<next>>");
  const second = lines.indexOf("<<next>>", first + 1);
  const facts = patientsOf({
    visits: lines.slice(0, first),
    answers: lines.slice(first + 1, second),
    persons: lines.slice(second + 1),
  }).get(person);
  if (!facts) throw new Error(`no person ${String(person)}`);
  return facts;
}

const walked = (facts: PatientFacts): VisitState[] =>
  walk(facts, KINDS_BY_NUMBER, REGIMENS);

async function full(): Promise<void> {
  const began = now();
  let at = began;
  const lap = (label: string): void => {
    const t = now();
    note(`wide table: ${label}`, t - at);
    at = t;
  };
  const s = statements("narrow", []);
  const visits = bulk(s.visits);
  lap("reading the visit records");
  const answers = bulk(s.answers);
  lap("reading the answers the walk reads");
  const persons = bulk(s.persons);
  const patients = patientsOf({ visits, answers, persons });
  lap("reading the persons, and making patients of the lines");
  const out: string[] = [];
  let rows = 0;
  let held: string[] = [];
  const flush = (): void => {
    if (held.length)
      out.push(
        `insert into o4.visit_state (${WIDE_COLUMNS}) values ${held.join(",")};`,
      );
    held = [];
  };
  const perPatient: number[] = [];
  for (const [person, facts] of patients) {
    const t = process.hrtime.bigint();
    const state = walked(facts);
    perPatient.push(Number(process.hrtime.bigint() - t) / 1e6);
    for (const row of state) {
      held.push(`(${cells(person, row).join(",")})`);
      rows += 1;
      if (held.length >= 2000) flush();
    }
  }
  flush();
  lap("the walk itself, and the rows as text");
  bulk(
    "",
    `drop table if exists o4.visit_state; ${WIDE_TABLE}; set unique_checks=0; begin; ${out.join("\n")} commit;`,
  );
  lap("writing the rows");
  note("wide table: in all", now() - began);
  perPatient.sort((a, b) => a - b);
  console.log(
    `E3: ${String(patients.size)} patients, ${String(rows)} rows; the walk alone for one patient: median ${perPatient[Math.floor(perPatient.length / 2)]?.toFixed(3) ?? "?"} ms, worst ${perPatient.at(-1)?.toFixed(3) ?? "?"} ms`,
  );
}

async function demand(count: number): Promise<void> {
  const session = new Session();
  await session.ask("select 1");
  const [most] = await session.ask("select max(person_id) from amrs.person");
  const stride = Math.floor(Number(most) / count);
  for (const from of ["narrow", "record"] as const) {
    const took: number[] = [];
    let rows = 0;
    for (let n = 1; n <= count; n += 1) {
      const t = now();
      const state = walked(await readOne(session, from, n * stride - 3));
      took.push((now() - t) * 1000);
      rows += state.length;
    }
    took.sort((a, b) => a - b);
    const median = took[Math.floor(took.length / 2)] ?? 0;
    const worst = took.at(-1) ?? 0;
    note(
      `on demand, one patient, from the ${from === "narrow" ? "narrow table" : "copy of the record itself"}: median of ${String(count)}`,
      median / 1000,
    );
    note(
      `on demand, from the ${from}: worst of ${String(count)}`,
      worst / 1000,
    );
    console.log(
      `E3: ${String(rows)} visits in all; median ${median.toFixed(1)} ms, worst ${worst.toFixed(1)} ms`,
    );
  }
  session.close();
}

const sayDay = (d: CalendarDate | null): string =>
  d ? `${String(d.year)}-${String(d.month)}-${String(d.day)}` : "none";

/** The walk's rows beside the calculators' own rules asked about each visit in turn. */
export function replayOne(facts: PatientFacts): {
  visits: number;
  differ: string[];
} {
  const rows = new Map(walked(facts).map((r) => [r.record, r]));
  const whole = monthsVisit(facts, { year: 9999, month: 12 }, KINDS_BY_NUMBER);
  const differ: string[] = [];
  if (!whole) return { visits: 0, differ };
  for (const record of whole.upTo) {
    const at = asAt(whole, record);
    const row = rows.get(record.record);
    const start = startDateAt(at, REGIMENS);
    const theirs = [
      sayDay(returnDateAt(at).date),
      sayDay(deathDate(facts, at)?.date ?? null),
      String(regimenOnRecord(at, REGIMENS).has),
      sayDay(start.date),
      String(start.by),
      String(start.place),
    ];
    const mine = row
      ? [
          sayDay(row.returnDate),
          sayDay(row.death),
          String(row.regimenOnRecord),
          sayDay(row.startDate),
          String(row.startBy),
          String(row.startPlace),
        ]
      : ["no row"];
    if (mine.join("|") !== theirs.join("|") || row?.notRead === true)
      differ.push(
        `patient ${facts.patient}, record ${record.record}: the walk ${mine.join("|")}; the rules ${theirs.join("|")}`,
      );
  }
  return { visits: whole.upTo.length, differ };
}

function replay(): void {
  const t = now();
  const patients = readAll("narrow");
  let visits = 0;
  const differ: string[] = [];
  for (const facts of patients.values()) {
    const one = replayOne(facts);
    visits += one.visits;
    differ.push(...one.differ);
  }
  for (const line of differ.slice(0, 20)) console.log(`E3: DIFFER: ${line}`);
  console.log(
    `E3: replay: ${String(patients.size)} patients, ${String(visits)} visits read; the walk's row differs from the calculators' rules asked visit by visit in ${String(differ.length)} (${(now() - t).toFixed(1)} s)`,
  );
  process.exitCode = differ.length === 0 ? 0 : 1;
}

if (import.meta.url === `file://${process.argv[1] ?? ""}`) {
  const [what, count] = process.argv.slice(2);
  if (what === "full") await full();
  else if (what === "demand") await demand(Number(count ?? 100));
  else if (what === "replay") replay();
  else {
    console.error(
      "Usage: node reports/measure/e3/fill.ts full | demand [n] | replay",
    );
    process.exit(64);
  }
}
