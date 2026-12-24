// Test orders on the Docker backend (specs/o4-forms-s6-amendment.md, S6-Oc to S6-Ok and part 5's
// two cases as mended in part 0a; the design note, section 20, item 3).
// Written by session 6D from those two alone; the engine's and the data layer's code was not read.
// The form is "Lab", POC Lab Order v1.3. Pending until item 3 is built. The checks read the server
// with their own requests; every patient is made up and removed. An order cannot be purged, only
// struck out: harness/reset.sh removes what these leave.
import { describe, expect, test } from 'vitest';
import {
  create,
  editVisit,
  fixtures6,
  laboratoryBegins,
  laboratoryList,
  listed,
  ordersOf,
  planEditOf,
  planFor,
  readBack,
  restOk,
  withVisit,
  type RawOrder,
  type Visit,
} from '../../forms/support/s6-backend.js';
import { anotherProvider } from '../../forms/support/backend.js';
import { marks } from '../../forms/support/forms.js';
import {
  CARE_SETTING,
  CD4,
  CREATININE,
  HPV,
  VIRAL_LOAD,
  WOMAN_B,
  choice,
  engine,
  labJson,
  labModel,
  stopsOf,
  type Answers,
} from '../../forms/support/s6.js';

const by = (id: string, label: string): Answers => ({ [id]: choice(labJson, id, label) });
const TWO: Answers = {
  order1: [VIRAL_LOAD, CREATININE],
  ...by('vljust', 'Follow up VL'),
  ...by('followupCategory', 'Routine VL'),
};
const CD4_WHY = by('cd4just', 'Baseline for new client');
const onLab = <T>(fn: (v: Visit) => Promise<T>): Promise<T> => withVisit('A', 'lab', labModel, fn);
const saved = async (v: Visit, more: Answers = {}): Promise<string> =>
  (await create(await planFor(v, [{ ...TWO, ...more }]))).uuid;
const of = (orders: RawOrder[], concept: string): RawOrder => {
  const found = orders.filter((o) => o.concept === concept);
  if (found.length !== 1 || !found[0]) throw new Error(`${String(found.length)} of ${concept}`);
  return found[0];
};
const sorted = (...concepts: string[]): string[] => [...concepts].sort();
const day = (offset: number, from: string): string =>
  new Date(Date.parse(`${from}T00:00:00Z`) + offset * 86_400_000).toISOString().slice(0, 10);

describe('test orders on the backend', () => {
  test(
    's6-Oc: one request: two orders once each, by the form’s provider; no observation or group for them',
    marks('s6-Oc'),
    () =>
      onLab(async (v) => {
        const orderer = await anotherProvider();
        const plan = await planFor(v, [{ ...TWO, provider: orderer }]);
        const { uuid, sent } = await create(plan);
        expect((sent.body as { orders: unknown }).orders).toEqual(
          [VIRAL_LOAD, CREATININE].map((concept) => ({
            type: 'testorder',
            concept,
            careSetting: CARE_SETTING,
            orderer,
            patient: v.patient,
          })),
        );
        const held = await ordersOf(uuid);
        expect(held.map((o) => o.concept).sort()).toEqual(sorted(VIRAL_LOAD, CREATININE));
        expect(new Set(held.map((o) => `${o.orderer} ${o.careSetting}`))).toEqual(
          new Set([`${orderer} ${CARE_SETTING}`]),
        );
        expect((await listed(uuid)).obs.map((o) => o.path).sort()).toEqual([
          'o4-forms-followupCategory',
          'o4-forms-vljust',
        ]);
        const back = await readBack(uuid);
        expect(back.orders).toHaveLength(2);
        for (const o of back.orders ?? [])
          expect([o.orderer, o.careSetting, o.begun, o.orderNumber]).toEqual([
            orderer,
            CARE_SETTING,
            false,
            of(held, o.concept).number,
          ]);
        expect(engine.compareSaved(plan, back)).toEqual({ same: true });
        expect(await laboratoryList(v.patient)).toEqual(sorted(VIRAL_LOAD, CREATININE));
      }),
  );

  test(
    's6-Od: a visit dated 10 days ago: the encounter has its date, the orders today’s',
    marks('s6-Od'),
    () =>
      onLab(async (v) => {
        const today = v.enc['encDate'] as string;
        const plan = await planFor(v, [{ ...TWO, encDate: day(-10, today) }]);
        const { uuid, sent } = await create(plan);
        expect(JSON.stringify((sent.body as { orders: unknown }).orders)).not.toMatch(/date/i);
        expect((await listed(uuid)).datetime.slice(0, 10)).toBe(day(-10, today));
        for (const o of await ordersOf(uuid)) expect(o.activated.slice(0, 10)).toBe(today);
        expect(engine.compareSaved(plan, await readBack(uuid))).toEqual({ same: true });
      }),
  );

  test(
    's6-Oe: an answer changed: no order sent; the same identities and numbers',
    marks('s6-Oe'),
    () =>
      onLab(async (v) => {
        const uuid = await saved(v);
        const before = await ordersOf(uuid);
        expect(engine.readAnswers(v.model, await readBack(uuid))['order1']).toEqual(
          expect.arrayContaining([VIRAL_LOAD, CREATININE]),
        );
        expect(await planEditOf(v, uuid, [])).toEqual({ nothingChanged: true });
        const { sent } = await editVisit(v, uuid, [{ assNote: 'Synthetic note' }]);
        expect(sent.body).not.toHaveProperty('orders');
        expect(await ordersOf(uuid)).toEqual(before);
      }),
  );

  test(
    's6-Of: Creatinine removed and CD4 added: one request; the viral load the same order',
    marks('s6-Of'),
    () =>
      onLab(async (v) => {
        const uuid = await saved(v);
        const before = await ordersOf(uuid);
        const { sent } = await editVisit(v, uuid, [{ order1: [VIRAL_LOAD, CD4] }, CD4_WHY]);
        const { orders } = sent.body as { orders: unknown[] };
        expect(orders).toHaveLength(2);
        expect(orders).toContainEqual({ uuid: of(before, CREATININE).uuid, voided: true });
        const after = await ordersOf(uuid);
        expect(after.map((o) => o.concept).sort()).toEqual(sorted(VIRAL_LOAD, CD4));
        expect(of(after, VIRAL_LOAD)).toEqual(of(before, VIRAL_LOAD));
        expect(await laboratoryList(v.patient)).toEqual(sorted(VIRAL_LOAD, CD4));
      }),
  );

  test(
    's6-Og: begun by the laboratory: read as begun; it cannot be removed, the other can',
    marks('s6-Og'),
    () =>
      onLab(async (v) => {
        const uuid = await saved(v);
        const before = await ordersOf(uuid);
        await laboratoryBegins(of(before, VIRAL_LOAD).uuid);
        const held = await readBack(uuid);
        expect(held.orders?.filter((o) => o.begun).map((o) => o.concept)).toEqual([VIRAL_LOAD]);
        const stops = stopsOf(await planEditOf(v, uuid, [{ order1: [CREATININE] }]));
        expect(stops.map((s) => s.kind)).toEqual(['orderBegun']);
        await editVisit(v, uuid, [{ order1: [VIRAL_LOAD] }]);
        expect(await ordersOf(uuid)).toEqual([of(before, VIRAL_LOAD)]);
      }),
  );

  test(
    's6-Oh-look: begun after the form was opened: the second look finds it, and the plan stops',
    marks('s6-Oh-look'),
    () =>
      onLab(async (v) => {
        const uuid = await saved(v);
        const removed = [{ order1: [CREATININE] }];
        expect(await planEditOf(v, uuid, removed)).toMatchObject({ planned: true });
        await laboratoryBegins(of(await ordersOf(uuid), VIRAL_LOAD).uuid);
        expect(stopsOf(await planEditOf(v, uuid, removed)).map((s) => s.kind)).toEqual([
          'orderBegun',
        ]);
        expect(await laboratoryList(v.patient)).toEqual(sorted(VIRAL_LOAD, CREATININE));
      }),
  );

  test(
    's6-Oi: an order placed elsewhere, for a test the form does not list, stays through every edit',
    marks('s6-Oi'),
    () =>
      onLab(async (v) => {
        const f = await fixtures6();
        const uuid = await saved(v);
        // A test of the backend's own that is not on Lab's list.
        const r = await restOk<{ results: { uuid: string; conceptClass: { name: string } }[] }>(
          'GET',
          '/concept?q=glucose&v=custom:(uuid,conceptClass:(name))&limit=50',
        );
        const other = r.results.find((c) => c.conceptClass.name === 'Test')?.uuid ?? '';
        await restOk('POST', `/encounter/${uuid}`, {
          orders: [
            {
              type: 'testorder',
              concept: other,
              careSetting: CARE_SETTING,
              orderer: f.provider.uuid,
              patient: v.patient,
            },
          ],
        });
        const elsewhere = of(await ordersOf(uuid), other);
        expect(engine.readAnswers(v.model, await readBack(uuid))['order1']).not.toContain(other);
        const { sent } = await editVisit(v, uuid, [{ order1: [VIRAL_LOAD] }]);
        expect(JSON.stringify(sent.body)).not.toContain(elsewhere.uuid);
        expect(of(await ordersOf(uuid), other)).toEqual(elsewhere);
      }),
  );

  test(
    's6-Oj: the provider changed and a test added: placed orders keep theirs; the new one has the new',
    marks('s6-Oj'),
    () =>
      onLab(async (v) => {
        const other = await anotherProvider();
        const uuid = await saved(v);
        const before = await ordersOf(uuid);
        await editVisit(v, uuid, [
          { provider: other, order1: [VIRAL_LOAD, CREATININE, CD4] },
          CD4_WHY,
        ]);
        const after = await ordersOf(uuid);
        for (const test of [VIRAL_LOAD, CREATININE])
          expect(of(after, test)).toEqual(of(before, test));
        expect(of(after, CD4).orderer).toBe(other);
        expect(after).toHaveLength(3);
      }),
  );

  test('s6-Ok: the date changed: the orders keep their own date and identity', marks('s6-Ok'), () =>
    onLab(async (v) => {
      const uuid = await saved(v);
      const before = await ordersOf(uuid);
      const earlier = day(-2, v.enc['encDate'] as string);
      const { sent } = await editVisit(v, uuid, [{ encDate: earlier }]);
      expect(sent.body).not.toHaveProperty('orders');
      expect(await ordersOf(uuid)).toEqual(before);
      expect((await listed(uuid)).datetime.slice(0, 10)).toBe(earlier);
    }),
  );
});

describe('part 5: the third form’s two cases, saved and edited', () => {
  test(
    's6-backend-case-A: 2 orders and 2 answers; then Creatinine out and CD4 in: 3 answers',
    marks('s6-backend-case-A'),
    () =>
      onLab(async (v) => {
        const uuid = await saved(v);
        const before = await ordersOf(uuid);
        expect([before.length, (await listed(uuid)).obs.length]).toEqual([2, 2]);
        await editVisit(v, uuid, [{ order1: [VIRAL_LOAD, CD4] }, CD4_WHY]);
        const after = await ordersOf(uuid);
        expect([after.length, (await listed(uuid)).obs.length]).toEqual([2, 3]);
        expect(of(after, VIRAL_LOAD)).toEqual(of(before, VIRAL_LOAD));
      }),
  );

  test(
    's6-backend-case-B: 1 order, 8 answers, 3 of them in 2 groups; begun, then the note changed',
    marks('s6-backend-case-B'),
    () =>
      withVisit(
        'B',
        'lab',
        labModel,
        async (v) => {
          const plan = await planFor(v, [
            { order1: [HPV] },
            by('hpventrypoint', 'Other'),
            {
              hpvorder: 'Outreach camp',
              ...by('hivstatus', 'Non-Reactive'),
              ...by('screentype', 'Initial screening'),
              ...by('collecttype', 'Self collected'),
              collectdate: v.enc['encDate'] ?? null,
              otherOrder: 'Vitamin B12',
              assNote: 'Sample handed in at reception',
            },
          ]);
          const { uuid } = await create(plan);
          const { obs } = await listed(uuid);
          const inside = obs.filter((o) => o.group !== null);
          const groups = new Set(inside.map((o) => o.group));
          expect([obs.length - groups.size, inside.length, groups.size]).toEqual([8, 3, 2]);
          expect(engine.compareSaved(plan, await readBack(uuid))).toEqual({ same: true });
          const before = await ordersOf(uuid);
          expect(before.map((o) => o.concept)).toEqual([HPV]);
          await laboratoryBegins(before[0]?.uuid ?? '');
          const { sent } = await editVisit(v, uuid, [{ assNote: 'Sample sent on' }]);
          expect(sent.body).not.toHaveProperty('orders');
          expect(await ordersOf(uuid)).toEqual(before);
          const after = (await listed(uuid)).obs;
          expect(after.length).toBe(obs.length);
          expect(after.find((o) => o.path === 'o4-forms-assNote')?.value).toBe('Sample sent on');
        },
        WOMAN_B,
      ),
  );
});
