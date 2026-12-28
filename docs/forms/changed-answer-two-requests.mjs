#!/usr/bin/env node
// The trial of changed-answer-trial.mjs taken further: every edit that changes the date or the
// location and anything else, sent as two requests (nested-groups-finding.md, section 17, part 3):
// the answers, diagnoses and orders first with no date, then the date and location alone. Its page
// is changed-answer-trial.md. Plain REST calls on the throwaway Docker test backend; made-up
// patients only; no engine code is run or changed. The helpers are those of the first script.
//
//   cd engine && harness/reset.sh && cd .. && node docs/forms/changed-answer-two-requests.mjs [tries]
//
// ONLY='^all-R7' runs the rows whose id matches; SHARD=0/4 runs every fourth row, so that several
// may run side by side. One line is printed for each row.
import console from "node:console";
import process from "node:process";
import { execFileSync } from "node:child_process";
import { BACKEND, newPatient } from "../../engine/harness/forms-fixtures.mjs";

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
  ].filter(Boolean);
  return {
    ok: res.status < 300,
    status: res.status,
    json,
    message: words.join("; ") || text,
  };
}
async function must(method, path, body) {
  const r = await rest(method, path, body);
  if (!r.ok)
    throw new Error(
      `${method} ${path} answered ${r.status}: ${r.message.slice(0, 300)}`,
    );
  return r.json;
}

// ---- The database, read and never written.
const COMPOSE = new URL(
  "../../engine/openmrs/docker-compose.yml",
  import.meta.url,
).pathname;
/** Every row the database holds for a made-up patient, asked in one call. */
function rowsOf(patient) {
  if (!/^[0-9a-f-]{36}$/.test(patient))
    throw new Error(`not an id: ${patient}`);
  const mine = `(select person_id from person where uuid='${patient}')`;
  const query = [
    `select 'obs', o.uuid, o.voided, c.uuid, o.value_numeric, v.uuid, o.value_text,
       o.value_datetime, g.uuid, o.form_namespace_and_path, o.obs_datetime
     from obs o join concept c on c.concept_id=o.concept_id
       left join concept v on v.concept_id=o.value_coded
       left join obs g on g.obs_id=o.obs_group_id
     where o.person_id=${mine}`,
    `select 'order', c.uuid from orders o join concept c on c.concept_id=o.concept_id
     where o.patient_id=${mine} and o.voided=0`,
    `select 'dx', c.uuid from encounter_diagnosis d join concept c on c.concept_id=d.diagnosis_coded
     where d.patient_id=${mine} and d.voided=0`,
    `select 'enc', e.encounter_datetime, l.uuid from encounter e
       join location l on l.location_id=e.location_id where e.patient_id=${mine} and e.voided=0`,
    `select 'who', p.uuid from encounter_provider ep join provider p on p.provider_id=ep.provider_id
       join encounter e on e.encounter_id=ep.encounter_id
     where e.patient_id=${mine} and ep.voided=0`,
  ].join(";");
  const out = execFileSync(
    "docker",
    [
      "compose",
      "-f",
      COMPOSE,
      "exec",
      "-T",
      "db",
      "mysql",
      "-uopenmrs",
      "-popenmrs",
      "-N",
      "-B",
    ].concat(["openmrs", "-e", query]),
    { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] },
  );
  const lines = out
    .split("\n")
    .filter(Boolean)
    .map((line) =>
      line.split("\t").map((cell) => (cell === "NULL" ? null : cell)),
    );
  const of = (tag) => lines.filter((l) => l[0] === tag).map((l) => l.slice(1));
  const obs = of("obs").map(
    ([uuid, voided, concept, num, coded, text, when, group, path, at]) => ({
      uuid,
      voided: voided !== "0",
      concept,
      value:
        num !== null
          ? Number(num)
          : (coded ?? text ?? (when === null ? null : when.slice(0, 10))),
      group,
      path: path === null ? null : path.replace(/^o4-forms\^(o4-forms-)?/, ""),
      at: at.slice(0, 10),
    }),
  );
  const first = (tag) =>
    of(tag)
      .map(([a]) => a)
      .sort();
  const [[dated, location]] = of("enc");
  return {
    obs,
    orders: first("order"),
    diagnoses: first("dx"),
    date: dated.slice(0, 10),
    location,
    providers: first("who"),
  };
}

// ---- Concepts and records (test dictionary and demo data of the test backend).
const NUM = [
  "286c7414-65d1-4f02-bb1b-7999defed9d1",
  "acc9eb87-37c7-4d02-a134-fdda9c2de74c",
  "af01544e-9712-4a10-97ac-344058795a74",
];
const CODED = "47c2e943-e6be-48ce-b0fb-3e0730957698";
const ANSWER = "5b1bf823-da30-4e23-a777-0d8ef93a6211";
const TEXT = "d9390b4c-11c5-4005-822e-d72dea27ba7f";
const DATE = "5096AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA"; // Return visit date
const TICKS = "a89ebbc2-1350-11df-a1f1-0026b9348838";
const TICK = [
  "a89eba46-1350-11df-a1f1-0026b9348838",
  "945f0a33-dd89-4ca4-9eb3-d74128a2adc8",
  "b858568f-c722-411d-85ca-97d46bc98b3c",
];
const GROUP = "95d42ff9-49e2-44ae-9e5c-731a2d25ec6a";
const OUTER = "04edb08f-d1fd-43ac-98b1-adc5e7d73ba1";
const INNER = "0d3da484-529f-43fb-89aa-1350554200b0";
const DIAGNOSIS = "116128AAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";
const DIAGNOSIS_2 = "137565AAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";
const TEST = "5497AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";
const TEST_2 = "a8908a16-1350-11df-a1f1-0026b9348838";
const ENCOUNTER_TYPE = "0e8230ce-bd1d-43f5-a863-cf44344fa4b0";
const ROLE = "240b26f9-dd88-4172-823d-4a8bfeb7841f";
const PROVIDER = "705f5791-07a7-44b8-932f-a81f3526fc98";
const PROVIDER_2 = "1fee2f21-82f3-4aab-8d87-f1cf19034649";
const LOCATION = "44c3efb0-2583-4c80-a79e-1f756a03c0a1";
const CARE_SETTING = "6f0c9a92-6f24-11e3-af88-005056821db0";
const DAY0 = "2026-03-12";
const EARLIER = "2026-03-09";
const OWN = "2026-02-10";

// ---- What an encounter is made of. A leaf: {name, path, concept, value, date?}; a group has
// `members` in place of a value. `name` is how a row of the table points at it.
const o = (name, concept, value, more = {}) => ({
  name,
  path: name,
  concept,
  value,
  ...more,
});
const g = (name, concept, members) => ({ name, path: name, concept, members });
const sent = (item) => ({
  concept: item.concept,
  formFieldNamespace: "o4-forms",
  formFieldPath: `o4-forms-${item.path}`,
  ...(item.members
    ? { groupMembers: item.members.map(sent) }
    : { value: item.value }),
  ...(item.date === undefined ? {} : { obsDatetime: item.date }),
});
const order = (concept, patient) => ({
  type: "testorder",
  concept,
  careSetting: CARE_SETTING,
  orderer: PROVIDER,
  patient,
});
const diagnosis = (concept) => ({
  diagnosis: { coded: concept },
  certainty: "CONFIRMED",
  rank: 1,
  formFieldNamespace: "o4-forms",
  formFieldPath: "o4-forms-dx",
});

// ---- What an encounter holds: the same answers outside any group, and the groups of the shape.
const LOCATION_2 = "8d9045ad-50f0-45b8-93c8-3ed4bce19dbf";
const flat = () => [
  o("num", NUM[0], 1),
  o("kept", NUM[1], 0),
  o("text", TEXT, "held text"),
  o("coded", CODED, ANSWER),
  o("day", DATE, "2026-04-01"),
  o("own", NUM[2], 1, { date: OWN }),
  o("tk0", TICKS, TICK[0], { path: "tk" }),
  o("tk1", TICKS, TICK[1], { path: "tk" }),
];
const plain = () =>
  g("grp", GROUP, [o("g-num", NUM[0], 1), o("g-text", TEXT, "in the group")]);
const rep = (i) =>
  g(`outer-${i}`, OUTER, [
    o(`o${i}-num`, NUM[0], i),
    o(`o${i}-text`, TEXT, `o${i}`),
  ]);
const nest = (i) =>
  g(`outer-${i}`, OUTER, [
    o(`o${i}-num`, NUM[0], i),
    g(`inner-${i}`, INNER, [
      o(`i${i}-num`, NUM[1], 1),
      o(`i${i}-text`, TEXT, `row ${i}`),
    ]),
  ]);
const SHAPES = {
  none: () => flat(),
  plain: () => [...flat(), plain()],
  repeating: () => [...flat(), rep(0), rep(1)],
  nested: () => [...flat(), nest(0), nest(1)],
  all: () => [...flat(), plain(), nest(0), nest(1)],
};

// ---- The table.
const rows = [];
const row = (id, shape, sending, change, more = {}) =>
  rows.push({
    id: `${shape}-${id}-${sending}`,
    shape,
    sending,
    change,
    date: EARLIER,
    ...more,
  });
const NUMBER = { num: 2 };
const dx = { dx: "replace" };
const swap = { test: "swap" };
const R = [
  ["R4", { ...dx, ...swap }],
  ["R5", swap],
  ["R6", dx],
  ["R7", {}],
];
// 'full': every kept answer voided and added in request 1, as the plan has it with the date taken
// out. 'lean': only the changed answers. 'today': identity and value, as sent today, both ways.
const NEW = ["full", "lean"];
for (const shape of Object.keys(SHAPES))
  for (const [id, more] of R)
    for (const s of NEW) row(id, shape, s, NUMBER, more);
const members = {
  plain: [
    ["member", { "g-num": 2 }],
    ["every", { "g-num": 2, "g-text": "changed too" }],
  ],
  repeating: [
    ["member", { "o0-num": 2 }],
    ["every", { "o0-num": 2, "o0-text": "changed" }],
  ],
  nested: [
    ["member", { "i1-num": 2 }],
    ["every", { "i1-num": 2, "i1-text": "changed" }],
  ],
};
for (const [shape, list] of Object.entries(members))
  for (const [id, change] of list)
    for (const s of NEW) {
      row(id, shape, s, change);
      row(`${id}+dx+test`, shape, s, change, { ...dx, ...swap });
    }
for (const [id, change] of [
  ["M1top", { "g-num": 2 }],
  ["M2top", { "g-num": 2, "g-text": "changed too" }],
  ["M3top", { "o0-num": 2 }],
  ["M4top", { "i1-num": 2 }],
])
  row(id, "all", "full", change, { place: "top", ...dx, ...swap });
for (const [id, change] of [
  ["text", { text: "changed text" }],
  ["coded", { coded: TICK[2] }],
  ["dateanswer", { day: "2026-05-02" }],
  ["tick", { tk1: TICK[2] }],
  ["own", { own: 2 }],
])
  for (const s of NEW) row(id, "all", s, change, { ...dx, ...swap });
for (const s of NEW) {
  row("date+location", "all", s, NUMBER, { location: LOCATION_2 });
  row("location", "all", s, NUMBER, { date: undefined, location: LOCATION_2 });
}
for (const shape of Object.keys(SHAPES))
  for (const s of ["today-full", "today-lean"]) row("R7", shape, s, NUMBER);
row("R4", "all", "today-lean", NUMBER, { ...dx, ...swap });
// Control: the same date and number in one request, as section 18's trial sent it, so that what
// the two requests avoid is seen by the same script on the same backend.
for (const shape of Object.keys(SHAPES))
  for (const s of ["single-full", "single-today"]) row("R7", shape, s, NUMBER);
// Control: the date alone, one request, as the engine sends it today.
for (const shape of Object.keys(SHAPES)) row("datealone", shape, "alone", {});

// ---- One POST, as editEncounter would build it.
function bodyOf(r, spec, ids) {
  const obs = [];
  const nested = new Map();
  const groups = new Map();
  const inside = (above, entry) => {
    const [outermost, ...others] = above;
    let list = nested.get(outermost);
    if (!list) nested.set(outermost, (list = []));
    for (const uuid of others) {
      let next = groups.get(uuid);
      if (!next) {
        groups.set(uuid, (next = []));
        list.push({ uuid, groupMembers: next });
      }
      list = next;
    }
    list.push(entry);
  };
  const walk = (items, above) => {
    for (const item of items) {
      if (item.members) {
        walk(item.members, [...above, ids.get(item.name)]);
        continue;
      }
      // planEdit, way (b): with a changed date every kept answer is a replacement too.
      if (!(item.name in r.change) && r.date === undefined) continue;
      const value = item.name in r.change ? r.change[item.name] : item.value;
      const into = (entry) =>
        above.length ? inside(above, entry) : obs.push(entry);
      if (r.old || (r.keptOld && !(item.name in r.change))) {
        into({
          uuid: ids.get(item.name),
          value,
          ...(item.date === undefined ? {} : { obsDatetime: item.date }),
        });
        continue;
      }
      const struck = { uuid: ids.get(item.name), voided: true };
      if (r.place === "top") obs.push(struck);
      else into(struck);
      into(sent({ ...item, value }));
    }
  };
  walk(spec, []);
  for (const [uuid, list] of nested) obs.push({ uuid, groupMembers: list });
  return obs;
}

/** The live observations in words: path, concept, value, the path of its group, its day. */
function meant(spec, change, day) {
  const out = [];
  const walk = (items, parent) => {
    for (const item of items) {
      if (item.members) {
        out.push(`${item.path} ${item.concept} group in=${parent}`);
        walk(item.members, item.path);
        continue;
      }
      const value = item.name in change ? change[item.name] : item.value;
      out.push(
        `${item.path} ${item.concept} ${value} in=${parent} at=${item.date ?? day}`,
      );
    }
  };
  walk(spec, "-");
  return out.sort();
}
function found(obs) {
  const byUuid = new Map(obs.map((each) => [each.uuid, each]));
  return obs
    .filter((each) => !each.voided)
    .map((each) => {
      const parent = each.group === null ? null : byUuid.get(each.group);
      const within = parent
        ? `${parent.path}${parent.voided ? "(voided)" : ""}`
        : "-";
      const path = String(each.path);
      return each.value === null
        ? `${path} ${each.concept} group in=${within}`
        : `${path} ${each.concept} ${each.value} in=${within} at=${each.at}`;
    })
    .sort();
}

const OBS = "uuid,concept:(uuid),value,voided,formFieldPath";
const VIEW = `custom:(obs:(${OBS},groupMembers:(${OBS},groupMembers:(${OBS}))))`;
/** The identities the read-back lists, as the engine takes them: unvoided, three deep. */
async function listedIds(uuid) {
  const { obs } = await must(
    "GET",
    `/encounter/${uuid}?v=${encodeURIComponent(VIEW)}`,
  );
  const out = [];
  const walk = (list) => {
    for (const each of list ?? []) {
      if (each.voided === true) continue;
      out.push(each.uuid);
      walk(each.groupMembers);
    }
  };
  walk(obs);
  return out.sort();
}

const differ = (a, b) => JSON.stringify(a) !== JSON.stringify(b);

async function once(r) {
  const patient = await newPatient("2");
  const spec = SHAPES[r.shape]();
  const { uuid } = await must("POST", "/encounter", {
    patient,
    encounterType: ENCOUNTER_TYPE,
    encounterDatetime: DAY0,
    location: LOCATION,
    encounterProviders: [{ provider: PROVIDER, encounterRole: ROLE }],
    obs: spec.map(sent),
    diagnoses: [diagnosis(DIAGNOSIS)],
    orders: [order(TEST_2, patient)],
  });
  const before = rowsOf(patient);
  const ids = new Map();
  const name = (items) => {
    for (const item of items) {
      const match = before.obs.filter(
        (x) =>
          x.path === item.path &&
          x.concept === item.concept &&
          (item.members !== undefined || x.value === item.value),
      );
      if (match.length !== 1)
        throw new Error(`setup: ${item.name} held ${match.length} times`);
      ids.set(item.name, match[0].uuid);
      if (item.members) name(item.members);
    }
  };
  name(spec);
  if (differ(found(before.obs), meant(spec, {}, DAY0)))
    throw new Error("setup: not as meant");
  const heldMain = await must(
    "GET",
    `/encounter/${uuid}?v=custom:(diagnoses:(uuid),orders:(uuid))`,
  );
  const notes = [];
  const refused = (which, answer, was) => {
    const now = rowsOf(patient);
    if (differ(now, was)) notes.push(`request ${which} refused and KEPT part`);
    notes.push(
      `request ${which}: ${answer.status} ${answer.message.replace(/\s+/g, " ").slice(0, 90)}`,
    );
  };

  let middle = before;
  if (r.sending !== "alone" && !r.sending.startsWith("single")) {
    const today = r.sending.startsWith("today");
    const obs = bodyOf(
      {
        change: r.change,
        date: r.sending.endsWith("full") ? EARLIER : undefined,
        old: today,
        place: r.place,
      },
      spec,
      ids,
    );
    const diagnoses = [
      ...(r.dx === "replace"
        ? [{ uuid: heldMain.diagnoses[0].uuid, voided: true }]
        : []),
      ...(r.dx ? [diagnosis(DIAGNOSIS_2)] : []),
    ];
    const orders = [
      ...(r.test === "swap"
        ? [{ uuid: heldMain.orders[0].uuid, voided: true }]
        : []),
      ...(r.test === "swap" ? [order(TEST, patient)] : []),
    ];
    const one = await rest("POST", `/encounter/${uuid}`, {
      obs,
      ...(diagnoses.length ? { diagnoses } : {}),
      ...(orders.length ? { orders } : {}),
    });
    if (!one.ok) {
      refused(1, one, before);
      return { one: false, two: false, meant: false, notes };
    }
    middle = rowsOf(patient);
    if (differ(found(middle.obs), meant(spec, r.change, DAY0)))
      notes.push("after request 1 the observations are not as meant");
  }
  // The one request of a control row carries the answers with the date.
  const together = r.sending.startsWith("single")
    ? {
        obs: bodyOf(
          { change: r.change, date: EARLIER, old: r.sending.endsWith("today") },
          spec,
          ids,
        ),
      }
    : {};
  const two = await rest("POST", `/encounter/${uuid}`, {
    ...together,
    ...(r.date === undefined ? {} : { encounterDatetime: r.date }),
    ...(r.location === undefined ? {} : { location: r.location }),
  });
  if (!two.ok) {
    refused(2, two, middle);
    return { one: true, two: false, meant: false, notes };
  }
  const after = rowsOf(patient);
  const day = r.date ?? DAY0;
  const wrong = [];
  const want = meant(spec, r.change, day);
  const got = found(after.obs);
  const byUuid = new Map(after.obs.map((each) => [each.uuid, each]));
  const live = after.obs.filter((each) => !each.voided);
  const orphans = live.filter(
    (each) => each.group !== null && byUuid.get(each.group).voided,
  );
  if (orphans.length)
    wrong.push(`${orphans.length} unvoided members under voided groups`);
  const missing = want.filter((x) => !got.includes(x));
  const extra = got.filter((x) => !want.includes(x));
  if (differ(want, got))
    wrong.push(
      `observations differ: ${missing.length} missing, ${extra.length} extra (first: ${missing[0] ?? "-"} / ${extra[0] ?? "-"})`,
    );
  const oldGroups = live.filter(
    (each) => each.value === null && each.at !== day,
  );
  if (oldGroups.length)
    wrong.push(`${oldGroups.length} live groups dated the old day`);
  for (const item of Object.keys(r.change))
    if (!byUuid.get(ids.get(item))?.voided)
      wrong.push(`the old ${item} is not voided`);
  if (differ(await listedIds(uuid), live.map((x) => x.uuid).sort()))
    wrong.push("the read-back lists other observations than are held");
  if (differ(after.orders, [r.test === "swap" ? TEST : TEST_2]))
    wrong.push("orders not as meant");
  if (differ(after.diagnoses, [r.dx === "replace" ? DIAGNOSIS_2 : DIAGNOSIS]))
    wrong.push("diagnoses not as meant");
  if (after.date !== day) wrong.push(`dated ${after.date}`);
  if (after.location !== (r.location ?? LOCATION))
    wrong.push("location not as meant");
  if (differ(after.providers, [PROVIDER])) wrong.push("provider not as meant");
  return {
    one: true,
    two: true,
    meant: wrong.length === 0,
    notes: [...notes, ...wrong],
  };
}

const [shard, shards] = (process.env.SHARD ?? "0/1").split("/").map(Number);
for (const [index, r] of rows.entries()) {
  if (index % shards !== shard || (ONLY && !ONLY.test(r.id))) continue;
  const count = { one: 0, two: 0, meant: 0 };
  const notes = new Map();
  for (let i = 0; i < TRIES; i++) {
    const result = await once(r);
    for (const key of Object.keys(count)) if (result[key]) count[key]++;
    // One example of each kind of note, and in how many tries it was seen.
    const seen = new Set();
    for (const each of result.notes) {
      const kind = each.replace(/\(first:.*/, "").replace(/\d+/g, "n");
      if (seen.has(kind)) continue;
      seen.add(kind);
      const at = notes.get(kind) ?? { example: each, tries: 0 };
      at.tries++;
      notes.set(kind, at);
    }
  }
  console.log(
    `${r.id}\tfirst ${r.sending === "alone" || r.sending.startsWith("single") ? "-" : count.one}\tsecond ${count.two}\tas meant ${count.meant}\tof ${TRIES}` +
      [...notes.values()]
        .map((n) => `\n\t- [${n.tries}] ${n.example}`)
        .join(""),
  );
}
