#!/usr/bin/env node
// The short further trial of nested-groups-finding.md, section 16 (two requests, answers first).
// Its page is two-request-trial.md. Plain REST calls, shaped as the engine's data layer shapes an
// edit (engine/packages/core/src/data/encounters.ts, editEncounter) and filled as its plan fills
// one when the date or location changes (engine/packages/forms/src/save/edit.ts, planEdit: every
// kept answer is sent again as a replacement by its own identity). No engine code is run or
// changed. For the throwaway Docker test backend only; every patient here is made up.
//
//   cd engine && harness/reset.sh && cd .. && node docs/forms/two-request-trial.mjs [tries] [out.json]
//
// ONLY='^X4' runs the scenarios whose id matches. One line is printed for each scenario.
// OPENMRS_URL: where the backend answers (default http://localhost:8080/openmrs).
//
// Extended for section 17's further short trial (its page is refusal-trial-3.md):
//   TRIAL=3 node docs/forms/two-request-trial.mjs [tries] [out.json]
// runs only those rows, at the end of this file. They also read the backend's database (read
// only), through `docker exec` on the container O4_DB (default openmrs-db-1).
import console from 'node:console';
import { execFileSync } from 'node:child_process';
import process from 'node:process';
import { writeFileSync } from 'node:fs';
import {
  BACKEND,
  TRIAGE_FORM_RECORD,
  newPatient,
  newVisit,
} from '../../engine/harness/forms-fixtures.mjs';

const { fetch, AbortSignal } = globalThis;
const TRIES = Number(process.argv[2] ?? 20);
const OUT = process.argv[3];
const ONLY = process.env.ONLY ? new RegExp(process.env.ONLY) : null;
const THIRD = process.env.TRIAL === '3';

async function rest(method, path, body) {
  const res = await fetch(`${BACKEND.base}/ws/rest/v1${path}`, {
    method,
    headers: {
      Authorization: BACKEND.authorization,
      'Content-Type': 'application/json',
      Accept: 'application/json',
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
  const message = json?.error?.message ?? text.slice(0, 200);
  return { ok: res.status < 300, status: res.status, json, message };
}
async function must(method, path, body) {
  const r = await rest(method, path, body);
  if (!r.ok) throw new Error(`${method} ${path} answered ${r.status}: ${r.message}`);
  return r.json;
}

// ---- Concepts and records (test dictionary and demo data of the test backend).
const NUM = [
  '286c7414-65d1-4f02-bb1b-7999defed9d1',
  'acc9eb87-37c7-4d02-a134-fdda9c2de74c',
  'af01544e-9712-4a10-97ac-344058795a74',
  'dd10a27d-6945-47c4-ab43-63ccbad93960',
  '1df71a8d-9eb6-40fd-9b94-317629b35ade',
];
const CODED = '47c2e943-e6be-48ce-b0fb-3e0730957698';
const CODED_ANSWER = '5b1bf823-da30-4e23-a777-0d8ef93a6211';
const TEXT = 'd9390b4c-11c5-4005-822e-d72dea27ba7f';
const TICKS = 'a89ebbc2-1350-11df-a1f1-0026b9348838';
const TICK = [
  'a89eba46-1350-11df-a1f1-0026b9348838',
  '945f0a33-dd89-4ca4-9eb3-d74128a2adc8',
  'b858568f-c722-411d-85ca-97d46bc98b3c',
];
const GROUP = '95d42ff9-49e2-44ae-9e5c-731a2d25ec6a'; // "ART peds adherence score"
const OUTER = '04edb08f-d1fd-43ac-98b1-adc5e7d73ba1';
const INNER = '0d3da484-529f-43fb-89aa-1350554200b0';
const DIAGNOSIS = '116128AAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';
const DIAGNOSIS_2 = '137565AAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';
const TEST = '5497AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'; // CD4 count
const TEST_2 = 'a8908a16-1350-11df-a1f1-0026b9348838'; // haemoglobin
const ENCOUNTER_TYPE = '0e8230ce-bd1d-43f5-a863-cf44344fa4b0';
const ROLE = '240b26f9-dd88-4172-823d-4a8bfeb7841f';
const PROVIDER = '705f5791-07a7-44b8-932f-a81f3526fc98';
const PROVIDER_2 = '1fee2f21-82f3-4aab-8d87-f1cf19034649';
const LOCATION = '44c3efb0-2583-4c80-a79e-1f756a03c0a1';
const LOCATION_2 = '8d9045ad-50f0-45b8-93c8-3ed4bce19dbf';
const CARE_SETTING = '6f0c9a92-6f24-11e3-af88-005056821db0';

const DAY0 = '2026-03-12';
const EARLIER = '2026-03-09';
const LATER = '2026-03-20';
const OWN = '2026-02-10';

// ---- What an encounter is made of. A held item is [name, path, concept, value, ownDate?], a
// group [name, path, concept, [items], ownDate?]; `name` is how an edit points at it.
const o = (name, concept, value, date) => ({
  name,
  path: `o4-forms-${name}`,
  concept,
  value,
  date,
});
const g = (name, concept, members, date) => ({
  name,
  path: `o4-forms-${name}`,
  concept,
  members,
  date,
});
const sent = (item) => ({
  concept: item.concept,
  formFieldNamespace: 'o4-forms',
  formFieldPath: item.path,
  ...(item.members ? { groupMembers: item.members.map(sent) } : { value: item.value }),
  ...(item.date === undefined ? {} : { obsDatetime: item.date }),
});
const order = (concept, patient) => ({
  type: 'testorder',
  concept,
  careSetting: CARE_SETTING,
  orderer: PROVIDER,
  patient,
});
const diagnosis = (concept, path, rank) => ({
  diagnosis: { coded: concept },
  certainty: 'CONFIRMED',
  rank,
  formFieldNamespace: 'o4-forms',
  formFieldPath: path,
});

// ---- Reading: everything that is compared, with every observation's own instant, members too.
const MEMBER = 'uuid,concept:(uuid),value,obsDatetime,voided,formFieldPath';
const VIEW =
  'custom:(uuid,encounterDatetime,location:(uuid),patient:(uuid),' +
  'encounterProviders:(uuid,voided,provider:(uuid),encounterRole:(uuid)),' +
  `obs:(${MEMBER},groupMembers:(${MEMBER},groupMembers:(${MEMBER}))),` +
  'diagnoses:(uuid,voided,diagnosis:(coded:(uuid)),certainty,rank,formFieldPath),' +
  'orders:(uuid,voided,action,concept:(uuid),orderer:(uuid),careSetting:(uuid),dateActivated,dateStopped))';

const read = (uuid) => must('GET', `/encounter/${uuid}?v=${encodeURIComponent(VIEW)}`);

const valueOf = (v) => (v !== null && typeof v === 'object' ? v.uuid : (v ?? null));
const live = (list) => (list ?? []).filter((each) => each.voided !== true);
const byJson = (a, b) => (JSON.stringify(a) < JSON.stringify(b) ? -1 : 1);

/** The encounter without identities, in one order: what two ways of saving must agree on. */
function shape(raw, started) {
  const one = (obs) => {
    const members = live(obs.groupMembers);
    return {
      path: obs.formFieldPath,
      concept: obs.concept.uuid,
      at: obs.obsDatetime,
      ...(members.length
        ? { members: members.map(one).sort(byJson) }
        : { value: valueOf(obs.value) }),
    };
  };
  return {
    date: raw.encounterDatetime,
    location: raw.location.uuid,
    providers: live(raw.encounterProviders)
      .map((p) => `${p.provider.uuid} ${p.encounterRole.uuid}`)
      .sort(),
    obs: live(raw.obs).map(one).sort(byJson),
    diagnoses: live(raw.diagnoses)
      .map((d) => [d.formFieldPath, d.diagnosis.coded.uuid, d.rank, d.certainty])
      .sort(byJson),
    orders: live(raw.orders)
      .filter((x) => x.action !== 'DISCONTINUE')
      .map((x) => [
        x.concept.uuid,
        x.orderer.uuid,
        x.careSetting.uuid,
        x.dateStopped ? 'stopped' : 'active',
        // An order's activation is either "when it was sent" or a date the server was given.
        Math.abs(Date.parse(x.dateActivated) - started) < 600_000 ? 'when sent' : x.dateActivated,
      ])
      .sort(byJson),
  };
}

/** The order the server lists things in, by place: rows of a repeating group and ticks. */
function listing(raw) {
  const one = (obs) =>
    live(obs.groupMembers).length
      ? `${obs.formFieldPath.slice(9)}[${live(obs.groupMembers).map(one).join(' ')}]`
      : `${obs.formFieldPath.slice(9)}${obs.concept.uuid === TICKS ? `=${TICK.indexOf(valueOf(obs.value))}` : ''}`;
  return live(raw.obs).map(one).join(' ');
}

/** Every held observation by name (a tick by name and value), with the groups it is in. */
function identities(raw, spec) {
  const found = new Map();
  const walk = (items, held, above) => {
    for (const item of items) {
      const match = held.find(
        (h) =>
          h.formFieldPath === item.path &&
          h.concept.uuid === item.concept &&
          (item.members !== undefined || valueOf(h.value) === item.value),
      );
      if (!match) throw new Error(`setup: ${item.name} is not held`);
      found.set(item.name, { uuid: match.uuid, item, above });
      if (item.members) walk(item.members, live(match.groupMembers), [...above, match.uuid]);
    }
  };
  walk(spec, live(raw.obs), []);
  return found;
}

// ---- The body of one POST, as editEncounter builds it.
function obsBody(voids, replaces, adds) {
  const obs = [];
  const voided = new Set(voids.map((v) => v.uuid));
  const struck = (uuid) => {
    const members = voids.filter((v) => v.group === uuid);
    return members.length
      ? { uuid, voided: true, groupMembers: members.map((m) => struck(m.uuid)) }
      : { uuid, voided: true };
  };
  for (const v of voids) if (v.group === null || !voided.has(v.group)) obs.push(struck(v.uuid));
  const nested = new Map();
  const groups = new Map();
  const inside = (above, entry) => {
    const [outermost, ...others] = above;
    let members = nested.get(outermost);
    if (!members) nested.set(outermost, (members = []));
    for (const uuid of others) {
      let next = groups.get(uuid);
      if (!next) {
        groups.set(uuid, (next = []));
        members.push({ uuid, groupMembers: next });
      }
      members = next;
    }
    members.push(entry);
  };
  for (const r of replaces) {
    const entry = {
      uuid: r.uuid,
      value: r.value,
      ...(r.date === undefined ? {} : { obsDatetime: r.date }),
    };
    if (r.above.length === 0) obs.push(entry);
    else inside(r.above, entry);
  }
  for (const a of adds) {
    if (a.above.length === 0) obs.push(sent(a.item));
    else inside(a.above, sent(a.item));
  }
  for (const [uuid, members] of nested) obs.push({ uuid, groupMembers: members });
  return obs;
}

/** One encounter as the scenario holds it, and the two halves of its edit. */
async function setup(sc, patient) {
  const whom = sc.ownPatient ? await newPatient('A') : patient;
  const made = await must('POST', '/encounter', {
    patient: whom,
    encounterType: ENCOUNTER_TYPE,
    encounterDatetime: sc.from ?? DAY0,
    location: LOCATION,
    encounterProviders: [{ provider: PROVIDER, encounterRole: ROLE }],
    obs: sc.held.map(sent),
    ...(sc.heldDiagnosis ? { diagnoses: [diagnosis(DIAGNOSIS, 'o4-forms-dx', 1)] } : {}),
    ...(sc.heldOrder ? { orders: [order(TEST_2, whom)] } : {}),
  });
  const uuid = made.uuid;
  const before = await read(uuid);
  const ids = identities(before, sc.held);
  const at = (name) => {
    const found = ids.get(name);
    if (!found) throw new Error(`no held ${name}`);
    return found;
  };
  const e = sc.edit;
  const voids = (e.void ?? []).map((name) => ({
    uuid: at(name).uuid,
    group: at(name).above.at(-1) ?? null,
  }));
  const changed = (e.replace ?? []).map(([name, value]) => ({
    uuid: at(name).uuid,
    above: at(name).above,
    value,
    ...(at(name).item.date === undefined ? {} : { date: at(name).item.date }),
  }));
  const named = new Set([...(e.void ?? []), ...(e.replace ?? []).map(([n]) => n)]);
  // planEdit, way (b): every kept answer that is not a group, again by its own identity.
  const again = [...ids.entries()]
    .filter(([name, x]) => !named.has(name) && x.item.members === undefined)
    .map(([, x]) => ({
      uuid: x.uuid,
      above: x.above,
      value: x.item.value,
      ...(x.item.date === undefined ? {} : { date: x.item.date }),
    }));
  const adds = (e.add ?? []).map(({ into, item }) => ({
    item,
    above: into === undefined ? [] : [...at(into).above, at(into).uuid],
  }));

  const beside = {};
  if (e.provider) {
    const rows = (
      await must(
        'GET',
        `/encounter/${uuid}/encounterprovider?includeAll=true&v=custom:(uuid,voided,provider:(uuid))`,
      )
    ).results;
    beside.encounterProviders = [
      { uuid: rows.find((r) => !r.voided).uuid, voided: true },
      { provider: PROVIDER_2, encounterRole: ROLE },
    ];
  }
  const dx = [
    ...(e.strikeDiagnosis ? [{ uuid: before.diagnoses[0].uuid, voided: true }] : []),
    ...(e.diagnosis ? [diagnosis(DIAGNOSIS_2, 'o4-forms-dx2', 2)] : []),
  ];
  if (dx.length) beside.diagnoses = dx;
  const orders = [
    ...(e.strikeOrder ? [{ uuid: before.orders[0].uuid, voided: true }] : []),
    ...(e.order ? [order(TEST, whom)] : []),
  ];
  if (orders.length) beside.orders = orders;

  const field = {
    ...(e.date === undefined ? {} : { encounterDatetime: e.date }),
    ...(e.location ? { location: LOCATION_2 } : {}),
  };
  const body = (replaces) => {
    const obs = obsBody(voids, replaces, adds);
    return { ...(obs.length ? { obs } : {}), ...beside };
  };
  return {
    uuid,
    before,
    field,
    single: { ...field, ...body([...changed, ...again]) },
    first: body(sc.without ? changed : [...changed, ...again]),
  };
}

// ---- What should be held after the edit, worked from the encounter as it was.
function expected(sc, before, started) {
  const e = sc.edit;
  const want = shape(before, started);
  const oldDate = want.date;
  const newDate = e.date === undefined ? oldDate : `${e.date}T00:00:00.000+0000`;
  if (e.location) want.location = LOCATION_2;
  want.date = newDate;
  const gone = new Set(e.void ?? []);
  const swap = new Map(e.replace ?? []);
  const instant = (date) => (date === undefined ? newDate : `${date}T00:00:00.000+0000`);
  const build = (items, parent) =>
    [
      ...items.filter((item) => !gone.has(item.name)).map((item) => ({ item, held: true })),
      ...(e.add ?? []).filter((a) => a.into === parent).map((a) => ({ item: a.item, held: false })),
    ]
      .map(({ item, held }) => {
        const members = item.members ? build(item.members, held ? item.name : null) : undefined;
        if (item.members && members.length === 0) return null;
        return {
          path: item.path,
          concept: item.concept,
          // A new group added whole: its members are its own items.
          at: instant(item.date),
          ...(members
            ? { members: members.sort(byJson) }
            : { value: swap.has(item.name) ? swap.get(item.name) : item.value }),
        };
      })
      .filter(Boolean)
      .sort(byJson);
  want.obs = build(sc.held, undefined);
  if (e.provider) want.providers = [`${PROVIDER_2} ${ROLE}`];
  if (e.strikeDiagnosis) want.diagnoses = [];
  if (e.diagnosis)
    want.diagnoses = [...want.diagnoses, ['o4-forms-dx2', DIAGNOSIS_2, 2, 'CONFIRMED']].sort(
      byJson,
    );
  if (e.strikeOrder) want.orders = [];
  if (e.order)
    want.orders = [...want.orders, [TEST, PROVIDER, CARE_SETTING, 'active', 'when sent']].sort(
      byJson,
    );
  return want;
}

// ---- The scenarios.
const numbers = () => [g('grp', GROUP, [o('n1', NUM[0], 1), o('n2', NUM[1], 0)])];
const mixed = () => [g('grp', GROUP, [o('c1', CODED, CODED_ANSWER), o('t1', TEXT, 'held text')])];
const nested = () => [
  g('outer', OUTER, [o('n1', NUM[0], 1), g('in1', INNER, [o('n2', NUM[1], 0)])]),
];
const art = () => [g('grp', GROUP, [o('assess', CODED, CODED_ANSWER)])];
const rows = () => [
  g('rep-0', GROUP, [o('a-0', NUM[0], 1), o('b-0', NUM[1], 0)]),
  g('rep-1', GROUP, [o('a-1', NUM[0], 0), o('b-1', NUM[1], 1)]),
  g('rep-2', GROUP, [o('a-2', NUM[0], 1), o('b-2', NUM[1], 1)]),
  g('ticks', OUTER, [
    { ...o('tk0', TICKS, TICK[0]), path: 'o4-forms-tk' },
    { ...o('tk1', TICKS, TICK[1]), path: 'o4-forms-tk' },
    { ...o('tk2', TICKS, TICK[2]), path: 'o4-forms-tk' },
  ]),
];
const into = (into, item) => ({ into, item });
const addNumber = [into('grp', o('new', NUM[2], 1))];
const all = ['n1', 'n2'];
const kinds = { all: ['n1', 'n2'], some: ['n1'], none: [] };
const mixedKinds = { all: ['c1', 't1'], some: ['c1'], none: [] };
const paed = {
  date: EARLIER,
  add: [
    ...[0, 1, 2, 3, 4].map((i) => into('grp', o(`score${i}`, NUM[i], i === 4 ? 2 : 1))),
    into(undefined, o('outside', TEXT, 'required answer')),
  ],
};
const innerGroup = {
  date: EARLIER,
  add: [into('outer', g('in2', INNER, [o('n3', NUM[2], 1)]))],
};
const extras = { provider: true, diagnosis: true, order: true };

const scenarios = [];
const sc = (id, title, held, edit, more = {}) => scenarios.push({ id, title, held, edit, ...more });

// Item 1 (and 2): the refused rows.
sc('A1', 'numbers; date; all voided, one number added', numbers(), {
  date: EARLIER,
  void: all,
  add: addNumber,
});
sc('A2', 'numbers; date; one voided, one added', numbers(), {
  date: EARLIER,
  void: kinds.some,
  add: addNumber,
});
sc('A3', 'numbers; date; none voided, one added', numbers(), { date: EARLIER, add: addNumber });
sc('A4', 'numbers; location only; none voided, one added', numbers(), {
  location: true,
  add: addNumber,
});
sc('A5', 'date; inner group added to a held outer group', nested(), innerGroup);
for (const [k, list] of Object.entries(mixedKinds))
  sc(`K-${k}`, `coded and text held; date; ${k} voided, number added`, mixed(), {
    date: EARLIER,
    void: list,
    add: addNumber,
  });
sc('P1', 'paediatric ART group (assessment held); date; five numbers added', art(), paed);
for (const [id, title, held, edit] of [
  ['A2n', 'A2', numbers(), { date: EARLIER, void: kinds.some, add: addNumber }],
  ['A3n', 'A3', numbers(), { date: EARLIER, add: addNumber }],
  ['A4n', 'A4', numbers(), { location: true, add: addNumber }],
  ['K-noneN', 'K-none', mixed(), { date: EARLIER, add: addNumber }],
  ['P1n', 'P1', art(), paed],
])
  sc(id, `${title}, first request without the unchanged answers`, held, edit, { without: true });

// Item 2: each observation's own date.
const dated = (date) => [
  g('grp', GROUP, [o('n1', NUM[0], 1, date), o('n2', NUM[1], 0)]),
  o('top', NUM[3], 1, date),
  o('plain', TEXT, 'no own date'),
];
const adds = (date) => [
  into('grp', o('new', NUM[2], 1)),
  into('grp', o('newOwn', NUM[4], 2, date)),
  into(undefined, o('topNew', CODED, CODED_ANSWER)),
  into(undefined, o('topOwn', '5497AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA', 350, date)),
];
sc('D1', 'own dates on another day, held and added', dated(OWN), { date: EARLIER, add: adds(OWN) });
sc('D2', 'own date = the NEW encounter date', dated(EARLIER), {
  date: EARLIER,
  add: adds(EARLIER),
});
sc('D3', 'own date = the OLD encounter date', dated(DAY0), { date: EARLIER, add: adds(DAY0) });
sc(
  'D4',
  'as D3, first request without the unchanged answers',
  dated(DAY0),
  {
    date: EARLIER,
    add: adds(DAY0),
  },
  { without: true },
);
sc(
  'D5',
  'held at a time of day, own dates on another day',
  dated(OWN),
  {
    date: EARLIER,
    add: adds(OWN),
  },
  { from: `${DAY0}T09:30:00.000+0000` },
);
sc('D6', 'own dates on another day; date moved later', dated(OWN), { date: LATER, add: adds(OWN) });

// Item 3: date and location in the second request.
for (const [id, held, edit] of [
  ['B1', numbers(), { void: all, add: addNumber }],
  ['B3', numbers(), { add: addNumber }],
  ['B5', nested(), innerGroup],
  ['BP', art(), paed],
])
  sc(id, `date and location; as ${{ B1: 'A1', B3: 'A3', B5: 'A5', BP: 'P1' }[id]}`, held, {
    ...edit,
    date: EARLIER,
    location: true,
  });

// Item 4: provider, diagnosis and test order in the first request.
sc(
  'X1',
  'provider, diagnosis, order; all voided; date',
  numbers(),
  {
    date: EARLIER,
    void: all,
    add: addNumber,
    ...extras,
  },
  { ownPatient: true },
);
sc(
  'X2',
  'provider, diagnosis, order; none voided; date and location',
  numbers(),
  {
    date: EARLIER,
    location: true,
    add: addNumber,
    ...extras,
  },
  { ownPatient: true },
);
sc(
  'X3',
  'as X2, date moved later',
  numbers(),
  {
    date: LATER,
    location: true,
    add: addNumber,
    ...extras,
  },
  { ownPatient: true },
);
sc(
  'X4',
  'held diagnosis and order struck, others added; date later',
  numbers(),
  {
    date: LATER,
    add: addNumber,
    ...extras,
    strikeDiagnosis: true,
    strikeOrder: true,
  },
  { ownPatient: true, heldDiagnosis: true, heldOrder: true },
);
sc(
  'X5',
  'held diagnosis and order kept; date later',
  numbers(),
  {
    date: LATER,
    add: addNumber,
  },
  { ownPatient: true, heldDiagnosis: true, heldOrder: true },
);

// Found while running item 4: which of the three, in ONE request, keeps the old dates.
for (const [id, title, extra] of [
  ['E0', 'nothing beside (control)', {}],
  ['E1', 'provider change alone', { provider: true }],
  ['E2', 'a diagnosis alone', { diagnosis: true }],
  ['E3', 'a test order alone', { order: true }],
])
  sc(
    id,
    `text added, no group; date; ${title}`,
    [o('plain', TEXT, 'held')],
    {
      date: EARLIER,
      add: [into(undefined, o('more', CODED, CODED_ANSWER))],
      ...extra,
    },
    { ownPatient: true },
  );

// Met beside item 4: a provider change and a diagnosis struck out in one request.
sc(
  'X6',
  'held diagnosis struck and provider changed, nothing else but a text',
  [o('plain', TEXT, 'held')],
  {
    add: [into(undefined, o('more', CODED, CODED_ANSWER))],
    provider: true,
    strikeDiagnosis: true,
  },
  { ownPatient: true, heldDiagnosis: true },
);

for (const [id, title, extra] of [
  ['X7', 'as X6 with the date', { date: LATER }],
  ['X8', 'as X6 with a held order struck and the date', { date: LATER, strikeOrder: true }],
])
  sc(
    id,
    title,
    [o('plain', TEXT, 'held')],
    {
      add: [into(undefined, o('more', CODED, CODED_ANSWER))],
      provider: true,
      strikeDiagnosis: true,
      ...extra,
    },
    { ownPatient: true, heldDiagnosis: true, heldOrder: true },
  );

// The 400 that changes something (X4), one ingredient left out at a time.
{
  const full = {
    date: LATER,
    add: [into(undefined, o('more', CODED, CODED_ANSWER))],
    provider: true,
    strikeDiagnosis: true,
    strikeOrder: true,
    diagnosis: true,
    order: true,
  };
  for (const [id, without] of [
    ['W0', null],
    ['W-prov', 'provider'],
    ['W-sdx', 'strikeDiagnosis'],
    ['W-sor', 'strikeOrder'],
    ['W-dx', 'diagnosis'],
    ['W-ord', 'order'],
    ['W-date', 'date'],
    ['W-obs', 'add'],
  ])
    sc(
      id,
      without ? `W0 without ${without}` : 'provider, diagnosis and order struck and added, date',
      [o('plain', TEXT, 'held')],
      Object.fromEntries(Object.entries(full).filter(([key]) => key !== without)),
      { ownPatient: true, heldDiagnosis: true, heldOrder: true },
    );
}

// Rows of a repeating group, and ticks.
sc('R1', 'three rows and three ticks; number added to row 2; date', rows(), {
  date: EARLIER,
  add: [into('rep-1', o('c-1', NUM[2], 1))],
});

// ---- Running.
const diffKeys = (a, b) =>
  Object.keys(a).filter((key) => JSON.stringify(a[key]) !== JSON.stringify(b[key]));

/** What a refused request changed all the same, if anything, by part of the encounter. */
function noteChange(half, before, after, started) {
  if (JSON.stringify(before) === JSON.stringify(after)) return;
  const parts = diffKeys(shape(before, started), shape(after, started));
  half.changedOnRefusal += 1;
  half.changed.add(parts.join(',') || 'identities only');
}

async function single(s, patient, out) {
  const started = Date.now();
  const x = await setup(s, patient);
  const answered = await rest('POST', `/encounter/${x.uuid}`, x.single);
  const after = await read(x.uuid);
  if (!answered.ok) {
    out.single.refused += 1;
    out.single.messages.add(`${answered.status} ${answered.message.slice(0, 90)}`);
    noteChange(out.single, x.before, after, started);
    return;
  }
  out.single.taken += 1;
  const got = shape(after, started);
  out.single.shapes.add(JSON.stringify(got));
  const off = diffKeys(expected(s, x.before, started), got);
  if (off.length) {
    out.single.unexpected.add(off.join(','));
    out.single.example ??= { want: expected(s, x.before, started), got };
  }
}

async function split(s, patient, out) {
  const started = Date.now();
  const x = await setup(s, patient);
  const one = await rest('POST', `/encounter/${x.uuid}`, x.first);
  const middle = await read(x.uuid);
  if (!one.ok) {
    out.split.firstRefused += 1;
    out.split.messages.add(`first: ${one.status} ${one.message.slice(0, 90)}`);
    noteChange(out.split, x.before, middle, started);
    return;
  }
  if (
    middle.encounterDatetime !== x.before.encounterDatetime ||
    middle.location.uuid !== x.before.location.uuid
  )
    out.split.firstMovedFields += 1;
  // The first read-back: the answers meant, still under the old date and location.
  const meant = expected(
    { ...s, edit: { ...s.edit, date: undefined, location: false } },
    x.before,
    started,
  );
  const midOff = diffKeys(meant, shape(middle, started));
  if (midOff.length) out.split.firstUnexpected.add(midOff.join(','));
  const two = await rest('POST', `/encounter/${x.uuid}`, x.field);
  const after = await read(x.uuid);
  if (!two.ok) {
    out.split.secondRefused += 1;
    out.split.messages.add(`second: ${two.status} ${two.message.slice(0, 90)}`);
    noteChange(out.split, middle, after, started);
    return;
  }
  out.split.taken += 1;
  const got = shape(after, started);
  out.split.shapes.add(JSON.stringify(got));
  const off = diffKeys(expected(s, x.before, started), got);
  if (off.length) {
    out.split.unexpected.add(off.join(','));
    out.split.example ??= { want: expected(s, x.before, started), got };
  }
  if (listing(await read(x.uuid)) !== listing(after)) out.split.unstableReads += 1;
  // Order of listing: before the date change (as the first request left it) and after it.
  out.split.listings.add(`${listing(middle)}  ->  ${listing(after)}`);
  if (listing(middle) !== listing(after)) out.split.reordered += 1;
}

const patient = await newPatient('A');
const results = [];
for (const s of scenarios) {
  if (THIRD || (ONLY && !ONLY.test(s.id))) continue;
  const out = {
    id: s.id,
    title: s.title,
    single: {
      taken: 0,
      refused: 0,
      changedOnRefusal: 0,
      changed: new Set(),
      messages: new Set(),
      shapes: new Set(),
      unexpected: new Set(),
    },
    split: {
      taken: 0,
      firstRefused: 0,
      secondRefused: 0,
      changedOnRefusal: 0,
      changed: new Set(),
      firstMovedFields: 0,
      reordered: 0,
      unstableReads: 0,
      messages: new Set(),
      shapes: new Set(),
      unexpected: new Set(),
      firstUnexpected: new Set(),
      listings: new Set(),
    },
  };
  for (let i = 0; i < TRIES; i += 1) await single(s, patient, out);
  for (let i = 0; i < TRIES; i += 1) await split(s, patient, out);
  // Item 2: what two requests leave, against what a taken single request leaves.
  const one = [...out.single.shapes];
  const two = [...out.split.shapes];
  out.same =
    one.length === 0 ? 'no single taken' : two.every((x) => one.includes(x)) ? 'same' : 'DIFFERS';
  if (out.same === 'DIFFERS') {
    const [a, b] = [JSON.parse(one[0]), JSON.parse(two.find((x) => !one.includes(x)))];
    out.difference = Object.fromEntries(
      diffKeys(a, b).map((k) => [k, { single: a[k], split: b[k] }]),
    );
  }
  out.shapesSeen = { single: one.length, split: two.length };
  for (const half of [out.single, out.split]) delete half.shapes;
  results.push(out);
  console.log(
    `${s.id.padEnd(8)} single ${out.single.taken}/${TRIES} taken | split ${out.split.taken}/${TRIES} taken, ` +
      `refused ${out.split.firstRefused}+${out.split.secondRefused} | ${out.same} | ` +
      `unexpected: single ${[...out.single.unexpected].join(';') || '-'} split ${[...out.split.unexpected].join(';') || '-'} ` +
      `first ${[...out.split.firstUnexpected].join(';') || '-'} | reordered ${out.split.reordered}`,
  );
  if (OUT)
    writeFileSync(
      OUT,
      JSON.stringify(results, (key, value) => (value instanceof Set ? [...value] : value), 1),
    );
}

// ---- Section 17's further short trial (TRIAL=3).

const NO_SUCH = '00000000-0000-0000-0000-000000000000';
const OVER = '5085AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'; // systolic pressure, the server's limit is 250
const AGAIN = '2026-03-05';

/** Every row the database holds for one patient, the voided too: what a request left behind. */
function rows3(patient) {
  if (!/^[0-9a-f-]{36}$/.test(patient)) throw new Error('not a patient id');
  const id = `(select person_id from person where uuid='${patient}')`;
  const sql = [
    `select 'encounter', encounter_id, voided, encounter_datetime, location_id from encounter where patient_id=${id}`,
    `select 'obs', obs_id, voided, obs_datetime, encounter_id from obs where person_id=${id}`,
    `select 'order', order_id, voided, order_action, date_stopped from orders where patient_id=${id}`,
    `select 'diagnosis', diagnosis_id, voided, encounter_id, diagnosis_coded from encounter_diagnosis where patient_id=${id}`,
    `select 'provider', p.encounter_provider_id, p.voided, p.provider_id, p.encounter_id from encounter_provider p join encounter e using (encounter_id) where e.patient_id=${id}`,
  ].join(' union all ');
  return execFileSync(
    'docker',
    [
      'exec',
      process.env.O4_DB ?? 'openmrs-db-1',
      'mariadb',
      '-uopenmrs',
      '-popenmrs',
      'openmrs',
      '-N',
      '-B',
      '-e',
      sql,
    ],
    { encoding: 'utf8' },
  )
    .split('\n')
    .filter(Boolean)
    .sort();
}
const countRows = (rows) => {
  const n = {};
  for (const row of rows) n[row.split('\t')[0]] = (n[row.split('\t')[0]] ?? 0) + 1;
  return n;
};

/** A new patient with one saved encounter. */
async function make3(held, { diagnoses = [], orders = [] } = {}) {
  const patient = await newPatient('A');
  const made = await must('POST', '/encounter', {
    patient,
    encounterType: ENCOUNTER_TYPE,
    encounterDatetime: DAY0,
    location: LOCATION,
    encounterProviders: [{ provider: PROVIDER, encounterRole: ROLE }],
    obs: held.map(sent),
    ...(diagnoses.length ? { diagnoses } : {}),
    ...(orders.length ? { orders: orders.map((c) => order(c, patient)) } : {}),
  });
  return { patient, uuid: made.uuid };
}

/** The provider rows as the data layer's providerChange builds them: every row is read first. */
async function providerRows(uuid, to) {
  const rows = (
    await must(
      'GET',
      `/encounter/${uuid}/encounterprovider?includeAll=true&v=custom:(uuid,voided,provider:(uuid),encounterRole:(uuid),auditInfo)`,
    )
  ).results;
  const struck = rows
    .filter((r) => r.voided && r.provider.uuid === to)
    .sort((a, b) => a.auditInfo.dateCreated.localeCompare(b.auditInfo.dateCreated));
  return [
    { uuid: rows.find((r) => !r.voided).uuid, voided: true },
    struck[0] ? { uuid: struck[0].uuid, voided: false } : { provider: to, encounterRole: ROLE },
  ];
}

/** One save of an edit: what to send from the encounter as read now, and what should then be held. */
async function save3(x, step, note) {
  const before = await read(x.uuid);
  const rowsBefore = rows3(x.patient);
  const started = Date.now();
  const e = step.edit;
  const body = {};
  const want = shape(before, started);
  if (e.provider) {
    body.encounterProviders = await providerRows(x.uuid, e.provider);
    want.providers = [`${e.provider} ${ROLE}`];
  }
  if (e.strikeDx !== undefined || e.addDx) {
    const found = before.diagnoses.find((d) => !d.voided && d.diagnosis.coded.uuid === e.strikeDx);
    if (e.strikeDx !== undefined && !found) throw new Error('setup: no diagnosis to strike');
    body.diagnoses = [
      ...(found ? [{ uuid: found.uuid, voided: true }] : []),
      ...(e.addDx ? [diagnosis(...e.addDx)] : []),
    ];
    want.diagnoses = [
      ...want.diagnoses.filter((d) => d[1] !== e.strikeDx),
      ...(e.addDx ? [[e.addDx[1], e.addDx[0], e.addDx[2], 'CONFIRMED']] : []),
    ].sort(byJson);
  }
  if (e.strikeOrder) {
    const found = before.orders.find((o) => !o.voided && o.concept.uuid === e.strikeOrder);
    if (!found) throw new Error('setup: no order to strike');
    body.orders = [{ uuid: found.uuid, voided: true }];
    want.orders = want.orders.filter((o) => o[0] !== e.strikeOrder);
  }
  if (e.addOrder) {
    body.orders = [...(body.orders ?? []), order(e.addOrder, x.patient)];
    want.orders = [
      ...want.orders,
      [e.addOrder, PROVIDER, CARE_SETTING, 'active', 'when sent'],
    ].sort(byJson);
  }
  const answered = await rest('POST', `/encounter/${x.uuid}`, body);
  const after = await read(x.uuid);
  if (answered.ok) {
    note.taken += 1;
    const off = diffKeys(want, shape(after, started));
    if (off.length) note.unexpected.add(off.join(','));
  } else {
    note.refused += 1;
    note.messages.add(`${answered.status} ${answered.message.slice(0, 160)}`);
    if (JSON.stringify(rows3(x.patient)) !== JSON.stringify(rowsBefore)) {
      note.partKept += 1;
      note.changed.add(diffKeys(shape(before, started), shape(after, started)).join(',') || 'rows');
    }
  }
}
const tally = () => ({
  taken: 0,
  refused: 0,
  partKept: 0,
  unexpected: new Set(),
  changed: new Set(),
  messages: new Set(),
});

/** Item 1: saves in sequence, and the one-request edits that try the stop's condition. */
function item1() {
  const DX = [DIAGNOSIS, 'o4-forms-dx', 1];
  const DX2 = [DIAGNOSIS_2, 'o4-forms-dx', 1];
  const SECOND = [DIAGNOSIS_2, 'o4-forms-dx2', 2];
  const one = { diagnoses: [diagnosis(...DX)], orders: [TEST_2] };
  const two = { diagnoses: [diagnosis(...DX), diagnosis(...SECOND)], orders: [TEST_2] };
  const prov = { provider: PROVIDER_2 };
  const full = { strikeDx: DIAGNOSIS, addDx: DX2, strikeOrder: TEST_2, addOrder: TEST };
  const row = (id, title, held, steps) => ({ id, title, held, steps });
  return [
    row('1a-full', 'provider alone; then diagnosis replaced, order struck and added', one, [
      ['provider alone', prov],
      ['diagnosis replaced, order struck and added', full],
      ['provider changed back', { provider: PROVIDER }],
    ]),
    row('1a-struck', 'provider alone; then diagnosis struck alone', one, [
      ['provider alone', prov],
      ['diagnosis struck', { strikeDx: DIAGNOSIS }],
    ]),
    row('1b-struck', 'diagnosis struck alone (none left); then provider alone', one, [
      ['diagnosis struck', { strikeDx: DIAGNOSIS }],
      ['provider alone', prov],
    ]),
    row('1b-replaced', 'diagnosis replaced; then provider alone', one, [
      ['diagnosis replaced', { strikeDx: DIAGNOSIS, addDx: DX2 }],
      ['provider alone', prov],
    ]),
    row('1b-one-left', 'one of two diagnoses struck; then provider alone', two, [
      ['diagnosis struck', { strikeDx: DIAGNOSIS }],
      ['provider alone', prov],
    ]),
    row('1b-full', 'diagnosis replaced, order struck and added; then provider alone', one, [
      ['diagnosis replaced, order struck and added', full],
      ['provider alone', prov],
    ]),
    row('1c-control', 'ONE request: provider, diagnosis struck', one, [
      ['together', { ...prov, strikeDx: DIAGNOSIS }],
    ]),
    row('1c-replaced', 'ONE request: provider, diagnosis replaced at the same place', one, [
      ['together', { ...prov, strikeDx: DIAGNOSIS, addDx: DX2 }],
    ]),
    row('1c-added', 'ONE request: provider, diagnosis added', one, [
      ['together', { ...prov, addDx: SECOND }],
    ]),
  ];
}

async function run1(r) {
  const notes = r.steps.map(([name]) => ({ step: name, ...tally() }));
  for (let i = 0; i < TRIES; i += 1) {
    const x = await make3([o('plain', TEXT, 'held')], r.held);
    for (const [j, [, edit]] of r.steps.entries()) await save3(x, { edit }, notes[j]);
  }
  return { id: r.id, title: r.title, steps: notes };
}

/** Item 2: a new form, refused. */
function item2() {
  const dx = (concept, more = {}) => ({ ...diagnosis(concept, 'o4-forms-dx', 1), ...more });
  const obs = {
    fine: () => [sent(o('n', NUM[0], 1))],
    'number over the limit': () => [sent(o('n', NUM[0], 1)), sent(o('bp', OVER, 999))],
    'concept the server lacks': () => [sent(o('n', NUM[0], 1)), sent(o('x', NO_SUCH, 1))],
    "coded answer not the question's": () => [sent(o('c', CODED, TEST))],
  };
  const loads = {
    observations: {},
    diagnosis: { dx: () => [dx(DIAGNOSIS)] },
    'test order': { ord: (p) => [order(TEST, p)] },
    'diagnosis and order': { dx: () => [dx(DIAGNOSIS)], ord: (p) => [order(TEST, p)] },
  };
  const rows = [
    {
      id: '2-control',
      cause: 'none (must be taken)',
      load: 'diagnosis and order',
      obs: obs.fine,
      ...loads['diagnosis and order'],
    },
  ];
  let n = 0;
  for (const cause of Object.keys(obs).filter((k) => k !== 'fine'))
    for (const [load, extra] of Object.entries(loads))
      rows.push({ id: `2-${(n += 1)}`, cause, load, obs: obs[cause], ...extra });
  const bad = (p, extra) => ({ ...order(TEST, p), ...extra });
  const more = [
    [
      'diagnosis: certainty the server lacks',
      'diagnosis and order',
      { dx: () => [dx(DIAGNOSIS, { certainty: 'MAYBE' })], ord: (p) => [order(TEST, p)] },
    ],
    [
      'diagnosis: second of two, path too long',
      'two diagnoses and order',
      {
        dx: () => [dx(DIAGNOSIS), dx(DIAGNOSIS_2, { rank: 2, formFieldPath: 'x'.repeat(400) })],
        ord: (p) => [order(TEST, p)],
      },
    ],
    [
      'order: test the server lacks',
      'diagnosis and order',
      { dx: () => [dx(DIAGNOSIS)], ord: (p) => [bad(p, { concept: NO_SUCH })] },
    ],
    [
      'order: second of two, test the server lacks',
      'diagnosis and two orders',
      { dx: () => [dx(DIAGNOSIS)], ord: (p) => [order(TEST_2, p), bad(p, { concept: NO_SUCH })] },
    ],
    [
      'order: orderer the server lacks',
      'diagnosis and order',
      { dx: () => [dx(DIAGNOSIS)], ord: (p) => [bad(p, { orderer: NO_SUCH })] },
    ],
    [
      'diagnosis: no rank',
      'diagnosis and order',
      { dx: () => [dx(DIAGNOSIS, { rank: undefined })], ord: (p) => [order(TEST, p)] },
    ],
  ];
  for (const [cause, load, extra] of more)
    rows.push({ id: `2-${(n += 1)}`, cause, load, obs: obs.fine, ...extra });
  rows.push({
    id: '2-visit',
    cause: 'number over the limit, under a visit, sent as an instant',
    load: 'diagnosis and order',
    obs: obs['number over the limit'],
    visit: true,
    ...loads['diagnosis and order'],
  });
  return rows;
}

async function run2(r) {
  const out = {
    id: r.id,
    cause: r.cause,
    load: r.load,
    ...tally(),
    found: 0,
    orders: 0,
    diagnoses: 0,
    leftRows: {},
  };
  for (let i = 0; i < TRIES; i += 1) {
    const patient = await newPatient('A');
    const visit = r.visit ? await newVisit(patient) : undefined;
    const instant = r.visit ? new Date(Math.floor(Date.now() / 1000) * 1000).toISOString() : DAY0;
    const answered = await rest('POST', '/encounter', {
      patient,
      encounterType: ENCOUNTER_TYPE,
      form: TRIAGE_FORM_RECORD,
      encounterDatetime: instant,
      location: LOCATION,
      encounterProviders: [{ provider: PROVIDER, encounterRole: ROLE }],
      obs: r.obs(),
      ...(visit ? { visit } : {}),
      ...(r.dx ? { diagnoses: r.dx() } : {}),
      ...(r.ord ? { orders: r.ord(patient) } : {}),
    });
    if (answered.ok) out.taken += 1;
    else {
      out.refused += 1;
      out.messages.add(`${answered.status} ${answered.message.slice(0, 160)}`);
    }
    // The look, as findAt asks it, then the patient's orders and diagnoses asked for directly.
    const at = r.visit ? instant : `${DAY0}T00:00:00.000+0000`;
    const q = new URLSearchParams({
      patient,
      encounterType: ENCOUNTER_TYPE,
      fromdate: at,
      todate: at,
      v: VIEW,
    });
    out.found += (await must('GET', `/encounter?${q}`)).results.length;
    out.orders += (await must('GET', `/order?patient=${patient}&includeAll=true`)).results.length;
    out.diagnoses += (
      await must('GET', `/patientdiagnoses?patientUuid=${patient}&fromDate=2020-01-01&v=full`)
    ).results.length;
    for (const [k, v] of Object.entries(countRows(rows3(patient))))
      out.leftRows[k] = (out.leftRows[k] ?? 0) + v;
  }
  return out;
}

/** Item 3: an edit that adds one order and strikes another, refused for an ordinary cause. */
function item3() {
  const rows = [];
  const causes = ['number over the limit', 'concept the server lacks', 'test the server lacks'];
  for (const cause of causes)
    for (const [shapeName, resend, date] of [
      ['answers only', false, false],
      ['first of two (kept answers sent again)', true, false],
      ['one request with the date', true, true],
    ])
      rows.push({ id: `3-${rows.length + 1}`, cause, shape: shapeName, resend, date });
  for (const [cause, date] of [
    ['number over the limit', false],
    ['number over the limit', true],
  ])
    rows.push({
      id: `3-${rows.length + 1}`,
      cause,
      shape: `with a diagnosis replaced${date ? ' and the date' : ''}`,
      resend: true,
      date,
      dx: true,
    });
  // One ingredient at a time, under the same 400: what is kept when only one thing is struck.
  for (const [only, shapeName] of [
    ['strike order', 'strikes an order, adds none'],
    ['add order', 'adds an order, strikes none'],
    ['strike diagnosis', 'strikes a diagnosis, no order'],
    ['strike answer', 'strikes an answer, no order'],
  ])
    rows.push({
      id: `3-${rows.length + 1}`,
      cause: 'number over the limit',
      shape: shapeName,
      resend: false,
      date: false,
      only,
    });
  // And with the date in the same request: what decides that the new date is kept.
  for (const [only, shapeName] of [
    ['strike order', 'the date; strikes an order, adds none'],
    ['add order', 'the date; adds an order, strikes none'],
    ['no order', 'the date; no order struck or added'],
  ])
    rows.push({
      id: `3-${rows.length + 1}`,
      cause: 'number over the limit',
      shape: shapeName,
      resend: true,
      date: true,
      only,
    });
  rows.push({
    id: '3-control',
    cause: 'none (must be taken)',
    shape: 'first of two',
    resend: true,
    date: false,
  });
  return rows;
}

async function run3(r) {
  const out = {
    id: r.id,
    cause: r.cause,
    shape: r.shape,
    ...tally(),
    struckOrderGone: 0,
    newOrderHeld: 0,
    answerGone: 0,
    diagnosisGone: 0,
  };
  for (let i = 0; i < TRIES; i += 1) {
    const held = numbers();
    const x = await make3(held, {
      orders: [TEST_2],
      diagnoses:
        r.dx || r.only === 'strike diagnosis' ? [diagnosis(DIAGNOSIS, 'o4-forms-dx', 1)] : [],
    });
    const before = await read(x.uuid);
    const rowsBefore = rows3(x.patient);
    const ids = identities(before, held);
    const started = Date.now();
    const again = r.resend
      ? ['n1', 'n2'].map((name) => {
          const at = ids.get(name);
          return { uuid: at.uuid, above: at.above, value: at.item.value };
        })
      : [];
    const added =
      r.cause === 'number over the limit'
        ? o('bp', OVER, 999)
        : r.cause === 'concept the server lacks'
          ? o('x', NO_SUCH, 1)
          : o('new', NUM[2], 1);
    const newOrder = order(TEST, x.patient);
    if (r.cause === 'test the server lacks') newOrder.concept = NO_SUCH;
    const body = {
      ...(r.date ? { encounterDatetime: EARLIER } : {}),
      obs: obsBody(
        r.only === 'strike answer'
          ? [{ uuid: ids.get('n1').uuid, group: ids.get('grp').uuid }]
          : [],
        again,
        [{ item: added, above: [] }],
      ),
      orders: [{ uuid: before.orders[0].uuid, voided: true }, newOrder],
      ...(r.dx
        ? {
            diagnoses: [
              { uuid: before.diagnoses[0].uuid, voided: true },
              diagnosis(DIAGNOSIS_2, 'o4-forms-dx', 1),
            ],
          }
        : {}),
    };
    if (r.only) {
      if (r.only === 'strike order') body.orders = [body.orders[0]];
      else if (r.only === 'add order') body.orders = [body.orders[1]];
      else delete body.orders; // 'no order', and the strikes of a diagnosis or an answer
      if (r.only === 'strike diagnosis')
        body.diagnoses = [{ uuid: before.diagnoses[0].uuid, voided: true }];
    }
    const answered = await rest('POST', `/encounter/${x.uuid}`, body);
    const after = await read(x.uuid);
    const now = shape(after, started);
    const orderedNow = now.orders.map((each) => each[0]);
    if (!orderedNow.includes(TEST_2)) out.struckOrderGone += 1;
    if (orderedNow.includes(TEST)) out.newOrderHeld += 1;
    if (
      shape(before, started).obs[0].members.length >
      (now.obs.find((each) => each.members)?.members.length ?? 0)
    )
      out.answerGone += 1;
    if (
      shape(before, started).diagnoses.some((d) => d[1] === DIAGNOSIS) &&
      !now.diagnoses.some((d) => d[1] === DIAGNOSIS)
    )
      out.diagnosisGone += 1;
    if (answered.ok) out.taken += 1;
    else {
      out.refused += 1;
      out.messages.add(`${answered.status} ${answered.message.slice(0, 160)}`);
      const rowsAfter = rows3(x.patient);
      if (JSON.stringify(rowsAfter) !== JSON.stringify(rowsBefore)) {
        out.partKept += 1;
        out.changed.add(
          diffKeys(shape(before, started), shape(after, started)).join(',') || 'rows',
        );
      }
    }
  }
  return out;
}

/** Item 4: an observation's own date set back after the form's date was changed. */
async function run4(r) {
  const out = {
    id: r.id,
    title: r.title,
    ...tally(),
    moved: 0,
    keptAfterSetBack: 0,
    keptAfterSecondChange: 0,
  };
  for (let i = 0; i < TRIES; i += 1) {
    const held = [
      g('grp', GROUP, [o('n1', NUM[0], 1, DAY0), o('n2', NUM[1], 0)]),
      o('top', NUM[3], 1, DAY0),
      o('text', TEXT, 'dated text', DAY0),
      o('plain', CODED, CODED_ANSWER),
    ];
    const x = await make3(held);
    const own = ['n1', 'top', 'text'];
    // The date change: alone is one request; with an added answer it is two, answers first.
    if (r.withAnswer) {
      const before = await read(x.uuid);
      const ids = identities(before, held);
      const again = [...ids.entries()]
        .filter(([, v]) => !v.item.members)
        .map(([, v]) => ({ uuid: v.uuid, above: v.above, value: v.item.value }));
      await must('POST', `/encounter/${x.uuid}`, {
        obs: obsBody([], again, [{ item: o('more', NUM[2], 1), above: [] }]),
      });
    }
    await must('POST', `/encounter/${x.uuid}`, { encounterDatetime: EARLIER });
    const changed = await read(x.uuid);
    const ids = identities(changed, held);
    const instants = (raw) => {
      const found = identities(raw, held);
      const all = [];
      const walk = (list) => {
        for (const each of live(list)) {
          all.push(each);
          walk(each.groupMembers);
        }
      };
      walk(raw.obs);
      return Object.fromEntries(
        [...found.entries()]
          .filter(([, v]) => !v.item.members)
          .map(([name, v]) => [name, all.find((a) => a.uuid === v.uuid).obsDatetime]),
      );
    };
    const moved = instants(changed);
    if (own.every((name) => moved[name].startsWith(EARLIER))) out.moved += 1;
    // The later edit: each own date set back, the value as it was.
    const replaces = own.map((name) => {
      const at = ids.get(name);
      return { uuid: at.uuid, above: at.above, value: at.item.value, date: DAY0 };
    });
    const answered = await rest('POST', `/encounter/${x.uuid}`, { obs: obsBody([], replaces, []) });
    if (!answered.ok) {
      out.refused += 1;
      out.messages.add(`${answered.status} ${answered.message.slice(0, 160)}`);
      continue;
    }
    out.taken += 1;
    const back = instants(await read(x.uuid));
    if (
      own.every((name) => back[name].startsWith(DAY0)) &&
      ['n2', 'plain'].every((n) => back[n].startsWith(EARLIER))
    )
      out.keptAfterSetBack += 1;
    else out.unexpected.add(JSON.stringify(back));
    // And once more: does the date set back stay through another change of the form's date?
    await must('POST', `/encounter/${x.uuid}`, { encounterDatetime: AGAIN });
    const last = instants(await read(x.uuid));
    if (
      own.every((name) => last[name].startsWith(DAY0)) &&
      ['n2', 'plain'].every((n) => last[n].startsWith(AGAIN))
    )
      out.keptAfterSecondChange += 1;
    else out.unexpected.add(JSON.stringify(last));
  }
  return out;
}

if (THIRD) {
  const all = [];
  const runs = [
    ...item1().map((r) => [r.id, () => run1(r)]),
    ...item2().map((r) => [r.id, () => run2(r)]),
    ...item3().map((r) => [r.id, () => run3(r)]),
    ...[
      { id: '4-alone', title: 'date changed alone', withAnswer: false },
      { id: '4-answers', title: 'date changed with an added answer', withAnswer: true },
    ].map((r) => [r.id, () => run4(r)]),
  ];
  const plain = (key, value) => (value instanceof Set ? [...value] : value);
  for (const [id, go] of runs) {
    if (ONLY && !ONLY.test(id)) continue;
    const out = await go();
    all.push(out);
    console.log(JSON.stringify(out, plain));
    if (OUT) writeFileSync(OUT, JSON.stringify(all, plain, 1));
  }
}
