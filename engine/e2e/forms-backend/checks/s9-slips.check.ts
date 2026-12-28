// What sprint 9's checks on the Docker backend did not hold (the design note,
// section 22g, items 3 and 5; docs/proposals/forms-sprint-9-faults.md, slip 10c): the date of a saved
// form that holds a time of day is changed; and a kind of visit whose name has `&` in it. Written from
// those and the rows S9-Fb and S9-Ea; the engine's and the data layer's code was not read. The server
// is read with the check's own requests. The test data is made and removed; every patient is made up.
import { describe, expect, test } from 'vitest';
import { nowForBackend, restOk, withPatient } from '../../forms/support/backend.js';
import { inRequests } from '../../forms/support/changed-answer.js';
import { marks } from '../../forms/support/forms.js';
import { recorded } from '../../forms/support/requests.js';
import { BACKEND, data6 } from '../../forms/support/s6-backend.js';
import { at7, fill7, groupOf, open21, question } from '../../forms/support/s7.js';
import {
  encounterAnswers,
  fixtures7,
  okOf,
  openedOnServer,
  planOf7,
  withSeven,
} from '../../forms/support/s7-backend.js';
import { eightOf, num } from '../../forms/support/s8.js';
import {
  END_TIME,
  SIGN_IN,
  SIGN_OUT,
  START_TIME,
  oneOf,
  timeQuestion,
} from '../../forms/support/s9.js';
import {
  planEdit9,
  saved9,
  withTestData,
  type Wanted,
} from '../../forms/support/s9-forms-backend.js';
import { earlier, lastTriage } from '../../forms/support/s9-visit-backend.js';

const TIMES: Wanted = {
  concepts: [
    { uuid: START_TIME, name: 'START TIME (AMPATH test data)', datatype: 'Time' },
    { uuid: END_TIME, name: 'END TIME (AMPATH test data)', datatype: 'Time' },
  ],
};
const ciel = (n: number): string => `${String(n)}${'A'.repeat(36 - String(n).length)}`;
/** The clock part of what the server writes for a time. */
const clock = (value: unknown): string => String(value).slice(11, 16);

describe('a saved form that holds a time of day', () => {
  test(
    's9-Fb-date-saved: its date changed to the day before, and its number, sent as the engine parts them, the answers and then the date alone: each time is sent as the clock says it, 10:30, and not as the server wrote it; read back, the form has the new date and every time is as it was, in its own row; opened again, nothing has changed',
    marks('s9-Fb-date-saved'),
    () =>
      withTestData(TIMES, async (keep) => {
        const [IN, OUT] = ['anesthesiaDateTime', 'leavesDateTime'];
        const form = eightOf(
          oneOf(SIGN_IN, IN),
          oneOf(SIGN_OUT, OUT),
          num('q0', { questionOptions: { rendering: 'number', concept: ciel(5087) } }),
          groupOf('g', 'Rows', ciel(1114), [timeQuestion('at')], 'repeating'),
        );
        await withSeven(await openedOnServer(form), async (v) => {
          const times = { [IN]: '10:30', [OUT]: '11:45', 'at#0': '00:05', 'at#1': '23:59' };
          const { uuid } = await saved9(await planOf7(v, [{ ...times, q0: 70 }]), keep);
          const today = String(v.enc['encDate']);
          const day = new Date(Date.parse(`${today}T00:00:00Z`) - 86_400_000)
            .toISOString()
            .slice(0, 10);
          const { held: before, result } = await planEdit9(v, uuid, [{ encDate: day, q0: 71 }]);
          if (!('planned' in result) || !result.planned) throw new Error(JSON.stringify(result));
          const bodies: unknown[] = [];
          for (const edit of inRequests(result.edit, before)) {
            const { value, writes } = await recorded(() =>
              data6.editEncounter(uuid, edit, BACKEND),
            );
            await keep(uuid);
            expect(value).toEqual({ ok: true });
            bodies.push(...writes.map((write) => write.body));
          }
          expect(bodies, 'the answers, then the date last and alone').toEqual([
            { obs: expect.any(Array) as unknown },
            { encounterDatetime: day },
          ]);
          const raw = await keep(uuid);
          const body = JSON.stringify(bodies[0]);
          for (const time of Object.values(times)) expect(body).toContain(`"${time}"`);
          expect(body, 'no time as the server writes it').not.toContain('1970');
          const read = await restOk<{ encounterDatetime: string }>(
            'GET',
            `/encounter/${uuid}?v=custom:(encounterDatetime)`,
          );
          expect(read.encounterDatetime.slice(0, 10)).toBe(day);
          const held = raw.obs.filter((o) => [START_TIME, END_TIME].includes(o.concept));
          expect(Object.fromEntries(held.map((o) => [o.path, clock(o.value)]))).toEqual({
            [`o4-forms-${IN}`]: '10:30',
            [`o4-forms-${OUT}`]: '11:45',
            'o4-forms-at-0': '00:05',
            'o4-forms-at-1': '23:59',
          });
          expect(held).toHaveLength(4);
          const again = await planEdit9({ ...v, enc: { ...v.enc, encDate: day } }, uuid, []);
          expect(again.opened).toMatchObject({ ...times, q0: 71 });
          expect(again.result).toEqual({ nothingChanged: true });
        });
      }),
  );
});

describe('the name of the kind of visit a last value came from', () => {
  test(
    's9-Ea-ampersand: a name with & in it, and one in which the sign was written out as &amp;, are each given as the server’s user wrote them, no more and no less',
    marks('s9-Ea-ampersand'),
    async () => {
      const kinds = [
        {
          uuid: '9e200000-0000-4000-8000-0000000000e2',
          name: 'Made up: Mother & Child',
          day: '2026-09-24',
        },
        {
          uuid: '9e200000-0000-4000-8000-0000000000e3',
          name: 'Test: &amp; > & "x"',
          day: '2026-09-25',
        },
      ];
      const { unnamedKind } = await fixtures7();
      const { model } = open21();
      const concept = question(model, 'weight').concept ?? '';
      await withTestData({ encounterTypes: kinds }, (keep) =>
        withPatient('four', async (patient) => {
          for (const { uuid, name, day } of kinds) {
            await keep(await earlier(patient, day, uuid, unnamedKind, [{ concept, value: 64 }]));
            const now = nowForBackend();
            const { encounter } = okOf(await lastTriage(patient, uuid, now.instant));
            const facts = { lastVisit: encounter };
            const work = fill7(model, [await encounterAnswers(true)], { facts, day: now.day });
            expect(at7(work, 'weight').lastValue).toEqual({ value: 64, date: day, from: name });
          }
        }),
      );
    },
  );
});
