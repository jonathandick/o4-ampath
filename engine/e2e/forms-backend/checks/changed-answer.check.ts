// A changed answer on the Docker backend, sent by its held identity with its new value and apart from the
// diagnoses and the test orders (docs/forms/nested-groups-finding.md, at the top of the repository, section
// 19, checks 24 and 25; docs/forms/three-requests-trial.md, on the branch three-requests-trial). Written
// from those pages before the requests were built. Each edit is the engine's own plan, parted by it into
// requests, sent by the data layer one after the other as one press sends them, and judged by what the
// server holds afterwards.
//
// The server marks a number and keeps the range it judged by when the observation is first made, by the
// patient's age on that day. Its clock cannot be moved, so the birth date is, as in s5-5g-held-range: the
// child is 5 when the form is saved and 6 when it is corrected. The backend's own ranges for a pulse: at 5
// normal is 81 to 117, at 6 it is 74 to 111. Every patient and answer is made up, and removed.
import { describe, expect, test } from 'vitest';
import { inRequests, neverBeside } from '../../forms/support/changed-answer.js';
import { dataNamed, fixture, nowForBackend, obsById, obsOf, restOk, unwrap, withPatient } from '../../forms/support/backend.js'; // prettier-ignore
import { NUMERIC, dictionary, forms, marks, numberQuestion, type FormModel } from '../../forms/support/forms.js'; // prettier-ignore
import { recorded } from '../../forms/support/requests.js';
import { CD4, HYPERTENSION, MALARIA, VIRAL_LOAD, engine, fourJson, rawIn, type Answers, type Edit6, type Held6, type Json } from '../../forms/support/s6.js'; // prettier-ignore
import { BACKEND, data6, diagnosesOf, fixtures6, ordersOf, readBack } from '../../forms/support/s6-backend.js'; // prettier-ignore
import { differences7, fill7, groupOf, seven } from '../../forms/support/s7.js';
import { encounterAnswers, planEdit7, planOf7, saveAndTake, type Visit7 } from '../../forms/support/s7-backend.js'; // prettier-ignore
import { INNER, OUTER } from '../../forms/support/refused-edit.js';
import { date, q, type Patient } from '../../forms/support/state.js';

const daysAgo = (n: number): string =>
  new Date(Date.parse(nowForBackend().day) - n * 86_400_000).toISOString().slice(0, 10);
const [FORM_DAY, NEW_DAY] = [daysAgo(4), daysAgo(7)];
const DIAGNOSIS = 'finalDiagnosisId';
/** The backend's own pulse, whose ranges go by age; AMPATH's dictionary does not have it. */
const PULSE = `5087${'A'.repeat(32)}`;
const num = (id: string): Json =>
  numberQuestion(id, { questionOptions: { rendering: 'number', concept: PULSE } });
/** A made-up form read with that pulse among the concepts. */
function openedWith(questions: Json[]): FormModel {
  const known = dictionary as { concepts: Record<string, Record<string, unknown>> };
  const pulse = { ...known.concepts[NUMERIC], limits: {}, allowDecimal: true };
  const concepts = { ...known.concepts, [PULSE]: pulse };
  const { model, report } = forms.readForm(JSON.stringify(seven(questions)), {
    ...known,
    concepts,
  });
  if (!model || report.held.length > 0) throw new Error(JSON.stringify(report.held));
  return model;
}
const lifted = (id: string): Json => ({ ...structuredClone(rawIn(fourJson, id)), required: 'false' }); // prettier-ignore

/** Numbers alone, in a group, in a group inside it, and in rows; a diagnosis; the tests. */
const model = openedWith([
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
]);
// Normal at 5; those changed go to values that are normal at 5 and high at 6.
const NUMBERS: Answers = { pulse: 113, other: 90, one: 91, two: 92, deep: 93, beside: 94, 'tablets#0': 95, 'days#0': 96, 'tablets#1': 97, 'days#1': 98 }; // prettier-ignore
const SAVED: Answers = { ...NUMBERS, [DIAGNOSIS]: [MALARIA], order1: [CD4] };
/** The diagnosis replaced, and one test ordered in place of the other. */
const BESIDE: Answers = { [DIAGNOSIS]: [HYPERTENSION], order1: [VIRAL_LOAD] };

const pathOf = (address: string): string => `o4-forms-${address.replace('#', '-')}`;
const heldAt = (held: Held6, address: string): Held6['observations'] =>
  held.observations.filter((o) => o.path === pathOf(address));

// ---- A made-up child, five years old, and then six.

/** So many whole years and days before today. */
function yearsAgo(years: number, days: number): string {
  const born = new Date(Date.parse(daysAgo(days)));
  born.setUTCFullYear(born.getUTCFullYear() - years);
  return born.toISOString().slice(0, 10);
}
const boy = (born: string): Patient => ({ sex: 'M', birthDate: date(born) });
const [AT_FIVE, AT_SIX] = [yearsAgo(5, 225), yearsAgo(6, 60)];
/** Runs `fn` with the child at five, a form to fill for him dated `day`, and a call that makes him six. */
async function withChild(
  form: FormModel,
  day: string,
  fn: (v: Visit7, turnsSix: () => Promise<Visit7>) => Promise<void>,
): Promise<void> {
  // The fixture script makes and removes only patients of its own list of made-up names.
  const people = (fixture as unknown as { CASE_PATIENTS: Record<string, unknown> }).CASE_PATIENTS;
  people['changed'] = { givenName: 'Synthetic', familyName: 'Formscasechanged', gender: 'M', birthdate: AT_FIVE }; // prettier-ignore
  const { slice } = await fixtures6();
  const enc = { ...(await encounterAnswers()), encDate: day };
  await withPatient('changed', async (patient) => {
    const v: Visit7 = { patient, form: slice, model: form, enc, how: { patient: boy(AT_FIVE) } };
    await fn(v, async () => {
      const { person } = await restOk<{ person: { uuid: string } }>(
        'GET',
        `/patient/${patient}?v=custom:(person:(uuid))`,
      );
      await restOk('POST', `/person/${person.uuid}`, { birthdate: AT_SIX });
      return { ...v, how: { patient: boy(AT_SIX) } };
    });
  });
}

// ---- What the server holds with one number, read by the checks themselves.

/** The backend's own, for a pulse at five: critical and normal, low and high. */
const AT_FIVE_RANGE = [65, 81, 117, 131];
interface Judged {
  mark: string | null;
  /** The range it was judged by: critical and normal, low and high. */
  range: unknown[];
  previous: string | null;
}
async function judged(uuid: string): Promise<Judged> {
  const o = await restOk<{
    interpretation: string | null;
    referenceRange: Record<string, unknown> | null;
    previousVersion: { uuid: string } | null;
  }>('GET', `/obs/${uuid}?v=custom:(uuid,interpretation,referenceRange,previousVersion:(uuid))`);
  const range = o.referenceRange ?? {};
  return {
    mark: o.interpretation,
    range: ['lowCritical', 'lowNormal', 'hiNormal', 'hiCritical'].map((side) => range[side]),
    previous: o.previousVersion?.uuid ?? null,
  };
}
type Range = Record<string, unknown>;
const sidesOf = (range: Range | undefined): unknown[] =>
  ['lowCritical', 'lowNormal', 'hiNormal', 'hiCritical'].map((side) => range?.[side]);
/** The mark a range gives a value, by the server's own limits (s5-5e-stamp-by-age). */
function markBy(range: Range | undefined, value: number): string {
  const [lowCritical, lowNormal, hiNormal, hiCritical] = sidesOf(range) as [number, number, number, number]; // prettier-ignore
  if (value <= lowCritical) return 'CRITICALLY_LOW';
  if (value >= hiCritical) return 'CRITICALLY_HIGH';
  return value < lowNormal ? 'LOW' : value > hiNormal ? 'HIGH' : 'NORMAL';
}
/** The ranges the data layer fetches today for the patient, for the pulse. */
const rangesToday = async (v: Visit7): Promise<Range[]> =>
  unwrap(await dataNamed('referenceRanges')(v.patient, [PULSE], BACKEND), 'ranges') as Range[];
/** O4's alert for a number, as the state has it. */
const alertAt = (state: Parameters<typeof q>[0], address: string): string | null =>
  (q(state, address) as unknown as { alert?: { kind: string } | null }).alert?.kind ?? null;
/** The identities an observation points back to, the nearest first. */
async function leadsBackTo(uuid: string): Promise<string[]> {
  const { previous } = await judged(uuid);
  return previous === null ? [] : [previous, ...(await leadsBackTo(previous))];
}
/** It has the range and the mark the one it replaced was judged by; a new one would have others. */
async function keepsRange(now: string, before: Judged): Promise<void> {
  const { mark, range } = await judged(now);
  expect({ mark, range }, 'judged as the one it replaced').toEqual({ mark: before.mark, range: before.range }); // prettier-ignore
}
/**
 * The number now held leads back to the one it replaced: straight, or, where the date was changed, by the
 * one the first request made, for the server then makes every observation again (three-requests-trial.md).
 */
async function pointsBack(now: string, was: string, dateToo: boolean): Promise<void> {
  const back = await leadsBackTo(now);
  expect(dateToo ? back : back.slice(0, 1), 'points back to the old one').toContain(was);
}

// ---- One press.

/** Sent, and taken, in one request that writes, with no changed answer beside a diagnosis or a test. */
async function taken(uuid: string, edit: Edit6, before: Held6): Promise<string[]> {
  const { value, writes } = await recorded(() => data6.editEncounter(uuid, edit, BACKEND));
  const body = writes[0]?.body as Json;
  neverBeside(body, before);
  expect(value).toEqual({ ok: true });
  expect(writes).toHaveLength(1);
  return Object.keys(body).sort();
}
/** The change planned, and sent as the engine parts it: what each request held, in their order. */
async function press(v: Visit7, uuid: string, change: Answers, before: Held6): Promise<string[][]> {
  const { result } = await planEdit7(v, uuid, [change]);
  if (!('planned' in result) || !result.planned) throw new Error(JSON.stringify(result));
  const sent: string[][] = [];
  for (const edit of inRequests(result.edit, before)) sent.push(await taken(uuid, edit, before));
  return sent;
}

/** The form saved, opened again, changed, sent, and all that is then held looked at. */
function changedAndHeld(
  change: Answers,
  changed: string[],
  requests: string[][],
  also: { pointBack: string[]; keepRange: string[] },
): Promise<void> {
  return withChild(model, FORM_DAY, async (five, turnsSix) => {
    const { uuid, held: before } = await saveAndTake(await planOf7(five, [SAVED]));
    const first = new Map<string, Judged>();
    for (const address of changed)
      first.set(address, await judged(heldAt(before, address)[0]?.uuid ?? ''));
    const v = await turnsSix();
    expect(await press(v, uuid, change, before)).toEqual(requests);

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
      const judgedBefore = first.get(address);
      if (!now[0] || !was || !judgedBefore) throw new Error(`nothing is held for ${address}`);
      if (also.keepRange.includes(address)) {
        // The range is there to be kept, and is the one for a child of five.
        expect(judgedBefore).toMatchObject({ mark: 'NORMAL', range: AT_FIVE_RANGE });
        await keepsRange(now[0].uuid, judgedBefore);
      }
      if (also.pointBack.includes(address))
        await pointsBack(now[0].uuid, was.uuid, encDate !== FORM_DAY);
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
const [ANSWERS, REST, DATE] = [['obs'], ['diagnoses', 'orders'], ['encounterDatetime']];
const both = (...of: string[]) => ({ pointBack: of, keepRange: of });

describe('check 24: a changed answer on the server', () => {
  test(
    'changed-24-beside: a number changed, a diagnosis replaced and a test swapped, in one press: two requests, the answer and then the diagnoses and tests, both taken, and read back as meant: the number once, pointing back to the old one and with the range it was judged by; the old one struck out and kept, the new diagnosis and the new test alone, every other answer with its identity; and the compare after the save says it is saved. The faults: all goes in one request, and the server refuses it (400, "Editing the fields [valueNumeric] on Obs is not allowed") and may keep the struck test; or the number is struck out and added, points to nothing and is judged by the age of today',
    marks('changed-24-beside'),
    () => changedAndHeld({ pulse: 114, ...BESIDE }, ['pulse'], [ANSWERS, REST], both('pulse')),
  );
  test(
    'changed-24-member: the same with a number in a group, one in a group inside it and one in a row: both requests taken, and each held once in its own group, pointing back to the old one and with its range. The faults: a member goes in one request with the diagnoses and tests; it is left outside its group; or it is struck out and added',
    marks('changed-24-member'),
    () => {
      const change = { one: 115, deep: 116, 'tablets#1': 117 };
      const changed = Object.keys(change);
      return changedAndHeld({ ...change, ...BESIDE }, changed, [ANSWERS, REST], both(...changed));
    },
  );
  test(
    'changed-24-date: the date and a number changed on a form with groups: the answer and then the date alone, both taken: every answer is held once, under the new date, the number with its new value, and no member of a group is left in force that the form does not show. The fault: the number goes beside the date, which the trial saw refused or left half held',
    marks('changed-24-date'),
    () =>
      changedAndHeld({ pulse: 114, encDate: NEW_DAY }, ['pulse'], [ANSWERS, DATE], {
        pointBack: [],
        keepRange: [],
      }),
  );
  test(
    'changed-24-date-beside: the date, a number alone and one in a group changed, a diagnosis replaced and a test swapped: three requests, the answers, then the diagnoses and tests, then the date alone, all taken, and all is held as meant under the new date, each changed number leading back to the old one, and the one outside any group with its range (the one in a group is judged again, see changed-24-date-member-range). The faults: the first is refused, as it is today, and may keep the struck test; or the date goes before the diagnoses and tests, or beside them',
    marks('changed-24-date-beside'),
    () =>
      changedAndHeld(
        { pulse: 114, deep: 116, ...BESIDE, encDate: NEW_DAY },
        ['pulse', 'deep'],
        [ANSWERS, REST, DATE],
        { pointBack: ['pulse', 'deep'], keepRange: ['pulse'] },
      ),
  );
  // Section 19 had a number keep its range here too. It does not: section 20 found that when the date is
  // changed the server judges every number in a group again by the age of today, and that no request gets
  // past it (docs/forms/date-rejudges-trial.md). So the date's confirmation names the numbers whose mark
  // will be another (the project owner, 28 December 2026). That it names them is the screen suite's
  // (e2e/forms-screen/checks/date-judged-again.scenario.ts); that what it can say is true is held here.
  test(
    'changed-24-date-member-range: section 20, part (4), piece 7: the date and a number in a group changed, the child now 6: the range fetched for today foretells the mark that the server then gives to every number in a group, changed or not, in a group inside it and in a row, and foretells which will have another than they had; afterwards the alert on the screen is by the range the server holds; and a number outside any group keeps its range and mark. The faults: a warning by the fetched range names the wrong numbers, or the wrong marks; or the screen and the record do not agree after the save',
    marks('changed-24-date-member-range'),
    () =>
      withChild(model, FORM_DAY, async (five, turnsSix) => {
        // `two` and `beside` cross from normal to high unchanged; `one` is low at five and normal at six.
        const answers = { ...SAVED, one: 78, two: 113, beside: 114, 'days#1': 115 };
        const { uuid, held: before } = await saveAndTake(await planOf7(five, [answers]));
        const six = await turnsSix();
        const ranges = await rangesToday(six);
        const change = { deep: 116, encDate: NEW_DAY };
        expect(await press(six, uuid, change, before)).toEqual([ANSWERS, DATE]);
        const held = await readBack(uuid);
        const after: Answers = { ...answers, deep: 116 };
        const others: string[] = [];
        for (const address of [
          'one',
          'two',
          'deep',
          'beside',
          'tablets#0',
          'days#0',
          'tablets#1',
          'days#1',
        ]) {
          const was = await judged(heldAt(before, address)[0]?.uuid ?? '');
          const now = await judged(heldAt(held, address)[0]?.uuid ?? '');
          const foretold = markBy(ranges[0], after[address] as number);
          expect([address, now.mark]).toEqual([address, foretold]);
          expect([address, now.range]).toEqual([address, sidesOf(ranges[0])]);
          if (was.mark !== foretold) others.push(address);
        }
        // What the confirmation has to name, and nothing else: something is there to be warned of.
        expect(others).toEqual(['one', 'two', 'deep', 'beside', 'days#1']);
        const { state } = fill7(model, [{ ...six.enc, ...after }], { ...six.how, facts: { ranges, saved: held } }); // prettier-ignore
        const alerts = ['one', 'two', 'deep', 'pulse'].map((address) => alertAt(state, address));
        expect(alerts, 'the screen, as the record').toEqual([null, 'normal', 'normal', null]);
        const alone = await judged(heldAt(held, 'pulse')[0]?.uuid ?? '');
        expect(alone).toMatchObject({ mark: 'NORMAL', range: AT_FIVE_RANGE });
      }),
  );
});

describe('check 25: a corrected number keeps the mark of the visit', () => {
  test(
    "changed-25-held-range: a child's pulse of 113 on a form of 200 days ago, saved at 5, when it is normal, and corrected at 6 to 114, which is high at 6, with a diagnosis replaced, in one press: saved; the mark is NORMAL and the range the one first held, and there is no alert before the save and none after it. The faults: the number is struck out and added, and the server marks it HIGH by today's age, with no alert before the save and one after; or it goes beside the diagnosis, and all is refused",
    marks('changed-25-held-range'),
    () => {
      const form = openedWith([num('pulse'), lifted(DIAGNOSIS)]);
      return withChild(form, daysAgo(200), async (five, turnsSix) => {
        const saved = await saveAndTake(await planOf7(five, [{ pulse: 113, [DIAGNOSIS]: [MALARIA] }])); // prettier-ignore
        const { uuid, held: before } = saved;
        const [was] = heldAt(before, 'pulse');
        const first = await judged(was?.uuid ?? '');
        expect(first).toMatchObject({ mark: 'NORMAL', range: AT_FIVE_RANGE });

        const six = await turnsSix();
        const ranges = await rangesToday(six);
        /** O4's alert for the pulse, with the form as the server holds it, or with none held. */
        const alert = (pulse: number, held?: Held6): string | null => {
          const facts = { ranges, ...(held === undefined ? {} : { saved: held }) };
          const { state } = fill7(form, [{ ...six.enc, pulse }], { ...six.how, facts });
          return alertAt(state, 'pulse');
        };
        // What makes this check see the fault: by the range for today, 114 is high.
        expect(alert(114), 'by the range fetched today').toBe('normal');
        expect(alert(114, before), 'typed, not yet saved').toBeNull();

        const change = { pulse: 114, [DIAGNOSIS]: [HYPERTENSION] };
        expect(await press(six, uuid, change, before)).toEqual([['obs'], ['diagnoses']]);
        const held = await readBack(uuid);
        expect(engine.readAnswers(form, held)).toEqual(change);
        const [now, ...more] = heldAt(held, 'pulse');
        expect(more).toEqual([]);
        await keepsRange(now?.uuid ?? '', first);
        await pointsBack(now?.uuid ?? '', was?.uuid ?? '', false);
        expect(alert(114, held), 'saved').toBeNull();
        expect((await diagnosesOf(uuid)).map((d) => d.concept)).toEqual([HYPERTENSION]);
      });
    },
  );
});
