// Sitting E3: how the walk is given a patient from the database, and how its rows are written.
// No new dependency: the database's own client, inside the server's container, kept open as one
// session (a line of text in, lines of text out). The repository has no database library, and one
// client kept open is enough to tell what a statement costs from what starting a client costs.
// Every statement here is fixed text with whole numbers put in; nothing is put together from data.
import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { readFileSync } from "node:fs";
import { REGIMENS } from "../../step-3/handed.ts";
import type {
  Answer,
  CalendarDate,
  Moment,
  PatientFacts,
  VisitRecord,
} from "../../step-3/facts.ts";
import type { Kinds } from "../../step-3/shared-rules.ts";
import { WALK_READS, type VisitState } from "./walk.ts";

export { REGIMENS };

/**
 * Which server: the timing server of sitting E1 (`held`), or, with O4_E3_SERVER=replica, the
 * replica's own MySQL, which holds the definition pages' patients. Made-up data only on both.
 */
export const SERVER =
  process.env["O4_E3_SERVER"] === "replica"
    ? { container: "o4-reports-replica-db-1", password: "openmrs" }
    : { container: "o4-measure-held-1", password: "made-up" };

/** One client kept open. */
export class Session {
  private readonly child: ChildProcessWithoutNullStreams;
  private held = "";
  private waiting: ((lines: string[]) => void) | null = null;
  private count = 0;
  private failed = "";
  constructor(container = SERVER.container, password = SERVER.password) {
    this.child = spawn(
      "docker",
      [
        "exec",
        "-i",
        "-e",
        `MYSQL_PWD=${password}`,
        container,
        "mysql",
        "-uroot",
        "--batch",
        "--skip-column-names",
        "--unbuffered",
        "--default-character-set=utf8",
      ],
      { stdio: ["pipe", "pipe", "pipe"] },
    );
    this.child.stdout.setEncoding("utf8");
    this.child.stderr.setEncoding("utf8");
    this.child.stderr.on("data", (text: string) => {
      this.failed += text;
    });
    this.child.stdout.on("data", (text: string) => {
      this.held += text;
      const mark = `<<done ${String(this.count)}>>\n`;
      if (this.waiting && this.held.endsWith(mark)) {
        const lines = this.held.slice(0, -mark.length).split("\n");
        lines.pop();
        this.held = "";
        const answer = this.waiting;
        this.waiting = null;
        answer(lines);
      }
    });
    this.child.on("close", () => {
      if (this.waiting)
        throw new Error(`the database's client stopped: ${this.failed}`);
    });
  }
  /** One or more statements; the lines they gave, each a row with tabs between its cells. */
  ask(statements: string): Promise<string[]> {
    this.count += 1;
    return new Promise((resolve) => {
      this.waiting = resolve;
      this.child.stdin.write(
        `${statements};\nselect '<<done ${String(this.count)}>>';\n`,
      );
    });
  }
  close(): void {
    this.child.stdin.end();
  }
}

// ---- The record's numbers beside the long identifiers the rules are written in.

/** AMPATH's number for a concept to its long identifier, from the engine's public dictionary. */
const { concepts } = JSON.parse(
  readFileSync(
    new URL(
      "../../../engine/harness/forms-dictionary/ampath-dictionary.json",
      import.meta.url,
    ),
    "utf8",
  ),
) as { concepts: Record<string, { exportConceptId?: number | null }> };
const identifierOf = new Map<number, string>();
for (const [id, c] of Object.entries(concepts))
  if (typeof c.exportConceptId === "number")
    identifierOf.set(c.exportConceptId, id);
/** A coded answer by its long identifier; one with no public number keeps a name of its own. */
const coded = (number: number): string =>
  identifierOf.get(number) ?? `no public number (${String(number)})`;
const questionOf = new Map(WALK_READS.map((q) => [q.number, q.concept]));
export const NUMBERS_READ = WALK_READS.map((q) => String(q.number)).join(",");

/**
 * The kinds of visit as the copy of the record numbers them (the layer of steps 1b and 2 gives
 * the made-up records AMPATH's numbers 2, 4 and, for the antenatal visit, 265). Clinical kinds are
 * the newer program's list in docs/reports/moh-731/kinds-of-visit.json; every kind is read, as the
 * calculators are handed it.
 */
const kindsFile = JSON.parse(
  readFileSync(
    new URL(
      "../../../docs/reports/moh-731/kinds-of-visit.json",
      import.meta.url,
    ),
    "utf8",
  ),
) as { newer: { clinical: { kinds: number[] } } };
export const KINDS_BY_NUMBER: Kinds = {
  clinical: new Set(kindsFile.newer.clinical.kinds.map(String)),
  read: null,
};

const day = (text: string): CalendarDate => ({
  year: Number(text.slice(0, 4)),
  month: Number(text.slice(5, 7)),
  day: Number(text.slice(8, 10)),
});
const moment = (text: string): Moment => ({
  date: day(text),
  minutes: Number(text.slice(11, 13)) * 60 + Number(text.slice(14, 16)),
});
const orNull = (cell: string | undefined): string | null =>
  cell === undefined || cell === "NULL" ? null : cell;

/** Where the walk's facts are read: the narrow table, or the copy of the record itself. */
export type From = "narrow" | "record";
const whose = (people: string): string =>
  people === "" ? "" : `person_id in (${people}) and`;

/** The statements that give visit records, answers and persons, each in the walk's order. */
export function statements(
  from: From,
  people: readonly number[],
): { visits: string; answers: string; persons: string } {
  const list = people.map((n) => String(Math.trunc(n))).join(",");
  const persons = `select person_id, gender, birthdate, dead, death_date, voided from amrs.person ${list === "" ? "" : `where person_id in (${list})`} order by person_id`;
  if (from === "narrow")
    return {
      visits: `select person_id, encounter_id, encounter_datetime, encounter_type, location_id from o4.visit_record where ${whose(list)} 1 order by person_id, encounter_datetime, encounter_id`,
      answers: `select person_id, encounter_id, obs_id, concept_id, value_coded, value_datetime from o4.answer where ${whose(list)} concept_id in (${NUMBERS_READ}) order by person_id, encounter_datetime, encounter_id, obs_id`,
      persons,
    };
  return {
    visits: `select e.patient_id, e.encounter_id, e.encounter_datetime, e.encounter_type, e.location_id from amrs.encounter e where ${whose(list).replace("person_id", "e.patient_id")} e.voided = 0 and exists (select 1 from amrs.obs o where o.encounter_id = e.encounter_id and o.voided = 0) order by e.patient_id, e.encounter_datetime, e.encounter_id`,
    answers: `select o.person_id, o.encounter_id, o.obs_id, o.concept_id, o.value_coded, o.value_datetime from amrs.obs o join amrs.encounter e on e.encounter_id = o.encounter_id where ${whose(list).replace("person_id", "o.person_id")} o.voided = 0 and e.voided = 0 and o.concept_id in (${NUMBERS_READ}) order by o.person_id, e.encounter_datetime, o.encounter_id, o.obs_id`,
    persons,
  };
}

/** Rows of text, as the statements above give them, made into patients for the walk. */
export function patientsOf(lines: {
  visits: readonly string[];
  answers: readonly string[];
  persons: readonly string[];
}): Map<number, PatientFacts> {
  const answersOf = new Map<string, Answer[]>();
  for (const line of lines.answers) {
    const [, record, obs, concept, valueCoded, valueDate] = line.split("\t");
    const question = questionOf.get(Number(concept));
    if (question === undefined || record === undefined || obs === undefined)
      continue;
    const number = orNull(valueCoded);
    const date = orNull(valueDate);
    const value =
      number !== null
        ? coded(Number(number))
        : date !== null
          ? date.slice(0, 10)
          : null;
    let list = answersOf.get(record);
    if (!list) answersOf.set(record, (list = []));
    list.push({ concept: question, value, obs });
  }
  const recordsOf = new Map<number, VisitRecord[]>();
  for (const line of lines.visits) {
    const [person, record, at, kind, place] = line.split("\t");
    if (person === undefined || record === undefined || at === undefined)
      continue;
    let list = recordsOf.get(Number(person));
    if (!list) recordsOf.set(Number(person), (list = []));
    list.push({
      record: record.padStart(12, "0"), // so that the order of identifiers is the order of numbers
      visit: null,
      kind: orNull(kind),
      at: moment(at),
      place: orNull(place),
      answers: answersOf.get(record) ?? [],
    });
  }
  const patients = new Map<number, PatientFacts>();
  for (const line of lines.persons) {
    const [person, sex, born, dead, died, voided] = line.split("\t");
    const id = Number(person);
    const diedOn = orNull(died);
    const bornOn = orNull(born);
    patients.set(id, {
      patient: String(id),
      person: {
        sex: orNull(sex),
        born: bornOn === null ? null : day(bornOn),
        died: diedOn === null ? null : day(diedOn),
        dead: dead === "1",
        voided: voided === "1",
      },
      records: recordsOf.get(id) ?? [],
    });
  }
  return patients;
}

// ---- The wide table.

export const WIDE_TABLE = `create table if not exists o4.visit_state (
  encounter_id int not null primary key,   -- the visit record
  person_id int not null,
  encounter_datetime datetime not null,
  encounter_type int,
  location_id int,
  is_clinical tinyint not null,            -- can be "the month's visit"
  not_read tinyint not null,               -- left out whole; its state is the one before
  return_date date,                        -- the return date in force (kept from the last clinical visit that gave one)
  return_date_obs int,                     -- the answer it came from
  death_date date,                         -- the person's record first, then the visits'
  regimen_on_record tinyint not null,
  art_start_date date,                     -- 1900-01-01: on treatment, start not known
  art_start_rule varchar(8),               -- which of the page's six rules set it
  art_start_location_id int,
  key person_date (person_id, encounter_datetime)
) engine=InnoDB default charset=utf8`;
export const WIDE_COLUMNS =
  "encounter_id, person_id, encounter_datetime, encounter_type, location_id, is_clinical, not_read, return_date, return_date_obs, death_date, regimen_on_record, art_start_date, art_start_rule, art_start_location_id";

const two = (n: number): string => String(n).padStart(2, "0");
const sayDate = (d: CalendarDate | null): string =>
  d === null
    ? "NULL"
    : `'${String(d.year).padStart(4, "0")}-${two(d.month)}-${two(d.day)}'`;
const whole = (text: string | null): string =>
  text !== null && /^\d+$/.test(text) ? String(Number(text)) : "NULL";

/** A row as the cells of the wide table, in WIDE_COLUMNS' order, each as the database writes it. */
export function cells(person: number, row: VisitState): string[] {
  const at = `${sayDate(row.at.date).slice(1, 11)} ${two(Math.floor(row.at.minutes / 60))}:${two(row.at.minutes % 60)}:00`;
  return [
    whole(row.record),
    String(person),
    `'${at}'`,
    whole(row.kind),
    whole(row.place),
    row.clinical ? "1" : "0",
    row.notRead ? "1" : "0",
    sayDate(row.returnDate),
    whole(row.returnDateObs),
    sayDate(row.death),
    row.regimenOnRecord ? "1" : "0",
    sayDate(row.startDate),
    row.startBy === null ? "NULL" : `'${String(row.startBy)}'`,
    whole(row.startPlace),
  ];
}
