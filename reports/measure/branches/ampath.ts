// The made-up patients of patients.ts as rows of the record's tables, for AMPATH's own programs run
// UNCHANGED over them on a throwaway MySQL 5.7.44 (reports/measure/branches.sh ampath), and what the
// newer summary and the monthly dataset then say beside the page and the walk. MADE-UP DATA ONLY.
// Every row is written here directly, by number: no form was filled in and no backend is asked.
// Every date is moved back four years, as in the steps before (docs/reports/moh-731/index.md).
//
//   node reports/measure/branches/ampath.ts tables        SQL: the tables, and all but the late visits
//   node reports/measure/branches/ampath.ts late          SQL: the late visits, saved now
//   node reports/measure/branches/ampath.ts read [before] what was made, beside the page
import {
  Session,
  KINDS_BY_NUMBER,
  patientsOf,
  statements,
} from "../e3/database.ts";
import { activeAt, monthsRow, walk } from "../e3/walk.ts";
import { REGIMENS } from "../../step-3/handed.ts";
import { QUESTIONS, say, type Answers } from "./ask.ts";
import { PATIENTS, type MadeUp } from "./patients.ts";

export const CONTAINER = "o4-branches-db-1";
const YEARS_BACK = 4;
const back = (text: string): string =>
  `${String(Number(text.slice(0, 4)) - YEARS_BACK)}${text.slice(4)}`;
const forth = (text: string): string =>
  text === "none" || text.startsWith("1900")
    ? text
    : `${String(Number(text.slice(0, 4)) + YEARS_BACK)}${text.slice(4)}`;
const personOf = (one: MadeUp): number => 1001 + PATIENTS.indexOf(one);

/** Only the columns AMPATH's programs and the walk's reader name, with the backend's own types. */
const TABLES = `drop database if exists amrs; create database amrs default charset utf8; use amrs;
create table person (person_id int primary key, uuid char(38), gender varchar(50), birthdate date, dead tinyint not null default 0,
  death_date datetime, cause_of_death int, voided tinyint not null default 0, date_voided datetime, date_created datetime, date_changed datetime);
create table person_attribute (person_attribute_id int primary key, person_id int, person_attribute_type_id int, value varchar(50), voided tinyint);
create table person_address (person_address_id int primary key, person_id int, preferred tinyint, voided tinyint, address1 varchar(255), address2 varchar(255),
  address3 varchar(255), address4 varchar(255), address5 varchar(255), address6 varchar(255), city_village varchar(255), county_district varchar(255), state_province varchar(255));
create table visit (visit_id int primary key, patient_id int, visit_type_id int, date_started datetime, date_stopped datetime, location_id int, voided tinyint);
create table location (location_id int primary key, name varchar(255), uuid char(38), state_province varchar(255), county_district varchar(255), latitude varchar(50), longitude varchar(50));
create table encounter (encounter_id int primary key, patient_id int, encounter_type int, encounter_datetime datetime, location_id int, form_id int, visit_id int,
  voided tinyint not null default 0, date_voided datetime, date_created datetime, date_changed datetime, uuid char(38));
create table obs (obs_id int auto_increment primary key, person_id int, concept_id int, encounter_id int, order_id int, obs_datetime datetime, location_id int, obs_group_id int,
  value_coded int, value_drug int, value_datetime datetime, value_numeric double, value_modifier varchar(2), value_text text, voided tinyint not null default 0,
  date_voided datetime, date_created datetime, uuid char(38), key date_created (date_created), key encounter_id (encounter_id), key person_datetime (person_id, obs_datetime));
create table orders (order_id int primary key, patient_id int, encounter_id int, concept_id int, date_activated datetime, voided tinyint, date_voided datetime, date_created datetime);
insert into location (location_id, name, uuid) values (1, 'A made-up place', 'a-made-up-place');
`;
let record = 0;
const numbered = PATIENTS.flatMap((one) =>
  one.records.map((r) => ({ one, r, number: (record += 1) })),
);
const rows = (late: boolean): string[] =>
  numbered
    .filter(({ r }) => (r.late === true) === late)
    .flatMap(({ one, r, number }) => {
      const id = String(late ? 5000 + number : number + 1); // the flat program wants more than 1
      const person = String(personOf(one));
      const at = `'${back(r.at)}:00'`;
      const saved = late ? "now()" : "'2026-06-01 08:00:00'";
      return [
        `insert into visit values (${id}, ${person}, ${String(r.whole ?? 1)}, ${at}, null, 1, 0);`,
        `insert into encounter (encounter_id, patient_id, encounter_type, encounter_datetime, location_id, visit_id, date_created, uuid) values (${id}, ${person}, ${String(r.kind)}, ${at}, 1, ${id}, ${saved}, 'record-${id}');`,
        ...r.said.map(([question, value]) => {
          const [column, cell] =
            typeof value === "string"
              ? ["value_datetime", `'${back(value)}'`]
              : ["value_coded", String(value.number)];
          return `insert into obs (person_id, concept_id, encounter_id, obs_datetime, location_id, ${column}, date_created) values (${person}, ${String(question.number)}, ${id}, ${at}, 1, ${cell}, ${saved});`;
        }),
      ];
    });
const persons = (): string[] =>
  PATIENTS.map(
    (one) =>
      `insert into person (person_id, uuid, gender, birthdate, dead, date_created) values (${String(personOf(one))}, '${one.id}', 'F', '1986-07-04', ${one.deadNoDay ? "1" : "0"}, '2026-06-01 08:00:00');`,
  );

const monthEnd = (month: string): string => {
  const [y, m] = month.split("-").map(Number) as [number, number];
  return new Date(Date.UTC(y - YEARS_BACK, m, 0)).toISOString().slice(0, 10);
};
const none = (cell: string | undefined): string =>
  cell === undefined || cell === "NULL" ? "none" : cell.slice(0, 10);

async function read(before: boolean): Promise<void> {
  const session = new Session(CONTAINER, "openmrs");
  const monthly = await session.ask(
    `select m.person_id, m.endDate, date(e.encounter_datetime), m.on_art_this_month, m.arv_first_regimen_start_date, m.status, m.encounter_id
     from etl.hiv_monthly_report_dataset_v1_2 m join amrs.encounter e using (encounter_id) order by 1, 2, e.encounter_datetime`,
  );
  const people = PATIENTS.map(personOf);
  const words = statements("record", people);
  const facts = patientsOf({
    visits: await session.ask(words.visits),
    answers: await session.ask(words.answers),
    persons: await session.ask(words.persons),
  });
  session.close();
  const tally = { checks: 0, ampath: 0, walk: 0 };
  for (const one of PATIENTS) {
    if (before !== (one.before !== undefined) && before) continue;
    const id = personOf(one);
    const asked: Record<string, MadeUp["expected"][string]> =
      before && one.before ? { "2030-03": one.before } : one.expected;
    for (const [month, page] of Object.entries(asked)) {
      const end = monthEnd(month);
      const held = monthly
        .map((line) => line.split("\t"))
        .filter(([p, day]) => p === String(id) && day === end);
      const row = held.at(-1);
      const theirs: Answers = {
        visit: forth(none(row?.[2])),
        onArt: String(row?.[3] === "1"),
        start: forth(none(row?.[4])),
      };
      const patient = facts.get(id);
      const at = {
        year: Number(end.slice(0, 4)),
        month: Number(end.slice(5, 7)),
      };
      const mine = patient
        ? monthsRow(walk(patient, KINDS_BY_NUMBER, REGIMENS), at)
        : null;
      const ours: Answers = {
        visit: forth(say(mine?.at.date)),
        onArt: String(
          mine !== null && activeAt(mine, at) && mine.regimenOnRecord,
        ),
        start: forth(say(mine?.startDate)),
      };
      const cells = QUESTIONS.map((q) => {
        const said = page[q];
        const wanted =
          said === undefined
            ? "(silent)"
            : said === null
              ? "none"
              : String(said);
        if (said !== undefined) {
          tally.checks += 1;
          tally.ampath += theirs[q] === wanted ? 0 : 1;
          tally.walk += ours[q] === wanted ? 0 : 1;
        }
        const mark =
          said !== undefined && theirs[q] !== wanted
            ? " <-- AMPATH's program differs from the page"
            : "";
        const walks = ours[q] === theirs[q] ? "" : `; the walk ${ours[q]}`;
        return `    ${q}: page ${wanted}; AMPATH's ${theirs[q]}${walks}${mark}`;
      });
      console.log(
        `${one.id}, ${month}${before ? " before the late visit" : ""} (${row?.[5] ?? "no row"}${held.length > 1 ? `; ${String(held.length)} ROWS for the month` : ""})\n${cells.join("\n")}`,
      );
    }
  }
  console.log(
    `branches: ${String(tally.checks)} answers of the pages: AMPATH's newer summary and monthly dataset differ in ${String(tally.ampath)}, the walk, straight from the record, in ${String(tally.walk)}`,
  );
}

const [what, when] = process.argv.slice(2);
if (what === "tables")
  console.log([TABLES, ...persons(), ...rows(false)].join("\n"));
else if (what === "late") console.log(["use amrs;", ...rows(true)].join("\n"));
else if (what === "read") await read(when === "before");
else {
  console.error("Usage: ampath.ts tables | late | read [before]");
  process.exitCode = 64;
}
