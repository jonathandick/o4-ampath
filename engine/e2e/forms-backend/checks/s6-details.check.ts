// A person's details, an answer's own date, and FOUR whole, on the Docker backend
// (specs/o4-forms-s6-amendment.md, S6-Pb to S6-Pf, S6-Pj, S6-Pk, S6-Tc, S6-Wa, S6-Wb as mended in
// part 0a; the design note, section 20, items 4 to 6). Written by session 6D
// from those two alone; the engine's and the data layer's code was not read. Pending until they
// are built. The checks read the server with their own requests; every patient is made up.
//
// Not here, since the panel does it and the screen's session checks it: the order of the two
// requests in one save, "Try again" (S6-Ph), nothing for the person after a refusal (S6-Pi), a
// detail changed elsewhere (S6-Pl). What the data layer gives the panel for each is here.
import { describe, expect, test } from 'vitest';
import {
  BACKEND,
  anotherPlace,
  create,
  data6,
  detailCall,
  diagnosesOf,
  editVisit,
  laboratoryList,
  listed,
  okOf,
  ordersOf,
  planFor,
  planEditOf,
  readBack,
  recordOf,
  recorded,
  restOk,
  withVisit,
  type Visit,
} from '../../forms/support/s6-backend.js';
import { encountersOf, obsOf } from '../../forms/support/backend.js';
import { MISSING, marks } from '../../forms/support/forms.js';
import {
  ANAEMIA,
  CLINIC_TYPE,
  CREATININE,
  DETECTED,
  MALARIA,
  MOTHER,
  NAME_TYPE,
  RELATIONSHIP_TYPE,
  VIRAL_LOAD,
  engine,
  fourModel,
  type Answers,
  type Details,
} from '../../forms/support/s6.js';

const TYPES = [NAME_TYPE, RELATIONSHIP_TYPE, CLINIC_TYPE];
const NAME = 'Synthetic Supporter';
const onFour = <T>(fn: (v: Visit) => Promise<T>): Promise<T> =>
  withVisit('four', 'four', fourModel, fn);
/** The person's record as it was before the form: set by the check, not by O4. */
const recordHas = (patient: string, set: Details): Promise<unknown> =>
  restOk('POST', `/person/${patient}`, {
    attributes: Object.entries(set).map(([attributeType, value]) => ({ attributeType, value })),
  });
const shownFor = async (patient: string): Promise<Details> => {
  const { details } = okOf(await detailCall('personDetails')(patient, TYPES, BACKEND));
  return Object.fromEntries(details.map((d) => [d.attributeType, d.value]));
};
const detailsPlanned = (
  list: { attributeType: string; value: string }[] | undefined,
): { attributeType: string; value: string }[] =>
  (list ?? []).map(({ attributeType, value }) => ({ attributeType, value }));

describe('the data layer’s two calls for a person', () => {
  test(
    's6-Pa-read: a name, a coded answer and a place, each with its value and its words',
    marks('s6-Pa-read'),
    () =>
      onPerson(async (patient) => {
        const place = await anotherPlace();
        expect(okOf(await detailCall('personDetails')(patient, TYPES, BACKEND))).toMatchObject({
          details: [],
          missing: [],
        });
        await recordHas(patient, {
          [NAME_TYPE]: NAME,
          [RELATIONSHIP_TYPE]: MOTHER,
          [CLINIC_TYPE]: place,
        });
        const r = await recorded(() => detailCall('personDetails')(patient, TYPES, BACKEND));
        expect(r.writes).toEqual([]);
        const { details, missing } = okOf(r.value);
        expect(missing).toEqual([]);
        expect(Object.fromEntries(details.map((d) => [d.attributeType, d.value]))).toEqual({
          [NAME_TYPE]: NAME,
          [RELATIONSHIP_TYPE]: MOTHER,
          [CLINIC_TYPE]: place,
        });
        for (const d of details) expect(d.display, d.attributeType).toMatch(/[A-Za-z]{3}/);
      }),
  );

  test(
    's6-Pk-missing: a type the server does not have is named, and the rest still read',
    marks('s6-Pk-missing'),
    () =>
      onPerson(async (patient) => {
        await recordHas(patient, { [NAME_TYPE]: NAME });
        const r = okOf(await detailCall('personDetails')(patient, [NAME_TYPE, MISSING], BACKEND));
        expect(r.missing).toEqual([MISSING]);
        expect(r.details.map((d) => d.value)).toEqual([NAME]);
      }),
  );

  test(
    's6-Pc-save: two details set in one request; each held once, exactly; the third untouched',
    marks('s6-Pc-save'),
    () =>
      onPerson(async (patient) => {
        const place = await anotherPlace();
        await recordHas(patient, { [NAME_TYPE]: NAME, [RELATIONSHIP_TYPE]: MOTHER });
        const set = [
          { attributeType: NAME_TYPE, value: 'Another Name' },
          { attributeType: CLINIC_TYPE, value: place },
        ];
        const r = await recorded(() => detailCall('saveDetails')(patient, set, BACKEND));
        okOf(r.value);
        expect(r.writes).toHaveLength(1);
        expect(r.writes[0]?.url).toContain(patient);
        const now = {
          [NAME_TYPE]: ['Another Name'],
          [CLINIC_TYPE]: [place],
          [RELATIONSHIP_TYPE]: [MOTHER],
        };
        expect(await recordOf(patient)).toEqual(now);
        // Sent again, as "Try again" does: no second one (trial 26).
        okOf(await detailCall('saveDetails')(patient, set, BACKEND));
        expect(await recordOf(patient)).toEqual(now);
      }),
  );

  test(
    's6-Pj-empty: a place that does not exist is taken and reads back as not what was sent',
    marks('s6-Pj-empty'),
    () =>
      onPerson(async (patient) => {
        await detailCall('saveDetails')(
          patient,
          [{ attributeType: CLINIC_TYPE, value: MISSING }],
          BACKEND,
        );
        expect((await shownFor(patient))[CLINIC_TYPE]).not.toBe(MISSING);
      }),
  );

  test(
    's6-Ph-refused: a server that is not there: refused, nothing changed',
    marks('s6-Ph-refused'),
    () =>
      onPerson(async (patient) => {
        await recordHas(patient, { [NAME_TYPE]: NAME });
        const gone = { ...BACKEND, base: 'http://localhost:9/openmrs' };
        const set = [{ attributeType: NAME_TYPE, value: 'Another Name' }];
        expect(await detailCall('saveDetails')(patient, set, gone)).toMatchObject({ ok: false });
        expect(await detailCall('personDetails')(patient, TYPES, gone)).toMatchObject({
          ok: false,
        });
        expect(await recordOf(patient)).toEqual({ [NAME_TYPE]: [NAME] });
        for (const call of ['personDetails', 'saveDetails'])
          expect(typeof data6.formCalls[call], call).toBe('function');
      }),
  );
});
/** A made-up patient, with no form. */
function onPerson<T>(fn: (patient: string) => Promise<T>): Promise<T> {
  return withVisit(
    'four',
    'slice',
    () => ({ name: '', pages: [] }),
    (v) => fn(v.patient),
  );
}

const BASE: Answers = { pulse: 80, finalDiagnosisId: [MALARIA] };

describe('a person’s details with the form', () => {
  test(
    's6-Pb: no detail touched: none in the plan, and the encounter’s request names none',
    marks('s6-Pb'),
    () =>
      onFour(async (v) => {
        await recordHas(v.patient, { [NAME_TYPE]: NAME });
        const shown = await shownFor(v.patient);
        const plan = await planFor(v, [{ ...BASE, supporterName: NAME }], shown);
        expect('details' in plan).toBe(false);
        const { sent } = await create(plan);
        expect(JSON.stringify(sent.body)).not.toContain(NAME);
        expect(await recordOf(v.patient)).toEqual({ [NAME_TYPE]: [NAME] });
      }),
  );

  test(
    's6-Pf: the name cleared and saved: the name and the place are both still on the record',
    marks('s6-Pf'),
    () =>
      onFour(async (v) => {
        const place = await anotherPlace();
        await recordHas(v.patient, { [NAME_TYPE]: NAME, [CLINIC_TYPE]: place });
        const shown = await shownFor(v.patient);
        const first = { ...BASE, supporterName: NAME, healthCenter: place };
        const plan = await planFor(v, [first, { supporterName: null }], shown);
        expect('details' in plan).toBe(false);
        await create(plan);
        expect(await recordOf(v.patient)).toEqual({ [NAME_TYPE]: [NAME], [CLINIC_TYPE]: [place] });
      }),
  );
});

describe('an answer’s own date', () => {
  test(
    's6-Tc: the result dated two days before the visit; the pulse has the visit’s date; opens so',
    marks('s6-Tc'),
    () =>
      onFour(async (v) => {
        const today = v.enc['encDate'] as string;
        const own = new Date(Date.parse(`${today}T00:00:00Z`) - 2 * 86_400_000)
          .toISOString()
          .slice(0, 10);
        const answers = { ...BASE, genexpertResult: DETECTED, date_genexpertResult: own };
        const plan = await planFor(v, [answers]);
        const { uuid } = await create(plan);
        const e = await restOk<{ obs: { formFieldPath: string; obsDatetime: string }[] }>(
          'GET',
          `/encounter/${uuid}?v=custom:(obs:(formFieldPath,obsDatetime))`,
        );
        expect(
          Object.fromEntries(e.obs.map((o) => [o.formFieldPath, o.obsDatetime.slice(0, 10)])),
        ).toEqual({ 'o4-forms-genexpertResult': own, 'o4-forms-pulse': today });
        const held = await readBack(uuid);
        const dated = held.observations.filter((o) => 'date' in o);
        expect(dated.map((o) => [o.path, (o as { date?: string }).date])).toEqual([
          ['o4-forms-genexpertResult', own],
        ]);
        expect(engine.compareSaved(plan, held)).toEqual({ same: true });
        expect(engine.readAnswers(v.model, held)).toMatchObject({ date_genexpertResult: own });
        expect(await planEditOf(v, uuid, [])).toEqual({ nothingChanged: true });
        await editVisit(v, uuid, [{ pulse: 90 }]);
        const after = await readBack(uuid);
        expect(engine.readAnswers(v.model, after)).toMatchObject({ date_genexpertResult: own });
      }),
  );
});

describe('FOUR whole', () => {
  const whole = (own: string): Answers => ({
    ...BASE,
    secondaryDiagnosisId: [ANAEMIA],
    order1: [VIRAL_LOAD, CREATININE],
    supporterName: NAME,
    genexpertResult: DETECTED,
    date_genexpertResult: own,
  });

  test(
    's6-Wa: two diagnoses, two tests, a name, a dated answer, a pulse: two requests, all as entered',
    marks('s6-Wa'),
    () =>
      onFour(async (v) => {
        const plan = await planFor(
          v,
          [whole(v.enc['encDate'] as string)],
          await shownFor(v.patient),
        );
        const { uuid } = await create(plan);
        const set = detailsPlanned(plan.details);
        expect(set).toEqual([{ attributeType: NAME_TYPE, value: NAME }]);
        const second = await recorded(() => detailCall('saveDetails')(v.patient, set, BACKEND));
        okOf(second.value);
        expect(second.writes).toHaveLength(1);
        expect((await diagnosesOf(uuid)).map((d) => d.concept).sort()).toEqual(
          [MALARIA, ANAEMIA].sort(),
        );
        expect((await ordersOf(uuid)).map((o) => o.concept).sort()).toEqual(
          [VIRAL_LOAD, CREATININE].sort(),
        );
        expect((await listed(uuid)).obs.map((o) => [o.path, o.value]).sort()).toEqual([
          ['o4-forms-genexpertResult', DETECTED],
          ['o4-forms-pulse', 80],
        ]);
        expect(await recordOf(v.patient)).toEqual({ [NAME_TYPE]: [NAME] });
        expect(await encountersOf(v.patient)).toEqual([uuid]);
        expect(engine.compareSaved(plan, await readBack(uuid))).toEqual({ same: true });
      }),
  );

  test(
    's6-Wb: the same with a pulse the server refuses: nothing recorded of any kind',
    marks('s6-Wb'),
    () =>
      onFour(async (v) => {
        const plan = await planFor(
          v,
          [whole(v.enc['encDate'] as string)],
          await shownFor(v.patient),
        );
        for (const o of plan.observations) if (o.question === 'pulse') o.value = 9999;
        const r = await data6.createEncounter(plan, BACKEND);
        expect(r).toMatchObject({ ok: false, reached: true, nothingRecorded: true });
        expect(await encountersOf(v.patient)).toEqual([]);
        expect(await obsOf(v.patient)).toEqual([]);
        expect(await laboratoryList(v.patient)).toEqual([]);
        const d = await restOk<{ results: unknown[] }>(
          'GET',
          `/patientdiagnoses?patient=${v.patient}&fromDate=2020-01-01&v=custom:(uuid)`,
        );
        expect(d.results).toEqual([]);
        expect(await recordOf(v.patient)).toEqual({});
      }),
  );
});
