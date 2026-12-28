// A "date" question marked `timer` on a concept that holds a time of day, on the Docker backend
// (docs/forms/in-use-forms-triage.md, cause B1). AMPATH's concept for a time is made as test data,
// under its own id, and removed; so is every patient.
import { describe, expect, test } from 'vitest';
import { withSeven, openedOnServer, planOf7 } from '../../forms/support/s7-backend.js';
import { marks } from '../../forms/support/forms.js';
import type { Json } from '../../forms/support/s7.js';
import { eightOf, num } from '../../forms/support/s8.js';
import { START_TIME } from '../../forms/support/s9.js';
import {
  planEdit9,
  saved9,
  withTestData,
  type Wanted,
} from '../../forms/support/s9-forms-backend.js';

const TIMES: Wanted = {
  concepts: [{ uuid: START_TIME, name: 'START TIME (AMPATH test data)', datatype: 'Time' }],
};
const TIMER: Json = {
  label: 'Made-up time at',
  type: 'obs',
  id: 'at',
  datePickerFormat: 'timer',
  questionOptions: { rendering: 'date', concept: START_TIME },
};
const PULSE: Json = num('q0', {
  questionOptions: { rendering: 'number', concept: `5087${'A'.repeat(32)}` },
});

describe('a date question marked timer, on the server', () => {
  test(
    'timer-server: 10:30 is taken for the time concept, told as saved, and opens as 10:30 with nothing to send',
    marks('timer-server'),
    () =>
      withTestData(TIMES, async (keep) => {
        await withSeven(await openedOnServer(eightOf(TIMER, PULSE)), async (v) => {
          const plan = await planOf7(v, [{ at: '10:30', q0: 70 }]);
          const { uuid, raw, same } = await saved9(plan, keep);
          const held = raw.obs.filter((o) => o.concept === START_TIME);
          expect(held.map((o) => String(o.value).slice(11, 16))).toEqual(['10:30']);
          expect(same, 'told as saved').toBe(true);
          const { opened, result } = await planEdit9(v, uuid, []);
          expect(opened['at']).toBe('10:30');
          expect(result).toEqual({ nothingChanged: true });
        });
      }),
  );
});
