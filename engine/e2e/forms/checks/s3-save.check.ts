// Sprint 3's saving, the part with no backend (specs/o4-forms-s3-amendment.md, scenarios 13 to 15;
// the design note, section 14): the plan from a state, the dropping of hidden
// answers, the refusal before sending, the comparison of a plan with what is held, and (named in
// section 14, point 6, not built by the slice) reading an encounter into answers, the edit's plan,
// naming the refused answer and the un-escaping of text. Written by session 3E from the amendment
// and section 14; the slice's code was not read. No Docker, no network. Every patient is made up.
// The backend's part is e2e/forms/backend/ (`npm run check:forms-backend`).
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import { marks, repoRoot } from '../support/forms.js';
import { C, triage, type Value } from '../support/state.js';
import {
  CASE_DAY,
  COUNT,
  EXPECTED,
  SAVED_AFTER,
  TRIAGE_ENCOUNTER_TYPE,
  caseAt,
  conceptOf,
  expectedByPath,
  flat,
  heldFrom,
  hold,
  named,
  pathFor,
  plan,
  planned,
  save,
  stepsTo,
  valueMatches,
  type CaseName,
  type EditPlan,
  type EditResult,
  type EncounterAnswers,
  type EncounterFields,
  type HeldEncounter,
  type Now,
  type SavePlan,
  afterSave,
  D8_TRIAL,
  STEP_2_6,
  STEP_2_7A,
} from '../support/save.js';
import {
  OTHER,
  expectProviderAlone,
  refusalStands,
  withProviderRows,
} from '../support/provider.js';
import type { Step } from '../support/state.js';
import { date } from '../support/state.js';

// Made-up ids for the encounter's fields: no backend is asked here.
const FIELDS: EncounterFields = {
  patient: '5e0f0000-0000-4000-8000-000000000001',
  form: 'b7a1f2e0-03a3-4c1e-9d0f-0f4a5e3c2a01',
  providerRole: '5e0f0000-0000-4000-8000-000000000002',
};
const ENC: EncounterAnswers = {
  encDate: CASE_DAY,
  encLocation: '5e0f0000-0000-4000-8000-000000000003',
  encProvider: '5e0f0000-0000-4000-8000-000000000004',
};
/** Saved on the case's own day, at 09:30:15.250 in a zone three hours ahead (06:30:15 UTC). */
const NOW: Now = { day: CASE_DAY, instant: `${CASE_DAY}T09:30:15.250+03:00` };
const NOW_CUT = Date.parse(`${CASE_DAY}T06:30:15.000Z`);

const CASES: CaseName[] = ['1', '1b', '2', '3'];
/** The held observation at a path (it must be there). */
function at(held: HeldEncounter, path: string): HeldEncounter['observations'][number] {
  const found = held.observations.find((o) => o.path === path);
  if (!found) throw new Error(`nothing held at ${path}`);
  return found;
}
function one<T>(x: T | undefined): T {
  if (x === undefined) throw new Error('nothing there');
  return x;
}
const casePlan = (name: CaseName): SavePlan =>
  planned(plan(caseAt(name, SAVED_AFTER[name], ENC), { ...FIELDS }, NOW));

/** The plan holds exactly the case's table (the amendment, part 3), each in its right shape. */
function expectTable(p: SavePlan, name: CaseName): void {
  const expected = expectedByPath(EXPECTED[name]);
  const all = flat(p.observations);
  expect(all.length, `case ${name}: ${all.map((o) => o.path).join(', ')}`).toBe(COUNT[name]);
  const paths = all.map((o) => o.path.replace(/^o4-forms-/, ''));
  expect([...paths].sort()).toEqual([...expected.keys()].sort());
  for (const o of all) {
    const key = o.path.replace(/^o4-forms-/, '');
    const want = expected.get(key) ?? null;
    expect(
      valueMatches(o.value, want ?? null),
      `${key}: planned ${JSON.stringify(o.value)}, the table says ${String(want)}`,
    ).toBe(true);
    expect(o.path).toBe(pathFor(o.question, o.row));
    expect(o.path).toBe(save.pathOf(o.question, o.row));
    expect(o.concept, `${key}'s concept`).toBe(conceptOf(o.question));
    const kind =
      want === null
        ? 'group'
        : typeof want === 'number'
          ? 'number'
          : /^[0-9a-f]{8}$/.test(want)
            ? 'coded'
            : /^\d{4}-\d\d-\d\d$/.test(want)
              ? 'date'
              : 'text';
    expect(o.kind, `${key}'s kind`).toBe(kind);
  }
  // A group's members are inside it, with the group's row; nothing is a group outside the table.
  for (const o of p.observations) {
    if (o.kind !== 'group') {
      expect(o.members ?? [], `${o.path} is not a group and has members`).toEqual([]);
      continue;
    }
    for (const m of o.members ?? [])
      expect(m.row, `${m.path} is not in its group's row`).toBe(o.row);
  }
  // The three encounter questions are the encounter's fields, never observations.
  for (const x of ['encDate', 'encLocation', 'encProvider'])
    expect(
      paths.some((k) => k.startsWith(x)),
      `${x} planned as an observation`,
    ).toBe(false);
  // The encounter's own fields.
  expect(p.patient).toBe(FIELDS.patient);
  expect(p.encounterType).toBe(TRIAGE_ENCOUNTER_TYPE);
  expect(p.form).toBe(FIELDS.form);
  expect(p.location).toBe(ENC.encLocation);
  expect(p.provider).toBe(ENC.encProvider);
  expect(p.providerRole).toBe(FIELDS.providerRole);
}

describe('scenario 13: the plan for each case (the amendment, part 3)', () => {
  test(
    's3-1-plan: case 1, the boy of 5 after step 1.4: exactly the 18 of the table; nothing for a hidden or an empty question',
    marks('s3-1-plan'),
    () => {
      const p = casePlan('1');
      expectTable(p, '1');
      const paths = flat(p.observations).map((o) => o.question);
      for (const absent of [
        'tempMode',
        'bmi',
        'weightForBMI',
        'heightForBMI',
        'WeightheightScore',
        'weightHeightDiagnosis',
      ])
        expect(paths, `${absent} planned`).not.toContain(absent);
    },
  );
  test(
    "s3-2-plan: case 1b, the boy of 4 after step 1b.1 with case 1's vital signs: exactly 18; no bmiScore",
    marks('s3-2-plan'),
    () => {
      const p = casePlan('1b');
      expectTable(p, '1b');
      const paths = flat(p.observations).map((o) => o.question);
      for (const absent of ['bmiScore', 'bmiZScoreDiagnosis']) expect(paths).not.toContain(absent);
    },
  );
  test(
    's3-3-plan: case 2, the woman of 27 after step 2.5: exactly 24, two complaint groups with their members; no weight, height or headCircumference',
    marks('s3-3-plan'),
    () => {
      const p = casePlan('2');
      expectTable(p, '2');
      const top = p.observations.map((o) => o.path);
      expect(top).toContain('o4-forms-ComplaintLodgeByClient-0');
      expect(top).toContain('o4-forms-ComplaintLodgeByClient-1');
      // Members are inside their groups, not at the top (planted fault 4), and row 1's text is in row 1 (fault 5).
      for (const member of [
        'o4-forms-cOmplaIntField-0',
        'o4-forms-cOmplaIntField-1',
        'o4-forms-OtherSpecificComplaints-1',
      ])
        expect(top, `${member} at the top`).not.toContain(member);
      const row1 = p.observations.find((o) => o.path === 'o4-forms-ComplaintLodgeByClient-1');
      expect(row1?.members?.map((m) => [m.path, m.value])).toEqual(
        expect.arrayContaining([['o4-forms-OtherSpecificComplaints-1', 'Back pain']]),
      );
      const row0 = p.observations.find((o) => o.path === 'o4-forms-ComplaintLodgeByClient-0');
      expect(row0?.members?.map((m) => m.path)).toEqual(['o4-forms-cOmplaIntField-0']);
      const questions = flat(p.observations).map((o) => o.question);
      for (const absent of ['weight', 'height', 'headCircumference'])
        expect(questions).not.toContain(absent);
      expect(flat(p.observations).map((o) => o.path)).not.toContain(
        'o4-forms-OtherSpecificComplaints-0',
      );
    },
  );
  test(
    's3-4-plan: case 3, the girl of 12 after step 3.5: 23 with muac 20.5 as entered (D2: not converted); the two mobility answers by their own paths',
    marks('s3-4-plan'),
    () => {
      const p = casePlan('3');
      expectTable(p, '3');
      const mobility = flat(p.observations).filter((o) => o.concept === conceptOf('mobilityAdult'));
      expect(mobility.map((o) => [o.path, o.value?.toString().slice(0, 8)]).sort()).toEqual([
        ['o4-forms-mobilityAdult', '47e7d083'],
        ['o4-forms-mobilityChild', 'a899e7b4'],
      ]);
    },
  );
  test(
    "s3-plan-tick-box: two ticks of one tick-box question are two observations, in the order ticked, each with the question's path and concept",
    marks('s3-plan-tick-box'),
    () => {
      const steps = stepsTo('1', '1.4');
      const held = hold(
        '1',
        [...steps, { name: 'two ticks', set: { avpuLevelAdult: [C.voice, C.alert] } }],
        ENC,
      );
      const p = planned(plan(held, { ...FIELDS }, NOW));
      const ticks = flat(p.observations).filter((o) => o.question === 'avpuLevelAdult');
      expect(ticks.map((o) => [o.path, o.concept, o.kind, o.value])).toEqual([
        ['o4-forms-avpuLevelAdult', conceptOf('avpuLevelAdult'), 'coded', C.voice],
        ['o4-forms-avpuLevelAdult', conceptOf('avpuLevelAdult'), 'coded', C.alert],
      ]);
    },
  );
});

describe("the encounter's date (D5)", () => {
  test(
    's3-plan-date-today: dated today, the instant of saving is sent, cut to the whole second',
    marks('s3-plan-date-today'),
    () => {
      const p = casePlan('2');
      expect(p.date.kind).toBe('instant');
      expect(Date.parse(p.date.sent)).toBe(NOW_CUT);
    },
  );
  test(
    's3-plan-date-past: a past day is sent as the bare day, whatever the clock says (planted fault 9)',
    marks('s3-plan-date-past'),
    () => {
      const held = hold(
        '2',
        stepsTo('2', '2.5b'),
        { ...ENC, encDate: '2026-12-20' },
        date('2026-12-20'),
      );
      const p = planned(plan(held, { ...FIELDS }, NOW));
      expect(p.date).toEqual({ kind: 'day', sent: '2026-12-20' });
      const later = planned(
        plan(held, { ...FIELDS }, { day: '2027-01-05', instant: '2027-01-05T10:00:00.000Z' }),
      );
      expect(later.date).toEqual({ kind: 'day', sent: '2026-12-20' });
    },
  );
  test(
    's3-plan-date-answer: a date answer is sent as its day, YYYY-MM-DD, with no time (planted fault 8)',
    marks('s3-plan-date-answer'),
    () => {
      const lmp = flat(casePlan('2').observations).find((o) => o.question === 'lmpDate');
      expect(lmp?.value).toBe('2026-12-01');
      expect(lmp?.kind).toBe('date');
    },
  );
});

describe('scenario 14: refused by the engine, nothing planned (S3-6)', () => {
  test(
    "s3-6-refused-by-engine: case 2 at step 2.2 (systolic empty): no plan, a stop naming sysBP with the state's refusal",
    marks('s3-6-refused-by-engine'),
    () => {
      const r = plan(caseAt('2', '2.2', ENC), { ...FIELDS }, NOW);
      expect(r.planned).toBe(false);
      expect('plan' in r).toBe(false);
      if (r.planned) return;
      // The stop's kind and message are the state's (section 14, point 3): at 2.2 the state refuses
      // sysBP by the form's own check (sprint 2's case 2.2), so the kind is not fixed here.
      const kinds = r.stops.filter((s) => s.question === 'sysBP').map((s) => s.kind);
      expect(kinds.length, JSON.stringify(r.stops)).toBeGreaterThan(0);
      const held = caseAt('2', '2.2', ENC);
      const refused =
        held.state.questions.find((x) => x.address === 'sysBP')?.refused.map((x) => x.kind) ?? [];
      expect(kinds.sort()).toEqual([...refused].sort());
      for (const s of r.stops) expect(typeof s.message).toBe('string');
    },
  );
  test(
    's3-6-encounter-fields: an encounter field not given, or a date after today, stops the save',
    marks('s3-6-encounter-fields'),
    () => {
      const steps = stepsTo('2', '2.5b');
      const noLocation = hold(
        '2',
        [...steps, { name: 'no location', set: { encLocation: null } }],
        ENC,
      );
      const r1 = plan(noLocation, { ...FIELDS }, NOW);
      expect(r1.planned).toBe(false);
      if (!r1.planned) expect(r1.stops.length).toBeGreaterThan(0);
      const tomorrow = hold('2', steps, { ...ENC, encDate: '2026-12-22' });
      const r2 = plan(tomorrow, { ...FIELDS }, NOW);
      expect(r2.planned).toBe(false);
      if (!r2.planned)
        expect(r2.stops.map((s) => s.kind)).toEqual(expect.arrayContaining(['encounterField']));
    },
  );
  test(
    's3-plan-not-calculated: a "not calculated" result is planned as nothing, never 0 (case 2.6; planted fault 2)',
    marks('s3-plan-not-calculated'),
    () => {
      const p = planned(plan(hold('2', afterSave('2', [STEP_2_6]), ENC), { ...FIELDS }, NOW));
      const questions = flat(p.observations).map((o) => o.question);
      for (const absent of ['weightForBMI', 'bmi', 'bmiCategorization'])
        expect(questions).not.toContain(absent);
      expect(flat(p.observations).length).toBe(21);
    },
  );
  test(
    's3-plan-hidden: an answer the state shows hidden is not planned, even when the caller still holds it (case 2.7a; planted fault 1)',
    marks('s3-plan-hidden'),
    () => {
      const held = hold('2', afterSave('2', [STEP_2_6, STEP_2_7A]), ENC);
      const answers = { ...held.answers, weightForBMI: 60, heightForBMI: 160 };
      const p = planned(save.planSave(triage, held.state, answers, { ...FIELDS }, NOW));
      const questions = flat(p.observations).map((o) => o.question);
      for (const absent of ['weightForBMI', 'heightForBMI', 'bmi'])
        expect(questions).not.toContain(absent);
      const value = (q: string): unknown =>
        flat(p.observations).find((o) => o.question === q)?.value;
      expect(value('mobilityAdult')).toBe(C.stretcher);
      expect(value('tewsScore')).toBe(6);
      expect(value('tewsCategory')).toBe(C.veryUrgent);
    },
  );
});

describe('dropHidden (section 14, point 2)', () => {
  test(
    's3-drop-hidden: case 2 after 2.7a: weightForBMI and heightForBMI go and nothing else; neither argument changed; an unknown address kept',
    marks('s3-drop-hidden'),
    () => {
      const held = hold('2', afterSave('2', [STEP_2_6, STEP_2_7A]), ENC);
      const answers: Record<string, Value> = {
        ...held.answers,
        weightForBMI: 60,
        heightForBMI: 160,
        'noSuchQuestion#3': 'kept',
      };
      const before = JSON.stringify(answers);
      const stateBefore = JSON.stringify(held.state);
      const out = save.dropHidden(answers, held.state);
      expect(
        Object.keys(answers)
          .filter((k) => !(k in out))
          .sort(),
      ).toEqual(['heightForBMI', 'weightForBMI']);
      for (const [k, v] of Object.entries(out)) expect(v).toEqual(answers[k]);
      expect(JSON.stringify(answers)).toBe(before);
      expect(JSON.stringify(held.state)).toBe(stateBefore);
    },
  );
});

describe('the comparison (section 14, point 5)', () => {
  const kinds = (p: SavePlan, held: HeldEncounter): string[] => {
    const r = save.compareSaved(p, held);
    return r.same
      ? []
      : r.differences
          .map((d) => (d.kind === 'encounterField' ? `encounterField:${String(d.field)}` : d.kind))
          .sort();
  };
  test(
    's3-compare-same: each case\'s plan against a faithful read-back is "the same"',
    marks('s3-compare-same'),
    () => {
      for (const name of CASES)
        expect(save.compareSaved(casePlan(name), heldFrom(casePlan(name)))).toEqual({ same: true });
    },
  );
  test(
    's3-5-compare-extra: one observation held and not planned is named (S3-5; planted fault 17)',
    marks('s3-5-compare-extra'),
    () => {
      const p = casePlan('2');
      const held = heldFrom(p);
      held.observations.push({
        uuid: '5e0f0000-0000-4000-8000-0000000000e1',
        namespace: null,
        path: null,
        concept: conceptOf('triageNotes'),
        value: 'Synthetic extra',
        group: null,
      });
      const r = save.compareSaved(p, held);
      expect(r.same).toBe(false);
      if (r.same) return;
      expect(r.differences.map((d) => d.kind)).toEqual(['heldNotPlanned']);
      expect(JSON.stringify(r.differences[0])).toContain('5e0f0000-0000-4000-8000-0000000000e1');
      expect(save.describeDifference(one(r.differences[0])).length).toBeGreaterThan(0);
    },
  );
  test(
    's3-compare-missing: a planned observation not held is named',
    marks('s3-compare-missing'),
    () => {
      const p = casePlan('1');
      const held = heldFrom(p);
      held.observations = held.observations.filter((o) => o.path !== 'o4-forms-tewsScore');
      expect(kinds(p, held)).toEqual(['plannedNotHeld']);
    },
  );
  test(
    's3-compare-value: a value changed on the backend is named, numbers compared as numbers (planted fault 20)',
    marks('s3-compare-value'),
    () => {
      const p = casePlan('2');
      const changed = heldFrom(p);
      const temp = at(changed, 'o4-forms-temperature');
      temp.value = 38.7;
      expect(kinds(p, changed)).toEqual(['otherValue']);
      const asText = heldFrom(p);
      at(asText, 'o4-forms-weightForBMI').value = '60';
      expect(kinds(p, asText)).toEqual(['otherValue']);
      const sameNumber = heldFrom(p);
      at(sameNumber, 'o4-forms-bmi').value = 23.4;
      expect(save.compareSaved(p, sameNumber)).toEqual({ same: true });
      const dateWithTime = heldFrom(p);
      at(dateWithTime, 'o4-forms-lmpDate').value = '2026-12-01T00:00:00.000+0000';
      expect(save.compareSaved(p, dateWithTime)).toEqual({ same: true });
      const coded = heldFrom(p);
      at(coded, 'o4-forms-mobilityAdult').value = C.walking;
      expect(kinds(p, coded)).toEqual(['otherValue']);
    },
  );
  test(
    "s3-compare-group: a member held in the other row's group is named (planted fault 18)",
    marks('s3-compare-group'),
    () => {
      const p = casePlan('2');
      const held = heldFrom(p);
      const row0 = at(held, 'o4-forms-ComplaintLodgeByClient-0');
      const text = at(held, 'o4-forms-OtherSpecificComplaints-1');
      text.group = row0.uuid;
      expect(kinds(p, held)).toContain('otherGroup');
      const atTop = heldFrom(p);
      at(atTop, 'o4-forms-cOmplaIntField-0').group = null;
      expect(kinds(p, atTop)).toContain('otherGroup');
    },
  );
  test(
    "s3-compare-namespace: the same path under another namespace is not the plan's",
    marks('s3-compare-namespace'),
    () => {
      const p = casePlan('1');
      const held = heldFrom(p);
      at(held, 'o4-forms-pulseRate').namespace = 'another-client';
      expect(kinds(p, held)).toEqual(['heldNotPlanned', 'plannedNotHeld']);
    },
  );
  test(
    "s3-compare-encounter: the encounter's type, form, date, location and provider are compared (planted fault 19)",
    marks('s3-compare-encounter'),
    () => {
      const p = casePlan('1');
      const variants: [string, (h: HeldEncounter) => void][] = [
        [
          'encounterField:encounterType',
          (h) => (h.encounterType = '5e0f0000-0000-4000-8000-0000000000f1'),
        ],
        ['encounterField:form', (h) => (h.form = '5e0f0000-0000-4000-8000-0000000000f2')],
        ['encounterField:location', (h) => (h.location = '5e0f0000-0000-4000-8000-0000000000f3')],
        ['encounterField:date', (h) => (h.instant = `${CASE_DAY}T06:30:16.000+0000`)],
        [
          'encounterField:provider',
          (h) =>
            h.providers.push({
              provider: '5e0f0000-0000-4000-8000-0000000000f4',
              role: FIELDS.providerRole,
            }),
        ],
        [
          'encounterField:provider',
          (h) =>
            (h.providers = [
              { provider: ENC.encProvider, role: '5e0f0000-0000-4000-8000-0000000000f5' },
            ]),
        ],
      ];
      for (const [want, change] of variants) {
        const held = heldFrom(p);
        change(held);
        expect(kinds(p, held), want).toEqual([want]);
      }
    },
  );
  test(
    's3-compare-day: a day is held as that day at 00:00 UTC, and only that (D5)',
    marks('s3-compare-day'),
    () => {
      const held = hold(
        '2',
        stepsTo('2', '2.5b'),
        { ...ENC, encDate: '2026-12-20' },
        date('2026-12-20'),
      );
      const p = planned(plan(held, { ...FIELDS }, NOW));
      const back = heldFrom(p);
      expect(back.instant).toBe('2026-12-20T00:00:00.000+0000');
      expect(save.compareSaved(p, back)).toEqual({ same: true });
      back.instant = '2026-12-20T03:00:00.000+0000';
      expect(kinds(p, back)).toEqual(['encounterField:date']);
    },
  );
  test(
    's3-compare-group-value: a group held with a value is not the same',
    marks('s3-compare-group-value'),
    () => {
      const p = casePlan('2');
      const held = heldFrom(p);
      at(held, 'o4-forms-ComplaintLodgeByClient-0').value = 'something';
      expect(save.compareSaved(p, held).same).toBe(false);
    },
  );
});

// ---- Named in section 14, point 6, not built by the slice: pending until 3F builds them.

/** An identity in an edit's list: the text itself, or the `uuid` of an entry. */
function identity(item: unknown): string {
  if (typeof item === 'string') return item;
  const r = item as Record<string, unknown>;
  const id = r['uuid'] ?? r['identity'];
  if (typeof id !== 'string')
    throw new Error(`an edit entry with no identity: ${JSON.stringify(item)}`);
  return id;
}
/** A replacement's new value: `value`, as a planned observation names it. */
function newValue(item: unknown): unknown {
  const r = item as Record<string, unknown>;
  return 'value' in r
    ? r['value']
    : (r['observation'] as Record<string, unknown> | undefined)?.['value'];
}
const pathsOf = (held: HeldEncounter, ids: string[]): string[] =>
  ids
    .map(
      (id) =>
        held.observations.find((o) => o.uuid === id)?.path?.replace(/^o4-forms-/, '') ??
        `(not held: ${id})`,
    )
    .sort();

/** Saved after `savedSteps`, then `more` laid over; the edit's plan. */
function editOf(
  name: CaseName,
  savedSteps: Step[],
  more: Step[],
  saved?: HeldEncounter,
): { saved: HeldEncounter; result: EditResult } {
  const savedHeld =
    saved ?? heldFrom(planned(plan(hold(name, savedSteps, ENC), { ...FIELDS }, NOW)));
  const held = hold(name, [...savedSteps, ...more], ENC);
  const result = named('planEdit')(triage, held.state, held.answers, savedHeld, NOW);
  return { saved: savedHeld, result };
}
function expectEdit(result: EditResult): EditPlan {
  expect('planned' in result && result.planned, JSON.stringify(result).slice(0, 600)).toBe(true);
  return (result as { planned: true; edit: EditPlan }).edit;
}

describe("scenario 15, the edit's plan (planEdit; section 14, point 6)", () => {
  test(
    's3-10-plan-untouched: cases 1, 1b and 2 saved and opened again with no change: "nothing changed", no edit (D7; planted faults 11, 26)',
    marks('s3-10-plan-untouched'),
    () => {
      for (const name of ['1', '1b', '2'] as CaseName[]) {
        const { result } = editOf(name, afterSave(name, []), []);
        expect(result, `case ${name}`).toEqual({ nothingChanged: true });
      }
    },
  );
  test(
    's3-11-plan-cleared: case 1, weight cleared (1.5): voids weight, bmiScore, bmiZScoreDiagnosis; keeps 15; adds and replaces nothing (planted fault 12)',
    marks('s3-11-plan-cleared'),
    () => {
      const { saved, result } = editOf('1', afterSave('1', []), [
        { name: '1.5', set: { weight: null } },
      ]);
      const edit = expectEdit(result);
      expect(pathsOf(saved, edit.void.map(identity))).toEqual([
        'bmiScore',
        'bmiZScoreDiagnosis',
        'weight',
      ]);
      expect(edit.replace).toEqual([]);
      expect(edit.add).toEqual([]);
      expect(edit.keep.length).toBe(15);
    },
  );
  test(
    's3-12-plan-changed: case 1b, height 125 (1b.2): replaces height, heightLengthScore, HeightLengthDiagnosis; voids WeightheightScore, weightHeightDiagnosis; keeps 13',
    marks('s3-12-plan-changed'),
    () => {
      const { saved, result } = editOf('1b', afterSave('1b', []), [
        { name: '1b.2', set: { height: 125 } },
      ]);
      const edit = expectEdit(result);
      expect(pathsOf(saved, edit.replace.map(identity))).toEqual([
        'HeightLengthDiagnosis',
        'height',
        'heightLengthScore',
      ]);
      expect(pathsOf(saved, edit.void.map(identity))).toEqual([
        'WeightheightScore',
        'weightHeightDiagnosis',
      ]);
      expect(edit.add).toEqual([]);
      expect(edit.keep.length).toBe(13);
      const by = new Map(edit.replace.map((r) => [pathsOf(saved, [identity(r)])[0], newValue(r)]));
      expect(by.get('height')).toBe(125);
      expect(by.get('heightLengthScore')).toBe(3);
      expect(String(by.get('HeightLengthDiagnosis'))).toBe(C.normal);
    },
  );
  test(
    's3-14-plan-two-edits: case 2, weight cleared (2.6), then weight 60 and stretcher (2.7): what each voids, replaces and keeps (planted faults 14, 15, 16)',
    marks('s3-14-plan-two-edits'),
    () => {
      const first = editOf('2', afterSave('2', []), [STEP_2_6]);
      const e1 = expectEdit(first.result);
      expect(pathsOf(first.saved, e1.void.map(identity))).toEqual([
        'bmi',
        'bmiCategorization',
        'weightForBMI',
      ]);
      expect(e1.replace).toEqual([]);
      expect(e1.add).toEqual([]);
      expect(e1.keep.length).toBe(21);
      // Saved as 2.6 planned it, then step 2.7a.
      const at26 = heldFrom(
        planned(plan(hold('2', afterSave('2', [STEP_2_6]), ENC), { ...FIELDS }, NOW)),
      );
      const second = editOf('2', afterSave('2', [STEP_2_6]), [STEP_2_7A], at26);
      const e2 = expectEdit(second.result);
      expect(pathsOf(at26, e2.void.map(identity))).toEqual(['heightForBMI']);
      expect(pathsOf(at26, e2.replace.map(identity))).toEqual(['mobilityAdult', 'tewsScore']);
      expect(e2.add).toEqual([]);
      expect(pathsOf(at26, e2.keep.map(identity))).toContain('tewsCategory');
      expect(e2.keep.length).toBe(18);
    },
  );
  test(
    's3-15-plan-row-removed: case 2, complaint row 1 removed: voids its group and both members, in the one edit; keeps 21 (D1; planted fault 13)',
    marks('s3-15-plan-row-removed'),
    () => {
      const { saved, result } = editOf('2', afterSave('2', []), [
        {
          name: 'row 1 removed',
          set: { 'cOmplaIntField#1': null, 'OtherSpecificComplaints#1': null },
        },
      ]);
      const edit = expectEdit(result);
      expect(pathsOf(saved, edit.void.map(identity))).toEqual([
        'ComplaintLodgeByClient-1',
        'OtherSpecificComplaints-1',
        'cOmplaIntField-1',
      ]);
      expect(edit.replace).toEqual([]);
      expect(edit.add).toEqual([]);
      expect(edit.keep.length).toBe(21);
    },
  );
  test(
    's3-16-plan-date-location: the date alone, or the location alone, changed: allowed, and the plan says beforehand that every answer is saved again (D3)',
    marks('s3-16-plan-date-location'),
    () => {
      for (const set of [
        { encDate: '2026-12-20' },
        { encLocation: '5e0f0000-0000-4000-8000-0000000000a9' },
      ]) {
        const { result } = editOf('2', afterSave('2', []), [{ name: 'encounter field', set }]);
        const edit = expectEdit(result);
        expect(JSON.stringify(edit).toLowerCase(), JSON.stringify(set)).toContain(
          'every answer again',
        );
        expect(edit.void).toEqual([]);
        expect(edit.replace).toEqual([]);
        expect(edit.add).toEqual([]);
      }
    },
  );
  test(
    "s3-16a-plan-provider: a changed provider is refused before sending, in D4's words, until S5-P1 is built; from then on it is planned, alone",
    marks('s3-16a-plan-provider'),
    () => {
      const saved = withProviderRows(
        heldFrom(planned(plan(hold('2', afterSave('2', []), ENC), { ...FIELDS }, NOW))),
      );
      const { result } = editOf(
        '2',
        afterSave('2', []),
        [{ name: 'provider', set: { encProvider: OTHER } }],
        saved,
      );
      if (!refusalStands()) {
        expectProviderAlone(result, saved);
        return;
      }
      expect('planned' in result && !result.planned).toBe(true);
      const stops = (result as { stops: { message: string }[] }).stops;
      expect(stops.map((s) => s.message).join(' | ')).toContain(
        'changing the provider of a saved encounter is not built',
      );
    },
  );
});

describe('reading an encounter into answers, and naming a refused answer (section 14, point 6)', () => {
  test(
    's3-read-answers: a held encounter read into answers gives each entered answer at its address, numbers as numbers (planted fault 10)',
    marks('s3-read-answers'),
    () => {
      for (const name of ['1', '2', '3'] as CaseName[]) {
        const held = caseAt(name, SAVED_AFTER[name], ENC);
        const answers = named('readAnswers')(
          triage,
          heldFrom(planned(plan(held, { ...FIELDS }, NOW))),
        );
        for (const [address, value] of Object.entries(held.answers)) {
          if (['encDate', 'encLocation', 'encProvider'].includes(address)) continue;
          expect(answers[address], `case ${name}: ${address}`).toEqual(value);
        }
      }
    },
  );
  test(
    "s3-4-name-refused: after a refusal, the answer outside its concept's own limits is named: case 3's muac; none in case 2 (D2)",
    marks('s3-4-name-refused'),
    () => {
      const stops = named('nameRefused')(triage, casePlan('3'));
      expect(stops.map((s) => s.question)).toEqual(['muac']);
      expect(named('nameRefused')(triage, casePlan('2'))).toEqual([]);
    },
  );
});

describe("text as typed (D8, after 3E's trial)", () => {
  test(
    "s3-19-unescape: the data layer's unescapeText undoes exactly the backend's escaping, for every text of the trial (planted fault 27)",
    marks('s3-19-unescape'),
    async () => {
      const file = path.join(repoRoot, 'packages/core/src/data/encounters.ts');
      const dataLayer = (await import(file)) as { unescapeText?: (t: string) => string };
      if (typeof dataLayer.unescapeText !== 'function')
        throw new Error('the data layer has no unescapeText (section 14, 6)');
      for (const [typed, held] of D8_TRIAL) expect(dataLayer.unescapeText(held), held).toBe(typed);
    },
  );
});
