// Sitting E3: one change to the made-up record, then that patient done again: the patient's rows
// of the narrow table made afresh from the record, the walk run for that patient, and only the
// rows of the wide table that came out different written. Three of each kind of change, each to a
// patient of its own, made by sitting E1's own reports/measure/change.mjs in the record's own way.
//
// HOW A CHANGE IS NOTICED IS NOT BUILT HERE. The walk is handed the patient. What it costs to
// know which patient changed (the design's list of changed visit records) is in none of these times.
//
//   node reports/measure/e3/changes.ts      MADE-UP DATA ONLY
import { execFileSync } from "node:child_process";
import {
  KINDS_BY_NUMBER,
  REGIMENS,
  SERVER,
  Session,
  WIDE_COLUMNS,
  cells,
} from "./database.ts";
import { note, readOne } from "./fill.ts";
import { walk } from "./walk.ts";

const now = (): number => Number(process.hrtime.bigint()) / 1e9;

/** One patient's rows of the narrow table, deleted and written again from the record. */
const refresh = (p: string): string => `
delete from o4.answer where person_id = ${p};
insert into o4.answer
select o.person_id, e.encounter_datetime, o.encounter_id, o.obs_id, e.encounter_type, e.form_id,
  e.location_id, e.visit_id, o.concept_id,
  case when o.value_coded is not null then 'coded' when o.value_numeric is not null then 'numeric'
       when o.value_datetime is not null then 'datetime' when o.value_text is not null then 'text'
       when o.value_drug is not null then 'drug' when o.value_modifier is not null then 'modifier'
       else 'group' end,
  o.value_coded, o.value_numeric, o.value_datetime, o.value_text, o.value_drug, o.value_modifier,
  o.obs_datetime, o.obs_group_id, g.concept_id, o.date_created
from amrs.obs o
  join amrs.encounter e on e.encounter_id = o.encounter_id
  join amrs.person p on p.person_id = o.person_id
  left join amrs.obs g on g.obs_id = o.obs_group_id
where o.person_id = ${p} and o.voided = 0 and e.voided = 0 and p.voided = 0;
delete from o4.visit_record where person_id = ${p};
insert into o4.visit_record
select person_id, encounter_datetime, encounter_id, min(encounter_type), min(form_id), min(location_id),
  min(visit_id), count(*)
from o4.answer where person_id = ${p} group by person_id, encounter_datetime, encounter_id`;

const bare = (cell: string): string =>
  cell.startsWith("'") ? cell.slice(1, -1) : cell;

/** Does one patient again. What it took, and what it wrote. */
export async function again(
  session: Session,
  person: number,
): Promise<{
  narrow: number;
  walked: number;
  written: number;
  removed: number;
  rows: number;
  what: string[];
}> {
  const p = String(Math.trunc(person));
  const began = now();
  await session.ask(refresh(p));
  const narrowed = now();
  const rows = walk(
    await readOne(session, "narrow", person),
    KINDS_BY_NUMBER,
    REGIMENS,
  );
  const before = new Map(
    (
      await session.ask(
        `select ${WIDE_COLUMNS} from o4.visit_state where person_id = ${p}`,
      )
    ).map((line) => [line.slice(0, line.indexOf("\t")), line]),
  );
  const names = WIDE_COLUMNS.split(", ");
  const different: string[] = [];
  const what: string[] = [];
  for (const row of rows) {
    const mine = cells(person, row);
    const id = mine[0] ?? "";
    const theirs = before.get(id);
    before.delete(id);
    if (theirs === mine.map(bare).join("\t")) continue;
    different.push(`(${mine.join(",")})`);
    const old = theirs?.split("\t");
    what.push(
      old
        ? `visit record ${id}: ${names
            .flatMap((name, i) =>
              old[i] === bare(mine[i] ?? "")
                ? []
                : [`${name} ${old[i] ?? "?"} -> ${bare(mine[i] ?? "")}`],
            )
            .join(", ")}`
        : `visit record ${id}: a new row`,
    );
  }
  const gone = [...before.keys()];
  for (const id of gone) what.push(`visit record ${id}: its row removed`);
  const write = [
    ...(different.length
      ? [
          `replace into o4.visit_state (${WIDE_COLUMNS}) values ${different.join(",")}`,
        ]
      : []),
    ...(gone.length
      ? [`delete from o4.visit_state where encounter_id in (${gone.join(",")})`]
      : []),
  ];
  if (write.length) await session.ask(write.join("; "));
  const ended = now();
  return {
    narrow: narrowed - began,
    walked: ended - narrowed,
    written: different.length,
    removed: gone.length,
    rows: rows.length,
    what,
  };
}

if (import.meta.url === `file://${process.argv[1] ?? ""}`) {
  const session = new Session();
  await session.ask("select 1");
  for (const kind of ["changed", "struck-visit", "late", "struck-alone"]) {
    for (const run of ["1", "2", "3"]) {
      const sql = execFileSync(
        "node",
        [new URL("../change.mjs", import.meta.url).pathname, kind, run],
        { encoding: "utf8" },
      );
      const [made] = execFileSync(
        "docker",
        [
          "exec",
          "-i",
          "-e",
          `MYSQL_PWD=${SERVER.password}`,
          SERVER.container,
          "mysql",
          "-uroot",
          "--batch",
          "--skip-column-names",
          "amrs",
        ],
        { encoding: "utf8", input: sql },
      )
        .trim()
        .split("\n")
        .slice(-1);
      const [, , person, key, visits, visit, answer] = (made ?? "").split("\t");
      const began = now();
      const did = await again(session, Number(person));
      const took = now() - began;
      note(`${kind} ${run}: the patient's answers made afresh`, did.narrow);
      note(
        `${kind} ${run}: the walk, and the rows that differ written`,
        did.walked,
      );
      note(`${kind} ${run}: in all, to a correct row`, took);
      console.log(
        `E3:   patient ${key ?? "?"} (${visits ?? "?"} visits before), visit record ${visit ?? "?"}, answer ${answer ?? "?"}: ` +
          `${String(did.rows)} rows walked, ${String(did.written)} written, ${String(did.removed)} removed`,
      );
      for (const line of did.what.slice(0, 4)) console.log(`E3:     ${line}`);
      // Done again with nothing changed: nothing should be written.
      const twice = await again(session, Number(person));
      if (twice.written + twice.removed > 0)
        console.log(
          `E3:   FAULT: done again with nothing changed, ${String(twice.written + twice.removed)} rows were written`,
        );
    }
  }
  session.close();
}
