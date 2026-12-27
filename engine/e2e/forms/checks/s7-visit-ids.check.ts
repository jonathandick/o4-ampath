// The kind of visit in rules, and one id on several questions, at the core
// (specs/o4-forms-s7-amendment.md, S7-Va to S7-Vf and S7-Ia to S7-Ie, by the project owner's "B" of
// 22 Dec 2026; the design note, section 21, item 4). Written by session 7D from
// those alone; the engine's code was not read. S7-Ic and S7-Id were changed for sprint 8, as said there. The same rows against the Docker backend are in
// e2e/forms-backend/checks/s7-visit-ids.check.ts.
import { describe, expect, test } from 'vitest';
import { marks, numberQuestion, read } from '../support/forms.js';
import { GROUP_HOLD, heldFile } from '../support/holds.js';
import type { HeldObservation, PlannedObservation } from '../support/save.js';
import type { FormState } from '../support/state.js';
import {
  KIND_PHDP,
  KIND_UNNAMED,
  V21,
  answer21,
  at7,
  differences7,
  edit7,
  fill7,
  findingsWith,
  flat7,
  from21,
  groupOf,
  held6,
  lifted,
  open21,
  opened,
  openedAgain,
  planned7,
  seven,
  statesOf,
  without,
  wordsOf,
  type Answers,
  type Json,
} from '../support/s7.js';
import { ENC, edited } from '../support/s6.js';

const PHDP = '__HnKEzCuJE';
const SERVICE = answer21(PHDP, 'Condom distribution');
const visitOf = (s: FormState): unknown => (s as unknown as Json)['visit'];

describe('the kind of visit', () => {
  test(
    's7-Va-shown: v2.1: the Positive Health services are asked in a visit of that kind, and not in one the form does not name',
    marks('s7-Va-shown'),
    () => {
      const shown = (visitTypeUuid: string): boolean =>
        at7(fill7(open21().model, [{}], { facts: { visitTypeUuid } }), PHDP).shown;
      expect([shown(KIND_PHDP), shown(KIND_UNNAMED)]).toEqual([true, false]);
    },
  );
  test(
    's7-Va-state: the state says which kind of visit the rules saw',
    marks('s7-Va-state'),
    () => {
      const w = fill7(open21().model, [{}], { facts: { visitTypeUuid: KIND_PHDP } });
      expect(visitOf(w.state)).toEqual({ kind: 'known', uuid: KIND_PHDP });
    },
  );
  test(
    's7-Vd-shown: no visit: the rules see an empty kind, and the form opens on the "none of these" branch',
    marks('s7-Vd-shown'),
    () => {
      const none = fill7(open21().model, [{}]).state;
      const unnamed = fill7(open21().model, [{}], {
        facts: { visitTypeUuid: KIND_UNNAMED },
      }).state;
      const shown = (s: FormState): string[] =>
        s.questions.filter((x) => x.shown).map((x) => x.address);
      expect(shown(none).length).toBeGreaterThan(100);
      expect(shown(none)).toEqual(shown(unnamed));
    },
  );
  test('s7-Vd-state: no visit is said as "none"', marks('s7-Vd-state'), () => {
    expect(visitOf(fill7(open21().model, [{}]).state)).toEqual({ kind: 'none' });
    const handedNull = fill7(open21().model, [{}], {
      facts: { visitTypeUuid: null as unknown as string },
    });
    expect(visitOf(handedNull.state)).toEqual({ kind: 'none' });
  });
  test(
    's7-Vf: an answer under a question that the kind of visit hides is not sent',
    marks('s7-Vf'),
    () => {
      const { model } = opened(seven([numberQuestion('q1'), from21(PHDP)]));
      const answers: Answers = { ...ENC, q1: 104, [PHDP]: [SERVICE] };
      const sent = (visitTypeUuid: string): string[] =>
        planned7(fill7(model, [answers], { facts: { visitTypeUuid } })).observations.map(
          (o) => o.question,
        );
      expect(sent(KIND_PHDP)).toEqual(['q1', PHDP]);
      expect(sent(KIND_UNNAMED)).toEqual(['q1']);
    },
  );
});

// ---- One id on several questions. The groups are v2.1's three, made single here; the question is
// v2.1's "Number of mg:" without its rules, so that one thing is looked at at a time.

const MG = 'numberMg';
const GROUPS = ['mentaldetailed', 'hyperdetailed', 'diabetesdetailed'] as const;
const mg = (): Json => without(from21(MG), 'hide', 'historicalExpression');
const lone = (id: string, extra: Json = {}): Json => numberQuestion(id, extra);
const drugGroup = (id: string, questions: Json[], rendering = 'group'): Json => {
  const whole = lifted(V21, id);
  const { concept } = whole['questionOptions'] as { concept: string };
  return groupOf(id, whole['label'] as string, concept, questions, rendering);
};
const conceptOfGroup = (id: string): string =>
  (lifted(V21, id)['questionOptions'] as { concept: string }).concept;
const three = (more: Json[] = []): Json =>
  seven([lone('q1'), ...GROUPS.map((id) => drugGroup(id, [mg()])), ...more]);
const addressIn = (group: string): string => `${MG}@${group}`;
const DOSES: Answers = {
  ...ENC,
  [addressIn('mentaldetailed')]: 25,
  [addressIn('hyperdetailed')]: 50,
  [addressIn('diabetesdetailed')]: 500,
};
/** Each planned dose with the concept of the group it is under. */
const dosesByGroup = (observations: PlannedObservation[]): [string, unknown][] =>
  observations.flatMap((o) =>
    (o.members ?? []).map((m): [string, unknown] => [o.concept, m.value]),
  );

describe('one id on several questions, each in a group of its own, and named by no rule', () => {
  const P9_WORDS = [
    MG,
    'Number of mg:',
    'Mental health drugs started, detailed',
    'Hypertenstion drugs started, detailed',
    'Diabetes drugs started, detailed',
  ];
  test(
    's7-Ia: the form opens, and one line for AMPATH names the id, the three questions and where each is',
    marks('s7-Ia'),
    () => {
      const { report } = opened(three());
      const found = findingsWith(report.reported, 'P9', MG);
      expect(found).toHaveLength(1);
      for (const words of [...P9_WORDS, 'Section 1', 'Page 1'])
        expect(found[0]?.what, words).toContain(words);
      expect(found[0]?.what.match(/Number of mg:/g)).toHaveLength(3);
      expect(found[0]?.what).toMatch(/so the form opens\.?$/);
    },
  );
  test(
    's7-Ia-v21: v2.1: one line for each of its two such ids, with the pages and sections',
    marks('s7-Ia-v21'),
    () => {
      const { report } = open21();
      for (const id of [MG, 'medFreq']) {
        const own = findingsWith(report.reported, 'P9', id);
        expect([id, own.length]).toEqual([id, 1]);
        for (const words of ['Medication Plan', 'NCD Section', 'Treatment/Management'])
          expect(own[0]?.what, words).toContain(words);
      }
    },
  );

  test(
    's7-Ib-address: each of the three has an address of its own, and shows only its own number',
    marks('s7-Ib-address'),
    () => {
      const w = fill7(opened(three()).model, [DOSES]);
      expect(statesOf(w, MG).map((x) => [x.address, x.value])).toEqual([
        [addressIn('mentaldetailed'), 25],
        [addressIn('hyperdetailed'), 50],
        [addressIn('diabetesdetailed'), 500],
      ]);
      const one = fill7(opened(three()).model, [{ ...ENC, [addressIn('hyperdetailed')]: 50 }]);
      expect(statesOf(one, MG).map((x) => x.value)).toEqual([null, 50, null]);
      // Every other question keeps the address it had.
      expect(at7(w, 'q1').address).toBe('q1');
    },
  );
  test(
    's7-Ib-plan: 25, 50 and 500 are three observations, each under its own group, and none is taken for another',
    marks('s7-Ib-plan'),
    () => {
      const plan = planned7(fill7(opened(three()).model, [DOSES]));
      expect(dosesByGroup(plan.observations)).toEqual([
        [conceptOfGroup('mentaldetailed'), 25],
        [conceptOfGroup('hyperdetailed'), 50],
        [conceptOfGroup('diabetesdetailed'), 500],
      ]);
      const held = held6(plan);
      expect(differences7(plan, held)).toEqual([]);
      // Two of the held numbers changed over is not what was sent.
      const doses = held.observations.filter((o) => o.group !== null);
      const [a, b] = doses as [HeldObservation, HeldObservation];
      [a.value, b.value] = [b.value, a.value];
      expect(differences7(plan, held).length).toBeGreaterThan(0);
    },
  );
  test(
    's7-Ib-edit: opened to edit, each shows its own number again; changing one touches that one only',
    marks('s7-Ib-edit'),
    () => {
      const { model } = opened(three());
      const held = held6(planned7(fill7(model, [DOSES])));
      expect(openedAgain(model, held)).toEqual(DOSES);
      expect(edit7(model, held, []).result).toEqual({ nothingChanged: true });
      const edit = edited(edit7(model, held, [{ [addressIn('hyperdetailed')]: 75 }]));
      const fifty = held.observations.find((o) => o.value === 50);
      expect(edit.replace).toHaveLength(1);
      expect(JSON.stringify(edit.replace)).toContain(fifty?.uuid ?? 'no fifty');
      expect(JSON.stringify(edit.replace)).toContain('75');
      expect([edit.void, edit.add]).toEqual([[], []]);
    },
  );
  test(
    's7-Ib-rows: v2.1 as written, where each group repeats: a row in each, and each number stays in its own group',
    marks('s7-Ib-rows'),
    () => {
      // Section 21 gives no address for a row of such a question, so it is taken from the state.
      const whole = GROUPS.map((id) => without(lifted(V21, id), 'hide', 'required'));
      const { model } = opened(seven(whole));
      const rowed: Answers = {
        ...ENC,
        'mhealth#0': [answer21('mhealth', first('mhealth'))],
        'antiHypertensive#0': [answer21('antiHypertensive', first('antiHypertensive'))],
        'antiDiabetics#0': [answer21('antiDiabetics', first('antiDiabetics'))],
      };
      const addresses = statesOf(fill7(model, [rowed]), MG).map((x) => x.address);
      expect(new Set(addresses).size).toBe(3);
      GROUPS.forEach((group, i) => {
        expect(addresses[i]).toContain(addressIn(group));
      });
      const given = Object.fromEntries(addresses.map((a, i) => [a, [25, 50, 500][i] ?? null]));
      const plan = planned7(fill7(model, [rowed, given]));
      expect(dosesByGroup(plan.observations).filter(([, v]) => typeof v === 'number')).toEqual([
        [conceptOfGroup('mentaldetailed'), 25],
        [conceptOfGroup('hyperdetailed'), 50],
        [conceptOfGroup('diabetesdetailed'), 500],
      ]);
      expect(openedAgain(model, held6(plan))).toMatchObject(given);
    },
  );
});
function first(id: string): string {
  const { answers } = from21(id)['questionOptions'] as { answers: { label: string }[] };
  return answers[0]?.label.trim() ?? '';
}

describe('an id on several questions that was refused until sprint 8', () => {
  // Changed for sprint 8 with the project owner's yes (the decisions record, 22 Dec 2026;
  // specs/o4-forms-s8-amendment.md; design note, section 22, item 6): each form below is the one that
  // was held refused for its id. It is held open now, with the id reported. What a rule still refuses
  // (S8-Ck: a value or an alert that cannot be told; a question hidden by its own answer) is held so.
  const TO_DO = "For the form's author: give each question an id of its own.";
  const NO_RULE = 'No rule names the id; each question keeps its own answer.';
  const BOTH_WAYS =
    'cannot be told by place: worked out once for each of question 1, question 2, question 3';
  /** The one line for AMPATH that names the id; and no cause H8 beside it. */
  const reportedFor = (form: Json, id: string, questions: number): string => {
    const { report } = read(form);
    expect(report.held.filter((f) => f.cause === 'H8').map(wordsOf)).toEqual([]);
    const found = findingsWith(report.reported, 'P9', id);
    expect(found.map(wordsOf)).toHaveLength(1);
    expect(found[0]?.what).toContain(`The id "${id}" is on `);
    expect(found[0]?.what.match(/"Number of mg:", /g)).toHaveLength(questions);
    expect(found[0]?.toDo).toBe(TO_DO);
    return found[0]?.what ?? '';
  };
  const opensReporting = (form: Json, id: string, questions: number): string => {
    expect(read(form).report.held.map(wordsOf)).toEqual([]);
    return reportedFor(form, id, questions);
  };
  test(
    's7-Ic: a rule that names the id: the form opens and the report says how the rule was read; an alert or a calculation that cannot be told still refuses it',
    marks('s7-Ic'),
    () => {
      const values: [string, Json][] = [
        [
          'an alert',
          lone('q2', { alert: { alertWhenExpression: `${MG} > 5`, message: 'Made up' } }),
        ],
        [
          'a calculation',
          lone('q2', {
            questionOptions: {
              rendering: 'number',
              concept: conceptOf(MG),
              calculate: { calculateExpression: `${MG} * 2` },
            },
          }),
        ],
      ];
      for (const [what, question] of values) {
        const held = read(three([question])).report.held.filter((f) => f.cause === 'H8');
        expect(held.map(wordsOf), what).toHaveLength(1);
        expect(held[0]?.what, what).toContain(MG);
        expect(held[0]?.what, what).toContain('The rule gives a value or an alert and names');
      }
      // The id's own question, hidden by its own answer: refused for that, and its rule is its own.
      const own = seven([
        drugGroup('mentaldetailed', [mg()]),
        drugGroup('hyperdetailed', [{ ...mg(), hide: { hideWhenExpression: `${MG} > 5` } }]),
      ]);
      expect(read(own).report.held.map((f) => f.cause)).toEqual(['H7']);
      expect(reportedFor(own, MG, 2)).toContain('taken to mean its own question (question 2)');

      const yesOrNo: [string, Json][] = [
        ['a hide', lone('q2', { hide: { hideWhenExpression: `${MG} > 5` } })],
        [
          'a check',
          lone('q2', {
            validators: [
              { type: 'js_expression', failsWhenExpression: `!isEmpty(${MG})`, message: 'Made up' },
            ],
          }),
        ],
        ['a short hide', lone('q2', { hide: { field: MG, value: ['5'] } })],
      ];
      for (const [what, question] of yesOrNo)
        expect(opensReporting(three([question]), MG, 3), what).toContain(BOTH_WAYS);
    },
  );
  test(
    's7-Ic-unreadable: a rule that cannot be read and holds the id: the form is refused for the rule alone, and the id is reported',
    marks('s7-Ic-unreadable'),
    () => {
      const form = three([lone('q2', { hide: { hideWhenExpression: `${MG} > > 5` } })]);
      const { report } = read(form);
      expect(report.held.map((f) => f.cause)).toEqual(['H3']);
      expect(report.held[0]?.ruleText).toBe(`${MG} > > 5`);
      reportedFor(form, MG, 3);
    },
  );
  test(
    's7-Id-one-group: two of the questions in one group: the form opens, reported',
    marks('s7-Id-one-group'),
    () => {
      const form = seven([
        drugGroup('mentaldetailed', [mg(), mg()]),
        drugGroup('hyperdetailed', [mg()]),
      ]);
      expect(opensReporting(form, MG, 3)).toContain(NO_RULE);
    },
  );
  test(
    's7-Id-outside: one of them outside any group: the form opens, reported',
    marks('s7-Id-outside'),
    () => {
      const form = seven([drugGroup('mentaldetailed', [mg()]), mg()]);
      expect(opensReporting(form, MG, 2)).toContain(NO_RULE);
    },
  );
  test(
    's7-Id-own-group: a group and the one question inside it (`muac`): the form opens, reported, made up; postnatal return v1.1, held for its groups inside a group alone, reports it the same',
    marks('s7-Id-own-group'),
    () => {
      const form = seven([{ ...drugGroup('mentaldetailed', [mg()]), id: MG }]);
      const said = opensReporting(form, MG, 1);
      expect(said).toContain(NO_RULE);
      // The group's own label twice: as the first of the two, and as the place of the second.
      expect(said.match(/"Mental health drugs started, detailed"/g)).toHaveLength(2);
      const { report } = heldFile('poc pnc return visit form v1.1.json', GROUP_HOLD);
      const found = findingsWith(report.reported, 'P9', 'The id \\"muac\\"');
      expect(found).toHaveLength(1);
      for (const words of ['"test group"', '"MUAC:MM"', 'Vital Signs', 'Vitals', NO_RULE])
        expect(found[0]?.what, words).toContain(words);
      expect(found[0]?.toDo).toBe(TO_DO);
    },
  );
});

test(
  's7-Ie: a repeating group with two rows is one question, not an id on two: nothing is reported, and its address is as it was',
  marks('s7-Ie'),
  () => {
    const { model, report } = opened(seven([drugGroup('mentaldetailed', [mg()], 'repeating')]));
    expect(
      [...report.held, ...report.reported].filter((f) => ['H8', 'P9'].includes(f.cause)),
    ).toEqual([]);
    const plan = planned7(fill7(model, [{ ...ENC, [`${MG}#0`]: 25, [`${MG}#1`]: 50 }]));
    expect(dosesByGroup(plan.observations).map(([, v]) => v)).toEqual([25, 50]);
    expect(flat7(plan)).toHaveLength(4);
  },
);

function conceptOf(id: string): string {
  return (from21(id)['questionOptions'] as { concept: string }).concept;
}
