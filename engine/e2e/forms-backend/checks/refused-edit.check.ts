// A refused edit on the Docker backend (docs/forms/nested-groups-finding.md, at the top of the
// repository: section 16, part (f), "On the Docker backend, once", and section 17, check 20). Written
// from those sections before the pieces were built. The panel is not part of this suite: the first check
// sends the two requests the page asks the panel for, by the engine's own plan and the data layer, and
// holds that this server takes them. That the panel sends them is the screen suite's
// (e2e/forms-screen/checks/refused-3-date-apart.scenario.ts). Every patient and answer is made up, and
// removed.
import { describe, expect, test } from 'vitest';
import { nowForBackend, restOk } from '../../forms/support/backend.js';
import { marks, numberQuestion as num } from '../../forms/support/forms.js';
import { recorded } from '../../forms/support/requests.js';
import { DETECTED, engine, fourJson, rawIn, type Answers, type Edit6, type Json } from '../../forms/support/s6.js'; // prettier-ignore
import { BACKEND, create, data6, readBack } from '../../forms/support/s6-backend.js';
import { differences7, groupOf, opened, seven } from '../../forms/support/s7.js';
import { planEdit7, planOf7, saveAndTake, withSeven, type Visit7 } from '../../forms/support/s7-backend.js'; // prettier-ignore
import { OUTER, INNER } from '../../forms/support/refused-edit.js';

const daysAgo = (n: number): string =>
  new Date(Date.parse(nowForBackend().day) - n * 86_400_000).toISOString().slice(0, 10);
const [FORM_DAY, NEW_DAY, OWN_DAY] = [daysAgo(4), daysAgo(7), daysAgo(10)];
const on = (v: Visit7, day: string): Visit7 => ({ ...v, enc: { ...v.enc, encDate: day } });
const NOTHING: Edit6 = { void: [], replace: [], add: [], keep: [], encounter: {} };

/** Sent, taken, in one request that writes: its body. */
async function taken(uuid: string, edit: Edit6): Promise<Json> {
  const { value, writes } = await recorded(() => data6.editEncounter(uuid, edit, BACKEND));
  expect(value).toEqual({ ok: true });
  expect(writes).toHaveLength(1);
  return writes[0]?.body as Json;
}

describe('a refused edit, on the server', () => {
  test(
    'refused-server-apart: every number of a held group struck out, another added and the date changed, which one request never passed (refused-edit-trial.md): sent as the answers and then the date alone, both are taken, and what is held is what was entered, under the new date. The fault: the date goes with the answers, or the answers are changed or lost by the date',
    marks('refused-server-apart'),
    () => {
      const { model } = opened(
        seven([groupOf('scores', 'Scores', OUTER, [num('one'), num('two'), num('three')])]),
      );
      return withSeven(model, async (visit) => {
        const v = on(visit, FORM_DAY);
        const { uuid } = await saveAndTake(await planOf7(v, [{ one: 11, two: 12 }]));
        const change: Answers = { one: null, two: null, three: 13, encDate: NEW_DAY };
        const { result } = await planEdit7(v, uuid, [change]);
        if (!('planned' in result) || !result.planned) throw new Error(JSON.stringify(result));
        const { edit } = result;
        expect(edit.void).toHaveLength(2);
        expect(edit.add).toMatchObject([{ value: 13, inGroup: expect.any(String) as string }]);
        const { date, ...others } = edit.encounter ?? {};
        expect([date !== undefined, others]).toEqual([true, {}]);

        const first = await taken(uuid, { ...edit, encounter: {} });
        expect(Object.keys(first)).toEqual(['obs']);
        const between = await readBack(uuid);
        expect([between.instant.slice(0, 10), engine.readAnswers(model, between)]).toEqual([FORM_DAY, { three: 13 }]); // prettier-ignore

        const second = await taken(uuid, { ...NOTHING, encounter: { date } });
        expect(second).toEqual({ encounterDatetime: NEW_DAY });
        const held = await readBack(uuid);
        expect([held.instant.slice(0, 10), engine.readAnswers(model, held)]).toEqual([NEW_DAY, { three: 13 }]); // prettier-ignore
        expect(held.observations.filter((o) => 'date' in o)).toEqual([]);
      });
    },
  );
  test(
    'refused-server-member-date: check 20: an answer in a group, and one in a group inside it, each saved with a date of its own: the server holds both dates, and the read-back gives them. The fault: the read-back does not ask for a member’s own date, so that a new form too is told as not saved as entered',
    marks('refused-server-member-date'),
    () => {
      const dated = (id: string): Json =>
        JSON.parse(
          JSON.stringify(rawIn(fourJson, 'genexpertResult')).replaceAll('genexpertResult', id),
        ) as Json;
      const { model } = opened(
        seven([
          groupOf('outer', 'Outer', OUTER, [
            dated('member'),
            groupOf('inner', 'Inner', INNER, [dated('deep')]),
          ]),
        ]),
      );
      return withSeven(model, async (visit) => {
        const v = on(visit, FORM_DAY);
        const answers = { member: DETECTED, date_member: OWN_DAY, deep: DETECTED, date_deep: OWN_DAY }; // prettier-ignore
        const plan = await planOf7(v, [answers]);
        const { uuid } = await create(plan);
        const deep = 'obsDatetime,groupMembers:(obsDatetime)';
        const raw = await restOk(
          'GET',
          `/encounter/${uuid}?v=custom:(obs:(groupMembers:(${deep})))`,
        );
        // The server's own: the member, the inner group and what is in it.
        expect(JSON.stringify(raw).split(`"${OWN_DAY}T`)).toHaveLength(3);
        const held = await readBack(uuid);
        expect(engine.readAnswers(model, held)).toMatchObject(answers);
        expect(differences7(plan, held)).toEqual([]);
      });
    },
  );
});
