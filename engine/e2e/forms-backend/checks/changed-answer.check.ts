// A changed answer on the Docker backend, sent as the held observation struck out and a new one added
// (docs/forms/nested-groups-finding.md, at the top of the repository, section 18, check 24;
// docs/forms/changed-answer-trial.md). Written from those pages before the mend was built. Each edit is
// the engine's own plan, sent by the data layer in the requests the panel sends, and judged by what the
// server holds afterwards. Section 18 asks for the three changes in two saves while a stop for an added
// test stands; that stop is the panel's and the plan's to make, and is not on the branch these checks
// were written on, so the three go in one save, as the trial's rows R2 and R4 did. Every patient and answer
// is made up, and removed.
import { describe, expect, test } from 'vitest';
import { inRequests, noneChangedInPlace } from '../../forms/support/changed-answer.js';
import { nowForBackend, obsById, obsOf } from '../../forms/support/backend.js';
import { marks, numberQuestion as num } from '../../forms/support/forms.js';
import { recorded } from '../../forms/support/requests.js';
import { CD4, HYPERTENSION, MALARIA, VIRAL_LOAD, engine, fourJson, rawIn, type Answers, type Edit6, type Held6, type Json } from '../../forms/support/s6.js'; // prettier-ignore
import { BACKEND, data6, diagnosesOf, ordersOf, readBack } from '../../forms/support/s6-backend.js';
import { differences7, groupOf, opened, seven } from '../../forms/support/s7.js';
import { planEdit7, planOf7, saveAndTake, withSeven, type Visit7 } from '../../forms/support/s7-backend.js'; // prettier-ignore
import { INNER, OUTER } from '../../forms/support/refused-edit.js';

const daysAgo = (n: number): string =>
  new Date(Date.parse(nowForBackend().day) - n * 86_400_000).toISOString().slice(0, 10);
const [FORM_DAY, NEW_DAY] = [daysAgo(4), daysAgo(7)];
const DIAGNOSIS = 'finalDiagnosisId';
const lifted = (id: string): Json => ({ ...structuredClone(rawIn(fourJson, id)), required: 'false' }); // prettier-ignore

/** Numbers alone, in a group, in a group inside it, and in rows; a diagnosis; the tests. */
const { model } = opened(
  seven([
    num('pulse'),
    num('other'),
    groupOf('outer', 'Outer', OUTER, [
      num('one'),
      num('two'),
      groupOf('inner', 'Inner', INNER, [num('deep'), num('beside')]),
    ]),
    groupOf('rows', 'Rows', INNER, [num('tablets'), num('days')], 'repeating'),
    lifted(DIAGNOSIS),
    lifted('order1'),
  ]),
);
const NUMBERS: Answers = { pulse: 80, other: 70, one: 11, two: 12, deep: 13, beside: 14, 'tablets#0': 21, 'days#0': 31, 'tablets#1': 22, 'days#1': 32 }; // prettier-ignore
const SAVED: Answers = { ...NUMBERS, [DIAGNOSIS]: [MALARIA], order1: [CD4] };
/** The diagnosis replaced, and one test ordered in place of the other. */
const BESIDE: Answers = { [DIAGNOSIS]: [HYPERTENSION], order1: [VIRAL_LOAD] };

const pathOf = (address: string): string => `o4-forms-${address.replace('#', '-')}`;
const heldAt = (held: Held6, address: string): Held6['observations'] =>
  held.observations.filter((o) => o.path === pathOf(address));

/** Sent, and taken, in one request that writes and that changes no held observation in place. */
async function taken(uuid: string, edit: Edit6): Promise<Json> {
  const { value, writes } = await recorded(() => data6.editEncounter(uuid, edit, BACKEND));
  expect(value).toEqual({ ok: true });
  expect(writes).toHaveLength(1);
  const body = writes[0]?.body as Json;
  noneChangedInPlace(body);
  return body;
}

/** The form saved, opened again, changed, sent, and all that is then held looked at. */
function changedAndHeld(change: Answers, changed: string[], requests: string[][]): Promise<void> {
  return withSeven(model, async (visit) => {
    const v: Visit7 = { ...visit, enc: { ...visit.enc, encDate: FORM_DAY } };
    const { uuid, held: before } = await saveAndTake(await planOf7(v, [SAVED]));
    const { result } = await planEdit7(v, uuid, [change]);
    if (!('planned' in result) || !result.planned) throw new Error(JSON.stringify(result));
    const sent: string[][] = [];
    for (const edit of inRequests(result.edit, before))
      sent.push(Object.keys(await taken(uuid, edit)).sort());
    expect(sent).toEqual(requests);

    // The compare after the save, against the form as it is on the screen: it is saved.
    const held = await readBack(uuid);
    const meant = await planOf7(v, [{ ...SAVED, ...change }]);
    expect(differences7(meant, held)).toEqual([]);
    const { encDate = FORM_DAY, ...answers } = { ...SAVED, ...change };
    expect(engine.readAnswers(model, held)).toEqual(answers);
    expect(held.instant.slice(0, 10)).toBe(encDate);
    expect(held.observations.filter((o) => 'date' in o)).toEqual([]);

    // Each changed answer once, under a new identity; the old one struck out and kept as it was.
    for (const address of changed) {
      const [was] = heldAt(before, address);
      const now = heldAt(held, address);
      expect(now.map((o) => o.value)).toEqual([change[address]]);
      expect(now[0]?.uuid).not.toBe(was?.uuid);
      expect(await obsById(was?.uuid ?? '')).toEqual({ voided: true, value: was?.value });
    }
    // Nothing held twice, and nothing left in force that the form does not show.
    expect(held.observations).toHaveLength(before.observations.length);
    const inForce = (await obsOf(v.patient)).map((o) => o.uuid).sort();
    expect(inForce).toEqual(held.observations.map((o) => o.uuid).sort());
    if (encDate === FORM_DAY) {
      const others = (of: Held6): string[] =>
        of.observations
          .filter((o) => !changed.some((address) => o.path === pathOf(address)))
          .map((o) => o.uuid)
          .sort();
      expect(others(held), 'the answers that did not change').toEqual(others(before));
    }
    const beside = { ...SAVED, ...change };
    expect((await diagnosesOf(uuid)).map((d) => d.concept)).toEqual(beside[DIAGNOSIS]);
    expect((await ordersOf(uuid)).map((o) => o.concept)).toEqual(beside['order1']);
  });
}

describe('check 24: a changed answer on the server', () => {
  test(
    'changed-24-beside: a number changed, a diagnosis replaced and a test swapped, in one save: taken, and read back as meant: the number once under a new identity, the old one struck out and kept, the new diagnosis and the new test alone, every other answer with its identity; and the compare after the save says it is saved. The fault: the number is changed in place, and the server refuses all of it (400, "Editing the fields [valueNumeric] on Obs is not allowed") and may keep the struck test',
    marks('changed-24-beside'),
    () => changedAndHeld({ pulse: 90, ...BESIDE }, ['pulse'], [['diagnoses', 'obs', 'orders']]),
  );
  test(
    'changed-24-member: the same with a number in a group, one in a group inside it and one in a row: taken, and each held once in its own group. The fault: the server is asked to change a member in place, or the new one is left outside its group',
    marks('changed-24-member'),
    () => {
      const change = { one: 41, deep: 43, 'tablets#1': 45 };
      return changedAndHeld({ ...change, ...BESIDE }, Object.keys(change), [['diagnoses', 'obs', 'orders']]); // prettier-ignore
    },
  );
  test(
    'changed-24-date: the date and a number changed on a form with groups: the answer and then the date alone, both taken: every answer is held once, under the new date, the number with its new value, and no member of a group is left in force that the form does not show. The faults: the number goes struck out and added beside the date, which the trial saw refused or left half held; or an identity with a value is still sent',
    marks('changed-24-date'),
    () =>
      changedAndHeld({ pulse: 90, encDate: NEW_DAY }, ['pulse'], [['obs'], ['encounterDatetime']]),
  );
  test(
    'changed-24-date-beside: the date, a number alone and one in a group changed, a diagnosis replaced and a test swapped: two requests, both taken, and all is held as meant under the new date. The fault: the first is refused, as it is today, and may keep the struck test',
    marks('changed-24-date-beside'),
    () =>
      changedAndHeld(
        { pulse: 90, deep: 43, ...BESIDE, encDate: NEW_DAY },
        ['pulse', 'deep'],
        [['diagnoses', 'obs', 'orders'], ['encounterDatetime']],
      ),
  );
});
