// Ids of any shape, and an answer the server refuses, on the Docker backend
// (specs/o4-forms-s9-amendment.md, S9-Pb to Pd, Ma and Mb; the design note,
// section 22e, item 4). Written from those; the engine's code was not read, nor the data layer's.
// NINE's concepts with odd ids are made up, and removed; so is every patient.
import { describe, expect, test } from 'vitest';
import { recorded } from '../../forms/support/requests.js';
import { encountersOf, obsOf } from '../../forms/support/backend.js';
import { marks, type FormModel } from '../../forms/support/forms.js';
import { MALARIA } from '../../forms/support/s6.js';
import { BACKEND, data6 } from '../../forms/support/s6-backend.js';
import { openedOnServer, planOf7, withSeven } from '../../forms/support/s7-backend.js';
import { without, type Answers, type Json } from '../../forms/support/s7.js';
import { eightOf, num } from '../../forms/support/s8.js';
import { named } from '../../forms/support/save.js';
import {
  ANC_INITIAL,
  idOf,
  oneOf,
  readWith,
  textQuestion,
  type ConceptIds,
} from '../../forms/support/s9.js';
import {
  conceptIdsOf,
  planEdit9,
  saved9,
  sendEdit9,
  serversDictionary,
  withTestData,
  type Wanted,
} from '../../forms/support/s9-forms-backend.js';

const ciel = (n: number): string => `${String(n)}${'A'.repeat(36 - String(n).length)}`;
const PULSE = ciel(5087);
const pulse = (id = 'q0', concept = PULSE): Json =>
  num(id, { questionOptions: { rendering: 'number', concept } });

// ---- NINE on the server: a text on an id of 9 characters, one on 37, a choice on 35.

const [T9, C35, T37] = [idOf(9, 'q'), idOf(35, 'q'), idOf(37, 'q')];
const [A9, A35, A37] = [idOf(9, 'a'), idOf(35, 'a'), idOf(37, 'a')];
const OTHER = 'CIEL:5622';
const DATA: Wanted = {
  concepts: [
    ...[A9, A35, A37].map((uuid) => ({
      uuid,
      name: `Made up for the forms checks: answer ${uuid}`,
      datatype: 'N/A' as const,
    })),
    {
      uuid: C35,
      name: 'Made up for the forms checks: a choice',
      datatype: 'Coded',
      answers: [A9, A35, A37, ciel(5622), MALARIA],
    },
    { uuid: T9, name: 'Made up for the forms checks: a text', datatype: 'Text' },
    { uuid: T37, name: 'Made up for the forms checks: another text', datatype: 'Text' },
  ],
};
const textOn = (id: string, concept: string): Json =>
  textQuestion(id, { questionOptions: { rendering: 'text', concept } });
const choice: Json = {
  label: 'Made-up choice',
  type: 'obs',
  id: 'c1',
  questionOptions: {
    rendering: 'select',
    concept: C35,
    answers: [A9, A35, A37, OTHER, MALARIA].map((concept) => ({ concept, label: concept })),
  },
};
const NINE = eightOf(textOn('t9', T9), textOn('t37', T37), choice, pulse());
const NAMED = [T9, T37, C35, A9, A35, A37, OTHER, MALARIA, PULSE];
/** NINE read with the server's dictionary, and the server's own id for each it names. */
const nine = async (): Promise<{ model: FormModel; ids: ConceptIds }> => {
  const concepts = await serversDictionary(NAMED);
  expect(Object.keys(concepts).sort(), 'each under its id as written').toEqual([...NAMED].sort());
  const { model, report } = readWith(NINE, { concepts });
  expect(report.held).toEqual([]);
  if (!model) throw new Error('NINE has no model');
  return { model, ids: conceptIdsOf(concepts) };
};
const GIVEN: Answers = { t9: 'Nine', t37: 'Thirty-seven', q0: 70 };

describe('ids of any shape, on the server', () => {
  test(
    's9-Pb-saved: questions and answers with ids of 9, 35 and 37 characters: found, saved, told as saved, read back, opened to edit and changed, as any other',
    marks('s9-Pb-saved'),
    () =>
      withTestData(DATA, async (keep) => {
        const { model, ids } = await nine();
        await withSeven(model, async (v) => {
          for (const [answer, next] of [
            [A9, A35],
            [A35, A37],
            [A37, A9],
          ] as const) {
            const given = { ...GIVEN, c1: answer };
            const { uuid, raw, same } = await saved9(await planOf7(v, [given]), keep, ids);
            // The server lists them in no stated order.
            expect(Object.fromEntries(raw.obs.map((o) => [o.concept, o.value]))).toEqual({
              [T9]: 'Nine',
              [T37]: 'Thirty-seven',
              [C35]: answer,
              [PULSE]: 70,
            });
            expect(raw.obs).toHaveLength(4);
            expect(same, 'told as saved').toBe(true);
            const { opened, result } = await planEdit9(v, uuid, [], ids);
            expect(opened).toEqual({ ...v.enc, ...given });
            expect(result).toEqual({ nothingChanged: true });
            const edit = await sendEdit9(v, uuid, [{ c1: next, t9: 'Changed' }], keep, ids);
            expect(edit.raw.obs.map((o) => o.value).sort()).toEqual(
              [70, 'Changed', 'Thirty-seven', next].sort(),
            );
          }
        });
      }),
  );
  test(
    's9-Pc-saved: an answer written CIEL:5622: sent as the form writes it, held under the server’s own id, told as saved; opened to edit the box holds the answer; nothing changed sends nothing; changed, and changed back',
    marks('s9-Pc-saved'),
    () =>
      withTestData(DATA, async (keep) => {
        const { model, ids } = await nine();
        expect(ids[OTHER]).toBe(ciel(5622));
        await withSeven(model, async (v) => {
          const given = { ...GIVEN, c1: OTHER };
          const plan = await planOf7(v, [given]);
          const { uuid, raw, same, sent } = await saved9(plan, keep, ids);
          expect(JSON.stringify(sent.body)).toContain(`"value":"${OTHER}"`);
          const choiceHeld = (e: typeof raw) => e.obs.filter((o) => o.concept === C35);
          expect(choiceHeld(raw).map((o) => o.value)).toEqual([ciel(5622)]);
          expect(same, 'told as saved').toBe(true);
          const { opened, result } = await planEdit9(v, uuid, [], ids);
          expect(opened).toEqual({ ...v.enc, ...given });
          expect(result).toEqual({ nothingChanged: true });
          const away = await sendEdit9(v, uuid, [{ c1: MALARIA }], keep, ids);
          expect(choiceHeld(away.raw).map((o) => o.value)).toEqual([MALARIA]);
          const back = await sendEdit9(v, uuid, [{ c1: OTHER }], keep, ids);
          expect(choiceHeld(back.raw).map((o) => o.value)).toEqual([ciel(5622)]);
          expect((await planEdit9(v, uuid, [], ids)).opened).toMatchObject({ c1: OTHER });
        });
      }),
  );
  test(
    's9-Pd: one id with a sign that means something in an address, which the server lacks: the others are found whole and nothing else comes with them, and the form is refused for that concept alone',
    marks('s9-Pd'),
    async () => {
      const others = [PULSE, ciel(5089), OTHER];
      const plain = await serversDictionary(others);
      expect(Object.keys(plain).sort()).toEqual([...others].sort());
      for (const sign of ['#', '&', '+', '%', '?', '"', ' ']) {
        const lacked = `o4${sign}nine`;
        for (const asked of [
          [lacked, ...others],
          [...others, lacked],
        ]) {
          const concepts = await serversDictionary(asked);
          expect(concepts, lacked).toEqual(plain);
          const form = eightOf(pulse(), pulse('bad', lacked), pulse('kg', ciel(5089)));
          const { report } = readWith(form, { concepts });
          expect(
            report.held.map((f) => [f.cause, f.where.question]),
            lacked,
          ).toEqual([['H10', 'bad']]);
        }
      }
    },
  );
});

// ---- An answer the server refuses.

describe('ANC initial v1.0, "Hepatitis B prophylaxis"', () => {
  const PROPHYLAXIS = without(oneOf(ANC_INITIAL, 'hpvProphy'), 'hide');
  const { concept, answers } = PROPHYLAXIS['questionOptions'] as {
    concept: string;
    answers: { concept: string }[];
  };
  const [tenofovir = ''] = answers.map((a) => a.concept);
  const LABEL = 'Hepatitis B prophylaxis';
  const form = (): Promise<FormModel> => openedOnServer(eightOf(PROPHYLAXIS, pulse()));
  test(
    's9-Ma-refused: answered and saved, the server refuses it, sent as the form writes it; nothing is recorded, of this answer or the others',
    marks('s9-Ma-refused'),
    async () =>
      withSeven(await form(), async (v) => {
        const plan = await planOf7(v, [{ hpvProphy: tenofovir, q0: 70 }]);
        const r = await recorded(() => data6.createEncounter(plan, BACKEND));
        expect(r.value).toMatchObject({
          ok: false,
          reached: true,
          status: 400,
          nothingRecorded: true,
        });
        expect(r.writes).toHaveLength(1);
        const { obs } = r.writes[0]?.body as { obs: { concept: string; value: unknown }[] };
        expect(obs.map((o) => [o.concept, o.value])).toEqual([
          [concept, tenofovir],
          [PULSE, 70],
        ]);
        expect(await encountersOf(v.patient)).toEqual([]);
        expect(await obsOf(v.patient)).toEqual([]);
      }),
  );
  test('s9-Ma: the question is named, and it alone, by its label', marks('s9-Ma'), async () =>
    withSeven(await form(), async (v) => {
      const plan = await planOf7(v, [{ hpvProphy: tenofovir, q0: 70 }]);
      const stops = named('nameRefused')(v.model, plan);
      expect(stops.map((s) => s.question)).toEqual(['hpvProphy']);
      expect(stops[0]?.message).toContain(LABEL);
    }),
  );
  test(
    's9-Mb: that answer cleared, the rest is saved; nothing of it is sent, under its own concept or another',
    marks('s9-Mb'),
    async () =>
      withSeven(await form(), async (v) => {
        const plan = await planOf7(v, [{ hpvProphy: tenofovir, q0: 70 }, { hpvProphy: null }]);
        const r = await recorded(() => data6.createEncounter(plan, BACKEND));
        expect(r.value.ok).toBe(true);
        const body = JSON.stringify(r.writes);
        for (const id of [concept, ...answers.map((a) => a.concept)])
          expect(body).not.toContain(id);
        expect((await obsOf(v.patient)).map((o) => o.value)).toEqual([70]);
      }),
  );
});
