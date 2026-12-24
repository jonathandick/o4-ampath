// A time of day on the Docker backend (specs/o4-forms-s9-amendment.md, S9-Fa to Fc;
// the design note, section 22e, item 4, "A time of day"). Written from those;
// the engine's code was not read. The server is read with the check's own requests. AMPATH's two
// concepts for a time are made as test data, under their own ids, and removed; so is every patient.
import { describe, expect, test } from 'vitest';
import { withSeven, openedOnServer, planOf7, type Visit7 } from '../../forms/support/s7-backend.js';
import { obsById, type RawEncounter, type RawObs } from '../../forms/support/backend.js';
import { marks } from '../../forms/support/forms.js';
import { groupOf, type Json } from '../../forms/support/s7.js';
import { eightOf, num } from '../../forms/support/s8.js';
import {
  END_TIME,
  SIGN_IN,
  SIGN_OUT,
  START_TIME,
  inZones,
  oneOf,
  timeQuestion,
} from '../../forms/support/s9.js';
import {
  planEdit9,
  saved9,
  sendEdit9,
  withTestData,
  type Keep,
  type Wanted,
} from '../../forms/support/s9-forms-backend.js';

const TIMES: Wanted = {
  concepts: [
    { uuid: START_TIME, name: 'START TIME (AMPATH test data)', datatype: 'Time' },
    { uuid: END_TIME, name: 'END TIME (AMPATH test data)', datatype: 'Time' },
  ],
};
const IN = 'anesthesiaDateTime';
const OUT = 'leavesDateTime';
const ciel = (n: number): string => `${String(n)}${'A'.repeat(36 - String(n).length)}`;
const PULSE: Json = num('q0', {
  questionOptions: { rendering: 'number', concept: ciel(5087) },
});
/** The clock part of what the server writes for a time. */
const clock = (value: unknown): string => String(value).slice(11, 16);
/** The one answer held on a concept: the server lists them in no stated order. */
const heldOn = (e: RawEncounter, concept: string): RawObs | undefined =>
  e.obs.find((o) => o.concept === concept);
const withChecklist = (fn: (v: Visit7, keep: Keep) => Promise<void>): Promise<void> =>
  withTestData(TIMES, async (keep) => {
    const form = eightOf(oneOf(SIGN_IN, IN), oneOf(SIGN_OUT, OUT), PULSE);
    await withSeven(await openedOnServer(form), (v) => fn(v, keep));
  });

describe('a time of day, on the server', () => {
  test(
    's9-Fa: surgical checklist, "Sign in time" 10:30: held as 10:30 and told as saved',
    marks('s9-Fa'),
    () =>
      withChecklist(async (v, keep) => {
        const plan = await planOf7(v, [{ [IN]: '10:30', [OUT]: '11:45', q0: 70 }]);
        const { raw, same } = await saved9(plan, keep);
        expect(raw.obs).toHaveLength(3);
        const times = [START_TIME, END_TIME].map((concept) => clock(heldOn(raw, concept)?.value));
        expect(times).toEqual(['10:30', '11:45']);
        expect(same, 'told as saved').toBe(true);
      }),
  );
  test(
    's9-Fb: opened to edit the box holds 10:30 and nothing changed sends nothing; 11:15 sends one answer in the place of the old one, which is struck out, and the others keep their identity',
    marks('s9-Fb'),
    () =>
      withChecklist(async (v, keep) => {
        const given = { [IN]: '10:30', [OUT]: '11:45', q0: 70 };
        const { uuid, raw } = await saved9(await planOf7(v, [given]), keep);
        const { opened, result } = await planEdit9(v, uuid, []);
        expect(opened).toEqual({ ...v.enc, ...given });
        expect(result).toEqual({ nothingChanged: true });
        const old = heldOn(raw, START_TIME);
        const others = raw.obs.filter((o) => o !== old);
        expect(others).toHaveLength(2);
        const edit = await sendEdit9(v, uuid, [{ [IN]: '11:15' }], keep);
        const body = JSON.stringify(edit.sent.body);
        expect(body).not.toContain(END_TIME);
        expect(body).not.toContain(ciel(5087));
        const now = edit.raw.obs.filter((o) => o.concept === START_TIME);
        expect(now.map((o) => clock(o.value))).toEqual(['11:15']);
        expect(now[0]?.uuid).not.toBe(old?.uuid);
        expect((await obsById(old?.uuid ?? '')).voided).toBe(true);
        for (const other of others) expect(edit.raw.obs).toContainEqual(other);
        expect((await planEdit9(v, uuid, [])).opened).toMatchObject({ [IN]: '11:15' });
      }),
  );
  test(
    's9-Fc: the same with 00:05 and 23:59, and with the clock in UTC, Nairobi and New York: the time that was typed, in all of them, and no day',
    marks('s9-Fc'),
    () =>
      withChecklist((v, keep) =>
        inZones(async (zone) => {
          for (const typed of ['00:05', '23:59']) {
            const where = `${typed}, ${zone}`;
            const plan = await planOf7(v, [{ [IN]: typed, [OUT]: '11:45' }]);
            const { uuid, raw, same } = await saved9(plan, keep);
            expect(clock(heldOn(raw, START_TIME)?.value), where).toBe(typed);
            expect(same, where).toBe(true);
            const { opened, result } = await planEdit9(v, uuid, []);
            expect(opened[IN], where).toBe(typed);
            expect(result, where).toEqual({ nothingChanged: true });
          }
        }),
      ),
  );
  test(
    's9-Fb-rows-saved: two rows of a group, 10:30 and 11:00: each held in its own row, told as saved, opened in its own row; the second changed, it alone goes',
    marks('s9-Fb-rows-saved'),
    () =>
      withTestData(TIMES, async (keep) => {
        const form = eightOf(
          groupOf('g', 'Rows', ciel(1114), [timeQuestion('at')], 'repeating'),
          PULSE,
        );
        await withSeven(await openedOnServer(form), async (v) => {
          const rows = { 'at#0': '10:30', 'at#1': '11:00' };
          const { uuid, raw, same } = await saved9(await planOf7(v, [rows]), keep);
          const times = raw.obs.filter((o) => o.concept === START_TIME);
          expect(times.map((o) => [o.path, clock(o.value)]).sort()).toEqual([
            ['o4-forms-at-0', '10:30'],
            ['o4-forms-at-1', '11:00'],
          ]);
          expect(new Set(times.map((o) => o.group)).size).toBe(2);
          expect(same, 'told as saved').toBe(true);
          expect((await planEdit9(v, uuid, [])).opened).toMatchObject(rows);
          const edit = await sendEdit9(v, uuid, [{ 'at#1': '11:05' }], keep);
          const first = times.find((o) => o.path === 'o4-forms-at-0');
          expect(edit.raw.obs).toContainEqual(first);
          expect((await planEdit9(v, uuid, [])).opened).toMatchObject({
            'at#0': '10:30',
            'at#1': '11:05',
          });
        });
      }),
  );
});
