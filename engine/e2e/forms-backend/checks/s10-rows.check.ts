// Sprint 10's rows on the Docker backend (specs/o4-forms-s10-amendment.md: S10-Fa to Fc, Ga, Gb, Ia,
// Ib, Mb; the design note, section 22i, items 4 and 5). Written from those; the
// engine's and the data layer's code was not read. The server is read with the check's own requests.
// AMPATH's whole forms are the new count's (npm run check:forms-count); here is one short made-up form
// for each row. The test data is made and removed; every patient is made up.
import { describe, expect, test } from 'vitest';
import { encountersOf, listed, nowForBackend, restOk } from '../../forms/support/backend.js';
import { marks, numberQuestion, type FormModel } from '../../forms/support/forms.js';
import { BACKEND, data6, readBack } from '../../forms/support/s6-backend.js';
import { changed, engine, type Answers, type Json } from '../../forms/support/s6.js';
import { YES, fill7, opened, seven, type With } from '../../forms/support/s7.js';
import {
  encounterAnswers,
  fixtures7,
  okOf,
  planOf7,
  saveAndTake,
  withSeven,
  type Visit7,
} from '../../forms/support/s7-backend.js';
import { bare, eightOf } from '../../forms/support/s8.js';
import { ANC_INITIAL, START_TIME, inZones, oneOf } from '../../forms/support/s9.js';
import { withTestData } from '../../forms/support/s9-forms-backend.js';
import { IMMUNIZATION, REFILL, cannotTake, untouched } from '../../forms/support/s10.js';

// ---- The place, the date and the provider that a form never asks for.

/** SEVEN with a number, and its three encounter questions changed. */
const without = (change: (questions: Json[]) => Json[]): FormModel =>
  opened(
    changed(seven([numberQuestion('n')]), (form) => {
      const section = (form['pages'] as { sections: { questions: Json[] }[] }[])[0]?.sections[0];
      if (section) section.questions = change(section.questions);
    }),
  ).model;
const but = (id: string) => (questions: Json[]) => questions.filter((q) => q['id'] !== id);
/** As ophthalmology v1.0 has them: the date locked, the other two hidden once there is a date. */
const asOphthalmology = (questions: Json[]): Json[] =>
  questions.map((q) =>
    q['id'] === 'encDate'
      ? { ...q, readonly: 'true' }
      : ['encProvider', 'encLocation'].includes(String(q['id']))
        ? { ...q, hide: { hideWhenExpression: '!isEmpty(encDate)' } }
        : q,
  );

describe('what O4 fills by itself, on the server', () => {
  test(
    's10-F-saved: a form that asks no place, one that asks no date, and one that locks its date and hides the other two: each is saved, and the server holds the login’s place and provider, and today; opened to edit by a login elsewhere and not touched, nothing is sent',
    marks('s10-F-saved'),
    async () => {
      const f = await fixtures7();
      const { provider, location } = f;
      const login = {
        place: { uuid: location.uuid, name: location.display },
        provider: { uuid: provider.uuid, name: provider.display },
      };
      const enc = await encounterAnswers();
      const { day } = nowForBackend();
      const only = (...ids: string[]): Answers =>
        Object.fromEntries(Object.entries(enc).filter(([id]) => ids.includes(id)));
      for (const [what, model, given] of [
        ['no place', without(but('encLocation')), only('encDate', 'encProvider')],
        ['no date', without(but('encDate')), only('encProvider', 'encLocation')],
        ['locked and hidden', without(asOphthalmology), only('encDate')],
      ] as const)
        await withSeven(
          model,
          async (v) => {
            const { uuid } = await saveAndTake(await planOf7({ ...v, enc: given }, [{ n: 80 }]));
            const raw = await listed(uuid);
            expect([raw.location, raw.providers.map((p) => p.provider)], what).toEqual([
              location.uuid,
              [provider.uuid],
            ]);
            expect(raw.datetime.slice(0, 10), what).toBe(day);
            const held = await readBack(uuid);
            const elsewhere = { ...login, place: { uuid: YES, name: 'Another place' } };
            expect(untouched(model, held, given, elsewhere, nowForBackend()), what).toEqual({
              nothingChanged: true,
            });
          },
          { facts: { login } },
        );
    },
  );
});

// ---- An answer the server does not take.

const refusedAndCleared = async (
  v: Visit7,
  id: string,
  wrong: string,
  why: string,
  concept: string,
): Promise<void> => {
  const { datatype } = await restOk<{ datatype: { display: string } }>(
    'GET',
    `/concept/${concept}?v=custom:(datatype:(display))`,
  );
  const plan = await planOf7(v, [{ [id]: wrong, n: 80 }]);
  const sent = await data6.createEncounter(plan, BACKEND);
  expect(sent, id).toMatchObject({ ok: false, reached: true, status: 400, nothingRecorded: true });
  expect(await encountersOf(v.patient), id).toEqual([]);
  expect(cannotTake(plan, { [concept]: datatype.display }), id).toEqual([{ address: id, why }]);
  const { uuid } = await saveAndTake(await planOf7(v, [{ n: 80 }]));
  expect(
    (await listed(uuid)).obs.map((o) => o.value),
    id,
  ).toEqual([80]);
};
describe('an answer the server does not take', () => {
  test(
    's10-Ga-refused: "Urine microscopy" of ANC initial v1.0 answered with a text, and a date on a time of day: the server refuses the form whole; by the kinds of answer the server itself gives, the question is named; cleared, the rest is saved',
    marks('s10-Ga-refused'),
    async () => {
      const urine = bare(oneOf(ANC_INITIAL, 'urineMiscroscopy'));
      const { concept } = urine['questionOptions'] as { concept: string };
      await withSeven(opened(eightOf(urine, numberQuestion('n'))).model, (v) =>
        refusedAndCleared(v, 'urineMiscroscopy', 'no growth', 'textOnList', concept),
      );
      const time = {
        label: 'Time done',
        type: 'obs',
        id: 'at',
        questionOptions: { rendering: 'date', concept: START_TIME },
      };
      const wanted = {
        concepts: [
          { uuid: START_TIME, name: 'START TIME (AMPATH test data)', datatype: 'Time' as const },
        ],
      };
      await withTestData(wanted, () =>
        withSeven(opened(eightOf(time, numberQuestion('n'))).model, (v) =>
          refusedAndCleared(v, 'at', nowForBackend().day, 'dateOnTime', START_TIME),
        ),
      );
    },
  );
  test(
    's10-Gb-medicines: the data layer says of each answer the server lists whether it is a medicine, by the class the server holds for it: the two of "Hepatitis B prophylaxis" are, "Yes" is not',
    marks('s10-Gb-medicines'),
    async () => {
      const { answers } = oneOf(ANC_INITIAL, 'hpvProphy')['questionOptions'] as {
        answers: { concept: string }[];
      };
      const medicines = answers.map((a) => a.concept);
      const question = '10d00000-0000-4000-8000-0000000000e1';
      const list = { uuid: question, name: 'O4 forms checks: a list with medicines', datatype: 'Coded' as const }; // prettier-ignore
      await withTestData({ concepts: [{ ...list, answers: [...medicines, YES] }] }, async () => {
        const layer = data6 as unknown as {
          conceptAnswers(
            concepts: string[],
            backend: typeof BACKEND,
          ): Promise<
            Parameters<
              typeof okOf<{ answers: Record<string, { concept: string; isMedicine?: boolean }[]> }>
            >[0]
          >;
        };
        const given = okOf(await layer.conceptAnswers([question], BACKEND)).answers[question];
        const told = new Map((given ?? []).map((a) => [a.concept, a.isMedicine]));
        expect(medicines.length).toBeGreaterThan(0);
        expect([...medicines, YES].map((c) => told.get(c))).toEqual([
          ...medicines.map(() => true),
          false,
        ]);
      });
    },
  );
});

// ---- Digits kept as text.

test(
  's10-I-saved: "Batch no." 712345 and "Facility contact number" 0712345678: each is told as saved, the server holds the digits as typed, opened to edit the box holds them, and nothing touched sends nothing',
  marks('s10-I-saved'),
  async () => {
    for (const [file, id, typed] of [
      [IMMUNIZATION, 'lotNumber', '712345'],
      [REFILL, 'facContactNumber', '0712345678'],
    ] as const) {
      const asked = bare(oneOf(file, id));
      const { concept } = asked['questionOptions'] as { concept: string };
      const how: With = { facts: { conceptDatatypes: { [concept]: 'Text' } } };
      await withSeven(
        opened(eightOf(asked)).model,
        async (v) => {
          const { uuid, held } = await saveAndTake(await planOf7(v, [{ [id]: typed }]));
          expect(
            (await listed(uuid)).obs.map((o) => o.value),
            id,
          ).toEqual([typed]);
          const answers = { ...engine.readAnswers(v.model, held), ...v.enc };
          expect(answers[id], id).toBe(typed);
          const { day } = nowForBackend();
          const w = fill7(v.model, [answers], { ...how, day });
          expect(engine.planEdit(v.model, w.state, w.answers, held, nowForBackend()), id).toEqual({
            nothingChanged: true,
          });
        },
        how,
      );
    }
  },
);

// ---- An answer's own date, by the browser's clock.

test(
  's10-Mb-clock: two answers of one form, one dated by its day and one recorded at 01:00 UTC: read in New York and in Nairobi, the first is the day that was written, in both; the second is the day before in New York, and its own day in Nairobi',
  marks('s10-Mb-clock'),
  async () => {
    const f = await fixtures7();
    const daysAgo = (n: number): string =>
      new Date(Date.now() - n * 86_400_000).toISOString().slice(0, 10);
    const [before, day] = [daysAgo(5), daysAgo(4)];
    const concept = (numberQuestion('n')['questionOptions'] as { concept: string }).concept;
    await withSeven(opened(seven([])).model, async ({ patient }) => {
      const { uuid } = await restOk<{ uuid: string }>('POST', '/encounter', {
        patient,
        encounterType: f.encounterType,
        location: f.location.uuid,
        encounterDatetime: nowForBackend().instant,
        encounterProviders: [{ provider: f.provider.uuid, encounterRole: f.role.uuid }],
        obs: [
          { concept, value: 71, obsDatetime: day },
          { concept, value: 72, obsDatetime: `${day}T01:00:00.000+0000` },
        ],
      });
      await inZones(async (zone) => {
        const held = await readBack(uuid);
        const dates = held.observations.map((o) => [o.value, (o as { date?: string }).date]);
        const second = zone === 'America/New_York' ? before : day;
        expect(dates.sort(), zone).toEqual([
          [71, day],
          [72, second],
        ]);
      });
    });
  },
);
