// Two questions with one id, at the core (specs/o4-forms-s8-amendment.md, S8-Aa to Ai, Ba to Bg, Ca to
// Cm, Da and Dc, as mended in part 0c; the design note, section 22, items 2, 3
// and 6). Written from those and AMPATH's form files; the engine's code was not read. The saving
// against the Docker backend is in e2e/forms-backend/checks/s8-forms.check.ts; what is drawn is the
// screen's checks'. Every person is made up.
import { execFileSync } from 'node:child_process';
import { describe, expect, test } from 'vitest';
import {
  codedQuestion,
  formFiles,
  formText,
  marks,
  numberQuestion,
  read,
  repoRoot,
} from '../support/forms.js';
import { GROUP_HOLD, heldFile } from '../support/holds.js';
import { date } from '../support/state.js';
import { ANAEMIA, ENC, HYPERTENSION, MALARIA, edited, fourJson, rawIn } from '../support/s6.js';
import {
  KIND_UNNAMED,
  V21,
  YES,
  NO,
  edit7,
  fill7,
  groupOf,
  held6,
  open21,
  opened,
  openedAgain,
  plan7,
  planned7,
  refusals,
  stillRefusing,
  without,
  wordsOf,
  type Answers,
  type Json,
} from '../support/s7.js';
import {
  CANNOT_BE_TOLD,
  DENTAL,
  IMMUNIZATION,
  IN_ITS,
  ITSELF,
  NO_RULE,
  PAEDIATRIC,
  PAEDIATRIC_AHD,
  PNC_RETURN,
  YOUTH_INITIAL,
  allLifted,
  at8,
  bare,
  eight,
  eightOf,
  find8,
  hiddenWhen,
  num,
  openedFile,
  refusedWhen,
  sharedIds,
  sharedLine,
  shownOf,
  toldOf,
  twinOf,
  twinPlace,
  twoLifted,
  withTheLine,
  workedOut,
  type SectionOf,
  type State8,
} from '../support/s8.js';
import { PROBLEM_CONCEPT } from '../support/s8-values.js';

const START = 'a89b77aa-1350-11df-a1f1-0026b9348838';
const CONTINUE = 'a89b7908-1350-11df-a1f1-0026b9348838';
const NONE = 'a899e0ac-1350-11df-a1f1-0026b9348838';
const conceptOf = (question: Json): string =>
  (question['questionOptions'] as { concept: string }).concept;
const causes = (form: Json): string[] => read(form).report.held.map((f) => f.cause);

// ---- A shared name that no rule uses.

describe('a shared name that no rule uses', () => {
  const PLAN = 'flucoProphyPlan';
  const [plan1, plan2] = twoLifted(PAEDIATRIC_AHD, PLAN);
  const twins = (): Json => eightOf(bare(plan1), bare(plan2));

  test(
    's8-Aa: dental v1.0 opens; "Specify other complaints:" is in each row of its group and in its other section, at places of their own',
    marks('s8-Aa'),
    () => {
      const { model, report } = openedFile(DENTAL);
      expect(sharedLine(report, 'OtherSpecificComplaints')).toContain(NO_RULE);
      const OTHER = 'a8aaf3e2-1350-11df-a1f1-0026b9348838';
      const w = fill7(model, [
        { complaintsToday: YES, examFindings: [OTHER] },
        { 'cOmplaIntField#0': OTHER, 'cOmplaIntField#1': OTHER },
      ]);
      const GROUP = 'OtherSpecificComplaints@ComplaintLodgeByClient';
      const all = [`${GROUP}#0`, `${GROUP}#1`, 'OtherSpecificComplaints'];
      const places = w.state.questions
        .filter((x) => x.id === 'OtherSpecificComplaints' && x.shown)
        .map((x) => x.address);
      expect(places.sort()).toEqual([...all].sort());
    },
  );
  test(
    's8-Ab: a question written twice side by side, both required: each takes its own answer, neither copies the other, and with one empty the save is refused at that one and at no other',
    marks('s8-Ab'),
    () => {
      const { model } = opened(twins());
      const both = [PLAN, twinOf(PLAN)];
      const none = fill7(model, [ENC]);
      expect(shownOf(none, both)).toEqual(both);
      expect(Object.keys(stillRefusing(none))).toEqual(both);
      for (const [given, empty] of [both, [...both].reverse()] as [string, string][]) {
        const one = fill7(model, [{ ...ENC, [given]: START }]);
        expect([at8(one, given).value, at8(one, empty).value]).toEqual([START, null]);
        expect(Object.keys(stillRefusing(one))).toEqual([empty]);
        const r = plan7(one);
        expect(r.planned ? [] : r.stops.map((s) => s.address)).toEqual([empty]);
      }
      const two = fill7(model, [{ ...ENC, [PLAN]: START, [twinOf(PLAN)]: NONE }]);
      expect(both.map((a) => at8(two, a).value)).toEqual([START, NONE]);
      expect(two.state.canSave).toBe(true);
    },
  );
  test(
    's8-Ac-core: the two answered differently are two observations on the one concept at two places, and each reads its own back; the same answer given to both is kept twice',
    marks('s8-Ac-core'),
    () => {
      const { model } = opened(twins());
      for (const [a, b] of [
        [START, NONE],
        [CONTINUE, CONTINUE],
      ] as const) {
        const answers = { ...ENC, [PLAN]: a, [twinOf(PLAN)]: b };
        const plan = planned7(fill7(model, [answers]));
        expect(plan.observations.map((o) => [o.path, o.concept, o.value])).toEqual([
          [`o4-forms-${PLAN}`, conceptOf(plan1), a],
          [twinPlace(PLAN), conceptOf(plan1), b],
        ]);
        const held = held6(plan);
        // Whatever order the server lists them in.
        held.observations.reverse();
        expect(openedAgain(model, held)).toEqual(answers);
      }
    },
  );
  test(
    's8-Ac-places: twins in a group and in rows: the first at the place it always had, the second with `:2` after its key, before the row; each read back to its own',
    marks('s8-Ac-places'),
    () => {
      const VITALS = 'a899e6d8-1350-11df-a1f1-0026b9348838';
      const form = eightOf(
        num('dose'),
        num('dose'),
        groupOf('g1', 'Group g1', VITALS, [num('dose'), num('dose')]),
        groupOf('g2', 'Group g2', VITALS, [num('dose'), num('dose')], 'repeating'),
      );
      const { model } = opened(form);
      const answers: Answers = {
        ...ENC,
        dose: 51,
        [twinOf('dose')]: 52,
        'dose@g1': 53,
        [twinOf('dose@g1')]: 54,
        'dose@g2#0': 55,
        [`${twinOf('dose@g2')}#0`]: 56,
        'dose@g2#1': 57,
        [`${twinOf('dose@g2')}#1`]: 58,
      };
      const plan = planned7(fill7(model, [answers]));
      const places = plan.observations
        .flatMap((o) => o.members ?? [o])
        .map((o): [string, unknown] => [o.path, o.value]);
      expect(places).toEqual([
        ['o4-forms-dose', 51],
        ['o4-forms-dose:2', 52],
        ['o4-forms-dose@g1', 53],
        ['o4-forms-dose@g1:2', 54],
        ['o4-forms-dose@g2-0', 55],
        [twinPlace('dose@g2', 0), 56],
        ['o4-forms-dose@g2-1', 57],
        [twinPlace('dose@g2', 1), 58],
      ]);
      expect(openedAgain(model, held6(plan))).toEqual(answers);
    },
  );
  test(
    's8-Ac-diagnoses: twins that are diagnosis questions: all of the first one’s at the bare place and all of the second one’s at `:2`, nothing after either; each is given its own back (their order is not held here)',
    marks('s8-Ac-diagnoses'),
    () => {
      const LIST = 'finalDiagnosisId';
      const twin = rawIn(fourJson, LIST);
      const { model } = opened(eightOf(twin, twin));
      const lists = { [LIST]: [HYPERTENSION, MALARIA], [twinOf(LIST)]: [MALARIA, ANAEMIA] };
      const plan = planned7(fill7(model, [{ ...ENC, ...lists }]));
      expect(plan.diagnoses?.map((d) => [d.path, d.concept])).toEqual([
        [`o4-forms-${LIST}`, HYPERTENSION],
        [`o4-forms-${LIST}`, MALARIA],
        [twinPlace(LIST), MALARIA],
        [twinPlace(LIST), ANAEMIA],
      ]);
      const again = openedAgain(model, held6(plan));
      for (const [address, chosen] of Object.entries(lists))
        expect([...(again[address] as string[])].sort(), address).toEqual([...chosen].sort());
    },
  );
  test(
    's8-Ac-bare: an encounter that holds the bare place alone, saved when the form had one such question: the first of the two has the answer, and the second is empty',
    marks('s8-Ac-bare'),
    () => {
      const before = opened(eightOf(bare(plan1))).model;
      const held = held6(planned7(fill7(before, [{ ...ENC, [PLAN]: START }])));
      const { model } = opened(twins());
      expect(openedAgain(model, held)).toEqual({ ...ENC, [PLAN]: START });
      const { work } = edit7(model, held, []);
      expect([at8(work, PLAN).value, at8(work, twinOf(PLAN)).value]).toEqual([START, null]);
      const edit = edited(edit7(model, held, [{ [twinOf(PLAN)]: NONE }]));
      expect(edit.add.map((o) => [o.path, o.value])).toEqual([[twinPlace(PLAN), NONE]]);
      expect([edit.replace, edit.void]).toEqual([[], []]);
    },
  );
  test(
    's8-Ad-core: one of the two changed: that one is replaced, and the other is not in the edit but as kept',
    marks('s8-Ad-core'),
    () => {
      const { model } = opened(twins());
      const plan = planned7(fill7(model, [{ ...ENC, [PLAN]: START, [twinOf(PLAN)]: START }]));
      const held = held6(plan);
      const [first, second] = plan.observations.map(
        ({ path }) => held.observations.find((o) => o.path === path)?.uuid ?? 'none',
      );
      if (!first || !second) throw new Error('two were not planned');
      expect(edit7(model, held, []).result).toEqual({ nothingChanged: true });
      for (const [key, own, other] of [
        [PLAN, first, second],
        [twinOf(PLAN), second, first],
      ] as [string, string, string][]) {
        const edit = edited(edit7(model, held, [{ [key]: NONE }]));
        expect(edit.replace, key).toHaveLength(1);
        const sent = JSON.stringify([edit.replace, edit.void, edit.add]);
        expect(sent, key).toContain(own);
        expect(sent, key).toContain(NONE);
        expect(sent, key).not.toContain(other);
        expect([edit.void, edit.add], key).toEqual([[], []]);
      }
    },
  );
  test(
    's8-Ae: postnatal return v1.1: `muac` on a group and on the question in it: the form is held for its groups inside a group alone, and the number is saved inside its group',
    marks('s8-Ae'),
    () => {
      const { model } = heldFile(PNC_RETURN, GROUP_HOLD);
      expect(find8(fill7(model, [{}]), 'muac@muac')?.shown).toBe(true);
      const [group] = allLifted(PNC_RETURN, 'muac');
      const small = opened(eightOf({ ...group, questions: [allLifted(PNC_RETURN, 'muac')[1]] }));
      const w = fill7(small.model, [{ ...ENC, 'muac@muac': 245 }]);
      const plan = planned7(w);
      expect(plan.observations.map((o) => [o.concept, o.value])).toEqual([
        ['a899e6d8-1350-11df-a1f1-0026b9348838', null],
      ]);
      expect(plan.observations[0]?.members?.map((m) => [m.concept, m.value])).toEqual([
        ['a89c6188-1350-11df-a1f1-0026b9348838', 245],
      ]);
      expect(openedAgain(small.model, held6(plan))).toEqual({ ...ENC, 'muac@muac': 245 });
      expect(Object.keys(stillRefusing(fill7(small.model, [{ ...ENC, 'muac@muac': 20 }])))).toEqual(
        ['muac@muac'],
      );
    },
  );
  test(
    's8-Af-core: `dateGiven` on three questions, two in groups that repeat: four dates are four, each in its own group and row, and the one outside in none',
    marks('s8-Af-core'),
    () => {
      const [first, outside, second] = allLifted(IMMUNIZATION, 'dateGiven');
      const group = (id: string, inside: Json | undefined): Json => ({
        ...bare(allLifted(IMMUNIZATION, id)[0] ?? {}),
        questions: [bare(inside ?? {})],
      });
      const { model } = opened(
        eightOf(group('immunizations', first), bare(outside ?? {}), group('__Ez6LMCquH', second)),
      );
      const answers: Answers = {
        ...ENC,
        'dateGiven@immunizations#0': '2026-12-01',
        'dateGiven@immunizations#1': '2026-12-02',
        dateGiven: '2026-12-03',
        'dateGiven@__Ez6LMCquH#0': '2026-12-04',
      };
      const plan = planned7(fill7(model, [answers]));
      const GROUPS = ['immunizations', '__Ez6LMCquH'].map((id) =>
        conceptOf(allLifted(IMMUNIZATION, id)[0] ?? {}),
      );
      expect(
        plan.observations.map((o) => [o.concept, o.value, o.members?.map((m) => m.value) ?? null]),
      ).toEqual([
        [GROUPS[0], null, ['2026-12-01']],
        [GROUPS[0], null, ['2026-12-02']],
        [conceptOf(outside ?? {}), '2026-12-03', null],
        [GROUPS[1], null, ['2026-12-04']],
      ]);
      expect(openedAgain(model, held6(plan))).toEqual(answers);
    },
  );
  test(
    's8-Ag: two questions with one name on different concepts: each is saved under its own',
    marks('s8-Ag'),
    () => {
      // Youth initial v2.1's `hospReason`: a question in one group, and another group.
      const [question, group] = twoLifted(YOUTH_INITIAL, 'hospReason');
      const [outer] = allLifted(YOUTH_INITIAL, '__qrwqtKvKr');
      const youth = opened(eightOf({ ...outer, questions: [bare(question)] }, group));
      const w = fill7(youth.model, [
        {
          ...ENC,
          'hospReason@__qrwqtKvKr#0': PROBLEM_CONCEPT[0] ?? null,
          '__pLFtxyqyv#0': PROBLEM_CONCEPT[1] ?? null,
        },
      ]);
      expect(
        planned7(w).observations.map((o) => [
          o.concept,
          o.members?.map((m) => [m.concept, m.value]),
        ]),
      ).toEqual([
        [conceptOf(outer ?? {}), [[conceptOf(question), PROBLEM_CONCEPT[0]]]],
        [conceptOf(group), [['a8a07a48-1350-11df-a1f1-0026b9348838', PROBLEM_CONCEPT[1]]]],
      ]);
      // And side by side: clinical v1.4's two `sexual`, whose words are the same and concepts not.
      const [one, two] = twoLifted('poc clinical encounter form v1.4.json', 'sexual');
      const beside = opened(eightOf(bare(one), bare(two)));
      const plan = planned7(fill7(beside.model, [{ ...ENC, sexual: YES, [twinOf('sexual')]: NO }]));
      expect(plan.observations.map((o) => [o.concept, o.value])).toEqual([
        ['920709bc-dde6-4d21-863e-851e63c084e4', YES],
        ['c900913e-1fcc-48c5-a39e-fb106c3645dc', NO],
      ]);
    },
  );
  test(
    's8-Ah: a question that takes an answer and has no id is refused, whatever else the form has; a group with none opens',
    marks('s8-Ah'),
    () => {
      const noId = (label: string): Json => ({ ...numberQuestion(''), label });
      const shared = [num('dose'), num('dose')];
      const refused = (form: Json, ...labels: string[]): void => {
        const { report } = read(form);
        expect([...new Set(report.held.map((f) => f.cause))]).toEqual(['H8']);
        for (const label of labels)
          expect(report.held.map(wordsOf).join('\n'), label).toContain(label);
      };
      refused(eightOf(noId('Made-up number with no id')), 'Made-up number with no id');
      const beside = eightOf(...shared, noId('Made-up number with no id'));
      refused(beside, 'Made-up number with no id');
      // The shared id is not what refuses it.
      expect(read(beside).report.held.map(wordsOf).join('\n')).not.toContain('"dose"');
      sharedLine(read(beside).report, 'dose');
      refused(eightOf(noId('No id, one'), noId('No id, two')), 'No id, one', 'No id, two');
      const group = groupOf('', 'Group with no id', 'a899e6d8-1350-11df-a1f1-0026b9348838', shared);
      expect(causes(eightOf(group))).toEqual([]);
    },
  );
  test(
    's8-Ai: a rule that cannot be read and holds the shared name: refused, for the rule; the name is reported and is no second cause',
    marks('s8-Ai'),
    () => {
      const form = eightOf(num('dose'), num('dose'), num('q2', hiddenWhen('dose > > 5')));
      const { report } = read(form);
      expect(report.held.map((f) => [f.cause, f.where.question, f.ruleText])).toEqual([
        ['H3', 'q2', 'dose > > 5'],
      ]);
      sharedLine(report, 'dose');
    },
  );
});

// ---- A rule on one of the two, or beside it.

describe('a rule that can be told by place', () => {
  const [egfr1, egfr2] = twoLifted(PAEDIATRIC, 'egfr');
  const eGFR = (): Json =>
    eight([
      { label: 'Chemistry Lab Tests', questions: [without(egfr1, 'validators')] },
      { label: 'CBC', questions: [without(egfr2, 'validators')] },
    ]);
  const DATE_NEEDED = 'Date of result is required.';
  /** For each date of result: whether it is asked, and what refuses it. */
  const dates = (answers: Answers): [boolean, string[]][] => {
    const w = fill7(opened(eGFR()).model, [{ ...ENC, ...answers }]);
    return ['date_egfr', twinOf('date_egfr')].map((a) => [at8(w, a).shown, refusals(w, a)]);
  };
  test(
    's8-Ba: the first eGFR given 90: its own date is asked for and required, and the second’s is not',
    marks('s8-Ba'),
    () => {
      expect(dates({ egfr: 90 })).toEqual([
        [true, [DATE_NEEDED]],
        [false, []],
      ]);
    },
  );
  test(
    's8-Bb: the second given 60 and the first empty: the other way round; and both, each with its own',
    marks('s8-Bb'),
    () => {
      expect(dates({ [twinOf('egfr')]: 60 })).toEqual([
        [false, []],
        [true, [DATE_NEEDED]],
      ]);
      expect(dates({ egfr: 90, [twinOf('egfr')]: 60, date_egfr: '2026-12-01' })).toEqual([
        [true, []],
        [true, [DATE_NEEDED]],
      ]);
    },
  );

  const [done, made] = twoLifted(PAEDIATRIC_AHD, 'homeVisit');
  const follow = (id: string): Json => allLifted(PAEDIATRIC_AHD, id)[0] ?? {};
  const FOLLOW = ['noVisits', 'homeVisitFinindgs', 'socialworkRef'];
  const homeVisit = (gate: Json[] = [], doneExtra: Json = {}): Json =>
    eight([
      {
        label: 'Enhanced Adherence',
        questions: [...gate, { ...bare(done), ...doneExtra }, ...FOLLOW.map(follow)],
      },
      { label: 'Third Line Adherence Questions', questions: [bare(made, 'required')] },
    ]);
  const asked = (form: Json, answers: Answers): string[] =>
    shownOf(fill7(opened(form).model, [{ ...ENC, ...answers }]), FOLLOW);
  test(
    's8-Bc: a home visit done, Yes; made, No: the number of visits and the findings are asked, the social worker is not',
    marks('s8-Bc'),
    () => {
      expect(asked(homeVisit(), { homeVisit: YES, [twinOf('homeVisit')]: NO })).toEqual(
        FOLLOW.slice(0, 2),
      );
      expect(asked(homeVisit(), { homeVisit: YES })).toEqual(FOLLOW.slice(0, 2));
    },
  );
  test(
    's8-Bd: done, No; made, Yes: the social worker is asked, the other two are not',
    marks('s8-Bd'),
    () => {
      expect(asked(homeVisit(), { homeVisit: NO, [twinOf('homeVisit')]: YES })).toEqual([
        'socialworkRef',
      ]);
      expect(asked(homeVisit(), { [twinOf('homeVisit')]: YES })).toEqual([]);
    },
  );
  test(
    's8-Be: "done" hidden by its own rule, "made" Yes: the three see no answer, and do not turn to the other question',
    marks('s8-Be'),
    () => {
      const form = homeVisit([num('gate')], hiddenWhen('gate > 5'));
      const answers = { gate: 9, homeVisit: YES, [twinOf('homeVisit')]: YES };
      const w = fill7(opened(form).model, [{ ...ENC, ...answers }]);
      expect(shownOf(w, ['homeVisit', twinOf('homeVisit')])).toEqual([twinOf('homeVisit')]);
      expect(shownOf(w, FOLLOW)).toEqual([]);
      expect(FOLLOW.flatMap((a) => refusals(w, a))).toEqual([]);
      expect(asked(form, { ...answers, gate: 1 })).toEqual(FOLLOW.slice(0, 2));
      expect(asked(form, { ...answers, gate: 9, [twinOf('homeVisit')]: NO })).toEqual([]);
    },
  );

  const GROUP_CONCEPT = 'a899e6d8-1350-11df-a1f1-0026b9348838';
  const inGroup = (): Json =>
    eightOf(
      num('dose'),
      groupOf('morning', 'Morning', GROUP_CONCEPT, [
        num('dose'),
        num('why', hiddenWhen('dose !== 7')),
      ]),
    );
  test(
    's8-Bf: a rule in a group that has one of the two, its section having the other: it means the one in its group',
    marks('s8-Bf'),
    () => {
      const why = (answers: Answers): boolean =>
        at8(fill7(opened(inGroup()).model, [{ ...ENC, ...answers }]), 'why').shown;
      expect([
        why({ 'dose@morning': 7 }),
        why({ dose: 7 }),
        why({ dose: 7, 'dose@morning': 1 }),
        why({ dose: 1, 'dose@morning': 7 }),
      ]).toEqual([true, false, false, true]);
    },
  );
  test(
    's8-Bg: no question in doubt has the line; the report says which question each rule was taken to mean, and why',
    marks('s8-Bg'),
    () => {
      const forms: [Json, Answers][] = [
        [eGFR(), { egfr: 90, [twinOf('egfr')]: 60 }],
        [homeVisit(), { homeVisit: YES, [twinOf('homeVisit')]: YES }],
        [inGroup(), { dose: 7, 'dose@morning': 7 }],
      ];
      for (const [form, answers] of forms) {
        const w = fill7(opened(form).model, [{ ...ENC, ...answers }]);
        expect(w.state.questions.filter((x) => (x as State8).eitherWay !== undefined)).toEqual([]);
        expect(workedOut(w.state).filter((c) => c.readings !== 1)).toEqual([]);
      }
      const egfr = sharedLine(opened(eGFR()).report, 'egfr');
      expect(toldOf(egfr, 'isEmpty(egfr)', 'eGFR:')).toBe(ITSELF(1));
      expect(egfr).toContain(ITSELF(2));
      const visit = sharedLine(opened(homeVisit()).report, 'homeVisit');
      expect(toldOf(visit, `homeVisit !== '${YES}'`, 'If yes, number of visits:')).toBe(
        IN_ITS('section', 1),
      );
      expect(
        toldOf(visit, `homeVisit !== '${NO}'`, 'If no, wish to refer to the social worker:'),
      ).toBe(IN_ITS('section', 1));
      const dose = sharedLine(opened(inGroup()).report, 'dose');
      expect(toldOf(dose, 'dose !== 7', 'Made-up number why')).toBe(IN_ITS('group', 2));
    },
  );
});

// ---- A rule that could mean either.

const MOTHER = 'hivCauseofDeathofMo';
const FATHER = 'hivCauseofDeathofFa';
const FAMILY = '__w71wrnxxy';
const inRow = (id: string, row: number): string => `${id}@${FAMILY}#${String(row)}`;
/** The paediatric initial form's three sections of the family, their questions as written. */
const family = (): Json => {
  const [mother1] = twoLifted(PAEDIATRIC, 'motherDeceased');
  const [father1] = twoLifted(PAEDIATRIC, 'fatherDeceased');
  const [group] = allLifted(PAEDIATRIC, FAMILY);
  const inside = ['motherDeceased', 'fatherDeceased'].map((id) => twoLifted(PAEDIATRIC, id)[1]);
  return eight([
    { label: 'Family Information', questions: [mother1, father1] },
    {
      label: 'Parents Medical History',
      questions: [MOTHER, FATHER].flatMap((id) => allLifted(PAEDIATRIC, id)),
    },
    { label: 'Family History', questions: [{ ...group, questions: inside }] },
  ]);
};
const GIRL = { patient: { sex: 'F' as const, birthDate: date('2020-03-01') } };
/** [the first "Mother deceased:", the rows of Family History, shown with the line]. */
const CALLS: [string, Answers, boolean][] = [
  ['nothing answered', {}, false],
  ['Cb: the first Yes, no row', { motherDeceased: YES }, true],
  ['Cb: the first Yes, a row No', { motherDeceased: YES, [inRow('motherDeceased', 0)]: NO }, true],
  ['Cc: the first No, a row Yes', { motherDeceased: NO, [inRow('motherDeceased', 0)]: YES }, true],
  ['Cc: the first empty, a row Yes', { [inRow('motherDeceased', 0)]: YES }, true],
  [
    'Cd: the first No, two rows, the second Yes',
    {
      motherDeceased: NO,
      [inRow('motherDeceased', 0)]: NO,
      [inRow('motherDeceased', 1)]: YES,
    },
    true,
  ],
  ['Ce: both No', { motherDeceased: NO, [inRow('motherDeceased', 0)]: NO }, false],
  ['Ce: the first No, no row', { motherDeceased: NO }, false],
];
/** The mother's follow-up as each case has it, and the father's never moved by it. */
const callsAsStated = (form: { model: ReturnType<typeof opened>['model'] }): void => {
  for (const [what, answers, called] of CALLS) {
    const w = fill7(form.model, [answers], GIRL);
    if (called) expect(withTheLine(w, MOTHER), what).toEqual([true, true]);
    else expect(at8(w, MOTHER).shown, what).toBe(false);
    expect(at8(w, FATHER).shown, `${what}: the father's`).toBe(false);
  }
};

describe('a rule that could mean either', () => {
  test(
    's8-Ca: paediatric initial v2.0 opens; the first "Mother deceased:" and "Father deceased:" are asked, the second of each in every row of Family History and with no row not at all; the follow-up is not',
    marks('s8-Ca'),
    () => {
      const { model, report } = openedFile(PAEDIATRIC);
      const w = fill7(model, [{}], GIRL);
      const both = ['motherDeceased', 'fatherDeceased'];
      expect(shownOf(w, both)).toEqual(both);
      expect(w.state.questions.filter((x) => x.shown && x.address.includes(`@${FAMILY}`))).toEqual(
        [],
      );
      const rows = fill7(
        model,
        [{ [inRow('motherDeceased', 0)]: NO, [inRow('motherDeceased', 1)]: NO }],
        GIRL,
      );
      const inside = both.flatMap((id) => [inRow(id, 0), inRow(id, 1)]);
      expect(shownOf(rows, inside)).toEqual(inside);
      callsAsStated({ model });
      for (const id of both) expect(sharedLine(report, id)).toContain(CANNOT_BE_TOLD);
    },
  );
  test(
    's8-Cb: "HIV cause of death of mother:" is shown with the line whenever the first says Yes, or any row does, the second row too; and hidden when neither does',
    marks('s8-Cb'),
    () => {
      callsAsStated(opened(family()));
    },
  );
  test(
    's8-Ce: an answer given while it was shown is not sent once neither calls for it',
    marks('s8-Ce'),
    () => {
      const { model } = opened(family());
      const row = inRow('motherDeceased', 0);
      const asked = { ...ENC, motherDeceased: YES, fatherDeceased: NO, [row]: NO, [MOTHER]: YES };
      const FOLLOW_UP = '25d4b314-98d0-4bb9-b43b-5a036e2eedec';
      const sent = (sets: Answers[]): boolean =>
        planned7(fill7(model, sets, GIRL)).observations.some((o) => o.concept === FOLLOW_UP);
      expect(sent([asked])).toBe(true);
      expect(sent([asked, { motherDeceased: NO }])).toBe(false);
      expect(sent([asked, { motherDeceased: NO, [row]: YES, [MOTHER]: YES }])).toBe(true);
    },
  );
  test('s8-Cf: the mother’s questions and the father’s are not mixed', marks('s8-Cf'), () => {
    const { model } = opened(family());
    const shown = (answers: Answers): boolean[] => {
      const w = fill7(model, [answers], GIRL);
      return [MOTHER, FATHER].map((id) => at8(w, id).shown);
    };
    expect(shown({ motherDeceased: YES, fatherDeceased: NO })).toEqual([true, false]);
    expect(shown({ motherDeceased: NO, fatherDeceased: YES })).toEqual([false, true]);
    expect(shown({ [inRow('fatherDeceased', 0)]: YES })).toEqual([false, true]);
    expect(shown({ [inRow('motherDeceased', 1)]: YES })).toEqual([true, false]);
  });

  // The paediatric AHD form's twin plan, and "If start/change, regimen:" with its own two rules.
  const PLAN = 'cryptoPlan';
  const REGIMEN = 'MeningitisMedication';
  const NEEDED = 'You indicated patient is starting/changing regimen. Please select regimen.';
  const crypto = (): Json => {
    const [one, two] = twoLifted(PAEDIATRIC_AHD, PLAN);
    return eightOf(bare(one), bare(two), allLifted(PAEDIATRIC_AHD, REGIMEN)[0] ?? {});
  };
  const plans = (a: string | null, b: string | null): ReturnType<typeof fill7> =>
    fill7(opened(crypto()).model, [{ ...ENC, [PLAN]: a, [twinOf(PLAN)]: b }]);
  test(
    's8-Cg: one plan "Start", the other "None", the regimen empty: it is shown with the line, and nothing refuses the save',
    marks('s8-Cg'),
    () => {
      for (const [a, b] of [
        [START, NONE],
        [NONE, START],
      ] as const) {
        const w = plans(a, b);
        expect(withTheLine(w, REGIMEN)).toEqual([true, true]);
        expect(stillRefusing(w)).toEqual({});
        const plan = planned7(w);
        expect(plan.observations.map((o) => o.value)).toEqual([a, b]);
      }
      expect(at8(plans(NONE, NONE), REGIMEN).shown).toBe(false);
    },
  );
  test(
    's8-Ch: both "Start", the regimen empty: refused once, in AMPATH’s words',
    marks('s8-Ch'),
    () => {
      const w = plans(START, START);
      expect(stillRefusing(w)).toEqual({ [REGIMEN]: [NEEDED] });
      const r = plan7(w);
      expect(r.planned ? [] : r.stops.map((s) => [s.address, s.message])).toEqual([
        [REGIMEN, NEEDED],
      ]);
    },
  );
  test(
    's8-Ci-core: the line is in no request and in no message of a refusal',
    marks('s8-Ci-core'),
    () => {
      const SAID = /one name for two|either|eitherWay/i;
      const saved = plans(START, NONE);
      expect(at8(saved, REGIMEN).eitherWay).toBe(true);
      expect(JSON.stringify(planned7(saved))).not.toMatch(SAID);
      expect(JSON.stringify(plan7(plans(START, START)))).not.toMatch(SAID);
    },
  );
  test(
    's8-C-sites: every place a rule of yes or no can stand is so only if both readings have it so',
    marks('s8-C-sites'),
    () => {
      const twins = [num('dose'), num('dose')];
      // A tick-box list, one of whose answers is greyed by a rule.
      const ticks = codedQuestion('q2', 'multiCheckbox');
      const [greyed] = (ticks['questionOptions'] as { answers: Json[] }).answers;
      if (greyed) Object.assign(greyed, { concept: START, disableWhenExpression: 'dose > 5' });
      const both = (question: Json, section: Json = {}): ReturnType<typeof opened>['model'] =>
        opened(
          eight([
            { label: 'Doses', questions: twins },
            { label: 'After', questions: [question], ...section },
          ] as SectionOf[]),
        ).model;
      const sites: [
        what: string,
        model: ReturnType<typeof both>,
        so: (w: ReturnType<typeof fill7>) => boolean,
      ][] = [
        ['a section hidden', both(num('q2'), hiddenWhen('dose > 5')), (w) => !at8(w, 'q2').shown],
        ['a question hidden', both(num('q2', hiddenWhen('dose > 5'))), (w) => !at8(w, 'q2').shown],
        [
          'an answer greyed',
          both(ticks),
          (w) => (at8(w, 'q2') as { greyed?: string[] }).greyed?.join() === START,
        ],
        [
          'an answer refused',
          both(num('q2', refusedWhen('dose > 5', 'Made up'))),
          (w) => refusals(w, 'q2').includes('Made up'),
        ],
      ];
      for (const [what, model, so] of sites) {
        const at = (a: number, b: number): boolean =>
          so(fill7(model, [{ ...ENC, dose: a, [twinOf('dose')]: b }]));
        expect([at(9, 9), at(9, 1), at(1, 9), at(1, 1)], what).toEqual([true, false, false, false]);
      }
    },
  );
  test(
    's8-C-required: "required when" that cannot be told requires an answer only if both call for one',
    marks('s8-C-required'),
    () => {
      const [one, two] = twoLifted(PAEDIATRIC_AHD, PLAN);
      const { model } = opened(
        eightOf(
          bare(one),
          bare(two),
          num('q2', {
            required: {
              type: 'conditionalRequired',
              message: 'Made up: needed',
              referenceQuestionId: PLAN,
              referenceQuestionAnswers: [START],
            },
          }),
        ),
      );
      const needed = (a: string, b: string): boolean =>
        refusals(fill7(model, [{ ...ENC, [PLAN]: a, [twinOf(PLAN)]: b }]), 'q2').length > 0;
      expect([
        needed(START, START),
        needed(START, NONE),
        needed(NONE, START),
        needed(NONE, NONE),
      ]).toEqual([true, false, false, false]);
    },
  );
  test(
    's8-C-short: a short hide shows its question if either answer is among those it names; "answered only if" refuses only if neither is',
    marks('s8-C-short'),
    () => {
      const [one, two] = twoLifted(PAEDIATRIC_AHD, PLAN);
      const form = eightOf(
        bare(one),
        bare(two),
        num('why', { hide: { field: PLAN, value: [START] } }),
        num('note', {
          validators: [
            {
              type: 'conditionalAnswered',
              message: 'Made up: answered without the plan',
              referenceQuestionId: PLAN,
              referenceQuestionAnswers: [START],
            },
          ],
        }),
      );
      const { model, report } = opened(form);
      expect(sharedLine(report, PLAN)).toContain(CANNOT_BE_TOLD);
      const of = (a: string, b: string): [boolean, boolean, boolean] => {
        const w = fill7(model, [{ ...ENC, [PLAN]: a, [twinOf(PLAN)]: b, note: 50 }]);
        return [...withTheLine(w, 'why'), refusals(w, 'note').length > 0];
      };
      expect(of(START, NONE)).toEqual([true, true, false]);
      expect(of(NONE, START)).toEqual([true, true, false]);
      expect(of(START, START)).toEqual([true, true, false]);
      const neither = of(NONE, NONE);
      expect([neither[0], neither[2]]).toEqual([false, true]);
      // Told by place: the one in its own section, and no line.
      const told = opened(
        eight([
          {
            label: 'One',
            questions: [bare(one), num('why', { hide: { field: PLAN, value: [START] } })],
          },
          { label: 'Two', questions: [bare(two)] },
        ]),
      ).model;
      const near = (a: string, b: string): [boolean, boolean] =>
        withTheLine(fill7(told, [{ ...ENC, [PLAN]: a, [twinOf(PLAN)]: b }]), 'why');
      expect(near(START, NONE)).toEqual([true, false]);
      expect(near(NONE, START)[0]).toBe(false);
    },
  );
  test(
    's8-Ck: a calculation, a last-visit rule or an alert whose name cannot be told refuses the form; the same three told by place open',
    marks('s8-Ck'),
    () => {
      const LOOKUP = "HD.getObject('prevEnc').getValue('a8a6619c-1350-11df-a1f1-0026b9348838')";
      const rules: [string, Json][] = [
        [
          'a calculation',
          {
            questionOptions: {
              rendering: 'number',
              concept: 'a8a6619c-1350-11df-a1f1-0026b9348838',
              calculate: { calculateExpression: 'dose * 2' },
            },
          },
        ],
        ['a last-visit rule', { historicalExpression: `isEmpty(dose) ? undefined : ${LOOKUP}` }],
        ['an alert', { alert: { alertWhenExpression: 'dose > 5', message: 'Made up' } }],
      ];
      for (const [what, rule] of rules) {
        const q2 = num('q2', rule);
        const { report } = read(eightOf(num('dose'), num('dose'), q2));
        expect(
          report.held.map((f) => [f.cause, f.where.question]),
          what,
        ).toEqual([['H8', 'q2']]);
        expect(report.held[0]?.what, what).toMatch(/gives a value or an alert and names "dose"/);
        const told = eight([
          { label: 'One', questions: [num('dose'), q2] },
          { label: 'Two', questions: [num('dose')] },
        ]);
        expect(causes(told), `${what}, told by place`).toEqual([]);
      }
      const { model } = opened(
        eight([
          { label: 'One', questions: [num('dose')] },
          { label: 'Two', questions: [num('q2', rules[0]?.[1]), num('dose')] },
        ]),
      );
      const w = fill7(model, [{ ...ENC, dose: 30, [twinOf('dose')]: 40 }]);
      expect(at8(w, 'q2').value).toBe(80);
    },
  );
  test(
    's8-Cl: one rule that names two such names is worked out for every pairing: shown if any calls for it, refused only if all refuse it',
    marks('s8-Cl'),
    () => {
      const REFUSAL = 'a === 1 && b === 1 && isEmpty(myValue)';
      const form = eightOf(
        ...['a', 'a', 'b', 'b'].map((id) => num(id)),
        num('q2', { ...hiddenWhen('a !== 1 || b !== 1'), ...refusedWhen(REFUSAL, 'Made up') }),
      );
      const { model } = opened(form);
      const of = (...[a1, a2, b1, b2]: number[]): [boolean, boolean, string[]] => {
        const answers = {
          a: a1 ?? null,
          [twinOf('a')]: a2 ?? null,
          b: b1 ?? null,
          [twinOf('b')]: b2 ?? null,
        };
        const w = fill7(model, [{ ...ENC, ...answers }]);
        for (const c of workedOut(w.state).filter((one) => one.address === 'q2'))
          expect([c.times, c.readings], c.text).toEqual([4, 4]);
        return [...withTheLine(w, 'q2'), refusals(w, 'q2')];
      };
      // Each of the four pairings alone calls for it, and none alone refuses it.
      for (const [a, b] of [
        [0, 0],
        [0, 1],
        [1, 0],
        [1, 1],
      ] as const) {
        const given = [0, 1]
          .map((i) => (i === a ? 1 : 2))
          .concat([0, 1].map((i) => (i === b ? 1 : 2)));
        expect(of(...given), `a ${String(a + 1)} and b ${String(b + 1)}`).toEqual([true, true, []]);
      }
      expect(of(1, 1, 1, 2)).toEqual([true, true, []]);
      expect(of(1, 1, 1, 1)).toEqual([true, true, ['Made up']]);
      expect(of(1, 1, 2, 2)[0]).toBe(false);
    },
  );
});

// ---- The count.

describe('how many times each rule is worked out after one change', () => {
  const countedRight = (w: ReturnType<typeof fill7>, atLeast: number): string[] => {
    const counts = workedOut(w.state);
    expect(counts.length).toBeGreaterThan(atLeast);
    expect(counts.filter((c) => c.times !== c.readings)).toEqual([]);
    // One entry for each rule at each question: the same rule is not listed twice to hide a count.
    const each = counts.map((c) => JSON.stringify([c.address, c.site, c.text, c.where]));
    const twice = each.filter((x, i) => each.indexOf(x) !== i);
    expect(twice).toEqual([]);
    return counts.filter((c) => c.readings > 1).map((c) => `${c.address}: ${String(c.readings)}`);
  };
  test('s8-Cm-v21: adult return v2.1 after one change: every rule once', marks('s8-Cm-v21'), () => {
    const man = { sex: 'M' as const, birthDate: date('1985-06-01') };
    const how = { patient: man, facts: { visitTypeUuid: KIND_UNNAMED } };
    const SCHEDULED = 'a89ff8de-1350-11df-a1f1-0026b9348838';
    const w = fill7(open21().model, [{}, { scheduledVisit: SCHEDULED }], how);
    expect(countedRight(w, 400)).toEqual([]);
    expect(formText(V21)).toContain(SCHEDULED);
  });
  test(
    's8-Cm: paediatric initial v2.0: a rule that could mean either once for each question it could mean, and no other more than once',
    marks('s8-Cm'),
    () => {
      const { model } = openedFile(PAEDIATRIC);
      const rows = (n: number): string[] =>
        countedRight(
          fill7(
            model,
            [
              { motherDeceased: YES },
              Object.fromEntries(
                Array.from({ length: n }, (_, i) => [inRow('motherDeceased', i), NO]),
              ),
            ],
            GIRL,
          ),
          300,
        );
      expect(rows(0)).toEqual([]);
      expect(rows(1).sort()).toEqual([`${FATHER}: 2`, `${MOTHER}: 2`]);
      expect(rows(2).sort()).toEqual([`${FATHER}: 3`, `${MOTHER}: 3`]);
    },
  );
});

// ---- What AMPATH is told.

describe('what AMPATH is told of a shared name', () => {
  test(
    's8-Da: one entry for each: both questions by label, group, section and page; each rule that names it, with the question it was taken to mean or "cannot be told"; and what to do',
    marks('s8-Da'),
    () => {
      const { report } = opened(family());
      const said = sharedLine(report, 'motherDeceased');
      expect(said).toContain('is on two questions: ');
      const [first = '', second = ''] = (said.split(': "Mother deceased:"')[1] ?? '').split(
        '"Mother deceased:"',
      );
      expect(first).toContain('section "Family Information"');
      expect(first).toContain('page "');
      expect(second).toContain('in the group "Family History"');
      expect(second).toContain('section "Family History"');
      expect(said).toContain('Each question keeps its own answer.');
      expect(toldOf(said, `motherDeceased !== '${YES}'`, 'HIV cause of death of mother:')).toBe(
        `${CANNOT_BE_TOLD}question 1, question 2`,
      );
      expect(said.match(/Rule `/g)).toHaveLength(1);
      expect(sharedLine(report, 'fatherDeceased')).toContain('HIV cause of death of father:');
      // Named by no rule, and named by none with each in a group of its own.
      expect(sharedLine(read(eightOf(num('dose'), num('dose'))).report, 'dose')).toContain(NO_RULE);
      expect(sharedLine(open21().report, 'medFreq')).toContain(
        'Each is inside a different group and no rule names the id, so the form opens.',
      );
    },
  );
  test(
    's8-Da-all: of the 125 forms, every id on two questions or more has its one entry, whatever holds the form',
    marks('s8-Da-all'),
    () => {
      let ids = 0;
      let forms = 0;
      for (const file of formFiles()) {
        const shared = [...sharedIds(file)];
        if (shared.length === 0) continue;
        forms += 1;
        ids += shared.length;
        const { report } = read(formText(file));
        for (const [id] of shared) sharedLine(report, id);
      }
      expect([ids, forms]).toEqual([69, 30]);
    },
  );
  test(
    's8-Dc: one command prints one list for AMPATH: every form with a shared id, each id in it, how each rule was read; 69 ids in 30 forms; the same twice',
    marks('s8-Dc'),
    () => {
      const run = (): string =>
        execFileSync('npm', ['run', '--silent', 'forms:shared-names'], {
          cwd: repoRoot,
          encoding: 'utf8',
          maxBuffer: 64 * 1024 * 1024,
        });
      const said = run();
      expect(run()).toBe(said);
      const places = formFiles()
        .filter((file) => sharedIds(file).size > 0)
        .map((file): [string, number] => {
          const { name = '' } = JSON.parse(formText(file)) as { name?: string };
          const by = said.indexOf(file.replace(/\.json$/, ''));
          return [file, by >= 0 ? by : said.indexOf(name)];
        });
      expect(places.filter(([, at]) => at < 0)).toEqual([]);
      for (const file of formFiles())
        for (const [id] of sharedIds(file)) expect(said, `${file}: ${id}`).toContain(id);
      expect(said).toMatch(/\b69\b/);
      expect(said).toMatch(/\b30\b/);
      for (const words of ['its own question', 'in its own section', 'cannot be told by place'])
        expect(said, words).toContain(words);
    },
  );
});
