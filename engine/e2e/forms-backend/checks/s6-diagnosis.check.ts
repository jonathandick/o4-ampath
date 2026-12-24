// Diagnoses on the Docker backend (specs/o4-forms-s6-amendment.md, S6-Da, S6-Df, S6-Dg to S6-Dk as
// mended in part 0a; the design note, section 20, items 1 and 2). Written by
// session 6D from those two alone; the engine's and the data layer's code was not read. The checks
// read the server with their own requests; every patient is made up and removed.
//
// The first group is item 1's, which is built, on `s6-slice`: it must pass as written.
import { describe, expect, test } from 'vitest';
import {
  BACKEND,
  create,
  data6,
  diagnosesOf,
  editVisit,
  fixtures6,
  listed,
  okOf,
  planEditOf,
  planFor,
  readBack,
  recorded,
  restOk,
  withVisit,
} from '../../forms/support/s6-backend.js';
import { marks } from '../../forms/support/forms.js';
import {
  ANAEMIA,
  HYPERTENSION,
  MALARIA,
  SEVERE_MALARIA,
  engine,
  fourModel,
  labModel,
  sliceModel,
  type Answers,
} from '../../forms/support/s6.js';

const PATH = 'o4-forms-primaryDiagnosis';
const ONE: Answers = { pulse: 80, primaryDiagnosis: MALARIA };

describe('item 1, built: one diagnosis saved and read back', () => {
  test(
    's6-1-backend-saved: one request, its body as the worked example; held once; the same',
    marks('s6-1-backend-saved'),
    () =>
      withVisit('four', 'slice', sliceModel, async (v) => {
        const plan = await planFor(v, [ONE]);
        const { uuid, sent } = await create(plan);
        expect(sent.method).toBe('POST');
        expect(sent.url).toMatch(/\/encounter(\?|$)/);
        const body = sent.body as { diagnoses: unknown; obs: unknown[] };
        expect(body.diagnoses).toEqual([
          {
            diagnosis: { coded: MALARIA },
            certainty: 'CONFIRMED',
            rank: 2,
            formFieldNamespace: 'o4-forms',
            formFieldPath: PATH,
          },
        ]);
        expect(body.obs).toHaveLength(1);
        expect(await diagnosesOf(uuid)).toEqual([
          expect.objectContaining({
            concept: MALARIA,
            rank: 2,
            certainty: 'CONFIRMED',
            namespace: 'o4-forms',
            path: PATH,
          }),
        ]);
        expect((await listed(uuid)).obs.map((o) => [o.path, o.value])).toEqual([
          ['o4-forms-pulse', 80],
        ]);
        const held = await readBack(uuid);
        expect(held.diagnoses).toHaveLength(1);
        expect(held.diagnoses?.[0]).toMatchObject({
          namespace: 'o4-forms',
          path: PATH,
          concept: MALARIA,
          rank: 2,
          certainty: 'CONFIRMED',
        });
        expect(engine.compareSaved(plan, held)).toEqual({ same: true });
      }),
  );

  test(
    's6-1-backend-none: a form with no diagnosis sends no such key, and none is read back',
    marks('s6-1-backend-none'),
    () =>
      withVisit('A', 'lab', labModel, async (v) => {
        const { uuid, sent } = await create(await planFor(v, [{ assNote: 'Synthetic note' }]));
        for (const key of ['diagnoses', 'orders']) expect(sent.body).not.toHaveProperty(key);
        expect('diagnoses' in (await readBack(uuid))).toBe(false);
      }),
  );

  test(
    's6-Dg-backend: a diagnosis that does not exist is taken by the server, and is not "saved"',
    marks('s6-Dg-backend'),
    () =>
      withVisit('four', 'slice', sliceModel, async (v) => {
        const missing = '6d6d6d6d-0000-4000-8000-00000000dead';
        const plan = await planFor(v, [{ ...ONE, primaryDiagnosis: missing }]);
        const { uuid } = await create(plan);
        const compared = engine.compareSaved(plan, await readBack(uuid));
        expect(compared.same).toBe(false);
        const what = compared.same ? [] : compared.differences.map((d) => d['what']);
        expect([...what].sort()).toEqual(['noConcept', 'plannedNotHeld']);
      }),
  );

  test(
    's6-1-backend-struck: one struck out is not read back, and the key goes with the last',
    marks('s6-1-backend-struck'),
    () =>
      withVisit('four', 'slice', sliceModel, async (v) => {
        const plan = await planFor(v, [ONE]);
        const { uuid } = await create(plan);
        const [held] = await diagnosesOf(uuid);
        await restOk('POST', `/encounter/${uuid}`, {
          diagnoses: [{ uuid: held?.uuid, voided: true }],
        });
        const again = await readBack(uuid);
        expect('diagnoses' in again).toBe(false);
        expect(engine.compareSaved(plan, again).same).toBe(false);
      }),
  );

  test(
    's6-Dk-backend-elsewhere: one made elsewhere is read, and is no difference',
    marks('s6-Dk-backend-elsewhere'),
    () =>
      withVisit('four', 'slice', sliceModel, async (v) => {
        const plan = await planFor(v, [ONE]);
        const { uuid } = await create(plan);
        await restOk('POST', `/encounter/${uuid}`, {
          diagnoses: [{ diagnosis: { coded: HYPERTENSION }, certainty: 'CONFIRMED', rank: 1 }],
        });
        const held = await readBack(uuid);
        expect(held.diagnoses?.map((d) => [d.concept, d.namespace]).sort()).toEqual(
          [
            [MALARIA, 'o4-forms'],
            [HYPERTENSION, null],
          ].sort(),
        );
        expect(engine.compareSaved(plan, held)).toEqual({ same: true });
      }),
  );

  test(
    's6-Da-search: only diagnoses, in the server’s order, not retired, by one request that reads',
    marks('s6-Da-search'),
    async () => {
      const classes = async (uuid: string): Promise<{ name: string; retired: boolean }> => {
        const c = await restOk<{ conceptClass: { name: string }; retired: boolean }>(
          'GET',
          `/concept/${uuid}?v=custom:(retired,conceptClass:(name))`,
        );
        return { name: c.conceptClass.name, retired: c.retired };
      };
      const r = await recorded(() => data6.searchDiagnoses('chest', BACKEND));
      const { found } = okOf(r.value);
      expect(r.writes).toEqual([]);
      expect(found.length).toBeGreaterThan(0);
      for (const one of found) {
        expect(await classes(one.uuid), one.display).toEqual({ name: 'Diagnosis', retired: false });
        expect(one.display.length).toBeGreaterThan(0);
      }
      // The server itself gives more for the word, not all of them diagnoses (trial 10).
      const all = await restOk<{ results: { uuid: string }[] }>(
        'GET',
        '/concept?q=chest&v=custom:(uuid)&limit=50',
      );
      const inOrder = all.results.map((x) => x.uuid).filter((u) => found.some((f) => f.uuid === u));
      expect(all.results.length).toBeGreaterThan(found.length);
      expect(found.map((f) => f.uuid)).toEqual(inOrder);
      const malaria = okOf(await data6.searchDiagnoses('mal', BACKEND)).found;
      expect(malaria.find((f) => f.uuid === MALARIA)?.display).toBe('Malaria');
    },
  );

  test(
    's6-Dd-search: nothing found is an empty list; a server that is not there is a failure',
    marks('s6-Dd-search'),
    async () => {
      expect(okOf(await data6.searchDiagnoses('zzqxjv', BACKEND)).found).toEqual([]);
      const gone = await data6.searchDiagnoses('mal', {
        ...BACKEND,
        base: 'http://localhost:9/openmrs',
      });
      expect(gone.ok).toBe(false);
      expect(typeof data6.formCalls['searchDiagnoses']).toBe('function');
    },
  );
});

// ---- Item 2, named.

const TWO: Answers = { pulse: 80, finalDiagnosisId: [MALARIA], secondaryDiagnosisId: [ANAEMIA] };
const FIRST = 'o4-forms-finalDiagnosisId';
const SECOND = 'o4-forms-secondaryDiagnosisId';
const byPath = async (uuid: string): Promise<Record<string, [string | null, number, string][]>> => {
  const out: Record<string, [string | null, number, string][]> = {};
  for (const d of await diagnosesOf(uuid))
    (out[d.path ?? 'none'] ??= []).push([d.concept, d.rank, d.uuid]);
  return out;
};

describe('item 2: two questions, and edits', () => {
  test(
    's6-Df: Malaria (rank 2) and Anaemia (rank 3) with a pulse: one request, each held once',
    marks('s6-Df'),
    () =>
      withVisit('four', 'four', fourModel, async (v) => {
        const plan = await planFor(v, [TWO]);
        const { uuid } = await create(plan);
        const held = await diagnosesOf(uuid);
        expect(held.map((d) => [d.path, d.concept, d.rank, d.certainty]).sort()).toEqual([
          [FIRST, MALARIA, 2, 'CONFIRMED'],
          [SECOND, ANAEMIA, 3, 'CONFIRMED'],
        ]);
        expect((await listed(uuid)).obs.map((o) => o.path)).toEqual(['o4-forms-pulse']);
        expect(engine.compareSaved(plan, await readBack(uuid))).toEqual({ same: true });
      }),
  );

  test(
    's6-Dh: the pulse changed: neither diagnosis is sent; both keep their identities',
    marks('s6-Dh'),
    () =>
      withVisit('four', 'four', fourModel, async (v) => {
        const { uuid } = await create(await planFor(v, [TWO]));
        const before = await byPath(uuid);
        expect(await planEditOf(v, uuid, [])).toEqual({ nothingChanged: true });
        const { sent } = await editVisit(v, uuid, [{ pulse: 90 }]);
        expect(sent.body).not.toHaveProperty('diagnoses');
        expect(await byPath(uuid)).toEqual(before);
        expect((await listed(uuid)).obs.map((o) => o.value)).toEqual([90]);
      }),
  );

  test(
    's6-Di: Malaria replaced: struck out and kept so, Severe malaria new, in one request',
    marks('s6-Di'),
    () =>
      withVisit('four', 'four', fourModel, async (v) => {
        const { uuid } = await create(await planFor(v, [TWO]));
        const before = await byPath(uuid);
        const malaria = before[FIRST]?.[0]?.[2];
        const { sent } = await editVisit(v, uuid, [{ finalDiagnosisId: [SEVERE_MALARIA] }]);
        const { diagnoses } = sent.body as { diagnoses: unknown[] };
        expect(diagnoses).toHaveLength(2);
        expect(diagnoses).toContainEqual({ uuid: malaria, voided: true });
        expect(diagnoses).toContainEqual({
          diagnosis: { coded: SEVERE_MALARIA },
          certainty: 'CONFIRMED',
          rank: 2,
          formFieldNamespace: 'o4-forms',
          formFieldPath: FIRST,
        });
        const after = await byPath(uuid);
        expect(after[FIRST]?.map((d) => [d[0], d[1]])).toEqual([[SEVERE_MALARIA, 2]]);
        expect(after[FIRST]?.[0]?.[2]).not.toBe(malaria);
        expect(after[SECOND]).toEqual(before[SECOND]);
        // Never written over in place: the earlier row still says Malaria (trial 8).
        const old = await restOk<{ voided: boolean; diagnosis: { coded: { uuid: string } } }>(
          'GET',
          `/patientdiagnoses/${malaria ?? ''}?v=custom:(voided,diagnosis:(coded:(uuid)))`,
        );
        expect([old.voided, old.diagnosis.coded.uuid]).toEqual([true, MALARIA]);
      }),
  );

  test('s6-Dj: Anaemia removed: struck out; Malaria untouched', marks('s6-Dj'), () =>
    withVisit('four', 'four', fourModel, async (v) => {
      const { uuid } = await create(await planFor(v, [TWO]));
      const before = await byPath(uuid);
      const { sent } = await editVisit(v, uuid, [{ secondaryDiagnosisId: null }]);
      expect((sent.body as { diagnoses: unknown }).diagnoses).toEqual([
        { uuid: before[SECOND]?.[0]?.[2], voided: true },
      ]);
      expect(await byPath(uuid)).toEqual({ [FIRST]: before[FIRST] });
    }),
  );

  test(
    's6-Dk: one made elsewhere stays through every edit, also the same diagnosis',
    marks('s6-Dk'),
    () =>
      withVisit('four', 'four', fourModel, async (v) => {
        const { uuid } = await create(await planFor(v, [TWO]));
        await restOk('POST', `/encounter/${uuid}`, {
          diagnoses: [HYPERTENSION, MALARIA].map((coded) => ({
            diagnosis: { coded },
            certainty: 'CONFIRMED',
            rank: 1,
          })),
        });
        const elsewhere = (await byPath(uuid))['none'];
        expect(elsewhere).toHaveLength(2);
        const answers = engine.readAnswers(v.model, await readBack(uuid));
        expect(answers).toMatchObject({
          finalDiagnosisId: [MALARIA],
          secondaryDiagnosisId: [ANAEMIA],
        });
        await editVisit(v, uuid, [{ pulse: 90 }]);
        await editVisit(v, uuid, [
          { finalDiagnosisId: [SEVERE_MALARIA], secondaryDiagnosisId: null },
        ]);
        const after = await byPath(uuid);
        expect(after['none']?.sort()).toEqual(elsewhere?.sort());
        expect(after[FIRST]?.map((d) => d[0])).toEqual([SEVERE_MALARIA]);
        expect(after[SECOND]).toBeUndefined();
      }),
  );

  test(
    's6-2-backend-display: the read-back names each diagnosis, and the name is never compared',
    marks('s6-2-backend-display'),
    () =>
      withVisit('four', 'slice', sliceModel, async (v) => {
        const plan = await planFor(v, [ONE]);
        const held = await readBack((await create(plan)).uuid);
        expect(held.diagnoses?.map((d) => d.display)).toEqual(['Malaria']);
        const renamed = {
          ...held,
          diagnoses: held.diagnoses?.map((d) => ({ ...d, display: 'Another name' })),
        };
        expect(engine.compareSaved(plan, renamed as typeof held)).toEqual({ same: true });
        expect((await fixtures6()).slice).toBe(v.form);
      }),
  );
});
