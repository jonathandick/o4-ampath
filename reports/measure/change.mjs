// Sitting E1: one change to the made-up record, as SQL on the output, in the way the record itself
// makes it (tried on the test backend: docs/reports/steps/extraction-e1.md). MADE-UP DATA ONLY.
//
//   node reports/measure/change.mjs changed|struck-visit|late|struck-alone|requeued 1|2|3|4|5|6
//
// 4 to 6 are sitting E2's second three, made after an index was added, to fifteen more patients.
//
// `requeued` is the control: nothing about any visit or answer is changed, only the date of change of
// the person's own row, so that the program does the patient again. What then differs from a build
// from nothing is the program's doing and not a change's.
//
// Each of the fifteen is made to a patient of its own, a copy of A, B or E with about thirty visits,
// so that one build from nothing at the end can be compared for all fifteen.
const [what, run] = process.argv.slice(2);
const kinds = ["changed", "struck-visit", "late", "struck-alone", "requeued"];
const place =
  kinds.indexOf(what) * 3 +
  ((Number(run) - 1) % 3) +
  (Number(run) > 3 ? 15 : 0);
if (!kinds.includes(what) || !/^[1-6]$/.test(run))
  throw new Error("which change, and which run (1 to 6)?");

const other = (table, changed) =>
  // Every column of a row as it is, but for those named.
  `select group_concat(case column_name ${Object.entries(changed)
    .map(
      ([name, words]) => `when '${name}' then '${words.replaceAll("'", "''")}'`,
    )
    .join(" ")} else concat('t.', column_name) end order by ordinal_position)
   into @columns from information_schema.columns where table_schema='amrs' and table_name='${table}';`;
const run_ = (words) =>
  `set @words = concat(${words}); prepare s from @words; execute s; deallocate prepare s;`;

const out = [
  `set group_concat_max_len=100000; set @now = now();
   select p.person_id, p.made_key into @person, @key from o4_made_patients p
     where p.seed in ('A','B','E')
       and not exists (select 1 from encounter e where e.patient_id=p.person_id and e.voided=1)
     order by abs(cast(p.visits as signed) - 30), p.person_id limit ${place}, 1;
   select count(*) into @visits from encounter where patient_id=@person;
   select encounter_id, encounter_datetime into @visit, @day from (
     select e.encounter_id, e.encounter_datetime from encounter e join obs o using (encounter_id)
      where e.patient_id=@person and o.concept_id=5096 and o.voided=0
      group by e.encounter_id order by e.encounter_datetime limit 14, 1) x;
   select obs_id into @answer from obs where encounter_id=@visit and concept_id=5096 and voided=0 limit 1;`,
];
const strike = (where) =>
  `update obs set voided=1, voided_by=1, date_voided=@now, void_reason='made up' where ${where};`;

if (what === "changed") {
  // A return date a week later: the old answer struck out, a new one naming it, one second.
  out.push(
    "select max(obs_id)+1 into @new from obs;",
    other("obs", {
      obs_id: "@new",
      previous_version: "t.obs_id",
      uuid: "uuid()",
      date_created: "@now",
      value_datetime: "date_add(t.value_datetime, interval 7 day)",
    }),
    run_(
      "'insert into obs select ', @columns, ' from obs t where obs_id=@answer'",
    ),
    strike("obs_id=@answer"),
  );
} else if (what === "struck-visit") {
  out.push(
    strike("encounter_id=@visit and voided=0"),
    `update encounter set voided=1, voided_by=1, date_voided=@now, void_reason='made up', changed_by=1, date_changed=@now
      where encounter_id=@visit;`,
  );
} else if (what === "late") {
  // Dated three weeks before the patient's last visit, so between the last two; the fifteenth
  // visit's answers, every date moved with it.
  out.push(
    `select max(encounter_datetime) into @last from encounter where patient_id=@person;
     set @late = date_sub(@last, interval 21 day), @move = datediff(date_sub(@last, interval 21 day), @day);
     select max(encounter_id)+1 into @newvisit from encounter; select max(obs_id)+1 into @new from obs;
     select min(obs_id) into @from from obs where encounter_id=@visit;`,
    other("visit", {
      visit_id: "@newvisit",
      uuid: "uuid()",
      date_started: "@late",
      date_created: "@now",
    }),
    run_(
      "'insert into visit select ', @columns, ' from visit t where visit_id=@visit'",
    ),
    other("encounter", {
      encounter_id: "@newvisit",
      visit_id: "@newvisit",
      uuid: "uuid()",
      encounter_datetime: "@late",
      date_created: "@now",
    }),
    run_(
      "'insert into encounter select ', @columns, ' from encounter t where encounter_id=@visit'",
    ),
    // Only answers saved with the visit record and still standing, so that numbers stay in step.
    other("obs", {
      obs_id: "t.obs_id-@from+@new",
      obs_group_id: "t.obs_group_id-@from+@new",
      encounter_id: "@newvisit",
      uuid: "uuid()",
      date_created: "@now",
      previous_version: "null",
      obs_datetime: "date_add(t.obs_datetime, interval @move day)",
      value_datetime: "date_add(t.value_datetime, interval @move day)",
    }),
    run_(
      "'insert into obs select ', @columns, ' from obs t where encounter_id=@visit and voided=0 and previous_version is null'",
    ),
    "set @visit=@newvisit; select obs_id into @answer from obs where encounter_id=@newvisit and concept_id=5096;",
  );
} else if (what === "requeued") {
  out.push(
    "update person set date_changed=@now, changed_by=1 where person_id=@person;",
  );
} else {
  // The record moves nothing on the visit record when one answer is struck out alone.
  out.push(strike("obs_id=@answer"));
}
out.push(
  `select '${what}', ${run}, @person, @key, @visits, @visit, @answer, @now;`,
);
console.log(out.join("\n"));
