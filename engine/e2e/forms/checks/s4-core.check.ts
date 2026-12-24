// Sprint 4's checks of the core, with no screen and no backend (specs/o4-forms-s4-amendment.md;
// the design note, section 16). Written by session 4D, 21 Dec 2026, from the
// amendment and section 16 alone; the code of packages/forms-ui, packages/core/src/data/form-needs.ts
// and sites/forms-checks/o4-form was not read.
//
// What was fetched handed to the working-out (section 14's open point, "the last visit and the
// ranges are not yet given to workOut"; section 7's brief): the range alert (RR-2 to RR-5, RR-7,
// RR-10; rows S4-5a to S4-5e) and the last value (R13-2 to R13-4, R13-8; rows S4-19a and S4-19b).
// The patient compared (S4-Pb) and the visit compared (S4-Va's part with no backend). The date
// before the visit began (S4-Vb) and the look (S4-14e to S4-14g's pure part), as section 16,
// item 8 names them.
//
// Where no field name is stated, the checks assume one; README, "What the checks assume".
import { describe, expect, test } from 'vitest';
import { marks } from '../support/forms.js';
import {
  BOY_OF_5,
  ENCOUNTER,
  api,
  triage,
  type FormState,
  type QuestionState,
  type Value,
} from '../support/state.js';
import {
  CASE_DAY,
  conceptOf,
  heldFrom,
  hold,
  pathFor,
  plan,
  planned,
  save,
  stepsTo,
  type EncounterAnswers,
  type EncounterFields,
  type HeldEncounter,
  type Now,
  type SaveDifference,
  type SavePlan,
} from '../support/save.js';

const FIELDS: EncounterFields = {
  patient: 'patient-made-up-1',
  form: 'form-made-up-1',
  providerRole: 'role-made-up-1',
};
const ENC: EncounterAnswers = {
  encDate: CASE_DAY,
  encLocation: 'location-made-up-1',
  encProvider: 'provider-made-up-1',
};
const NOW: Now = { day: CASE_DAY, instant: `${CASE_DAY}T09:30:15.250+03:00` };

const casePlan = (fields: EncounterFields = FIELDS): SavePlan =>
  planned(plan(hold('1', stepsTo('1', '1.3'), ENC), fields, NOW));

// ---- What was fetched, as the data layer gives it (section 16, item 4): `referenceRanges` gives
// one entry per concept asked, `null` on a side with no value (section 14, as built by 3F; the
// fields below are what the call gave for the boy of 5 on the Docker backend, run by this session,
// 21 Dec 2026). `lastVisit` gives a `HeldEncounter` or `null`.

interface Range {
  concept: string;
  lowNormal: number | null;
  hiNormal: number | null;
  lowCritical: number | null;
  hiCritical: number | null;
  lowAbsolute: number | null;
  hiAbsolute: number | null;
}
const RANGED = ['temperature', 'pulseRate', 'sysBP', 'diasBP', 'respRate', 'oxygenSat'] as const;
const none = (concept: string): Range => ({
  concept,
  lowNormal: null,
  hiNormal: null,
  lowCritical: null,
  hiCritical: null,
  lowAbsolute: null,
  hiAbsolute: null,
});
/** The test backend's ranges as loaded (D11): pulse 60 to 100, critical 45 to 110; others none. */
const TEST_RANGES: Range[] = RANGED.map((q) =>
  q === 'pulseRate'
    ? {
        ...none(conceptOf(q)),
        lowNormal: 60,
        hiNormal: 100,
        lowCritical: 45,
        hiCritical: 110,
        lowAbsolute: 0,
        hiAbsolute: 230,
      }
    : none(conceptOf(q)),
);

interface Fetched {
  ranges?: Range[];
  lastVisit?: HeldEncounter | null;
}
/**
 * `workOut` with what was fetched. The amendment and section 16 name no field: the checks hand it
 * twice, as `ranges` and `lastVisit` beside `patient`, and again inside `fetched`, so that either
 * place the builder chooses is met. A key `workOut` does not read changes nothing.
 */
function workWith(answers: Record<string, Value>, fetched: Fetched): FormState {
  const input = {
    patient: BOY_OF_5,
    encounterDate: ENCOUNTER,
    answers,
    ...fetched,
    fetched,
  };
  return api.workOut(triage, input);
}
function q(state: FormState, address: string): QuestionState & Record<string, unknown> {
  const found = state.questions.find((x) => x.address === address);
  if (!found) throw new Error(`no question at ${address}`);
  return found as QuestionState & Record<string, unknown>;
}

/** The question's alert: `alert`, `{ kind: 'normal' | 'critical', … }` naming its range. */
function alertOf(state: FormState, address: string): { kind: string | null; text: string } | null {
  const a = q(state, address)['alert'];
  if (a === undefined || a === null) return null;
  const kind = (a as Record<string, unknown>)['kind'];
  return { kind: typeof kind === 'string' ? kind : null, text: JSON.stringify(a) };
}
/** The question's last value: `lastValue`, `{ value, date, … }`. */
function lastOf(state: FormState, address: string): Record<string, unknown> | null {
  const v = q(state, address)['lastValue'];
  if (v === undefined || v === null) return null;
  return v as Record<string, unknown>;
}
function mentions(text: string, n: number): boolean {
  return new RegExp(`(^|[^0-9.])${String(n)}([^0-9]|$)`).test(text);
}

describe('scenario 5, the range alert: what was fetched handed to workOut (RR-2 to RR-7)', () => {
  test(
    's4-5a-range-normal: the boy, pulse 108: an alert of kind "normal" naming 60 and 100; the answer stands, not refused',
    marks('s4-5a-range-normal'),
    () => {
      const state = workWith({ pulseRate: 108 }, { ranges: TEST_RANGES, lastVisit: null });
      const alert = alertOf(state, 'pulseRate');
      expect(alert, 'no alert on pulseRate').not.toBeNull();
      expect(alert?.kind).toBe('normal');
      expect(mentions(alert?.text ?? '', 60) && mentions(alert?.text ?? '', 100), alert?.text).toBe(
        true,
      );
      expect(q(state, 'pulseRate').value).toBe(108);
      expect(q(state, 'pulseRate').refused).toEqual([]);
    },
  );
  test(
    's4-5b-range-critical: pulse 128 and 40, and exactly 110 and 45 (the critical alert begins at the limit itself; 16a item 3, (A), 21 Dec 2026): an alert of kind "critical" naming 45 and 110 (RR-5; Q8); not refused',
    marks('s4-5b-range-critical'),
    () => {
      for (const pulse of [128, 40, 110, 45]) {
        const state = workWith({ pulseRate: pulse }, { ranges: TEST_RANGES, lastVisit: null });
        const alert = alertOf(state, 'pulseRate');
        expect(alert?.kind, `pulse ${String(pulse)}`).toBe('critical');
        expect(
          mentions(alert?.text ?? '', 45) && mentions(alert?.text ?? '', 110),
          alert?.text,
        ).toBe(true);
        expect(q(state, 'pulseRate').refused).toEqual([]);
      }
    },
  );
  test(
    's4-5c-range-ends: pulse 100, then 60, then 101 and 59, then 109 and 46: no alert at the ends (RR-3), a normal one just past them (planted fault 1) and just short of the critical limits (16a item 3, (A))',
    marks('s4-5c-range-ends'),
    () => {
      for (const pulse of [100, 60, 80])
        expect(
          alertOf(workWith({ pulseRate: pulse }, { ranges: TEST_RANGES }), 'pulseRate'),
          `pulse ${String(pulse)}`,
        ).toBeNull();
      for (const pulse of [101, 59, 109, 46])
        expect(
          alertOf(workWith({ pulseRate: pulse }, { ranges: TEST_RANGES }), 'pulseRate')?.kind,
          `pulse ${String(pulse)}`,
        ).toBe('normal');
    },
  );
  test(
    's4-5d-no-range: temperature 39 with no range (RR-2); no answer; no ranges handed at all: no alert anywhere',
    marks('s4-5d-no-range'),
    () => {
      const withTemp = workWith({ temperature: 39 }, { ranges: TEST_RANGES });
      expect(alertOf(withTemp, 'temperature')).toBeNull();
      const empty = workWith({}, { ranges: TEST_RANGES });
      for (const address of RANGED) expect(alertOf(empty, address), address).toBeNull();
      // Pulse 108 with no ranges handed: nothing to compare with, so no alert.
      expect(alertOf(workWith({ pulseRate: 108 }, {}), 'pulseRate')).toBeNull();
      // And the alert is the fetched range's, not one of its own: pulse 108 alerts only with it.
      expect(
        alertOf(workWith({ pulseRate: 108 }, { ranges: TEST_RANGES }), 'pulseRate'),
      ).not.toBeNull();
    },
  );
  test(
    's4-RR7-one-side: only hiNormal 100 given: 108 alerts "normal", 30 does not; only lowCritical 45: 40 alerts "critical"',
    marks('s4-RR7-one-side'),
    () => {
      const pulse = conceptOf('pulseRate');
      const high: Range[] = [{ ...none(pulse), hiNormal: 100 }];
      expect(alertOf(workWith({ pulseRate: 108 }, { ranges: high }), 'pulseRate')?.kind).toBe(
        'normal',
      );
      expect(alertOf(workWith({ pulseRate: 30 }, { ranges: high }), 'pulseRate')).toBeNull();
      const low: Range[] = [{ ...none(pulse), lowCritical: 45 }];
      expect(alertOf(workWith({ pulseRate: 40 }, { ranges: low }), 'pulseRate')?.kind).toBe(
        'critical',
      );
    },
  );
  test(
    's4-5e-nothing-saved: case 1 to 1.3 with pulse 128, its alert showing: the plan saves 128 and nothing about a range, no `interpretation` (RR-10)',
    marks('s4-5e-nothing-saved'),
    () => {
      const held = hold(
        '1',
        [...stepsTo('1', '1.3'), { name: 'pulse', set: { pulseRate: 128 } }],
        ENC,
      );
      const state = workWith(held.answers, { ranges: TEST_RANGES, lastVisit: null });
      expect(alertOf(state, 'pulseRate')?.kind).toBe('critical');
      const p = planned(save.planSave(triage, state, held.answers, FIELDS, NOW));
      const pulse = p.observations.find((o) => o.path === pathFor('pulseRate'));
      expect(pulse?.value).toBe(128);
      expect(JSON.stringify(p)).not.toMatch(/interpretation/i);
      expect(JSON.stringify(p)).not.toMatch(/"alert"/);
    },
  );
});

// ---- The last value (R13). The boy's earlier triage: height 104 on 1 Sep 2026 (row S4-19a).
const HEIGHT = conceptOf('height');
function earlier(observations: HeldEncounter['observations']): HeldEncounter {
  return {
    uuid: 'encounter-made-up-earlier',
    instant: '2026-09-01T10:15:00.000+0000',
    encounterType: 'encounter-type-made-up',
    form: 'form-made-up-1',
    location: 'location-made-up-1',
    visit: 'visit-made-up-earlier',
    providers: [{ provider: 'provider-made-up-1', role: 'role-made-up-1' }],
    observations,
  };
}
const HEIGHT_104 = {
  uuid: 'obs-made-up-height',
  namespace: 'o4-forms',
  path: pathFor('height'),
  concept: HEIGHT,
  value: 104,
  group: null,
};

describe('scenario 19, the last value: the earlier triage handed to workOut (R13)', () => {
  test(
    "s4-19a-last-value: the boy with an earlier triage (height 104, 1 Sep 2026): height's last value is 104 of 2026-09-01; height itself stays empty and is not planned (R13-4)",
    marks('s4-19a-last-value'),
    () => {
      const state = workWith({}, { ranges: TEST_RANGES, lastVisit: earlier([HEIGHT_104]) });
      const last = lastOf(state, 'height');
      expect(last, 'no lastValue on height').not.toBeNull();
      expect(last?.['value']).toBe(104);
      expect(JSON.stringify(last)).toContain('2026-09-01');
      expect(q(state, 'height').value).toBeNull();
      // Nothing saved from it: case 1 to 1.3 (no height typed) plans no height.
      const held = hold('1', stepsTo('1', '1.3'), ENC);
      const withLast = workWith(held.answers, { lastVisit: earlier([HEIGHT_104]) });
      const p = planned(save.planSave(triage, withLast, held.answers, FIELDS, NOW));
      expect(p.observations.some((o) => o.path === pathFor('height'))).toBe(false);
      expect(JSON.stringify(p)).not.toContain('104');
    },
  );
  test(
    's4-19b-no-last-value: no earlier triage (null); an earlier one with no height (R13-3); its height only inside a group (R13-8): no last value',
    marks('s4-19b-no-last-value'),
    () => {
      expect(lastOf(workWith({}, { lastVisit: null }), 'height')).toBeNull();
      expect(lastOf(workWith({}, { lastVisit: earlier([]) }), 'height')).toBeNull();
      const inGroup = { ...HEIGHT_104, group: 'obs-made-up-group' };
      expect(lastOf(workWith({}, { lastVisit: earlier([inGroup]) }), 'height')).toBeNull();
      // And the last value is the one handed, not one of its own: 104 shows only with it.
      expect(lastOf(workWith({}, { lastVisit: earlier([HEIGHT_104]) }), 'height')).not.toBeNull();
    },
  );
});

// ---- The patient and the visit compared (Review 3, item 3; Q5; section 16, item 8).

function onlyDifference(p: SavePlan, held: HeldEncounter): SaveDifference {
  const c = save.compareSaved(p, held);
  expect(c.same, JSON.stringify(c)).toBe(false);
  if (c.same) throw new Error('the same');
  expect(c.differences.length, JSON.stringify(c.differences)).toBe(1);
  const [d] = c.differences;
  if (!d) throw new Error('no difference');
  return d;
}

describe('the patient compared (S4-Pb; planted fault 5)', () => {
  test(
    's4-Pb-patient-compared: a made-up read-back the same in all but the patient is not the same: one difference, encounterField "patient", named in words',
    marks('s4-Pb-patient-compared'),
    () => {
      const p = casePlan();
      const held = { ...heldFrom(p), patient: 'patient-made-up-other' } as HeldEncounter;
      const d = onlyDifference(p, held);
      expect(d.kind).toBe('encounterField');
      expect(d.field).toBe('patient');
      expect(save.describeDifference(d)).toMatch(/patient/i);
      // The same patient held: the same.
      expect(
        save.compareSaved(p, { ...heldFrom(p), patient: p.patient } as HeldEncounter).same,
      ).toBe(true);
    },
  );
});

describe('the visit compared (S4-Va, its part with no backend; planted fault 23)', () => {
  test(
    "s4-Va-visit-compared: the plan carries the fields' visit; a read-back the same in all but the visit is not the same, one difference, the visit; with no visit in the fields the plan has none",
    marks('s4-Va-visit-compared'),
    () => {
      const p = casePlan({ ...FIELDS, visit: 'visit-made-up-1' } as EncounterFields);
      expect((p as SavePlan & { visit?: string }).visit).toBe('visit-made-up-1');
      expect(save.compareSaved(p, { ...heldFrom(p), visit: 'visit-made-up-1' }).same).toBe(true);
      const d = onlyDifference(p, { ...heldFrom(p), visit: 'visit-made-up-other' });
      expect(d.kind).toBe('encounterField');
      expect(d.field).toBe('visit');
      const none = onlyDifference(p, { ...heldFrom(p), visit: null });
      expect(none.field).toBe('visit');
      // No visit handed: as before, key for key; the visit is not looked at.
      const without = casePlan();
      expect('visit' in without).toBe(false);
      expect(
        save.compareSaved(without, { ...heldFrom(without), visit: 'visit-made-up-1' }).same,
      ).toBe(true);
    },
  );
  test(
    "s4-Vb-before-visit: the encounter's date a day before the visit's start: not planned, one stop at the date question, kind encounterField, the visit's start in the words; the visit's own day plans",
    marks('s4-Vb-before-visit'),
    () => {
      const fields = {
        ...FIELDS,
        visit: 'visit-made-up-1',
        visitStart: '2026-12-20T08:00:00.000+0000',
      } as EncounterFields;
      const before = plan(
        hold('1', stepsTo('1', '1.3'), { ...ENC, encDate: '2026-12-19' }),
        fields,
        {
          day: CASE_DAY,
          instant: NOW.instant,
        },
      );
      expect(before.planned, JSON.stringify(before).slice(0, 400)).toBe(false);
      if (before.planned) return;
      const stop = before.stops.find((s) => s.kind === 'encounterField');
      expect(stop, JSON.stringify(before.stops)).toBeDefined();
      expect(stop?.address ?? stop?.question).toBe('encDate');
      expect(stop?.message).toMatch(/visit began/);
      expect(stop?.message).toContain('20 Dec 2026');
      const onTheDay = plan(
        hold('1', stepsTo('1', '1.3'), { ...ENC, encDate: '2026-12-20' }),
        fields,
        {
          day: CASE_DAY,
          instant: NOW.instant,
        },
      );
      expect(onTheDay.planned, JSON.stringify(onTheDay).slice(0, 400)).toBe(true);
    },
  );
});

// ---- The look (section 16, item 8: `lookFor(plan, found)`, pure; rows S4-14e to S4-14g).
interface LookApi {
  lookFor?(
    plan: SavePlan,
    found: HeldEncounter[],
  ):
    | { outcome: 'foundSame'; encounter: HeldEncounter }
    | { outcome: 'foundOther'; encounters: HeldEncounter[] }
    | { outcome: 'notFound' };
}
function lookFor(): NonNullable<LookApi['lookFor']> {
  const lookApi = save as unknown as LookApi;
  if (typeof lookApi.lookFor !== 'function')
    throw new Error('@o4/forms has no lookFor (section 16, item 8)');
  return (p, found) => {
    if (!lookApi.lookFor) throw new Error('@o4/forms has no lookFor');
    return lookApi.lookFor(p, found);
  };
}

describe('the look before a second sending (scenario 14 reworded; Q6)', () => {
  test(
    's4-14-look-for: none found is notFound; one the same is foundSame with it; one other is foundOther; another and the same (a past day, Q6) is foundSame with the same one',
    marks('s4-14-look-for'),
    () => {
      const p = casePlan();
      const same = heldFrom(p);
      const otherValue = heldFrom(p);
      const temp = otherValue.observations.find((o) => o.path === pathFor('temperature'));
      if (!temp) throw new Error('case 1 to 1.3 planned no temperature');
      temp.value = Number(temp.value) + 1;
      expect(lookFor()(p, [])).toEqual({ outcome: 'notFound' });
      const found = lookFor()(p, [same]);
      expect(found.outcome).toBe('foundSame');
      expect((found as { encounter: HeldEncounter }).encounter.uuid).toBe(same.uuid);
      const other = lookFor()(p, [otherValue]);
      expect(other.outcome).toBe('foundOther');
      expect((other as { encounters: HeldEncounter[] }).encounters.map((e) => e.uuid)).toEqual([
        otherValue.uuid,
      ]);
      const both = lookFor()(p, [otherValue, same]);
      expect(both.outcome).toBe('foundSame');
      expect((both as { encounter: HeldEncounter }).encounter.uuid).toBe(same.uuid);
    },
  );
});
