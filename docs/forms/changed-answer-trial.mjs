#!/usr/bin/env node
// The trial of nested-groups-finding.md, section 18, part 1: a changed answer sent as the held
// observation voided and a new observation added. Its page is changed-answer-trial.md. Plain REST
// calls, shaped as the engine's data layer shapes an edit (editEncounter) and filled as its plan
// fills one (planEdit: when the date changes, every kept answer is a replacement too). No engine
// code is run or changed. For the throwaway Docker test backend only; every patient is made up.
//
//   cd engine && harness/reset.sh && cd .. && node docs/forms/changed-answer-trial.mjs [tries]
//
// ONLY='^R4' runs the rows whose id matches. One line is printed for each row. Each try is judged
// from the database's rows for its patient, before and after, the voided too, and from the
// encounter as the REST read-back lists it. OPENMRS_URL: where the backend answers.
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
function sql(query) {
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
  return out
    .split("\n")
    .filter(Boolean)
    .map((line) =>
      line.split("\t").map((cell) => (cell === "NULL" ? null : cell)),
    );
}

/** Every row the database holds for a made-up patient. */
function rowsOf(patient) {
  if (!/^[0-9a-f-]{36}$/.test(patient))
    throw new Error(`not an id: ${patient}`);
  const mine = `(select person_id from person where uuid='${patient}')`;
  const obs = sql(
    `select o.uuid, o.voided, c.uuid, o.value_numeric, v.uuid, o.value_text, o.value_datetime,
       g.uuid, o.form_namespace_and_path, o.obs_datetime
     from obs o join concept c on c.concept_id=o.concept_id
       left join concept v on v.concept_id=o.value_coded
       left join obs g on g.obs_id=o.obs_group_id
     where o.person_id=${mine}`,
  ).map(([uuid, voided, concept, num, coded, text, when, group, path, at]) => ({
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
  }));
  const orders = sql(
    `select c.uuid, o.voided, o.order_action from orders o join concept c on c.concept_id=o.concept_id
     where o.patient_id=${mine}`,
  )
    .filter(([, voided]) => voided === "0")
    .map(([concept]) => concept)
    .sort();
  const diagnoses = sql(
    `select c.uuid, d.voided from encounter_diagnosis d join concept c on c.concept_id=d.diagnosis_coded
     where d.patient_id=${mine}`,
  )
    .filter(([, voided]) => voided === "0")
    .map(([concept]) => concept)
    .sort();
  const [[dated]] = sql(
    `select encounter_datetime from encounter where patient_id=${mine} and voided=0`,
  );
  const providers = sql(
    `select p.uuid from encounter_provider ep join provider p on p.provider_id=ep.provider_id
       join encounter e on e.encounter_id=ep.encounter_id
     where e.patient_id=${mine} and ep.voided=0`,
  )
    .map(([uuid]) => uuid)
    .sort();
  return { obs, orders, diagnoses, date: dated.slice(0, 10), providers };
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

/** What every encounter of the table holds. */
const held = () => [
  o("num", NUM[0], 1),
  o("kept", NUM[1], 0),
  o("text", TEXT, "held text"),
  o("coded", CODED, ANSWER),
  o("day", DATE, "2026-04-01"),
  o("own", NUM[2], 1, { date: OWN }),
  o("tk0", TICKS, TICK[0], { path: "tk" }),
  o("tk1", TICKS, TICK[1], { path: "tk" }),
  g("grp", GROUP, [o("g-num", NUM[0], 1), o("g-text", TEXT, "in the group")]),
  // Two rows of a repeating group, each with a row of a group inside it.
  ...[0, 1].map((i) =>
    g(`outer-${i}`, OUTER, [
      o(`o${i}-num`, NUM[0], i),
      g(`inner-${i}`, INNER, [
        o(`i${i}-num`, NUM[1], 1),
        o(`i${i}-text`, TEXT, `row ${i}`),
      ]),
    ]),
  ),
];

// ---- The table.
const rows = [];
const row = (id, title, change, more = {}) =>
  rows.push({ id, title, change, ...more });
const NUMBER = { num: 2 };
const dx = { dx: "replace" };
const swap = { test: "swap" };
const date = { date: EARLIER };

row("R1", "number; diagnosis replaced", NUMBER, dx);
row("R2", "number; diagnosis replaced; test swapped", NUMBER, {
  ...dx,
  ...swap,
});
row("R3", "number; test swapped", NUMBER, swap);
row("R4", "date; number; diagnosis replaced; test swapped", NUMBER, {
  ...date,
  ...dx,
  ...swap,
});
row("R5", "date; number; test swapped", NUMBER, { ...date, ...swap });
row("R6", "date; number; diagnosis replaced", NUMBER, { ...date, ...dx });
row("R7", "date; number", NUMBER, date);
row(
  "R8",
  "provider saved alone; then number, diagnosis replaced, test swapped",
  NUMBER,
  {
    providerFirst: true,
    ...dx,
    ...swap,
  },
);

const kinds = [
  ["number", NUMBER],
  ["text", { text: "changed text" }],
  ["coded", { coded: TICK[2] }],
  ["date answer", { day: "2026-05-02" }],
  ["tick list", { tk1: TICK[2] }],
  ["answer with its own date", { own: 2 }],
];
kinds.forEach(([name, change], i) => {
  if (name !== "number") {
    row(`K${i}a`, `${name} alone`, change);
    row(`K${i}b`, `${name}; diagnosis replaced; test swapped`, change, {
      ...dx,
      ...swap,
    });
    row(`K${i}c`, `date; ${name}; diagnosis replaced; test swapped`, change, {
      ...date,
      ...dx,
      ...swap,
    });
  }
});
row("A1", "number alone", NUMBER);
row("S1", "number; diagnosis added", NUMBER, { dx: "add" });
row("S2", "number; test added", NUMBER, { test: "add" });
row("S3", "number; test struck", NUMBER, { test: "strike" });

const members = [
  ["member of a held group", { "g-num": 2 }],
  ["every member of a group", { "g-num": 2, "g-text": "changed too" }],
  ["member of a row of a repeating group", { "o0-num": 2 }],
  ["member of a group inside a row", { "i1-num": 2 }],
];
members.forEach(([name, change], i) => {
  for (const place of ["inside", "top"]) {
    const where =
      place === "inside"
        ? "struck inside its group"
        : "struck at the top level";
    const t = place === "inside" ? "i" : "t";
    row(`M${i + 1}${t}a`, `${name}, ${where}; alone`, change, { place });
    row(
      `M${i + 1}${t}b`,
      `${name}, ${where}; diagnosis replaced; test swapped`,
      change,
      {
        place,
        ...dx,
        ...swap,
      },
    );
    row(
      `M${i + 1}${t}c`,
      `date; ${name}, ${where}; diagnosis replaced; test swapped`,
      change,
      {
        place,
        ...date,
        ...dx,
        ...swap,
      },
    );
  }
});
// The fault as it is today, for comparison: the identity with the new value.
// Diagnostic, not part of the verdict: with a date change, only the changed answer voided and added,
// each unchanged one sent again by identity as today.
for (const [id, more] of [
  ["D4", { ...dx, ...swap }],
  ["D5", swap],
  ["D6", dx],
  ["D7", {}],
])
  row(
    id,
    `as ${id.replace("D", "R")}, unchanged answers resent by identity`,
    NUMBER,
    {
      ...date,
      ...more,
      keptOld: true,
      diagnostic: true,
    },
  );
row("F0", "as R7, the encounter holding no group", NUMBER, {
  ...date,
  groups: 0,
  diagnostic: true,
});
row("F1", "as R7, one plain group and no rows", NUMBER, {
  ...date,
  groups: 1,
  diagnostic: true,
});
row("O7", "as sent today: date; number", NUMBER, { ...date, old: true });
row("O1", "as sent today: number; diagnosis replaced", NUMBER, {
  ...dx,
  old: true,
});
row("O3", "as sent today: number; test swapped", NUMBER, {
  ...swap,
  old: true,
});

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
  // `groups`: how many of the three top-level groups the encounter holds (none, or the plain one).
  const spec = held().filter(
    (each) => !each.members || (r.groups ?? 3) > (each.name === "grp" ? 0 : 1),
  );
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
  let before = rowsOf(patient);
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
    `/encounter/${uuid}?v=custom:(diagnoses:(uuid),orders:(uuid),encounterProviders:(uuid))`,
  );
  if (r.providerFirst) {
    const first = await rest("POST", `/encounter/${uuid}`, {
      encounterProviders: [
        { uuid: heldMain.encounterProviders[0].uuid, voided: true },
        { provider: PROVIDER_2, encounterRole: ROLE },
      ],
    });
    if (!first.ok)
      return {
        taken: false,
        status: first.status,
        message: first.message,
        wrong: [],
      };
    before = rowsOf(patient);
  }

  const obs = bodyOf(r, spec, ids);
  const diagnoses = [
    ...(r.dx === "replace"
      ? [{ uuid: heldMain.diagnoses[0].uuid, voided: true }]
      : []),
    ...(r.dx ? [diagnosis(DIAGNOSIS_2)] : []),
  ];
  const orders = [
    ...(r.test === "swap" || r.test === "strike"
      ? [{ uuid: heldMain.orders[0].uuid, voided: true }]
      : []),
    ...(r.test === "swap" || r.test === "add" ? [order(TEST, patient)] : []),
  ];
  const answer = await rest("POST", `/encounter/${uuid}`, {
    ...(r.date === undefined ? {} : { encounterDatetime: r.date }),
    obs,
    ...(diagnoses.length ? { diagnoses } : {}),
    ...(orders.length ? { orders } : {}),
  });
  const after = rowsOf(patient);
  const wrong = [];
  if (!answer.ok) {
    if (differ(after, before)) {
      const kept = ["obs", "orders", "diagnoses", "date"].filter((k) =>
        differ(after[k], before[k]),
      );
      wrong.push(`refused, and kept: ${kept.join(", ")}`);
    }
    return {
      taken: false,
      status: answer.status,
      message: answer.message,
      wrong,
    };
  }

  const day = r.date ?? DAY0;
  const want = meant(spec, r.change, day);
  const got = found(after.obs);
  if (differ(want, got)) {
    const missing = want.filter((x) => !got.includes(x));
    const extra = got.filter((x) => !want.includes(x));
    wrong.push(
      `observations: missing [${missing.join(" | ")}] extra [${extra.join(" | ")}]`,
    );
    if (!missing.length && !extra.length)
      wrong.push("an observation is held twice");
  }
  const now = new Map(after.obs.map((each) => [each.uuid, each]));
  for (const item of Object.keys(r.change))
    if (!now.get(ids.get(item))?.voided)
      wrong.push(`the old ${item} is not voided`);
  const added = after.obs.filter(
    (x) => !before.obs.some((y) => y.uuid === x.uuid),
  );
  const spare = added.filter((x) => x.voided).length;
  if (spare) wrong.push(`${spare} new rows made and voided`);
  if (r.date === undefined) {
    const live = added.filter((x) => !x.voided).length;
    if (live !== Object.keys(r.change).length)
      wrong.push(`${live} new observations`);
  }
  if (
    differ(
      await listedIds(uuid),
      after.obs
        .filter((x) => !x.voided)
        .map((x) => x.uuid)
        .sort(),
    )
  )
    wrong.push("the read-back lists other observations than are held");
  const wantOrders =
    r.test === "strike" ? [] : r.test === "swap" ? [TEST] : [TEST_2];
  if (r.test === "add") wantOrders.push(TEST);
  if (differ(after.orders, wantOrders.sort()))
    wrong.push(`orders held ${after.orders}`);
  const wantDx = r.dx === "replace" ? [DIAGNOSIS_2] : [DIAGNOSIS];
  if (r.dx === "add") wantDx.push(DIAGNOSIS_2);
  if (differ(after.diagnoses, wantDx.sort()))
    wrong.push(`diagnoses held ${after.diagnoses}`);
  if (after.date !== day) wrong.push(`dated ${after.date}`);
  if (differ(after.providers, [r.providerFirst ? PROVIDER_2 : PROVIDER]))
    wrong.push(`providers ${after.providers}`);
  return { taken: true, status: answer.status, wrong };
}

let bad = 0;
for (const r of rows) {
  if (ONLY && !ONLY.test(r.id)) continue;
  let taken = 0;
  let right = 0;
  const notes = new Set();
  for (let i = 0; i < TRIES; i++) {
    const result = await once(r);
    if (result.taken) taken++;
    else
      notes.add(
        `${result.status} ${result.message.replace(/\s+/g, " ").slice(0, 160)}`,
      );
    if (result.taken && result.wrong.length === 0) right++;
    for (const each of result.wrong) notes.add(each);
  }
  if (!r.old && !r.diagnostic && right !== TRIES) bad++;
  console.log(
    `${r.id}\t${r.title}\ttaken ${taken}/${TRIES}\tas meant ${right}/${TRIES}` +
      [...notes]
        .slice(0, 4)
        .map((n) => `\n\t- ${n}`)
        .join(""),
  );
}
console.log(
  bad === 0
    ? "every row sent the new way: taken and as meant"
    : `${bad} rows did not pass`,
);
