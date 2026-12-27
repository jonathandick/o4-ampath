// The five shapes of rule at the core (specs/o4-forms-s7-amendment.md, S7-Ra to S7-Ro, S7-Fl and
// S7-H8; the design note, section 21, item 4). Written by session 7D from those
// two alone; the engine's code was not read. The rules are v2.1's own text; the last visits are made
// up. The on-ART concept is typed yes/no in the dictionary file; the values handed here as concepts
// are test data (the amendment, Q2).
//
// "Offered" is held in two places, since the documents name two: `fill`, for a question whose form
// says it is filled at the start (section 18a), and `lastValue`, what the "Use this value" button
// takes (sections 16 and 20). Most of v2.1's questions ask for no filling, so there it is the second.
import { describe, expect, test } from 'vitest';
import { codedQuestion, formFiles, marks, read, readFile } from '../support/forms.js';
import { GROUP_HOLD, heldFile, wronglyHeld } from '../support/holds.js';
import type { Value } from '../support/state.js';
import {
  ART_PLAN,
  FP_GROUP,
  FP_METHOD,
  KIND_PHDP,
  KIND_UNNAMED,
  LAST_DAY,
  NO,
  NOT_A_VALUE,
  ON_ART,
  PICKER_FORMS,
  REGIMEN,
  REGIMEN_STARTED,
  TB_PROPHY_ADHERENCE,
  TB_PROPHY_GROUP,
  V21,
  YES,
  answer21,
  at7,
  fill7,
  findingsWith,
  from21,
  groupOf,
  lastGroup,
  lastObs,
  lastVisit,
  open21,
  opened,
  seven,
  without,
  wordsOf,
  type Json,
  type LastObs,
  type State7,
} from '../support/s7.js';
import { ENC } from '../support/s6.js';

const IMPLANT = answer21('fpMethod', '3-year implant');
const INJECTION = answer21('fpMethod', 'Injectables (Depo)');
const STANDS_ALONE = ['hide', 'validators', 'required'];
/** The method question, v2.1's rule word for word, inside its group. */
const method = (more: Json = {}, rendering?: string): Json => {
  const lifted = without(from21('fpMethod'), ...STANDS_ALONE);
  const options = lifted['questionOptions'] as Json;
  return groupOf('familyPlanning', 'Family planning, detailed', FP_GROUP, [
    {
      ...lifted,
      questionOptions: rendering === undefined ? options : { ...options, rendering },
      ...more,
    },
  ]);
};
const FILLED = { historicalPrepopulate: 'true' };
/** A question's state, a form of the pieces opened for a new visit after the last visit given. */
const after = (pieces: Json[], id: string, last: (LastObs | LastObs[])[]): State7 =>
  at7(fill7(opened(seven(pieces)).model, [ENC], { facts: { lastVisit: lastVisit(...last) } }), id);
/** What the question's last-visit rule itself gives (site R13), empty as null. */
function ruleGives(pieces: Json[], id: string, last: (LastObs | LastObs[])[]): unknown {
  const w = fill7(opened(seven(pieces)).model, [ENC], { facts: { lastVisit: lastVisit(...last) } });
  const rule = w.state.rules.find((r) => r.site === 'R13' && r.where.question === id);
  expect(rule?.because ?? '').not.toMatch(/not built/);
  return rule?.value ?? null;
}
const fillOf = (s: State7): Value | undefined => s.fill?.value;
const buttonOf = (s: State7): Value => s.lastValue?.value ?? null;
const planned = (value: unknown): LastObs => lastObs(ART_PLAN, value);
const planOf = (label: string): string => answer21('arvPlan', label);

describe('shape C: a member inside a group of the last visit', () => {
  test(
    "s7-Ra-fill: filled at the start, the method's rule gives the implant held inside the group, with the last visit's day",
    marks('s7-Ra-fill'),
    () => {
      const s = after([method(FILLED)], 'fpMethod', [lastGroup(FP_GROUP, [[FP_METHOD, IMPLANT]])]);
      expect(s.fill).toEqual({ value: IMPLANT, date: LAST_DAY });
      expect(s.value).toBeNull();
    },
  );
  test(
    's7-Ra-button: as v2.1 writes it (nothing filled at the start), "Use this value" has the implant to offer',
    marks('s7-Ra-button'),
    () => {
      const last = [lastGroup(FP_GROUP, [[FP_METHOD, IMPLANT]])];
      const s = after([method()], 'fpMethod', last);
      expect(s.fill).toBeUndefined();
      expect(s.lastValue).toEqual({ value: IMPLANT, date: LAST_DAY });
    },
  );
  test(
    's7-Rb: the same concept outside any group, or inside another group, is not the member: nothing is offered',
    marks('s7-Rb'),
    () => {
      for (const last of [
        [lastObs(FP_METHOD, IMPLANT)],
        [lastGroup(TB_PROPHY_GROUP, [[FP_METHOD, IMPLANT]])],
        [lastObs(FP_METHOD, IMPLANT), ...lastGroup(FP_GROUP, [])],
      ]) {
        expect(ruleGives([method()], 'fpMethod', last)).toBeNull();
        expect(fillOf(after([method(FILLED)], 'fpMethod', last))).toBeUndefined();
      }
    },
  );
  test(
    's7-Rb-button: nor has "Use this value" anything to offer then',
    marks('s7-Rb-button'),
    () => {
      expect(buttonOf(after([method()], 'fpMethod', [lastObs(FP_METHOD, IMPLANT)]))).toBeNull();
    },
  );
  test(
    "s7-Rc: two such groups: the first group's value, in the server's order; a value outside does not come before it",
    marks('s7-Rc'),
    () => {
      const first = lastGroup(FP_GROUP, [[FP_METHOD, INJECTION]]);
      const second = lastGroup(FP_GROUP, [[FP_METHOD, IMPLANT]]);
      const given = (...last: (LastObs | LastObs[])[]): unknown =>
        fillOf(after([method(FILLED)], 'fpMethod', last));
      expect(given(first, second)).toBe(INJECTION);
      expect(given(second, first)).toBe(IMPLANT);
      expect(given(lastObs(FP_METHOD, IMPLANT), first)).toBe(INJECTION);
      // An empty first group holds no value; the first value found is the second group's.
      expect(given(lastGroup(FP_GROUP, []), second)).toBe(IMPLANT);
    },
  );
  test(
    "s7-Rc-list: a tick-box list is offered the first group's value, not both",
    marks('s7-Rc-list'),
    () => {
      const s = after([method(FILLED, 'multiCheckbox')], 'fpMethod', [
        lastGroup(FP_GROUP, [[FP_METHOD, INJECTION]]),
        lastGroup(FP_GROUP, [[FP_METHOD, IMPLANT]]),
      ]);
      expect(fillOf(s)).toEqual([INJECTION]);
    },
  );

  const NOWHERE = 'f0f0f0f0-0000-4000-8000-00000000c0de';
  const heldFor = (group: string, member: string): ReturnType<typeof read>['report']['held'] =>
    read(
      seven([
        codedQuestion('q1', 'select', {
          historicalExpression: `HD.getObject('prevEnc').getValue('${group}.${member}')`,
        }),
      ]),
    ).report.held;
  test(
    's7-Rd: a group the dictionary lacks holds the form, and the report names that part, not the joined text',
    marks('s7-Rd'),
    () => {
      const [found, ...more] = heldFor(NOWHERE, FP_METHOD);
      expect(more).toEqual([]);
      expect(found?.cause).toBe('H10');
      expect(found?.what).toContain(NOWHERE);
      expect(found?.what).not.toContain(`${NOWHERE}.${FP_METHOD}`);
      expect(found?.what).not.toContain(FP_METHOD);
    },
  );
  test(
    's7-Rd-member: a member the dictionary lacks: the report names the member',
    marks('s7-Rd-member'),
    () => {
      const [found, ...more] = heldFor(FP_GROUP, NOWHERE);
      expect(more).toEqual([]);
      expect(found?.cause).toBe('H10');
      expect(found?.what).toContain(NOWHERE);
      expect(found?.what).not.toContain(`${FP_GROUP}.${NOWHERE}`);
    },
  );
});

describe('shape E: visitType.uuid', () => {
  const hiddenWhen = (id: string, rule: string): Json =>
    codedQuestion(id, 'select', { hide: { hideWhenExpression: rule } });
  const RULE = (from21('__HnKEzCuJE')['hide'] as { hideWhenExpression: string }).hideWhenExpression;
  test(
    's7-Re: a rule with visitType.uuid and the same with visitTypeUuid show and hide together, in every kind and in none',
    marks('s7-Re'),
    () => {
      expect(RULE).toContain('visitType.uuid');
      const { model } = opened(
        seven([
          hiddenWhen('q1', RULE),
          hiddenWhen('q2', RULE.replace('visitType.uuid', 'visitTypeUuid')),
        ]),
      );
      const shown = (visitTypeUuid?: string): boolean[] => {
        const facts = visitTypeUuid === undefined ? {} : { visitTypeUuid };
        const w = fill7(model, [ENC], { facts });
        return [at7(w, 'q1').shown, at7(w, 'q2').shown];
      };
      expect(shown(KIND_PHDP)).toEqual([true, true]);
      expect(shown(KIND_UNNAMED)).toEqual([false, false]);
      expect(shown()).toEqual([false, false]);
    },
  );
  test(
    's7-Rf: a rule that reads any other field of the kind of visit holds the form, as before',
    marks('s7-Rf'),
    () => {
      for (const field of ['name', 'display', 'uuidx']) {
        const { report } = read(seven([hiddenWhen('q1', `visitType.${field} === 'x'`)]));
        expect([field, report.held.map((f) => f.cause)]).toEqual([field, ['H4']]);
      }
    },
  );
});

describe("shape A: onArt's rule", () => {
  const onArt = (more: Json = {}): Json => ({ ...from21('onArt'), ...more });
  test(
    's7-Rg: the last plan was "Start ARVs": "Yes" is offered, whatever was held for the on-ART concept',
    marks('s7-Rg'),
    () => {
      const last = [planned(planOf('Start ARVs')), lastObs(ON_ART, NO)];
      expect(after([onArt()], 'onArt', last).fill).toEqual({ value: YES, date: LAST_DAY });
      expect(ruleGives([onArt()], 'onArt', [planned(planOf('Start ARVs'))])).toBe(YES);
    },
  );
  test(
    's7-Rg-button: the last plan was "Start ARVs" and nothing else was held: "Use this value" has "Yes" to offer',
    marks('s7-Rg-button'),
    () => {
      const s = after([onArt()], 'onArt', [planned(planOf('Start ARVs'))]);
      expect(s.lastValue).toEqual({ value: YES, date: LAST_DAY });
    },
  );
  test(
    's7-Rh: the last plan was none that the rule names, and "No" was held: "No" is offered',
    marks('s7-Rh'),
    () => {
      const last = [planned(planOf('Not on ARVS')), lastObs(ON_ART, NO)];
      expect(after([onArt()], 'onArt', last).fill).toEqual({ value: NO, date: LAST_DAY });
    },
  );
  test(
    's7-Ri: the lookup gives a bare yes or no: nothing is offered, by filling or by the button, and the report says so',
    marks('s7-Ri'),
    () => {
      for (const bare of [true, false, 'true', 'false']) {
        const s = after([onArt()], 'onArt', [lastObs(ON_ART, bare)]);
        expect(s.fill, String(bare)).toBeUndefined();
        expect(buttonOf(s), String(bare)).toBeNull();
        expect(s.value).toBeNull();
      }
      const { report } = opened(seven([onArt()]));
      const found = findingsWith(report.reported, 'P8', 'onArt');
      expect(found).toHaveLength(1);
      expect(found[0]?.what).toMatch(/a bare yes or no is not offered/);
    },
  );
  test(
    's7-Ri-not-its-own: a concept that is none of the question’s answers is not offered',
    marks('s7-Ri-not-its-own'),
    () => {
      const s = after([onArt()], 'onArt', [lastObs(ON_ART, REGIMEN)]);
      expect(s.fill).toBeUndefined();
      expect(buttonOf(s)).toBeNull();
    },
  );
});

describe('shape B: a lookup only tested for being empty', () => {
  const regimen = (more: Json = {}): Json => ({
    ...without(
      from21('current_art_regimen_adult'),
      'hide',
      'validators',
      'historicalPrepopulateCondition',
    ),
    ...FILLED,
    ...more,
  });
  const DTG = answer21('current_art_regimen_adult', 'DTG50mg/3TC300mg/TDF300mg');
  const AN_NA = [lastObs(NOT_A_VALUE, null)];
  test(
    's7-Rj: the regimen offered is the same with the "N/A" concept in the last visit and without it',
    marks('s7-Rj'),
    () => {
      for (const na of [AN_NA, []])
        for (const concept of [REGIMEN, REGIMEN_STARTED])
          expect(
            fillOf(after([regimen()], 'current_art_regimen_adult', [lastObs(concept, DTG), ...na])),
          ).toEqual([DTG]);
    },
  );
  const emptyTest = (test: string): Json =>
    codedQuestion('q1', 'select', {
      ...FILLED,
      historicalExpression: `${test}(HD.getObject('prevEnc').getValue('${NOT_A_VALUE}')) ? 'a899b35c-1350-11df-a1f1-0026b9348838' : 'a899b42e-1350-11df-a1f1-0026b9348838'`,
    });
  test(
    's7-Rj-tested: it tests as empty when the last visit has no such observation, and as not empty when it has one',
    marks('s7-Rj-tested'),
    () => {
      for (const name of ['isEmpty', '_.isEmpty']) {
        expect(ruleGives([emptyTest(name)], 'q1', [lastObs(ART_PLAN, YES)]), name).toBe(YES);
        expect(ruleGives([emptyTest(name)], 'q1', AN_NA), name).toBe(NO);
      }
    },
  );
  test(
    's7-Rk: used as an answer, or compared, it holds the form for its type, as before',
    marks('s7-Rk'),
    () => {
      const LOOKUP = `HD.getObject('prevEnc').getValue('${NOT_A_VALUE}')`;
      const AS_ANSWER = [
        LOOKUP,
        `_.isEmpty(${LOOKUP}) ? undefined : ${LOOKUP}`,
        `${LOOKUP} === '${YES}' ? '${YES}' : '${NO}'`,
      ];
      for (const historicalExpression of AS_ANSWER) {
        const { report } = read(seven([codedQuestion('q1', 'select', { historicalExpression })]));
        expect([historicalExpression, [...new Set(report.held.map((f) => f.cause))]]).toEqual([
          historicalExpression,
          ['H5'],
        ]);
      }
    },
  );
});

describe('shape D, and a date that is handed a number: read, and never offered', () => {
  test(
    's7-Rl: the lookup given two values: the form opens, nothing is offered whatever was held, and the report says it can never find a value',
    marks('s7-Rl'),
    () => {
      const adherence = without(from21('adherenceOnTbProphy'), ...STANDS_ALONE);
      const GOOD = answer21('adherenceOnTbProphy', 'Good');
      for (const last of [
        [lastObs(TB_PROPHY_ADHERENCE, GOOD)],
        [lastObs(TB_PROPHY_GROUP, GOOD)],
        [lastGroup(TB_PROPHY_GROUP, [[TB_PROPHY_ADHERENCE, GOOD]])],
      ]) {
        expect(ruleGives([adherence], 'adherenceOnTbProphy', last)).toBeNull();
        const s = after([{ ...adherence, ...FILLED }], 'adherenceOnTbProphy', last);
        expect(s.fill).toBeUndefined();
      }
      const { report } = opened(seven([adherence]));
      const found = findingsWith(report.reported, 'P7', 'adherenceOnTbProphy');
      expect(found).toHaveLength(1);
      expect(found[0]?.what).toContain('the lookup can never find a value');
    },
  );
  const alc = from21('alcmm_test');
  const ALC_GROUP = 'a8afdb8c-1350-11df-a1f1-0026b9348838';
  test(
    "s7-Rn: a date's last-visit rule that looks up a number: the form opens, nothing is offered for the date, and the report has the line",
    marks('s7-Rn'),
    () => {
      const { model, report } = opened(seven([alc]));
      const concept = (alc['questionOptions'] as { concept: string }).concept;
      const last = lastVisit(lastGroup(ALC_GROUP, [[concept, 350]]));
      const w = fill7(model, [{ ...ENC, alcmm_test: 400 }], { facts: { lastVisit: last } });
      const day = at7(w, 'date_alcmm_test');
      expect(day.shown).toBe(true);
      expect([day.value, day.fill, day.lastValue ?? null]).toEqual([null, undefined, null]);
      const found = findingsWith(report.reported, 'P7', 'alcmm_test');
      expect(found).toHaveLength(1);
      expect(found[0]?.what).toContain('nothing is offered');
    },
  );
  test(
    "s7-Ro: a date question's own last-visit rule that gives a number holds the form for its type, as before",
    marks('s7-Ro'),
    () => {
      const shown = (alc['questionOptions'] as { shownDateOptions: Json }).shownDateOptions;
      const { report } = read(
        seven([
          {
            ...without(from21('startDate'), ...STANDS_ALONE),
            historicalExpression: shown['historicalExpression'],
          },
        ]),
      );
      expect(report.held.map((f) => f.cause)).toEqual(['H5']);
    },
  );
});

/** The twelve (the survey, section 4): adult, youth and paediatric, initial and return; paediatric
 * and youth advanced disease; antenatal and postnatal, initial and return. */
const TWELVE = [
  'poc adult initial encounter form v1.8.json',
  V21,
  'poc youth initial encounter form v2.1.json',
  'poc youth return encounter form v2.2.json',
  'poc pediatric initial encounter form v2.0.json',
  'poc pediatric return encounter form v2.1.json',
  'poc pediatric ahd visit form v1.3.json',
  'poc youth ahd visit form v1.3.json',
  'poc anc initial visit form v1.0.json',
  'poc anc return visit form v1.0.json',
  'poc pnc initial visit form v1.0.json',
  'poc pnc return visit form v1.1.json',
];
/** The 57 that `main` opened before the sprint (`forms:census` at commit 8f731cd). */
const OPEN_BEFORE: string[] = [
  'poc breast and cervical cancer screening form v1.0.json',
  'poc cancer screening form v1.1.json',
  'poc cardex form v1.0.json',
  'poc clinical addendum encounter form v1.0.json',
  'poc consent form v1.2.json',
  'poc continuation form v1.0.json',
  'poc critical assessment form v1.0.json',
  'poc death reporting form v1.0.json',
  'poc death reporting form v1.1.json',
  'poc enhanced adherence encounter form v1.1.json',
  'poc family planning encounter form v1.1.json',
  'poc filter clinic attendance card.json',
  'poc home visit form v1.2.json',
  'poc interfacility referral form v1.1.json',
  'poc lab order encounter form v1.3.json',
  'poc maternal and perinatal death notification form v1.0.json',
  'poc maternity admission form 1.1.json',
  'poc maternity admission form v1.0.json',
  'poc maternity admission form v1.2.json',
  'poc maternity delivery form v1.0.json',
  'poc maternity discharge form v1.0.json',
  'poc maternity labour and delivery form v1.0.json',
  'poc mental health review form v1.1.json',
  'poc mental health screening form v1.4.json',
  'poc mental health screening form v1.5.json',
  'poc moh 733 nutrition encounter form v1.0.json',
  'poc mortality admission form v1.1.json',
  'poc mortuary discharge form v1.1.json',
  'poc ncd enrollment form v1.0.json',
  'poc ncd follow up form v1.0.json',
  'poc neonate 0-48hrs clinical form v1.0.json',
  'poc newborn admission form v1.0.json',
  'poc newborn and infant review form v1.0.json',
  'poc nutrition assessment form v1.0.json',
  'poc opd death reporting form v1.0.json',
  'poc ophthamology clinical form v1.0.json',
  'poc otz activity form v1.1.json',
  'poc otz discontinuation form v1.1.json',
  'poc otz enrollment form v1.1.json',
  'poc outreach pre follow up form v1.1.json',
  'poc periodontics clinical form v1.0.json',
  'poc post moterm form v1.0.json',
  'poc pre anaesthesia checklist v1.0.json',
  'poc pre authorization form v1.0.json',
  'poc pre exposure prophylaxis initial encounter form v1.4.json',
  'poc pre operation checklist clinical form v1.0.json',
  'poc psychosocial counselling form v1.1.json',
  'poc sgbv encounter form v1.0.json',
  'poc surgical safety checklist (sign in) form v1.0.json',
  'poc surgical safety checklist (sign out) form v1.0.json',
  'poc tb screening form v1.0.json',
  'poc theatre notes form v1.0.json',
  'poc triage encounter form v1.0.json',
  'poc triage encounter form v1.1.json',
  'poc triage encounter form v1.2.json',
  'poc ward admission form v1.0.json',
  'poc ward admission test form v10.0.json',
];
const heldIn = (file: string): ReturnType<typeof readFile>['report']['held'] =>
  readFile(file).report.held;
const HELD_FOR_A_SHAPE = [
  /getValue\(\s*'[0-9a-f-]{36}\.[0-9a-f-]{36}'/, // C
  /getValue\(\s*'[^']+'\s*,\s*'[^']+'\s*\)/, // D
  /visitType\.uuid/, // E
  new RegExp(NOT_A_VALUE), // B
  new RegExp(`getValue\\('${ON_ART}'`), // A
];

describe('the census', () => {
  test(
    's7-Rm-shapes: of the twelve, none is held any longer for a rule of shapes A to E',
    marks('s7-Rm-shapes'),
    () => {
      expect(TWELVE.filter((file) => !formFiles().includes(file))).toEqual([]);
      for (const file of TWELVE) {
        const forAShape = heldIn(file).filter((f) =>
          HELD_FOR_A_SHAPE.some((shape) => shape.test(f.ruleText ?? '')),
        );
        // A rule may hold one of the shapes and be held for something else in it: H7 (a question
        // hidden by its own answer) and H8 (an id on two questions) are the form's own faults.
        const engines = forAShape.filter((f) => !['H7', 'H8'].includes(f.cause));
        expect([file, engines.map(wordsOf)]).toEqual([file, []]);
      }
    },
  );
  test(
    's7-Rm-open: v2.1 opens; antenatal return v1.0 is held for its groups inside a group alone; no form open before the sprint is held, but for those on the closed list, each for its one hold alone',
    marks('s7-Rm-open'),
    () => {
      expect(heldIn(V21)).toEqual([]);
      heldFile('poc anc return visit form v1.0.json', GROUP_HOLD);
      expect(OPEN_BEFORE).toHaveLength(57);
      expect(wronglyHeld(OPEN_BEFORE)).toEqual([]);
    },
  );
  for (const file of PICKER_FORMS) {
    const id = `s7-Fl-${file.replace(/^poc /, '').split(' ').slice(0, 2).join('-')}`;
    test(`${id}: ${file} opens, with the facility picker`, marks(id), () => {
      expect(heldIn(file).map(wordsOf)).toEqual([]);
    });
  }
});

test(
  's7-H8: v2.1: a question shown only for an answer its source does not offer is reported for AMPATH',
  marks('s7-H8'),
  () => {
    // The groundwork's (d): "What other insurance do you have?" is shown only when "Patient covered
    // by SHIF/SHA:" is "None", which that question, of Yes and No, does not offer.
    const insurance = from21('healthInsurance');
    const NONE = 'a899e0ac-1350-11df-a1f1-0026b9348838';
    expect(JSON.stringify(insurance['hide'])).toContain(NONE);
    expect(JSON.stringify(from21('nhif'))).not.toContain(NONE);
    expect(findingsWith(open21().report.reported, 'P7', 'healthInsurance')).toHaveLength(1);
  },
);
