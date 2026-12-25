// Sitting E1 of docs/design/extraction.md, part 5: the generator of made-up data. It multiplies
// the visit records that the real forms saved for the invented patients of MOH 731 line 3.2
// (reports/measure/seed.mjs) into as many invented patients as are asked for, and writes them as
// files the database reads in. MADE-UP DATA ONLY: no real record is used, looked at or imitated,
// and nothing here is a name. The test backend is not touched.
//
//   node reports/measure/generate.mjs [patients] [seed number] [labs]    10000 and 731 if not given
//
// The same words and the same seed.json give the same files, byte for byte. The answers are written in
// files of ten million, so that they can be loaded, and thrown away, one at a time (sitting E2).
//
// THE RULES. Every rate is INVENTED (the plan's own words: guesses, for someone who knows to correct).
//  - A patient is a copy of one of the fourteen, in turn. Its key is the seed's letter and a number,
//    "A-000001": the fourteen's own naming, carried on. There is no other name anywhere.
//  - Visits a patient: 13 in 100 have 4 to 9, 80 in 100 have 10 to 30, 7 in 100 have 31 to 60. Mean 20.
//  - Days between visits: 28 to 90, evenly; the upper end is lowered for a patient with so many
//    visits that ten years would not hold them. The last day of all is 31 Mar 2026, and where in
//    the ten years before it a patient's visits lie is drawn evenly.
//  - The last visit is the seed's own last visit record. The visits before it are drawn from the
//    records the SAME FORM saved for any of the fourteen (adult return: 8 records; paediatric
//    return: 2; antenatal: 1), so that a regimen, a plan or a return date does change from visit to
//    visit. A seed visit entered without a form (1 or 2 answers) is only ever a last visit, so that
//    a visit record keeps the forms' own size.
//  - Every date in a visit record is moved by as many days as its visit is. Nothing else is changed:
//    the same answers, groups and text. A death stays as far from the last visit as in the seed.
//  - 1 visit in 50 is typed in late, by 1 to 60 days (the plan names no delay; this one is mine).
//  - 1 answer in 200 is struck out and replaced: the new one, saved the same second, names the old.
//    Its value is another that the fourteen gave to that question, or a week later for a date.
//  - 1 answer in 1,000 is struck out alone. 1 visit record in 500 is struck out whole, with its
//    answers, and its date of change moves. Which dates the record moves was tried on the test
//    backend (docs/reports/steps/extraction-e1.md). Striking out is 0 to 30 days after saving.
//  - The records are numbered in the order they were saved, as a record numbers them: a patient's
//    visits do not lie side by side in the table. Replacements are numbered after all the others.
//
// WITH THE WORD `labs` (sitting E2; reports/measure/labs.mjs made the rows these are shaped after):
//  - 1 visit in 4 has an order for a viral load, saved with the visit record.
//  - 9 in 10 of those come back, 2 to 21 days after the visit, as an answer filed with the person and
//    with no visit record; half of them with a CD4 count the same day. Saved the day after. One that
//    would come back after the last day of all is not made.
//  - The values are drawn from two short lists. None is struck out. All of it is INVENTED.
//  - The chances are drawn apart from the others, so that the visits are the same with and without.
import {
  closeSync,
  mkdirSync,
  openSync,
  readFileSync,
  writeFileSync,
  writeSync,
} from "node:fs";

const MADE = new URL("./.made/", import.meta.url);
const patients = Number(process.argv[2] ?? 10_000);
const chance = Number(process.argv[3] ?? 731);
const labs = process.argv[4] === "labs";
if (!(Number.isInteger(patients) && patients > 0 && Number.isInteger(chance))) {
  console.error(
    "Usage: node reports/measure/generate.mjs [patients] [seed number] [labs]",
  );
  process.exit(64);
}
const seed = JSON.parse(readFileSync(new URL("seed.json", MADE), "utf8"));
mkdirSync(MADE, { recursive: true });

// A small generator of chance numbers (mulberry32), so that a run can be repeated.
const chances = (state) => () => {
  state = (state + 0x6d2b79f5) >>> 0;
  let t = state;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const draw = chances(chance >>> 0);
const whole = (from, to) => from + Math.floor(draw() * (to - from + 1));

const DAY = 86_400;
const seconds = (text) => Date.parse(`${text.replace(" ", "T")}Z`) / 1000;
const days = new Map(); // a day's text, kept: there are few
const stamp = (at) => {
  const day = Math.floor(at / DAY);
  let text = days.get(day);
  if (!text)
    days.set(
      day,
      (text = new Date(day * DAY * 1000).toISOString().slice(0, 10)),
    );
  const rest = at - day * DAY;
  const two = (n) => (n < 10 ? `0${n}` : n);
  return `${text} ${two(Math.floor(rest / 3600))}:${two(Math.floor(rest / 60) % 60)}:${two(rest % 60)}`;
};
const LAST = seconds("2026-03-31 00:00:00");
const TEN_YEARS = 3650;
const hex = (n, width) => n.toString(16).padStart(width, "0");
const uuid = (kind, n) =>
  `${hex(chance, 8)}-e1e1-4${kind}00-8000-${hex(n, 12)}`;
const cell = (value) =>
  value === null || value === undefined
    ? "\\N"
    : String(value)
        .replace(/\\/g, "\\\\")
        .replace(/\t/g, "\\t")
        .replace(/\n/g, "\\n");
const columnsOf = (table) =>
  [...seed.shapes[table].matchAll(/^\s*`(\w+)`/gm)].map(([, name]) => name);

// ---- The seed's visit records as patterns.
const letters = seed.person.map((p) => p.seed).sort();
const personOf = new Map(seed.person.map((p) => [p.seed, p]));
const answersOf = new Map(seed.encounter.map((e) => [e.encounter_id, []]));
for (const o of seed.obs) answersOf.get(o.encounter_id)?.push(o);
const patterns = seed.encounter
  .map((e) => ({
    seed: seed.person.find((p) => p.person_id === e.patient_id).seed,
    at: seconds(e.encounter_datetime),
    row: e,
    answers: answersOf.get(e.encounter_id),
  }))
  .sort((a, b) => a.at - b.at || (a.seed < b.seed ? -1 : 1));
const isForm = (p) => p.row.form_id !== null;
const obsColumns = columnsOf("obs");
const CHANGED = new Set([
  "obs_id",
  "person_id",
  "encounter_id",
  "obs_datetime",
  "obs_group_id",
  "value_datetime",
  "date_created",
  "voided",
  "voided_by",
  "date_voided",
  "void_reason",
  "uuid",
  "previous_version",
]);
const given = new Map(); // question -> the other values the fourteen gave it
for (const o of seed.obs) {
  if (o.encounter_id === null) continue; // a laboratory's (labs.mjs)
  const kind = ["value_coded", "value_numeric", "value_text"].find(
    (k) => o[k] !== null,
  );
  if (!kind) continue;
  if (!given.has(o.concept_id)) given.set(o.concept_id, new Set());
  given.get(o.concept_id).add(o[kind]);
}
for (const [concept, values] of given)
  given.set(concept, new Set([...values].sort()));
for (const p of patterns) {
  // The backend saves one form's answers in no fixed order, so they are put in one here: by the
  // group they are in, the question and the answer. Parents stand before their members, so that a
  // member can name its parent's number.
  const wordsOf = (o) =>
    [
      o.concept_id,
      o.form_namespace_and_path,
      o.value_coded,
      o.value_datetime,
      o.value_numeric,
      o.value_text,
    ].join("|");
  const byNumber = new Map(p.answers.map((o) => [o.obs_id, o]));
  const members = new Map();
  for (const o of p.answers)
    members.set(
      o.obs_group_id,
      [...(members.get(o.obs_group_id) ?? []), wordsOf(o)].sort(),
    );
  const pathOf = (o) =>
    `${o.obs_group_id === null ? "" : `${pathOf(byNumber.get(o.obs_group_id))} > `}${wordsOf(o)}[${members.get(o.obs_id) ?? ""}]`;
  const paths = new Map(p.answers.map((o) => [o, pathOf(o)]));
  p.answers.sort((a, b) =>
    paths.get(a) < paths.get(b) ? -1 : paths.get(a) > paths.get(b) ? 1 : 0,
  );
  const place = new Map(p.answers.map((o, i) => [o.obs_id, i]));
  p.answers = p.answers.map((o) => ({
    fixed: o,
    group: o.obs_group_id === null ? -1 : place.get(o.obs_group_id),
    isGroup: p.answers.some((x) => x.obs_group_id === o.obs_id),
    datetime: seconds(o.obs_datetime),
    date: o.value_datetime === null ? null : seconds(o.value_datetime),
  }));
  if (p.answers.some((a) => a.group === undefined))
    throw new Error("a group outside its visit record");
}
const lastOf = new Map(
  letters.map((l) => [l, patterns.filter((p) => p.seed === l).at(-1)]),
);
const poolOf = new Map(
  letters.map((l) => {
    const own = patterns.find((p) => p.seed === l && isForm(p));
    const form = (
      own ??
      patterns.find(
        (p) =>
          isForm(p) &&
          p.row.encounter_type === lastOf.get(l).row.encounter_type,
      )
    ).row.form_id;
    return [l, patterns.filter((p) => p.row.form_id === form)];
  }),
);

// ---- Who comes when.
const visitsOf = [];
const whoIs = [];
for (let n = 1; n <= patients; n++) {
  const letter = letters[(n - 1) % letters.length];
  const lot = draw();
  const count =
    lot < 0.13 ? whole(4, 9) : lot < 0.93 ? whole(10, 30) : whole(31, 60);
  const most = Math.min(
    90,
    Math.max(29, Math.floor((2 * TEN_YEARS) / count - 28)),
  );
  const gaps = Array.from({ length: count - 1 }, () => whole(28, most));
  const span = gaps.reduce((sum, gap) => sum + gap, 0);
  const end = LAST - DAY * whole(0, Math.max(0, TEN_YEARS - span));
  let at = end - span * DAY;
  const first = at;
  for (let k = 0; k < count; k++) {
    if (k) at += gaps[k - 1] * DAY;
    const pattern =
      k === count - 1
        ? lastOf.get(letter)
        : poolOf.get(letter)[whole(0, poolOf.get(letter).length - 1)];
    const late = whole(1, 50) === 1 ? whole(1, 60) : 0;
    const saved = Math.min(
      LAST + 20 * 3600,
      at + late * DAY + 8 * 3600 + whole(0, 9 * 3600),
    );
    visitsOf.push({
      person: n,
      at,
      saved,
      pattern: patterns.indexOf(pattern),
      late: late > 0,
    });
  }
  whoIs.push({ letter, first, end, count });
}
visitsOf.sort(
  (a, b) => a.saved - b.saved || a.person - b.person || a.at - b.at,
);

// ---- What the laboratory sends, and what was ordered.
const orders = [];
const results = [];
if (labs) {
  const draw = chances((chance ^ 0x1ab5) >>> 0);
  const whole = (from, to) => from + Math.floor(draw() * (to - from + 1));
  const VIRAL_LOADS = [0, 0, 0, 0, 20, 40, 180, 900, 2400, 15000, 86000];
  const CD4S = [45, 120, 210, 340, 480, 610, 850];
  visitsOf.forEach((v, i) => {
    if (whole(1, 4) > 1) return;
    orders.push({ visit: i + 1, person: v.person, at: v.at, saved: v.saved });
    if (whole(1, 10) === 1) return;
    const at = v.at + whole(2, 21) * DAY + 9 * 3600;
    if (at > LAST) return;
    const saved = Math.min(LAST + 20 * 3600, at + DAY);
    const give = (concept, values) =>
      results.push({
        concept,
        person: v.person,
        at,
        saved,
        value: values[whole(0, values.length - 1)],
      });
    give("856", VIRAL_LOADS);
    if (whole(1, 2) === 1) give("5497", CD4S);
  });
  results.sort(
    (a, b) => a.saved - b.saved || a.person - b.person || a.at - b.at,
  );
}

// ---- Writing.
const PART = 10_000_000; // answers a file
const parts = []; // the answers' files
const writer = (name) => {
  const open = (words) => openSync(new URL(`${words}.tsv`, MADE), "w");
  const part = () => {
    parts.push(`${name}-${String(parts.length).padStart(2, "0")}`);
    return open(parts.at(-1));
  };
  let file = name === "obs" ? part() : open(name);
  let lines = 0;
  let held = [];
  const flush = () => {
    if (held.length) writeSync(file, held.join(""));
    held = [];
  };
  return {
    line(cells) {
      if (name === "obs" && lines === PART) {
        flush();
        closeSync(file);
        file = part();
        lines = 0;
      }
      lines++;
      held.push(`${cells.join("\t")}\n`);
      if (held.length >= 20_000) flush();
    },
    close() {
      flush();
      closeSync(file);
    },
  };
};
const tables = Object.fromEntries(
  [
    "person",
    "patient_key",
    "visit",
    "encounter",
    "obs",
    "orders",
    "location",
  ].map((t) => [t, writer(t)]),
);
for (const place of seed.location)
  tables.location.line(columnsOf("location").map((c) => cell(place[c])));

const personColumns = columnsOf("person");
whoIs.forEach(({ letter, first, end, count }, i) => {
  const from = personOf.get(letter);
  const own = patterns.filter((p) => p.seed === letter);
  const move = (text, by) =>
    text === null
      ? null
      : stamp(seconds(text.length === 10 ? `${text} 00:00:00` : text) + by);
  const row = {
    ...from,
    person_id: i + 1,
    uuid: uuid("1", i + 1),
    birthdate: move(from.birthdate, first - own[0].at)?.slice(0, 10) ?? null,
    death_date: move(from.death_date, end - own.at(-1).at),
    date_created: stamp(first),
    date_changed: null,
    changed_by: null,
  };
  tables.person.line(personColumns.map((c) => cell(row[c])));
  tables.patient_key.line([
    i + 1,
    `${letter}-${String(i + 1).padStart(6, "0")}`,
    letter,
    count,
  ]);
});

const encounterColumns = columnsOf("encounter");
const visitColumns = columnsOf("visit");
const fixedCells = patterns.map((p) =>
  p.answers.map((a) =>
    obsColumns.map((c) => (CHANGED.has(c) ? null : cell(a.fixed[c]))),
  ),
);
const at = Object.fromEntries(obsColumns.map((c, i) => [c, i]));
let answer = 0;
const replacements = [];
const made = {
  patients,
  visitRecords: 0,
  answers: 0,
  late: 0,
  replaced: 0,
  struckAlone: 0,
  struckWhole: 0,
  answersStruckWhole: 0,
  ...(labs ? { orders: orders.length, labAnswers: results.length } : {}),
};
const orderColumns = columnsOf("orders");
orders.forEach((o, i) => {
  const row = {
    ...seed.orders[0],
    order_id: i + 1,
    order_number: `ORD-${i + 1}`,
    patient_id: o.person,
    encounter_id: o.visit,
    date_activated: stamp(o.at),
    date_created: stamp(o.saved),
    uuid: uuid("5", i + 1),
  };
  tables.orders.line(orderColumns.map((c) => cell(row[c])));
});
// The backend has no question for the CD4 count: its row is the percentage's under AMPATH's number.
const labRow = new Map(
  seed.obs.filter((o) => o.encounter_id === null).map((o) => [o.concept_id, o]),
);
if (labs) labRow.set("5497", { ...labRow.get("730"), concept_id: "5497" });
let sent = 0;
const sendUntil = (moment) => {
  while (sent < results.length && results[sent].saved <= moment) {
    const r = results[sent++];
    const id = ++answer;
    const row = {
      ...labRow.get(r.concept),
      obs_id: id,
      person_id: r.person,
      obs_datetime: stamp(r.at),
      date_created: stamp(r.saved),
      value_numeric: r.value,
      uuid: uuid("4", id),
    };
    tables.obs.line(obsColumns.map((c) => cell(row[c])));
    made.answers++;
  }
};
visitsOf.forEach((v, i) => {
  sendUntil(v.saved);
  const number = i + 1;
  const p = patterns[v.pattern];
  const by = v.at - p.at;
  const saved = stamp(v.saved);
  const later = () =>
    stamp(
      Math.max(
        v.saved,
        Math.min(
          LAST + 20 * 3600,
          v.saved + whole(0, 30) * DAY + whole(60, 3600),
        ),
      ),
    );
  const struck = whole(1, 500) === 1 ? later() : null;
  made.visitRecords++;
  if (v.late) made.late++;
  if (struck) made.struckWhole++;
  const row = {
    ...p.row,
    encounter_id: number,
    patient_id: v.person,
    encounter_datetime: stamp(v.at),
    date_created: saved,
    voided: struck ? 1 : 0,
    voided_by: struck ? 1 : null,
    date_voided: struck,
    void_reason: struck ? "made up" : null,
    changed_by: struck ? 1 : null,
    date_changed: struck,
    visit_id: number,
    uuid: uuid("2", number),
  };
  tables.encounter.line(encounterColumns.map((c) => cell(row[c])));
  const visit = {
    visit_id: number,
    patient_id: v.person,
    visit_type_id: 30_001,
    date_started: stamp(v.at),
    location_id: p.row.location_id,
    creator: 1,
    date_created: saved,
    voided: 0,
    uuid: uuid("3", number),
  };
  tables.visit.line(visitColumns.map((c) => cell(visit[c])));
  const base = answer;
  p.answers.forEach((a, k) => {
    const cells = fixedCells[v.pattern][k].slice();
    const id = ++answer;
    const lot = struck || a.isGroup ? 0 : whole(1, 1000);
    const alone = lot === 1;
    const replaced = lot > 1 && lot <= 6;
    const when = struck ?? (alone || replaced ? later() : null);
    cells[at.obs_id] = id;
    cells[at.person_id] = v.person;
    cells[at.encounter_id] = number;
    cells[at.obs_datetime] = stamp(a.datetime + by);
    cells[at.obs_group_id] = a.group < 0 ? "\\N" : base + a.group + 1;
    cells[at.value_datetime] = a.date === null ? "\\N" : stamp(a.date + by);
    cells[at.date_created] = saved;
    cells[at.voided] = when ? 1 : 0;
    cells[at.voided_by] = when ? 1 : "\\N";
    cells[at.date_voided] = when ?? "\\N";
    cells[at.void_reason] = when ? "made up" : "\\N";
    cells[at.uuid] = uuid("4", id);
    cells[at.previous_version] = "\\N";
    tables.obs.line(cells);
    made.answers++;
    if (struck) made.answersStruckWhole++;
    if (alone) made.struckAlone++;
    if (replaced) {
      made.replaced++;
      const next = cells.slice();
      next[at.date_created] = when;
      next[at.voided] = 0;
      for (const c of ["voided_by", "date_voided", "void_reason"])
        next[at[c]] = "\\N";
      next[at.previous_version] = id;
      if (a.date !== null)
        next[at.value_datetime] = stamp(a.date + by + 7 * DAY);
      else {
        const kind = ["value_coded", "value_numeric", "value_text"].find(
          (c) => a.fixed[c] !== null,
        );
        const others = [...(given.get(a.fixed.concept_id) ?? [])].filter(
          (x) => x !== a.fixed[kind],
        );
        if (others.length)
          next[at[kind]] = cell(others[whole(0, others.length - 1)]);
      }
      replacements.push(next);
    }
  });
});
sendUntil(Infinity);
for (const next of replacements) {
  next[at.obs_id] = ++answer;
  next[at.uuid] = uuid("4", answer);
  tables.obs.line(next);
  made.answers++;
}
for (const table of Object.values(tables)) table.close();

// ---- The tables themselves: the backend's own shapes, and the indexes the programs can use.
const KEYS = {
  obs: "add key encounter_observations (encounter_id), add key obs_concept (concept_id), add key obs_datetime_idx (obs_datetime), add key person_obs (person_id), add key date_created (date_created)",
  encounter:
    "add unique key uuid (uuid), add key encounter_datetime_idx (encounter_datetime), add key encounter_patient (patient_id), add key encounter_type_id (encounter_type), add key encounter_visit_id_fk (visit_id)",
  visit: "add key visit_patient_index (patient_id)",
  orders:
    "add key orders_in_encounter (encounter_id), add key order_for_patient (patient_id)",
  person: "add unique key uuid (uuid)",
};
const load = (table, name = table) =>
  `load data infile '/made/${table}.tsv' into table amrs.${name} character set utf8;`;
const out = [
  "drop database if exists amrs; create database amrs character set utf8; use amrs;",
];
for (const words of Object.values(seed.shapes)) out.push(`${words};`);
out.push(`create table o4_made_patients (person_id int primary key, made_key varchar(20), seed char(1), visits int)
  comment 'Sitting E1. Which of the fourteen invented patients each is a copy of';`);
out.push("set unique_checks=0, foreign_key_checks=0;");
for (const table of ["location", "person", "visit", "encounter", "orders"])
  out.push(load(table));
for (const part of parts) out.push(load(part, "obs"));
out.push(load("patient_key", "o4_made_patients"));
for (const [table, words] of Object.entries(KEYS))
  out.push(`alter table ${table} ${words};`);
out.push(
  `analyze table ${["location", "person", "visit", "encounter", "orders", "obs"].join(", ")};`,
);
writeFileSync(new URL("load.sql", MADE), `${out.join("\n")}\n`);
writeFileSync(new URL("made.json", MADE), `${JSON.stringify(made, null, 1)}\n`);
console.log(JSON.stringify(made));
