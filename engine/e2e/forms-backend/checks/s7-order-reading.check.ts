// The orders of a saved encounter, opened to edit (sprint 7, session 7K; the cause sitting 7X found,
// and section 21a of the design note, "D1, revisited"). Measured on 22 Dec 2026,
// 40 fresh saves, each sent as viral load, creatinine: the server numbers the two in either order (18
// and 22) and reads them back lowest number first. So the order is the form's own list's, and it is
// read here where the form reads it: the data layer's encounter, through the core's readAnswers. The
// engine's and the data layer's code was not read. The form is POC Lab Order v1.3; every patient is
// made up and removed. An order can only be struck out: harness/reset.sh removes them.
import { expect, test } from 'vitest';
import { create, planFor, readBack, withVisit } from '../../forms/support/s6-backend.js';
import { marks } from '../../forms/support/forms.js';
import {
  CREATININE,
  VIRAL_LOAD,
  choice,
  engine,
  labJson,
  labModel,
} from '../../forms/support/s6.js';

const FRESH_SAVES = 20;

test(
  's7-orders-same-order: a viral load and a creatinine saved, 20 times afresh, each read through the data layer as the form opens it: every time in the order of the form’s own list, the viral load above the creatinine',
  marks('s7-orders-same-order'),
  async () => {
    const read: Record<string, number> = {};
    for (let i = 0; i < FRESH_SAVES; i++) {
      const opened = await withVisit('A', 'lab', labModel, async (v) => {
        const plan = await planFor(v, [
          {
            order1: [VIRAL_LOAD, CREATININE],
            vljust: choice(labJson, 'vljust', 'Follow up VL'),
            followupCategory: choice(labJson, 'followupCategory', 'Routine VL'),
          },
        ]);
        const { uuid } = await create(plan);
        return engine.readAnswers(v.model, await readBack(uuid))['order1'] as string[];
      });
      expect([...opened].sort()).toEqual([VIRAL_LOAD, CREATININE].sort());
      const way = opened[0] === VIRAL_LOAD ? 'viral load, creatinine' : 'creatinine, viral load';
      read[way] = (read[way] ?? 0) + 1;
    }
    expect(read).toEqual({ 'viral load, creatinine': FRESH_SAVES });
  },
);
