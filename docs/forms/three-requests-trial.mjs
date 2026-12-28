#!/usr/bin/env node
// The trial that nested-groups-finding.md, section 19, asks before way d is built: a changed
// answer sent in place (identity and value) with no diagnosis or order in its request, the
// diagnoses and orders next, and the date alone last. Its page is three-requests-trial.md. Plain
// REST calls, shaped as the engine's data layer shapes an edit today (editEncounter on the branch
// two-requests). No engine code is run or changed. For the throwaway Docker test backend only;
// every patient is made up.
//
//   cd engine && harness/reset.sh && cd .. && node docs/forms/three-requests-trial.mjs [tries]
//
// ONLY='^all-' runs the rows whose id matches; SHARD=0/4 runs every fourth row, so that several
// may run side by side. One line is printed for each row. Each request is judged from the
// database's rows for the patient, the voided too, and at the end also from the encounter as the
// REST read-back lists it. OPENMRS_URL: where the backend answers.
import console from "node:console";
import process from "node:process";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import {
  BACKEND,
  CASE_PATIENTS,
  newPatient,
} from "../../engine/harness/forms-fixtures.mjs";

const { fetch, AbortSignal } = globalThis;
const TRIES = Number(process.argv[2] ?? 20);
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
const num = (cell) => (cell === null ? null : Number(cell));
/** Every row the database holds for a made-up patient, asked in one call. */
function rowsOf(patient) {
  if (!/^[0-9a-f-]{36}$/.test(patient))
    throw new Error(`not an id: ${patient}`);
  const mine = `(select person_id from person where uuid='${patient}')`;
  const query = [
    `select 'obs', o.uuid, o.voided, c.uuid, o.value_numeric, v.uuid, o.value_text,
       o.value_datetime, g.uuid, o.form_namespace_and_path, o.obs_datetime, p.uuid,
       o.interpretation, r.obs_id, r.low_absolute, r.low_critical, r.low_normal, r.hi_normal,
       r.hi_critical, r.hi_absolute
     from obs o join concept c on c.concept_id=o.concept_id
       left join concept v on v.concept_id=o.value_coded
       left join obs g on g.obs_id=o.obs_group_id
       left join obs p on p.obs_id=o.previous_version
       left join obs_reference_range r on r.obs_id=o.obs_id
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
    ([
      uuid,
      voided,
      concept,
      number,
      coded,
      text,
      when,
      group,
      path,
      at,
      previous,
      mark,
      ranged,
      ...range
    ]) => ({
      uuid,
      voided: voided !== "0",
      concept,
      value:
        number !== null
          ? Number(number)
          : (coded ?? text ?? (when === null ? null : when.slice(0, 10))),
      group,
      path: path === null ? null : path.replace(/^o4-forms\^(o4-forms-)?/, ""),
      at: at.slice(0, 10),
      previous,
      mark,
      range: ranged === null ? null : range.map(num).join(","),
    }),
  );
  const first = (tag) =>
    of(tag)
      .map(([a]) => a)
      .sort();
  const [[dated, location]] = of("enc").length ? of("enc") : [["", null]];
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
/** CIEL 5087, pulse: the one number here, since the server holds ranges by age for it. */
const PULSE = "5087AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";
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

// ---- What an encounter is made of.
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
/** A version 7 UUID, which the engine gives a diagnosis added beside one kept at the same place. */
const v7 = () => {
  const time = Date.now().toString(16).padStart(12, "0");
  return `${time.slice(0, 8)}-${time.slice(8)}-7${randomUUID().slice(15)}`;
};

const flat = () => [
  o("num", PULSE, 70),
  o("kept", PULSE, 72),
  o("text", TEXT, "held text"),
  o("coded", CODED, ANSWER),
  o("day", DATE, "2026-04-01"),
  o("own", PULSE, 74, { date: OWN }),
  o("tk0", TICKS, TICK[0], { path: "tk" }),
  o("tk1", TICKS, TICK[1], { path: "tk" }),
];
const plain = () =>
  g("grp", GROUP, [o("g-num", PULSE, 76), o("g-text", TEXT, "in the group")]);
const rep = (i) =>
  g(`outer-${i}`, OUTER, [
    o(`o${i}-num`, PULSE, 80 + i),
    o(`o${i}-text`, TEXT, `o${i}`),
  ]);
const nest = (i) =>
  g(`outer-${i}`, OUTER, [
    o(`o${i}-num`, PULSE, 80 + i),
    g(`inner-${i}`, INNER, [
      o(`i${i}-num`, PULSE, 90 + i),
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

// ---- The table. Each changed number stays inside the adult normal range it was held in.
const KINDS = [
  ["number", { num: 75 }],
  ["text", { text: "changed text" }],
  ["coded", { coded: TICK[2] }],
  ["dateanswer", { day: "2026-05-02" }],
  ["tick", { tk1: TICK[2] }],
  ["own", { own: 77 }],
];
const MEMBERS = {
  none: [],
  plain: [["member-of-group", { "g-num": 78 }]],
  repeating: [["member-of-row", { "o0-num": 82 }]],
  nested: [
    ["member-of-group-in-row", { "i1-num": 93 }],
    ["member-of-row", { "o0-num": 82 }],
  ],
  all: [
    ["member-of-group", { "g-num": 78 }],
    ["member-of-group-in-row", { "i1-num": 93 }],
    ["member-of-row", { "o0-num": 82 }],
  ],
};
const rows = [];
const REPLACED = { dx: "replace", test: "swap" };
for (const shape of Object.keys(SHAPES))
  for (const [kind, change] of [...KINDS, ...MEMBERS[shape]]) {
    rows.push({ id: `${shape}-${kind}`, shape, change, ...REPLACED });
    rows.push({
      id: `${shape}-${kind}-date`,
      shape,
      change,
      date: EARLIER,
      ...REPLACED,
    });
  }
const NUMBER = { num: 75 };
const last = (id, more) =>
  rows.push({ id, shape: "all", change: NUMBER, ...more });
// The engine plans no change of provider together with a struck diagnosis (section 17).
last("provider-then-dx-added-test-swapped", {
  provider: true,
  dx: "add",
  test: "swap",
});
last("extra-provider-then-dx-replaced-test-swapped", {
  provider: true,
  ...REPLACED,
});
last("only-dx-added", { dx: "add" });
last("only-test-added", { test: "add" });
last("only-test-struck", { test: "strike" });

// Controls, not part of the verdict: the same edit in one request, to show the script sees a fault.
last("control-one-request-dx", { dx: "replace", single: true });
last("control-one-request-date", { date: EARLIER, single: true });

// ---- The engine's bodies.
const OBS = "uuid,concept:(uuid),value,obsDatetime,voided,formFieldPath";
const VIEW = `custom:(encounterDatetime,encounterProviders:(uuid),diagnoses:(uuid,voided),orders:(uuid,voided),obs:(${OBS},groupMembers:(${OBS},groupMembers:(${OBS}))))`;
const read = (uuid) =>
  must("GET", `/encounter/${uuid}?v=${encodeURIComponent(VIEW)}`);
/** The held observations flattened, as the data layer's heldFrom does. */
function flattened(raw) {
  const out = new Map();
  const take = (each, above) => {
    if (each.voided === true) return;
    const value =
      each.value !== null && typeof each.value === "object"
        ? each.value.uuid
        : each.value;
    out.set(each.uuid, { uuid: each.uuid, value, above });
    for (const member of each.groupMembers ?? [])
      take(member, [...above, each.uuid]);
  };
  for (const each of raw.obs) take(each, []);
  return out;
}
/** editEncounter's observations, for replacements only: a member inside its group, inside those. */
function obsOf(replace) {
  const obs = [];
  const nested = new Map();
  const groups = new Map();
  for (const { above, ...entry } of replace) {
    if (!above.length) {
      obs.push(entry);
      continue;
    }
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
  }
  for (const [uuid, groupMembers] of nested) obs.push({ uuid, groupMembers });
  return obs;
}
const leaves = (items) =>
  items.flatMap((item) => (item.members ? leaves(item.members) : [item]));

// ---- What is meant.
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
      return each.value === null
        ? `${each.path} ${each.concept} group in=${within}`
        : `${each.path} ${each.concept} ${each.value} in=${within} at=${each.at}`;
    })
    .sort();
}
const differ = (a, b) => JSON.stringify(a) !== JSON.stringify(b);

/** Everything wrong with what the database holds, after any of the requests. */
function judge(now, want, ids, change, spec) {
  const wrong = [];
  const byUuid = new Map(now.obs.map((each) => [each.uuid, each]));
  const live = now.obs.filter((each) => !each.voided);
  const orphans = live.filter(
    (each) => each.group !== null && byUuid.get(each.group).voided,
  );
  if (orphans.length)
    wrong.push(`${orphans.length} unvoided members under voided groups`);
  const got = found(now.obs);
  if (differ(want.obs, got)) {
    const missing = want.obs.filter((x) => !got.includes(x));
    const extra = got.filter((x) => !want.obs.includes(x));
    wrong.push(
      `observations differ: ${missing.length} missing, ${extra.length} extra, ${got.length - want.obs.length} more in number (first: ${missing[0] ?? "-"} / ${extra[0] ?? "-"})`,
    );
  }
  for (const key of ["orders", "diagnoses", "providers"])
    if (differ(now[key], want[key])) wrong.push(`${key} held ${now[key]}`);
  if (now.date !== want.date) wrong.push(`dated ${now.date}`);
  if (now.location !== LOCATION) wrong.push("location changed");
  // Every number, changed or not: its range and mark, and the way back to the old row.
  for (const item of leaves(spec)) {
    const old = byUuid.get(ids.get(item.name));
    const changed = item.name in change;
    const value = changed ? change[item.name] : item.value;
    const holds = live.filter(
      (each) =>
        each.path === item.path &&
        each.concept === item.concept &&
        each.value === value,
    );
    if (holds.length !== 1) continue; // already said above
    const [one] = holds;
    if (typeof value === "number") {
      if (old.range === null) wrong.push(`${item.name} had no range`);
      if (one.range !== old.range)
        wrong.push(`${item.name} range ${one.range}, was ${old.range}`);
      if (one.mark !== old.mark)
        wrong.push(`${item.name} mark ${one.mark}, was ${old.mark}`);
    }
    if (changed) {
      if (!old.voided) wrong.push(`the old ${item.name} is not voided`);
      let back = one.previous;
      let steps = 1;
      while (back !== null && back !== old.uuid) {
        back = byUuid.get(back).previous;
        steps++;
      }
      if (back === null)
        wrong.push(`${item.name} does not point back to the old one`);
      else if (steps > (want.date === DAY0 ? 1 : 2))
        wrong.push(`${item.name} is ${steps} steps from the old one`);
    }
  }
  return wrong;
}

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

  const raw = await read(uuid);
  const held = flattened(raw);
  // The changed answers first; with a changed date every kept answer is sent again, unchanged.
  const all = leaves(spec);
  const replacement = (item) => {
    const was = held.get(ids.get(item.name));
    return {
      uuid: was.uuid,
      value: item.name in r.change ? r.change[item.name] : was.value,
      ...(item.date === undefined ? {} : { obsDatetime: item.date }),
      above: was.above,
    };
  };
  const replace = [
    ...all.filter((item) => item.name in r.change),
    ...(r.date ? all.filter((item) => !(item.name in r.change)) : []),
  ].map(replacement);

  const one = {
    obs: obsOf(replace),
    ...(r.provider
      ? {
          encounterProviders: [
            { uuid: raw.encounterProviders[0].uuid, voided: true },
            { provider: PROVIDER_2, encounterRole: ROLE },
          ],
        }
      : {}),
  };
  const diagnoses = [
    ...(r.dx === "replace"
      ? [{ uuid: raw.diagnoses[0].uuid, voided: true }]
      : []),
    ...(r.dx
      ? [
          {
            ...(r.dx === "add" ? { uuid: v7() } : {}),
            ...diagnosis(DIAGNOSIS_2),
          },
        ]
      : []),
  ];
  const orders = [
    ...(r.test === "swap" || r.test === "strike"
      ? [{ uuid: raw.orders[0].uuid, voided: true }]
      : []),
    ...(r.test === "swap" || r.test === "add" ? [order(TEST, patient)] : []),
  ];
  const two = {
    ...(diagnoses.length ? { diagnoses } : {}),
    ...(orders.length ? { orders } : {}),
  };

  // What the record is to hold after each request.
  const obs = meant(spec, r.change, DAY0);
  const providers = [r.provider ? PROVIDER_2 : PROVIDER];
  const wantOrders = {
    swap: [TEST],
    add: [TEST, TEST_2],
    strike: [],
    undefined: [TEST_2],
  }[r.test].sort();
  const wantDx = {
    replace: [DIAGNOSIS_2],
    add: [DIAGNOSIS, DIAGNOSIS_2],
    undefined: [DIAGNOSIS],
  }[r.dx].sort();
  const first = {
    obs,
    orders: [TEST_2],
    diagnoses: [DIAGNOSIS],
    providers,
    date: DAY0,
  };
  const second = { ...first, orders: wantOrders, diagnoses: wantDx };
  const requests = [
    [one, first],
    [two, second],
    ...(r.date
      ? [
          [
            { encounterDatetime: r.date },
            { ...second, obs: meant(spec, r.change, r.date), date: r.date },
          ],
        ]
      : []),
  ];

  if (r.single) {
    // The answers, the diagnoses and orders and the date, all in the one request.
    const together = Object.assign({}, ...requests.map(([body]) => body));
    requests.splice(0, requests.length, [together, requests.at(-1)[1]]);
  }
  const notes = [];
  let was = before;
  let taken = 0;
  for (const [index, [body, want]] of requests.entries()) {
    const answer = await rest("POST", `/encounter/${uuid}`, body);
    const now = rowsOf(patient);
    if (!answer.ok) {
      if (differ(now, was))
        notes.push(`request ${index + 1} refused and KEPT part`);
      notes.push(
        `request ${index + 1}: ${answer.status} ${answer.message.replace(/\s+/g, " ").slice(0, 200)}`,
      );
      return { taken, of: requests.length, notes, meant: false };
    }
    taken++;
    for (const each of judge(now, want, ids, r.change, spec))
      notes.push(`after request ${index + 1}: ${each}`);
    // Rows made and at once voided: not asked about, counted so as to be said.
    const spare = now.obs.filter(
      (x) => x.voided && !was.obs.some((y) => y.uuid === x.uuid),
    ).length;
    if (spare)
      notes.push(`after request ${index + 1}: ${spare} new rows made voided`);
    was = now;
  }
  const listed = [...flattened(await read(uuid)).keys()].sort();
  const live = was.obs
    .filter((x) => !x.voided)
    .map((x) => x.uuid)
    .sort();
  if (differ(listed, live))
    notes.push("the read-back lists other observations than are held");
  return {
    taken,
    of: requests.length,
    notes,
    meant: notes.every((n) => n.endsWith("new rows made voided")),
  };
}

// ---- (ii) A child's pulse on a form 200 days old, the child in another age band today.
const DAY_MS = 86_400_000;
const day = (d) => d.toISOString().slice(0, 10);
function yearsAgo(years, days) {
  const d = new Date(Date.now() - days * DAY_MS);
  d.setUTCFullYear(d.getUTCFullYear() - years);
  return day(d);
}
async function child(r) {
  // Age on the visit's day, which is also the age the server judges the first saving by here.
  CASE_PATIENTS.age = {
    givenName: "Synthetic",
    familyName: "Formscaseage",
    gender: "M",
    birthdate: yearsAgo(5, 225),
  };
  const patient = await newPatient("age");
  const visit = day(new Date(Date.now() - 200 * DAY_MS));
  const make = (value, date, more = {}) =>
    must("POST", "/encounter", {
      patient,
      encounterType: ENCOUNTER_TYPE,
      encounterDatetime: date,
      location: LOCATION,
      encounterProviders: [{ provider: PROVIDER, encounterRole: ROLE }],
      obs: [sent(o("num", PULSE, value))],
      ...more,
    });
  const { uuid } = await make(113, visit, {
    diagnoses: [diagnosis(DIAGNOSIS)],
  });
  const { person } = await must(
    "GET",
    `/patient/${patient}?v=custom:(person:(uuid))`,
  );
  await must("POST", `/person/${person.uuid}`, {
    birthdate: yearsAgo(6, 60),
  });
  const raw = await read(uuid);
  const obsRow = () =>
    must(
      "GET",
      `/encounter/${uuid}?v=custom:(obs:(uuid,value,interpretation,referenceRange))`,
    ).then((e) => e.obs);
  const [held] = await obsRow();
  const [heldRow] = sqlObs(patient, held.uuid);
  const notes = [];
  let taken = 0;
  const bodies = [
    { obs: [{ uuid: held.uuid, value: 114 }] },
    {
      diagnoses: [
        { uuid: raw.diagnoses[0].uuid, voided: true },
        diagnosis(DIAGNOSIS_2),
      ],
    },
  ];
  for (const [index, body] of bodies.entries()) {
    const answer = await rest("POST", `/encounter/${uuid}`, body);
    if (!answer.ok) {
      notes.push(
        `request ${index + 1}: ${answer.status} ${answer.message.slice(0, 200)}`,
      );
      return { taken, of: 2, notes, meant: false };
    }
    taken++;
  }
  const now = rowsOf(patient);
  const [one, ...others] = now.obs.filter((x) => !x.voided);
  if (others.length || one.value !== 114) notes.push("observations differ");
  if (one.previous !== held.uuid)
    notes.push("does not point back to the old one");
  if (one.mark !== heldRow.mark || one.mark !== "NORMAL")
    notes.push(`mark ${one.mark}, was ${heldRow.mark}`);
  if (one.range === null || one.range !== heldRow.range)
    notes.push(`range ${one.range}, was ${heldRow.range}`);
  if (differ(now.diagnoses, [DIAGNOSIS_2])) notes.push("diagnoses differ");
  const right = notes.length === 0;
  // The control: the same value as a new observation today is judged by the other band.
  const other = await make(114, day(new Date()));
  const fresh = (
    await must(
      "GET",
      `/encounter/${other.uuid}?v=custom:(obs:(uuid,interpretation))`,
    )
  ).obs[0];
  const freshRow = rowsOf2(patient, fresh.uuid);
  r.said.add(
    `held ${one.mark} ${one.range}; a new 114 today ${freshRow.mark} ${freshRow.range}`,
  );
  if (freshRow.range === heldRow.range || freshRow.mark !== "HIGH")
    notes.push("control: today's band did not judge otherwise");
  return { taken, of: 2, notes, meant: right && notes.length === 0 };
}
/** One observation's row, where a patient has more than one encounter. */
function rowsOf2(patient, obs) {
  const [row] = sqlObs(patient, obs);
  return row;
}
function sqlObs(patient, obs) {
  if (!/^[0-9a-f-]{36}$/.test(obs)) throw new Error(`not an id: ${obs}`);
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
      "openmrs",
      "-e",
      `select o.interpretation, r.low_absolute, r.low_critical, r.low_normal, r.hi_normal,
         r.hi_critical, r.hi_absolute
       from obs o join obs_reference_range r on r.obs_id=o.obs_id where o.uuid='${obs}'`,
    ],
    { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] },
  );
  return out
    .split("\n")
    .filter(Boolean)
    .map((line) => line.split("\t"))
    .map(([mark, ...range]) => ({
      mark,
      range: range.map((c) => num(c === "NULL" ? null : c)).join(","),
    }));
}
rows.push({ id: "child-age-band", run: child, said: new Set() });

const [shard, shards] = (process.env.SHARD ?? "0/1").split("/").map(Number);
for (const [index, r] of rows.entries()) {
  if (index % shards !== shard || (ONLY && !ONLY.test(r.id))) continue;
  const taken = [0, 0, 0];
  let right = 0;
  let requests = 0;
  const notes = new Map();
  for (let i = 0; i < TRIES; i++) {
    const result = await (r.run ?? once)(r);
    requests = result.of;
    for (let n = 0; n < result.taken; n++) taken[n]++;
    if (result.meant) right++;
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
    `${r.id}\ttaken ${taken.slice(0, requests).join("/")}\tas meant ${right}\tof ${TRIES}` +
      [...notes.values()]
        .map((n) => `\n\t- [${n.tries}] ${n.example}`)
        .join("") +
      [...(r.said ?? [])].map((s) => `\n\t= ${s}`).join(""),
  );
}
