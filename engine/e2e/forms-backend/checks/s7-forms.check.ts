// Sprint 7 on the Docker backend (specs/o4-forms-s7-amendment.md, S7-Vb, S7-Vc, S7-Ib, S7-Kc, S7-Fc
// to S7-Fi and S7-H7; the design note, section 21, item 4). Written by session
// 7D from those two alone; the engine's and the data layer's code was not read. The checks read the
// server with their own requests; every patient is made up and removed.
//
// The checks that say so need session 7A's test data. The person's clinic and the six cases on the
// screen are session 7E's.
import { describe, expect, test } from 'vitest';
import {
  anotherProvider,
  byPath,
  listed,
  nowForBackend,
  obsById,
  restOk,
  withPatient,
  type RawObs,
} from '../../forms/support/backend.js';
import { marks } from '../../forms/support/forms.js';
import { recorded } from '../../forms/support/requests.js';
import { MALARIA, WOMAN_A, engine } from '../../forms/support/s6.js';
import { create, ordersOf } from '../../forms/support/s6-backend.js';
import {
  COMMUNITY_UNIT,
  HEALTH_CENTER,
  KIND_PHDP,
  OTHER_FACILITY,
  PICKER_CONCEPT,
  V21,
  comorbid,
  elevenChanges,
  fillWhole,
  flat7,
  from21,
  groupOf,
  lifted,
  open21,
  opened,
  pickerForm,
  seven,
  stillRefusing,
  without,
  type Answers,
  type Json,
} from '../../forms/support/s7.js';
import {
  classesFound,
  conceptDatatypesOf,
  datatypeOf,
  encounterAnswers,
  endVisit,
  fixtures7,
  okOf,
  openVisit,
  planEdit7,
  planOf7,
  saveAndTake,
  searchConcepts,
  sendEdit7,
  twoOfClass,
  twoPlaces,
  visitOf,
  withSeven,
  type Visit7,
} from '../../forms/support/s7-backend.js';

describe('the kind of visit of an encounter being edited', () => {
  /** What the form slot hands for a new form, and for an edit (section 16, item 2). */
  const handed = (patientUuid: string, visitUuid: string, encounterUuid = ''): Json => ({
    view: 'form',
    patientUuid,
    encounterUuid,
    visitUuid,
  });
  const encounterIn = async (patient: string, visit: string): Promise<string> => {
    const f = await fixtures7();
    const made = await restOk<{ uuid: string }>('POST', '/encounter', {
      patient,
      visit,
      encounterType: f.returnEncounterType,
      form: f.returnForm,
      location: f.location.uuid,
      encounterDatetime: new Date(Date.now() - 90 * 60_000).toISOString(),
      encounterProviders: [{ provider: f.provider.uuid, encounterRole: f.role.uuid }],
    });
    return made.uuid;
  };
  test(
    's7-Vb: the patient has no open visit: the kind is the encounter’s own visit’s, in one request',
    marks('s7-Vb'),
    () =>
      withPatient('four', async (patient) => {
        const visit = await openVisit(patient, KIND_PHDP);
        const encounter = await encounterIn(patient, visit);
        await endVisit(visit);
        const r = await recorded(() => visitOf(handed(patient, visit, encounter)));
        expect(okOf(r.value).visit).toMatchObject({ uuid: visit, type: { uuid: KIND_PHDP } });
        expect(okOf(r.value).visit?.type.display).toContain(KIND_PHDP.slice(0, 8));
        expect(r.all.length).toBeLessThanOrEqual(1);
        expect(r.writes).toEqual([]);
      }),
  );
  test(
    's7-Vc: a later open visit of another kind is not the encounter’s: its own visit’s kind is used',
    marks('s7-Vc'),
    () =>
      withPatient('four', async (patient) => {
        const { unnamedKind } = await fixtures7();
        const visit = await openVisit(patient, KIND_PHDP);
        const encounter = await encounterIn(patient, visit);
        await endVisit(visit, 30);
        const later = await openVisit(patient, unnamedKind, 0.25);
        // Whichever visit is handed beside it: the encounter's record decides.
        for (const handedVisit of [visit, later]) {
          const { visit: found } = okOf(await visitOf(handed(patient, handedVisit, encounter)));
          expect(found).toMatchObject({ uuid: visit, type: { uuid: KIND_PHDP } });
        }
        // A new form: the visit it is opened in.
        const { visit: opening } = okOf(await visitOf(handed(patient, later)));
        expect(opening).toMatchObject({ uuid: later, type: { uuid: unnamedKind } });
      }),
  );
});

describe('one id on three questions, each in its own group', () => {
  const MG = 'numberMg';
  const GROUPS = ['mentaldetailed', 'hyperdetailed', 'diabetesdetailed'];
  const at = (group: string): string => `${MG}@${group}`;
  const conceptOf = (id: string): string =>
    (lifted(V21, id)['questionOptions'] as { concept: string }).concept;
  const three = (): Json =>
    seven(
      GROUPS.map((id) =>
        groupOf(id, lifted(V21, id)['label'] as string, conceptOf(id), [
          without(from21(MG), 'hide', 'historicalExpression'),
        ]),
      ),
    );
  const doseIn = (obs: RawObs[], group: string): RawObs | undefined => {
    const row = obs.find((o) => o.group === null && o.concept === conceptOf(group));
    return row ? obs.find((o) => o.group === row.uuid) : undefined;
  };
  test(
    's7-Ib-saved: 25, 50 and 500 are saved each under its own group, read back to its own question, and one changed replaces that one only',
    marks('s7-Ib-saved'),
    async () => {
      const f = await fixtures7();
      expect(f.returnForm).toBeTruthy();
      await withSeven(opened(three()).model, async (v) => {
        const doses = Object.fromEntries(GROUPS.map((g, i) => [at(g), [25, 50, 500][i] ?? null]));
        const { uuid } = await saveAndTake(await planOf7(v, [doses]));
        const first = (await listed(uuid)).obs;
        expect(GROUPS.map((g) => doseIn(first, g)?.value)).toEqual([25, 50, 500]);
        expect((await planEdit7(v, uuid, [])).opened).toMatchObject(doses);
        await sendEdit7(v, uuid, [{ [at('hyperdetailed')]: 75 }]);
        const second = (await listed(uuid)).obs;
        expect(GROUPS.map((g) => doseIn(second, g)?.value)).toEqual([25, 75, 500]);
        for (const g of ['mentaldetailed', 'diabetesdetailed'])
          expect(doseIn(second, g)?.uuid).toBe(doseIn(first, g)?.uuid);
        const old = doseIn(first, 'hyperdetailed')?.uuid ?? '';
        expect((await obsById(old)).voided).toBe(true);
      });
    },
  );
});

test(
  's7-Kc-saved: a drug and a problem are saved as coded answers, read back, not sent again, and the one replaced is struck out',
  marks('s7-Kc-saved'),
  async () => {
    const DRUG = '__pDyGDsLwx';
    const PROBLEM = '__MrtpzMLLq';
    await fixtures7();
    const [drug = '', otherDrug = ''] = await twoOfClass('asp', ['Drug']);
    const { model } = opened(seven([from21(DRUG), from21(PROBLEM)]));
    await withSeven(model, async (v) => {
      const { uuid } = await saveAndTake(await planOf7(v, [{ [DRUG]: drug, [PROBLEM]: MALARIA }]));
      const first = byPath(await listed(uuid));
      expect([first.get(DRUG)?.[0]?.value, first.get(PROBLEM)?.[0]?.value]).toEqual([
        drug,
        MALARIA,
      ]);
      expect((await planEdit7(v, uuid, [])).result).toEqual({ nothingChanged: true });
      const { sent } = await sendEdit7(v, uuid, [{ [DRUG]: otherDrug }]);
      expect(JSON.stringify(sent.body)).not.toContain(MALARIA);
      const second = byPath(await listed(uuid));
      expect(second.get(DRUG)?.map((o) => o.value)).toEqual([otherDrug]);
      expect(second.get(PROBLEM)?.[0]?.uuid).toBe(first.get(PROBLEM)?.[0]?.uuid);
      expect((await obsById(first.get(DRUG)?.[0]?.uuid ?? '')).voided).toBe(true);
    });
  },
);

describe('a drug and a problem searched for on the server', () => {
  const DRUGS = ['Drug'];
  const PROBLEMS = ['Diagnosis', 'Finding', 'Symptom', 'Symptom/Finding'];
  test(
    's7-Ka-search: the server ignores the class it is asked for; the search lists only concepts of the classes asked for: a drug search no diagnosis and no test, a problem search no drug and no test (planted fault 17)',
    marks('s7-Ka-search'),
    async () => {
      await fixtures7();
      const ofClass = (found: Map<string, string>, classes: string[]): number =>
        [...found.values()].filter((c) => classes.includes(c)).length;
      for (const words of ['asp', 'cough']) {
        const found = await classesFound(words);
        // The words are such that a search that did not sort would be seen.
        expect(ofClass(found, DRUGS), `drugs by "${words}"`).toBeGreaterThan(0);
        expect(ofClass(found, PROBLEMS), `problems by "${words}"`).toBeGreaterThan(0);
        if (words === 'asp') expect(ofClass(found, ['Test']), 'tests').toBeGreaterThan(0);
        for (const classes of [DRUGS, PROBLEMS]) {
          const { results } = okOf(await searchConcepts(words, classes));
          const asked = `"${words}" for ${classes.join(', ')}`;
          expect(results.length, asked).toBeGreaterThan(0);
          for (const r of results) {
            // The class by the server's own record, not only by what the call says of it.
            const held = await restOk<{ conceptClass: { display: string } }>(
              'GET',
              `/concept/${r.uuid}?v=custom:(conceptClass:(display))`,
            );
            expect(classes, `${asked}: ${r.display}`).toContain(held.conceptClass.display);
            expect(r.class, `${asked}: ${r.display}`).toBe(held.conceptClass.display);
          }
        }
      }
    },
  );
});

test(
  's7-date-on-time: a day answered on a concept the server holds with a time is sent as that day at 00:00:00, on one held as a day as that day alone; read back as the day, sent again by no edit that leaves it, and changed alone (section 21a, A4)',
  marks('s7-date-on-time'),
  async () => {
    const [TIMED, DAY_ONLY] = ['cercanDate', 'rtc'];
    const conceptOf = (id: string): string =>
      (from21(id)['questionOptions'] as { concept: string }).concept;
    await fixtures7();
    const conceptDatatypes = {
      [conceptOf(TIMED)]: await datatypeOf(conceptOf(TIMED)),
      [conceptOf(DAY_ONLY)]: await datatypeOf(conceptOf(DAY_ONLY)),
    };
    expect(Object.values(conceptDatatypes)).toEqual(['Datetime', 'Date']);
    // The two questions less the rules that name questions SEVEN has not.
    const asked = [TIMED, DAY_ONLY].map((id) =>
      without(from21(id), 'hide', 'validators', 'historicalExpression', 'required'),
    );
    /** The value of a concept in a request's body, wherever it stands. */
    const sentOn = (body: unknown, concept: string): unknown[] => {
      if (Array.isArray(body)) return body.flatMap((x) => sentOn(x, concept));
      if (body === null || typeof body !== 'object') return [];
      const o = body as Json;
      return [
        ...(o['concept'] === concept ? [o['value']] : []),
        ...Object.values(o).flatMap((x) => sentOn(x, concept)),
      ];
    };
    const midnight = (day: string): RegExp => new RegExp(`^${day}[T ]00:00:00`);
    const [FIRST, SECOND, RETURN] = ['2026-12-02', '2026-11-30', '2026-12-04'];
    await withSeven(
      opened(seven(asked)).model,
      async (v) => {
        const answers = { [TIMED]: FIRST, [DAY_ONLY]: RETURN };
        const { uuid, sent } = await saveAndTake(await planOf7(v, [answers]));
        expect(sentOn(sent.body, conceptOf(TIMED))).toEqual([
          expect.stringMatching(midnight(FIRST)),
        ]);
        expect(sentOn(sent.body, conceptOf(DAY_ONLY))).toEqual([RETURN]);
        const first = byPath(await listed(uuid));
        expect(first.get(TIMED)?.map((o) => o.value)).toEqual([
          expect.stringMatching(midnight(FIRST)),
        ]);
        const { opened: again, result } = await planEdit7(v, uuid, []);
        expect(again).toMatchObject(answers);
        expect(result).toEqual({ nothingChanged: true });
        const edit = await sendEdit7(v, uuid, [{ [TIMED]: SECOND }]);
        expect(JSON.stringify(edit.sent.body)).toMatch(new RegExp(`"${SECOND}[T ]00:00:00`));
        expect(JSON.stringify(edit.sent.body)).not.toContain(RETURN);
        const second = byPath(await listed(uuid));
        expect(second.get(TIMED)?.map((o) => o.value)).toEqual([
          expect.stringMatching(midnight(SECOND)),
        ]);
        expect(second.get(DAY_ONLY)?.[0]?.uuid).toBe(first.get(DAY_ONLY)?.[0]?.uuid);
        expect((await planEdit7(v, uuid, [])).opened).toMatchObject({
          [TIMED]: SECOND,
          [DAY_ONLY]: RETURN,
        });
      },
      { facts: { conceptDatatypes } },
    );
  },
);

describe('the transfer-to-facility picker', () => {
  const PICKER = 'transferToFacility';
  const chosen = (place: string): Answers => ({
    pulse: 80,
    referralTo: OTHER_FACILITY,
    [PICKER]: place,
  });
  const withPicker = (
    fn: (v: Visit7, places: { uuid: string; display: string }[]) => Promise<void>,
  ): Promise<void> => {
    const { model } = opened(pickerForm());
    return withSeven(model, async (v) => fn(v, await twoPlaces()));
  };
  /** The picker's own observations the server lists, by the check's own reading. */
  const placesIn = async (uuid: string): Promise<RawObs[]> =>
    (await listed(uuid)).obs.filter((o) => o.concept === PICKER_CONCEPT);

  test(
    's7-Fc-saved: the place’s id is sent as text and comes back as the place’s record: the save is the same as sent, and an edit shows it by name with no request more',
    marks('s7-Fc-saved'),
    () =>
      withPicker(async (v, [ward]) => {
        const place = ward ?? { uuid: '', display: '' };
        const { uuid, sent, held } = await saveAndTake(await planOf7(v, [chosen(place.uuid)]));
        expect(JSON.stringify(sent.body)).toContain(place.uuid);
        expect((await placesIn(uuid)).map((o) => o.value)).toEqual([place.uuid]);
        expect((await listed(uuid)).location).toBe(v.enc['encLocation']);
        const own = held.observations.find((o) => o.concept === PICKER_CONCEPT);
        expect((own as { display?: string } | undefined)?.display).toBe(place.display);
        const opening = await recorded(() => planEdit7(v, uuid, []));
        expect(opening.value.opened[PICKER]).toBe(place.uuid);
        expect(opening.value.result).toEqual({ nothingChanged: true });
        expect(opening.all.filter((r) => r.url.includes('/location'))).toEqual([]);
      }),
  );
  test(
    's7-Ff-request: the pulse changed: the place is not in the request at all, and keeps its identity',
    marks('s7-Ff-request'),
    () =>
      withPicker(async (v, [ward]) => {
        const { uuid } = await saveAndTake(await planOf7(v, [chosen(ward?.uuid ?? '')]));
        const [before] = await placesIn(uuid);
        const { sent } = await sendEdit7(v, uuid, [{ pulse: 90 }]);
        for (const absent of [PICKER_CONCEPT, ward?.uuid ?? '', before?.uuid ?? ''])
          expect(JSON.stringify(sent.body)).not.toContain(absent);
        expect((await placesIn(uuid)).map((o) => o.uuid)).toEqual([before?.uuid]);
      }),
  );
  test(
    's7-Fg-saved: another place replaces the old, which is struck out; cleared, it is struck out',
    marks('s7-Fg-saved'),
    () =>
      withPicker(async (v, [ward, pharmacy]) => {
        const { uuid } = await saveAndTake(await planOf7(v, [chosen(ward?.uuid ?? '')]));
        const [first] = await placesIn(uuid);
        await sendEdit7(v, uuid, [{ [PICKER]: pharmacy?.uuid ?? '' }]);
        const [second, ...more] = await placesIn(uuid);
        expect([second?.value, more]).toEqual([pharmacy?.uuid, []]);
        expect((await obsById(first?.uuid ?? '')).voided).toBe(true);
        await sendEdit7(v, uuid, [{ [PICKER]: null }]);
        expect(await placesIn(uuid)).toEqual([]);
        expect((await obsById(second?.uuid ?? '')).voided).toBe(true);
      }),
  );
  test(
    's7-Fh-saved: text that is no place’s id: opened as that text, left alone by an edit elsewhere, replaced only by a place chosen',
    marks('s7-Fh-saved'),
    () =>
      withPicker(async (v, [ward]) => {
        const TYPED = 'Synthetic clinic, typed long ago';
        // The harness's own making (the amendment, part 5): the engine's plan with the text put in.
        const plan = await planOf7(v, [chosen(ward?.uuid ?? '')]);
        for (const o of plan.observations) if (o.concept === PICKER_CONCEPT) o.value = TYPED;
        const { uuid } = await create(plan);
        const [before] = await placesIn(uuid);
        expect(before?.value).toBe(TYPED);
        const { opened: answers, result } = await planEdit7(v, uuid, []);
        expect(answers[PICKER]).toBe(TYPED);
        expect(result).toEqual({ nothingChanged: true });
        await sendEdit7(v, uuid, [{ pulse: 90 }]);
        expect(await placesIn(uuid)).toEqual([before]);
        await sendEdit7(v, uuid, [{ [PICKER]: ward?.uuid ?? '' }]);
        expect((await placesIn(uuid)).map((o) => o.value)).toEqual([ward?.uuid]);
        expect((await obsById(before?.uuid ?? '')).voided).toBe(true);
      }),
  );
  test(
    's7-Fi-saved: the question hidden in an edit: the place is struck out',
    marks('s7-Fi-saved'),
    () =>
      withPicker(async (v, [ward]) => {
        const { uuid } = await saveAndTake(await planOf7(v, [chosen(ward?.uuid ?? '')]));
        const [before] = await placesIn(uuid);
        await sendEdit7(v, uuid, [{ referralTo: COMMUNITY_UNIT }]);
        expect(await placesIn(uuid)).toEqual([]);
        expect((await obsById(before?.uuid ?? '')).voided).toBe(true);
      }),
  );
});

describe('S7-H7: the whole of v2.1', () => {
  const CRITERIA = 'a8ae88a4-1350-11df-a1f1-0026b9348838';
  const PLACE_ASKED = 'transfered_out_to_ampath';
  test(
    's7-H7: every question answered, saved in one request and read back the same; one answer changed on each page: eleven changes and nothing else, read back the same',
    marks('s7-H7'),
    async () => {
      const f = await fixtures7();
      const { model } = open21();
      const places = await twoPlaces();
      const { answers: listedBy } = await restOk<{ answers: { uuid: string; display: string }[] }>(
        'GET',
        `/concept/${CRITERIA}?v=custom:(answers:(uuid,display))`,
      );
      const conceptAnswers = {
        [CRITERIA]: listedBy.map((a) => ({ concept: a.uuid, label: a.display })),
      };
      const [drug = ''] = await twoOfClass('asp', ['Drug']);
      const place = places[0]?.uuid ?? '';
      // Corrected for sprint 8 (section 22, item 4, 2): the datatypes are handed as the data layer
      // hands them, without which the plan cannot know which day goes to a concept held with a time.
      const conceptDatatypes = await conceptDatatypesOf(model);
      const facts = { visitTypeUuid: f.unnamedKind, conceptAnswers, conceptDatatypes };
      const how = { patient: WOMAN_A, facts };
      const enc = await encounterAnswers(true);
      await withPatient('four', async (patient) => {
        const visit = await openVisit(patient, f.unnamedKind);
        const v: Visit7 = { patient, form: f.returnForm, model, enc, visit, how };
        const { work } = fillWhole(
          model,
          { ...enc, ...comorbid() },
          { place, diagnosis: MALARIA, searched: drug, conceptAnswers },
          { ...how, day: nowForBackend().day },
        );
        expect(stillRefusing(work)).toEqual({});
        const plan = await planOf7(v, [work.answers]);
        expect(flat7(plan).length).toBeGreaterThan(180);
        const { uuid } = await saveAndTake(plan);
        const orders = await ordersOf(uuid);

        const details = { [HEALTH_CENTER]: place };
        const held = { [PLACE_ASKED]: place };
        expect((await planEdit7(v, uuid, [held], details)).result).toEqual({
          nothingChanged: true,
        });
        const provider = await anotherProvider();
        const changes = elevenChanges(work, provider);
        const { edit, after } = await sendEdit7(v, uuid, [held, changes], details);
        expect([edit.replace.length, edit.void, edit.add]).toEqual([10, [], []]);
        expect(JSON.stringify(edit.encounter)).toContain(provider);
        expect((await ordersOf(uuid)).map((o) => o.uuid)).toEqual(orders.map((o) => o.uuid));
        // What is held now is what a new save of the changed form would hold.
        const whole = await planOf7(v, [{ ...work.answers, ...changes }]);
        // The order stays in the name of the provider who made it, and the visit's date is as saved.
        const compared = engine.compareSaved(
          { ...whole, date: plan.date, ...(plan.orders ? { orders: plan.orders } : {}) },
          after,
        );
        expect(compared.same ? [] : compared.differences).toEqual([]);
      });
    },
  );
});
