// The matrix of refused edits (made-up data only). The page beside it, refused-number-matrix.md, says
// how to run it: copied into engine/e2e/forms-backend/checks/, against the Docker test backend.
import { test } from 'vitest';
import { marks } from '../../forms/support/forms.js';
import {
  create,
  data6,
  BACKEND,
  diagnosesOf,
  ordersOf,
  planEditOf,
  planFor,
  readBack,
  withVisit,
} from '../../forms/support/s6-backend.js';
import {
  sliceModel,
  labModel,
  MALARIA,
  HYPERTENSION,
  VIRAL_LOAD,
  CREATININE,
} from '../../forms/support/s6.js';
import { anotherProvider } from '../../forms/support/backend.js';

const model = () => {
  const m = structuredClone(sliceModel());
  const all = (qs: any[]): any[] => qs.flatMap((q) => [q, ...all(q.questions)]);
  const order = all(labModel().pages.flatMap((p) => p.sections.flatMap((s) => s.questions))).find(
    (q) => q.id === 'order1',
  );
  m.pages[0]!.sections[0]!.questions.push(structuredClone(order));
  return m;
};
const back = (iso: string) => new Date(Date.parse(iso) - 3 * 864e5).toISOString().slice(0, 10);

test('the matrix of refused edits', marks('s6-1-backend-none'), () =>
  withVisit('four', 'slice', model, async (v) => {
    const other = await anotherProvider();
    const start = { pulse: 80, primaryDiagnosis: MALARIA, order1: [VIRAL_LOAD] };
    const show = async (uuid: string) => {
      const h = await readBack(uuid);
      return JSON.stringify({
        day: h.instant.slice(0, 10),
        provider: h.providers.map((p) => (p.provider === other ? 'other' : 'first')),
        dx: (await diagnosesOf(uuid)).map((d) =>
          d.concept === MALARIA ? 'malaria' : 'hypertension',
        ),
        orders: (await ordersOf(uuid)).map((o) =>
          o.concept === VIRAL_LOAD ? 'viral load' : 'creatinine',
        ),
        pulse: h.observations.map((o) => o.value).filter((x) => x === 80 || x === 90),
      });
    };
    const save = async () => (await create(await planFor(v, [start]))).uuid;

    const P = { pulse: 90 },
      D = { primaryDiagnosis: HYPERTENSION },
      O = { order1: [CREATININE] },
      T = { encDate: back(String(v.enc['encDate'])) };
    const rows: [string, Record<string, any>][] = [
      ['pulse+dx', { ...P, ...D }],
      ['pulse+dx+order', { ...P, ...D, ...O }],
      ['date+pulse', { ...P, ...T }],
      ['date+pulse+dx', { ...P, ...D, ...T }],
      ['date+pulse+order', { ...P, ...O, ...T }],
      ['date+dx+order', { ...D, ...O, ...T }],
      ['date+dx', { ...D, ...T }],
      ['date+pulse+dx+order', { ...P, ...D, ...O, ...T }],
    ];
    for (const [name, sets] of rows) {
      const out: string[] = [];
      for (let n = 0; n < 5; n += 1) {
        const u = await save();
        const p = await planEditOf(v, u, [sets]);
        if (!('planned' in p) || !p.planned) throw new Error(JSON.stringify(p));
        const s: any = await data6.editEncounter(u, p.edit, BACKEND);
        out.push(
          s.ok === false
            ? `${s.status} ${String(s.message).slice(1, 110)} | held ${await show(u)}`
            : 'taken',
        );
      }
      console.log(
        'ROW',
        name,
        JSON.stringify([...new Set(out.map((o) => o.replace(/"day":"[^"]*",/, (m) => m)))]),
        'refused',
        out.filter((o) => o !== 'taken').length,
        'of 5',
      );
    }
  }),
);
