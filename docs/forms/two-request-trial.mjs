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
import console from 'node:console';
import process from 'node:process';
import { writeFileSync } from 'node:fs';
import { BACKEND, newPatient } from '../../engine/harness/forms-fixtures.mjs';

const { fetch, AbortSignal } = globalThis;
const TRIES = Number(process.argv[2] ?? 20);
const OUT = process.argv[3];
const ONLY = process.env.ONLY ? new RegExp(process.env.ONLY) : null;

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
  if (ONLY && !ONLY.test(s.id)) continue;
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
