// The kinds together on FOUR, at the core (specs/o4-forms-s6-amendment.md, S6-Wa, S6-Wd as mended
// in part 0a: no file; the design note, section 20, item 6). Written by
// session 6D from those two alone; the engine's code was not read. Pending until items 2 to 5 are
// built. S6-Wc is with each kind (`s6-Wc-diagnosis`, `s6-Wc-orders`); S6-We is the screen's.
import { describe, expect, test } from 'vitest';
import { marks } from '../support/forms.js';
import {
  ANAEMIA,
  CD4,
  CLINIC_TYPE,
  CREATININE,
  DETECTED,
  ENC,
  HYPERTENSION,
  MALARIA,
  NAME_TYPE,
  OTHER_PLACE,
  PLACE,
  SEVERE_MALARIA,
  VIRAL_LOAD,
  editOf,
  engine,
  fill,
  fourModel,
  held6,
  heldDiagnosis,
  heldOrder,
  planned6,
  type Answers,
  type Details,
  type Edit6,
  type Held6,
} from '../support/s6.js';

const FIRST = 'finalDiagnosisId';
const SECOND = 'secondaryDiagnosisId';
const WHOLE: Answers = {
  ...ENC,
  pulse: 80,
  [FIRST]: [MALARIA],
  [SECOND]: [ANAEMIA],
  order1: [VIRAL_LOAD, CREATININE],
  supporterName: 'Synthetic Supporter',
  genexpertResult: DETECTED,
  date_genexpertResult: '2026-12-20',
};

describe('all the kinds in one form', () => {
  test(
    's6-Wa-plan: FOUR filled whole: each kind in its own part of the plan, once, and none in another',
    marks('s6-Wa-plan'),
    () => {
      const plan = planned6(fill(fourModel(), [WHOLE]), { details: {} });
      expect(plan.diagnoses?.map((d) => d.concept)).toEqual([MALARIA, ANAEMIA]);
      expect(plan.orders?.map((o) => o.concept)).toEqual([VIRAL_LOAD, CREATININE]);
      expect(plan.details).toEqual([
        { question: 'supporterName', attributeType: NAME_TYPE, value: 'Synthetic Supporter' },
      ]);
      expect(plan.observations.map((o) => o.question).sort()).toEqual(['genexpertResult', 'pulse']);
      expect(engine.compareSaved(plan, held6(plan))).toEqual({ same: true });
    },
  );
});

// ---- S6-Wd: any order of choosing, removing and saving. The same walks every run.

/** A small generator with a fixed seed (mulberry32), so that a red walk can be walked again. */
function seeded(seed: number): (below: number) => number {
  let a = seed;
  return (below) => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) % below;
  };
}
const DIAGNOSES = [MALARIA, ANAEMIA, HYPERTENSION, SEVERE_MALARIA];
const TESTS = [VIRAL_LOAD, CREATININE, CD4];
const NAMES = ['Synthetic Supporter', 'Another Name', null];
const PLACES = [PLACE, OTHER_PLACE, null];

/** Some of the list, in any order. */
function some(list: string[], pick: (below: number) => number, least = 0): string[] {
  const left = [...list];
  const out: string[] = [];
  const n = least + pick(list.length + 1 - least);
  while (out.length < n) out.push(...left.splice(pick(left.length), 1));
  return out;
}
function randomSet(pick: (below: number) => number): Answers {
  const set: Answers = {};
  if (pick(2)) set[FIRST] = some(DIAGNOSES, pick, 1);
  if (pick(2)) set[SECOND] = some(DIAGNOSES, pick);
  if (pick(2)) set['order1'] = some(TESTS, pick);
  if (pick(3) === 0) set['pulse'] = 60 + pick(40);
  if (pick(3) === 0) set['supporterName'] = NAMES[pick(NAMES.length)] ?? null;
  if (pick(3) === 0) set['healthCenter'] = PLACES[pick(PLACES.length)] ?? null;
  return set;
}
const listOf = (value: unknown): string[] => (Array.isArray(value) ? (value as string[]) : []);

/** What the server holds after an edit's diagnoses and orders: struck out, kept, added. */
function after(held: Held6, edit: Edit6): Held6 {
  const next = structuredClone(held);
  const gone = new Set([
    ...(edit.diagnoses?.void ?? []).map((x) => x.uuid),
    ...(edit.orders?.void ?? []).map((x) => x.uuid),
  ]);
  next.diagnoses = [
    ...(held.diagnoses ?? []).filter((d) => !gone.has(d.uuid)),
    ...(edit.diagnoses?.add ?? []).map(heldDiagnosis),
  ];
  next.orders = [
    ...(held.orders ?? []).filter((o) => !gone.has(o.uuid)),
    ...(edit.orders?.add ?? []).map(heldOrder),
  ];
  return next;
}

describe('S6-Wd: any order of adds, removes and saves', () => {
  test(
    's6-Wd: 60 walks of 6 edits: nothing held is planned as new, and what is held is what was chosen',
    marks('s6-Wd'),
    () => {
      let struck = 0;
      let added = 0;
      for (let seed = 1; seed <= 60; seed += 1) {
        const pick = seeded(seed);
        const start = { ...WHOLE, ...randomSet(pick) };
        const record: Details = { [NAME_TYPE]: 'Synthetic Supporter', [CLINIC_TYPE]: PLACE };
        let held = held6(planned6(fill(fourModel(), [start]), { details: record }));
        // One of each made elsewhere: in no plan, ever, and there at the end.
        held.diagnoses?.push({
          uuid: 'elsewhere-d',
          namespace: null,
          path: null,
          concept: MALARIA,
          rank: 1,
          certainty: 'CONFIRMED',
        });
        held.orders?.push({
          ...heldOrder({ concept: 'elsewhere', careSetting: 'x', orderer: 'y' }),
          uuid: 'elsewhere-o',
        });
        for (let step = 1; step <= 6; step += 1) {
          const where = `walk ${String(seed)}, edit ${String(step)}`;
          const today = {
            supporterName: record[NAME_TYPE] ?? null,
            healthCenter: record[CLINIC_TYPE] ?? null,
          };
          const sets = [today, ...Array.from({ length: 1 + pick(3) }, () => randomSet(pick))];
          const { work, result } = editOf(fourModel(), held, sets, { details: { ...record } });
          if ('nothingChanged' in result) continue;
          if (!result.planned) throw new Error(`${where}: ${JSON.stringify(result.stops)}`);
          const { edit } = result;
          for (const d of edit.diagnoses?.add ?? [])
            expect(
              (held.diagnoses ?? []).some((h) => h.path === d.path && h.concept === d.concept),
              `${where}: ${d.concept} at ${d.path} is held already`,
            ).toBe(false);
          for (const o of edit.orders?.add ?? [])
            expect(
              (held.orders ?? []).some((h) => h.concept === o.concept),
              `${where}: ${o.concept} is ordered already`,
            ).toBe(false);
          for (const x of edit.details ?? []) {
            expect(x.value, `${where}: a detail as it was shown`).not.toBe(record[x.attributeType]);
            expect(x.value, `${where}: an empty detail`).toBeTruthy();
            record[x.attributeType] = x.value;
          }
          expect(JSON.stringify(edit), where).not.toContain('elsewhere');
          const next = after(held, edit);
          for (const id of [FIRST, SECOND])
            expect(
              next.diagnoses
                ?.filter((d) => d.path === `o4-forms-${id}`)
                .map((d) => d.concept)
                .sort(),
              `${where}: ${id}`,
            ).toEqual([...listOf(work.answers[id])].sort());
          expect(
            next.orders
              ?.map((o) => o.concept)
              .filter((c) => c !== 'elsewhere')
              .sort(),
            `${where}: order1`,
          ).toEqual([...listOf(work.answers['order1'])].sort());
          struck += (edit.diagnoses?.void.length ?? 0) + (edit.orders?.void.length ?? 0);
          added += (edit.diagnoses?.add.length ?? 0) + (edit.orders?.add.length ?? 0);
          held = next;
        }
      }
      // The walks do what they are for.
      expect(Math.min(struck, added)).toBeGreaterThan(100);
    },
  );
});
