#!/usr/bin/env node
// The trial that nested-groups-finding.md, section 20, asks: what a changed date or place does to
// the range and mark of numbers inside a group, and whether any request avoids it. Its page is
// date-rejudges-trial.md. Plain REST calls on the engine's throwaway Docker test backend; every
// patient is made up. No engine code is run or changed. The database is read; it is written only
// to give one made-up concept two reference ranges by age (row 4), which REST cannot do.
//
//   cd engine && harness/reset.sh && cd .. && node docs/forms/date-rejudges-trial.mjs [tries]
//
// ONLY='^2' runs the rows whose id matches. For each row, each distinct outcome is printed once
// with the number of tries that gave it.
import console from "node:console";
import process from "node:process";
import { execFileSync } from "node:child_process";
import {
  BACKEND,
  CASE_PATIENTS,
  newPatient,
} from "../../engine/harness/forms-fixtures.mjs";

const { fetch, AbortSignal } = globalThis;
const TRIES = Number(process.argv[2] ?? 10);
const ONLY = process.env.ONLY ? new RegExp(process.env.ONLY) : null;

async function rest(method, path, body) {
  const res = await fetch(`${BACKEND.base}/ws/rest/v1${path}`, {
    method,
    headers: {
      Authorization: BACKEND.authorization,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(120_000),
  });
  const text = await res.text();
  let json;
  try {
    json = text ? JSON.parse(text) : undefined;
  } catch {
    json = undefined;
  }
  const words = [
    json?.error?.message,
    ...(json?.error?.globalErrors ?? []).map((e) => e.message),
    ...Object.values(json?.error?.fieldErrors ?? {})
      .flat()
      .map((e) => e.message),
  ].filter(Boolean);
  return { status: res.status, json, message: words.join("; ") || text };
}
async function must(method, path, body) {
  const r = await rest(method, path, body);
  if (r.status >= 300)
    throw new Error(
      `${method} ${path} answered ${r.status}: ${r.message.slice(0, 300)}`,
    );
  return r.json;
}

const COMPOSE = new URL(
  "../../engine/openmrs/docker-compose.yml",
  import.meta.url,
).pathname;
function sql(query) {
  return execFileSync(
    "docker",
    ["compose", "-f", COMPOSE, "exec", "-T", "db", "mysql", "-uopenmrs"].concat(
      ["-popenmrs", "-N", "-B", "openmrs", "-e", query],
    ),
    { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] },
  )
    .split("\n")
    .filter(Boolean)
    .map((l) => l.split("\t").map((c) => (c === "NULL" ? null : c)));
}
/** Every observation the database holds for a made-up patient, the voided too. */
function rowsOf(patient) {
  if (!/^[0-9a-f-]{36}$/.test(patient))
    throw new Error(`not an id: ${patient}`);
  return sql(
    `select o.uuid, o.voided, o.form_namespace_and_path, o.value_numeric, o.obs_datetime,
       l.uuid, g.uuid, p.uuid, o.interpretation, r.low_absolute, r.low_normal, r.hi_normal,
       r.hi_absolute
     from obs o left join location l on l.location_id=o.location_id
       left join obs g on g.obs_id=o.obs_group_id
       left join obs p on p.obs_id=o.previous_version
       left join obs_reference_range r on r.obs_id=o.obs_id
     where o.person_id=(select person_id from person where uuid='${patient}')
     order by o.obs_id`,
  ).map(([uuid, voided, path, value, at, place, group, previous, mark, ...r]) => ({
    uuid,
    voided: voided !== "0",
    name: (path ?? "?").replace(/^o4-forms\^(o4-forms-)?/, ""),
    value: value === null ? null : Number(value),
    at: at.slice(0, 10),
    place,
    group,
    previous,
    mark,
    range:
      r[2] === null && r[3] === null
        ? "no range"
        : `normal ${r[1] ?? "-"}..${r[2] ?? "-"} absolute ${r[0] ?? "-"}..${r[3] ?? "-"}`,
  }));
}

// ---- Records.
const PULSE = "5087AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA"; // ranges by age on the test dictionary
const GROUP = "95d42ff9-49e2-44ae-9e5c-731a2d25ec6a";
const ENCOUNTER_TYPE = "0e8230ce-bd1d-43f5-a863-cf44344fa4b0";
const ROLE = "240b26f9-dd88-4172-823d-4a8bfeb7841f";
const PROVIDER = "705f5791-07a7-44b8-932f-a81f3526fc98";
const LOCATION = "44c3efb0-2583-4c80-a79e-1f756a03c0a1";
let elsewhere; // another location
const DAY_MS = 86_400_000;
const day = (d) => d.toISOString().slice(0, 10);
const daysAgo = (n) => day(new Date(Date.now() - n * DAY_MS));
function yearsAgo(years, days) {
  const d = new Date(Date.now() - days * DAY_MS);
  d.setUTCFullYear(d.getUTCFullYear() - years);
  return day(d);
}
const VISIT = daysAgo(200);
const NEW = daysAgo(199);

const num = (name, value, concept = PULSE, more = {}) => ({
  concept,
  value,
  formFieldNamespace: "o4-forms",
  formFieldPath: `o4-forms-${name}`,
  ...more,
});
const group = (members) => ({
  concept: GROUP,
  formFieldNamespace: "o4-forms",
  formFieldPath: "o4-forms-grp",
  groupMembers: members,
});

/** A child of 5 whose form is saved (dated 200 days ago), then made 6 today. */
async function saved(obs) {
  CASE_PATIENTS.age = {
    givenName: "Synthetic",
    familyName: "Formscaseage",
    gender: "M",
    birthdate: yearsAgo(5, 225),
  };
  const patient = await newPatient("age");
  const { uuid } = await must("POST", "/encounter", {
    patient,
    encounterType: ENCOUNTER_TYPE,
    encounterDatetime: VISIT,
    location: LOCATION,
    encounterProviders: [{ provider: PROVIDER, encounterRole: ROLE }],
    obs,
  });
  const { person } = await must(
    "GET",
    `/patient/${patient}?v=custom:(person:(uuid))`,
  );
  await must("POST", `/person/${person.uuid}`, {
    birthdate: yearsAgo(6, 60),
  });
  const held = rowsOf(patient);
  const id = Object.fromEntries(held.map((o) => [o.name, o.uuid]));
  return { patient, uuid, held, id };
}

/** One line for each row changed or made by a request, and one for each that stayed. */
function told(was, now) {
  const before = new Map(was.map((o) => [o.uuid, o]));
  const all = new Map(now.map((o) => [o.uuid, o]));
  const who = (o) => {
    const old = before.get(o.uuid);
    if (old) return "same row";
    if (o.previous === null) return "new row";
    let back = o.previous;
    while (back !== null && !before.has(back)) back = all.get(back).previous;
    if (back === null) return "new row";
    return before.has(o.previous)
      ? "remade, points back to the held one"
      : "remade, points back to the held one by way of another struck row";
  };
  const where = (o) => {
    if (o.group === null || o.voided) return "";
    return all.get(o.group).voided ? ", LIVE UNDER A STRUCK GROUP" : "";
  };
  return now
    .filter((o) => {
      const old = before.get(o.uuid);
      return !(old && old.voided);
    })
    .map((o) =>
      o.value === null
        ? `${o.name} (group): ${o.voided ? "struck" : who(o)}, dated ${o.at === VISIT ? "old" : "new"}`
        : `${o.name} ${o.value}: ${o.voided ? "struck (held one)" : who(o)}, mark ${o.mark}, ${o.range}, dated ${o.at === VISIT ? "old" : "new"}${o.place === LOCATION ? "" : ", at the new place"}${where(o)}`,
    )
    .sort();
}
/** Sends the requests in turn and says what each did. */
async function run(rec, requests) {
  const out = [];
  let was = rec.held;
  for (const [label, path, body] of requests) {
    const r = await rest("POST", path, typeof body === "function" ? body(was) : body);
    const now = rowsOf(rec.patient);
    if (r.status >= 300) {
      out.push(
        `[${label}] ${r.status} ${r.message.replace(/[0-9a-f-]{36}/g, "<id>").replace(/\s+/g, " ").slice(0, 260)}; record ${JSON.stringify(now) === JSON.stringify(was) ? "unchanged" : "CHANGED"}`,
      );
    } else {
      out.push(`[${label}] taken (${r.status})`);
      for (const line of told(was, now)) out.push(`    ${line}`);
    }
    was = now;
  }
  return out;
}
/** Said only where the database holds live members under a struck group: what REST then lists. */
async function listed(rec) {
  const rows = rowsOf(rec.patient);
  const struck = new Set(rows.filter((o) => o.voided).map((o) => o.uuid));
  const orphans = rows.filter((o) => !o.voided && struck.has(o.group));
  if (!orphans.length) return [];
  const read = await must(
    "GET",
    `/encounter/${rec.uuid}?v=custom:(obs:(uuid,value,groupMembers:(uuid,value)))`,
  );
  const ids = read.obs.flatMap((o) => [o, ...(o.groupMembers ?? [])]);
  const seen = orphans.filter((o) => ids.some((x) => x.uuid === o.uuid));
  const all = await must("GET", `/obs?patient=${rec.patient}&v=custom:(uuid)&limit=100`);
  const byObs = orphans.filter((o) => all.results.some((x) => x.uuid === o.uuid));
  return [
    `[read-back] by the patient's observations (GET /obs), ${byObs.length} of them are listed`,
    `[read-back] the encounter lists ${ids.filter((x) => typeof x.value === "number").length} numbers; ${seen.length} of the ${orphans.length} live members under the struck group are among them`,
  ];
}
const live = (rows, name) => rows.find((o) => o.name === name && !o.voided).uuid;

// The form of most rows: a group of two pulses and one pulse outside it.
const usual = () => [group([num("m1", 113), num("m2", 80)]), num("out", 113)];
const enc = (rec) => `/encounter/${rec.uuid}`;
const inGroup = (rec, members, more = {}) => ({
  ...more,
  obs: [{ uuid: rec.id.grp, groupMembers: members }],
});
const row = (id, obs, requests) => ({
  id,
  try: async () => {
    const rec = await saved(obs());
    const before = told(rec.held, rec.held).map((l) => `    ${l}`);
    const after = await run(rec, requests(rec));
    return ["[held]", ...before, ...after, ...(await listed(rec))];
  },
});
const date = (rec) => ["form date", enc(rec), { encounterDatetime: NEW }];

const rows = [
  // 1. A mark sent.
  row("1a new member with mark NORMAL", usual, (r) => [
    ["add", enc(r), inGroup(r, [num("added", 113, PULSE, { interpretation: "NORMAL" })])],
  ]),
  row("1b new member with mark CRITICALLY_LOW", usual, (r) => [
    ["add", enc(r), inGroup(r, [num("added", 113, PULSE, { interpretation: "CRITICALLY_LOW" })])],
  ]),
  row("1c held member, mark alone, by the form", usual, (r) => [
    ["mark", enc(r), inGroup(r, [{ uuid: r.id.m1, interpretation: "CRITICALLY_LOW" }])],
  ]),
  row("1d held member, mark alone, to the observation", usual, (r) => [
    ["mark", `/obs/${r.id.m1}`, { interpretation: "CRITICALLY_LOW" }],
  ]),
  row("1e held member with its mark, with the date", usual, (r) => [
    ["date+mark", enc(r), inGroup(r, [{ uuid: r.id.m1, interpretation: "NORMAL" }], { encounterDatetime: NEW })],
  ]),
  row("1f date, then the old mark sent to the remade member", usual, (r) => [
    date(r),
    ["mark by the form", enc(r), (now) => inGroup({ id: { grp: live(now, "grp") } }, [{ uuid: live(now, "m1"), interpretation: "NORMAL" }])],
  ]),
  {
    id: "1g date, then the old mark sent to the observation",
    try: async () => {
      const rec = await saved(usual());
      const first = await run(rec, [date(rec)]);
      const now = rowsOf(rec.patient);
      const second = await run({ ...rec, held: now }, [
        ["mark", `/obs/${live(now, "m1")}`, { interpretation: "NORMAL" }],
      ]);
      return [...first, ...second];
    },
  },
  // Added after 1e showed something else: a member named in the request that changes the date.
  row("1h the date and one member by identity and its own value", usual, (r) => [
    ["date+m1", enc(r), inGroup(r, [{ uuid: r.id.m1, value: 113 }], { encounterDatetime: NEW })],
  ]),
  row("1i the date and both members by identity and own value", usual, (r) => [
    ["date+m1+m2", enc(r), inGroup(r, [{ uuid: r.id.m1, value: 113 }, { uuid: r.id.m2, value: 80 }], { encounterDatetime: NEW })],
  ]),
  row("1j the place and one member by identity and its own value", usual, (r) => [
    ["place+m1", enc(r), inGroup(r, [{ uuid: r.id.m1, value: 113 }], { location: elsewhere })],
  ]),
  // Main's screen, when an answer changes with the date, names every kept member by identity and
  // value beside what changed (engine/packages/forms/src/save/edit.ts, way (b)).
  row("1k main's shape: the date, one member's value changed, the other resent", usual, (r) => [
    ["date+114", enc(r), inGroup(r, [{ uuid: r.id.m1, value: 114 }, { uuid: r.id.m2, value: 80 }], { encounterDatetime: NEW })],
  ]),
  row("1l main's shape: the date and a member added, both held ones resent", usual, (r) => [
    ["date+add", enc(r), inGroup(r, [{ uuid: r.id.m1, value: 113 }, { uuid: r.id.m2, value: 80 }, num("added", 90)], { encounterDatetime: NEW })],
  ]),
  row("1m main's shape: the date and a member struck, the other resent", usual, (r) => [
    ["date+strike", enc(r), inGroup(r, [{ uuid: r.id.m2, voided: true }, { uuid: r.id.m1, value: 113 }], { encounterDatetime: NEW })],
  ]),
  // Main sends a struck member by its identity at the top level, not inside its group.
  row("1n main's shape: as 1m, the struck member sent outside its group", usual, (r) => [
    ["date+strike", enc(r), { encounterDatetime: NEW, obs: [{ uuid: r.id.m2, voided: true }, { uuid: r.id.grp, groupMembers: [{ uuid: r.id.m1, value: 113 }] }] }],
  ]),
  // 2. The group's own date moved first.
  row("2a group's date by the observation, then the form's", usual, (r) => [
    ["group's date", `/obs/${r.id.grp}`, { obsDatetime: NEW }],
    date(r),
  ]),
  row("2b each member's date first, then the form's", usual, (r) => [
    ["m1's date", `/obs/${r.id.m1}`, { obsDatetime: NEW }],
    ["m2's date", `/obs/${r.id.m2}`, { obsDatetime: NEW }],
    date(r),
  ]),
  // 3. The place alone.
  row("3 place alone", usual, (r) => [
    ["place", enc(r), { location: elsewhere }],
  ]),
  // 5. A member added and one struck, date unchanged.
  row("5a member added", usual, (r) => [
    ["add", enc(r), inGroup(r, [num("added", 90)])],
  ]),
  row("5b member struck", usual, (r) => [
    ["strike", enc(r), inGroup(r, [{ uuid: r.id.m2, voided: true }])],
  ]),
  row("5c one added and one struck together", usual, (r) => [
    ["add+strike", enc(r), inGroup(r, [{ uuid: r.id.m2, voided: true }, num("added", 90)])],
  ]),
  // 6. The way back, on the date alone.
  row("6 date alone: the remade and the struck member", usual, (r) => [date(r)]),
];

// 4. A made-up concept whose absolute limits differ by age: to 200 under 6, to 150 from 6.
let limited;
async function limitedConcept() {
  const concept = await must("POST", "/concept", {
    names: [{ name: `Synthetic limited number ${Date.now()}`, locale: "en", conceptNameType: "FULLY_SPECIFIED" }],
    datatype: "8d4a4488-c2cc-11de-8d13-0010c6dffd0f",
    conceptClass: "8d4907b2-c2cc-11de-8d13-0010c6dffd0f",
    lowAbsolute: 0,
    hiAbsolute: 200,
  });
  if (!/^[0-9a-f-]{36}$/i.test(concept.uuid)) throw new Error("no concept");
  for (const [criteria, hi] of [
    ["$patient.getAge() < 6", 200],
    ["$patient.getAge() >= 6", 150],
  ])
    sql(
      `insert into concept_reference_range (concept_id, criteria, low_absolute, hi_absolute, uuid)
       select concept_id, '${criteria}', 0, ${hi}, uuid() from concept where uuid='${concept.uuid}'`,
    );
  return concept.uuid;
}
rows.push(
  row("4a value outside today's limits, in a group", () => [group([num("m1", 170, limited), num("m2", 80)])], (r) => [date(r)]),
  row("4b value outside today's limits, outside any group", () => [num("out", 170, limited), group([num("m2", 80)])], (r) => [date(r)]),
  row("4c the same, no group on the form", () => [num("out", 170, limited)], (r) => [date(r)]),
  row("4d in a group, the place changed", () => [group([num("m1", 170, limited)])], (r) => [
    ["place", enc(r), { location: elsewhere }],
  ]),
  row("4e control: within both limits, in a group", () => [group([num("m1", 140, limited)])], (r) => [date(r)]),
  row("4f control: a new 170 today", () => [num("out", 170, limited)], (r) => [
    ["add 170", enc(r), { obs: [num("new", 170, limited)] }],
  ]),
);

const places = (await must("GET", "/location?v=custom:(uuid,retired)&limit=50")).results;
elsewhere = places.find((l) => !l.retired && l.uuid !== LOCATION).uuid;
limited = await limitedConcept();
console.log(`visit dated ${VISIT}, corrected to ${NEW}`);
for (const r of rows) {
  if (ONLY && !ONLY.test(r.id)) continue;
  const outcomes = new Map();
  for (let i = 0; i < TRIES; i++) {
    let text;
    try {
      text = (await r.try()).join("\n");
    } catch (e) {
      text = `SCRIPT ERROR ${e.message}`;
    }
    outcomes.set(text, (outcomes.get(text) ?? 0) + 1);
  }
  console.log(`\n== ${r.id}`);
  for (const [text, n] of outcomes) console.log(`-- ${n} of ${TRIES}\n${text}`);
}
