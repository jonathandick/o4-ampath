// Scenarios 8, 9, 11 and 12 of specs/o4-forms-s1-amendment.md: every rule carries its site; a
// tick-box list compared with one answer is its own kind; the date part; last-visit values.
// Every form here except triage is made up for these checks (support/forms.ts).
import { describe, expect, test } from 'vitest';
import {
  ANSWER_A,
  ANSWER_B,
  CODED,
  MISSING,
  NUMERIC,
  TRIAGE,
  allNodes,
  allRules,
  causesOf,
  codedQuestion,
  madeUp,
  marks,
  numberQuestion,
  read,
  readFile,
  type FormModel,
  type Rule,
} from '../support/forms.js';

type Json = Record<string, unknown>;

function withAnswerRule(id: string, rendering: string, rule: Json): Json {
  return {
    ...codedQuestion(id, rendering),
    questionOptions: {
      rendering,
      concept: CODED,
      answers: [
        { concept: ANSWER_A, label: 'Made-up answer A' },
        { concept: ANSWER_B, label: 'Made-up answer B', ...rule },
      ],
    },
  };
}

/**
 * One made-up form with a rule at each of R1 to R13. The section's and the page's rules name `q0`,
 * asked in a page of its own before them: a rule that names a question inside itself holds the
 * form (part 0a of sprint 5's amendment; section 18b, item 1; the project owner, 22 Dec 2026).
 */
function everySite(): Json {
  const form = madeUp(
    'a rule at every site',
    [
      numberQuestion('q1', {
        hide: { hideWhenExpression: 'myValue > 3' }, // R1
        disable: { disableExpression: 'myValue > 3' }, // R2
        required: {
          type: 'conditionalRequired',
          message: 'Made-up message',
          referenceQuestionId: 'q5',
          referenceQuestionAnswers: [ANSWER_A],
        }, // R3
        validators: [
          { type: 'js_expression', failsWhenExpression: 'myValue > 300', message: 'Made-up check' },
        ], // R4
        alert: { alertWhenExpression: 'myValue > 200', message: 'Made-up alert' }, // R5
        historicalExpression: `HD.getObject('prevEnc').getValue('${NUMERIC}')`, // R13
      }),
      numberQuestion('q2', {
        questionOptions: {
          rendering: 'number',
          concept: NUMERIC,
          calculate: { calculateExpression: 'q1 * 2' }, // R6
          showDate: 'true',
          shownDateOptions: {
            hide: { hideWhenExpression: 'isEmpty(myValue)' }, // R7
            validators: [
              {
                type: 'js_expression',
                failsWhenExpression: 'isEmpty(myValue)',
                message: 'Made-up',
              },
            ], // R8
          },
        },
      }),
      withAnswerRule('q5', 'checkbox', {
        disableWhenExpression: `myValue === '${ANSWER_A}'`, // R9
        hide: { hideWhenExpression: `myValue === '${ANSWER_A}'` }, // R10
      }),
    ],
    {},
    { hide: { hideWhenExpression: 'q0 > 50' } }, // R11
  );
  const pages = form['pages'] as Json[];
  (pages[0] as Json)['hide'] = { hideWhenExpression: 'q0 > 100' }; // R12
  pages.unshift({
    label: 'Page 0',
    sections: [{ label: 'Section 0', questions: [numberQuestion('q0')] }],
  });
  return form;
}

function siteRules(model: FormModel | null, site: string): Rule[] {
  if (model === null) throw new Error('no model');
  return allRules(model).filter((rule) => rule.site === site);
}
function typesOf(rule: Rule, match: (node: Json) => boolean): string[] | undefined {
  const node = allNodes(rule.tree).find((one) => match(one));
  return node?.types.filter((type) => type !== 'empty');
}
const myValue = (node: Json): boolean =>
  node['kind'] === 'questionValue' && node['part'] === 'myValue';

// [site, the question it sits on (null: a section's or page's), "my value"'s type where it is named]
const expectations: [string, string | null, string | null][] = [
  ['R1', 'q1', 'number'],
  ['R2', 'q1', 'number'],
  ['R3', 'q1', null],
  ['R4', 'q1', 'number'],
  ['R5', 'q1', 'number'],
  ['R6', 'q2', null],
  ['R7', 'q2', 'date'],
  ['R8', 'q2', 'date'],
  ['R9', 'q5', 'codedList'],
  ['R10', 'q5', 'codedList'],
  ['R11', null, null],
  ['R12', null, null],
  ['R13', 'q1', null],
];

describe('scenario 8: every rule carries its site', () => {
  for (const [site, question, type] of expectations) {
    const id = `s8-site-${site}`;
    const said = type === null ? '' : `, and "my value" is ${type}`;
    test(`${id}: the model gives the rule at ${site} its site${said}`, marks(id), () => {
      const rules = siteRules(read(everySite()).model, site);
      expect(rules.length, `no rule at ${site}`).toBeGreaterThan(0);
      const rule = rules[0] as Rule;
      if (question !== null) expect(rule.where.question).toBe(question);
      if (type !== null) expect(typesOf(rule, myValue)).toEqual([type]);
      if (site === 'R2') expect(rule.acts).toBe(false);
    });
  }

  test(
    's8-every-site-held-nothing: the form with a rule at every site holds nothing',
    marks('s8-every-site-held-nothing'),
    () => {
      expect(read(everySite()).report.held).toEqual([]);
    },
  );

  test(
    "s8-H5-R1: a number as a question hide's result is held for type (H5)",
    marks('s8-H5-R1'),
    () => {
      const form = madeUp('H5', [
        numberQuestion('q1', { hide: { hideWhenExpression: 'q2 * 2' } }),
        numberQuestion('q2'),
      ]);
      expect(causesOf(read(form).report.held)).toEqual(['H5']);
    },
  );

  // Review 1 (21 Dec 2026), item 4, fault 11: "a rule whose whole result is a number written out
  // (`2`) at a yes-or-no place is held H5".
  test(
    "s8-H5-R1-number-written-out: a number written out (2) as a question hide's whole result is held for type (H5)",
    marks('s8-H5-R1-number-written-out'),
    () => {
      const form = madeUp('H5', [numberQuestion('q1', { hide: { hideWhenExpression: '2' } })]);
      expect(causesOf(read(form).report.held)).toEqual(['H5']);
    },
  );

  test(
    "s8-H5-R11: a number as a section hide's result is held for type (H5)",
    marks('s8-H5-R11'),
    () => {
      const form = madeUp(
        'H5',
        [numberQuestion('q1'), numberQuestion('q2')],
        {},
        { hide: { hideWhenExpression: 'q2 * 2' } },
      );
      expect(causesOf(read(form).report.held)).toEqual(['H5']);
    },
  );

  test(
    's8-H5-R11-myValue: a section hide naming myValue is held for type (H5)',
    marks('s8-H5-R11-myValue'),
    () => {
      const form = madeUp(
        'H5',
        [numberQuestion('q1')],
        {},
        { hide: { hideWhenExpression: 'myValue > 3' } },
      );
      expect(causesOf(read(form).report.held)).toEqual(['H5']);
    },
  );
});

describe('scenario 9: a tick-box list compared with one answer is its own kind', () => {
  test(
    "s9-triage: triage's score rules compare the consciousness answer as kind 6, counted, not held",
    marks('s9-triage'),
    () => {
      const { model, report } = readFile(TRIAGE);
      if (model === null) throw new Error('no model');
      expect(report.counts.tickBoxComparisons).toBeGreaterThan(0);
      const nodes = allRules(model)
        .flatMap((rule) => allNodes(rule.tree))
        .filter((n) => n.kind === 'tickBoxHolds');
      expect(nodes).toHaveLength(report.counts.tickBoxComparisons);
      expect(report.held).toEqual([]);
      expect(report.reported.filter((f) => f.cause === 'P7')).toEqual([]);
      expect(report.reported.filter((f) => f.cause === 'P10').length).toBeGreaterThan(0);
    },
  );

  for (const [id, op, negated] of [
    ['s9-tick-box-R9', '===', false],
    ['s9-tick-box-R9-not', '!==', true],
  ] as const) {
    test(
      `${id}: myValue ${op} '<id>' on a tick-box answer is "the list ${negated ? 'does not hold' : 'holds'} that answer"`,
      marks(id),
      () => {
        const { model, report } = read(
          madeUp(id, [
            withAnswerRule('q1', 'checkbox', {
              disableWhenExpression: `myValue ${op} '${ANSWER_A}'`,
            }),
          ]),
        );
        expect(report.held).toEqual([]);
        expect(report.reported.filter((f) => f.cause === 'P7' || f.cause === 'P5')).toEqual([]);
        expect(report.counts.tickBoxComparisons).toBe(1);
        const rule = siteRules(model, 'R9')[0];
        const node = allNodes(rule?.tree).find((n) => n.kind === 'tickBoxHolds');
        expect(node?.['negated']).toBe(negated);
      },
    );
  }

  test(
    "s9-drop-down-R9: the same pattern on a drop-down's answer is reported (P5)",
    marks('s9-drop-down-R9'),
    () => {
      const { report } = read(
        madeUp('P5', [
          withAnswerRule('q1', 'select', { disableWhenExpression: `myValue === '${ANSWER_A}'` }),
        ]),
      );
      expect(report.held).toEqual([]);
      expect(report.reported.filter((f) => f.cause === 'P5').map((f) => f.where.question)).toEqual([
        'q1',
      ]);
    },
  );
});

describe("scenario 11: the date part is a question's second part", () => {
  function dated(): Json {
    return madeUp('the date part', [
      numberQuestion('q1', {
        questionOptions: {
          rendering: 'number',
          concept: NUMERIC,
          showDate: 'true',
          shownDateOptions: {
            hide: { hideWhenExpression: 'isEmpty(q1)' },
            validators: [
              {
                type: 'js_expression',
                failsWhenExpression: 'isEmpty(myValue)',
                message: 'Made-up',
              },
            ],
          },
        },
      }),
      numberQuestion('q2', { hide: { hideWhenExpression: 'isEmpty(date_q1)' } }),
    ]);
  }
  test('s11-R7: the date part has its own hide (R7)', marks('s11-R7'), () => {
    const rules = siteRules(read(dated()).model, 'R7');
    expect(rules.map((rule) => rule.where.question)).toEqual(['q1']);
  });
  test('s11-R8: the date part has its own checks (R8)', marks('s11-R8'), () => {
    const rules = siteRules(read(dated()).model, 'R8');
    expect(rules.map((rule) => rule.where.question)).toEqual(['q1']);
  });
  test(
    's11-date-name: a rule naming date_<id> reaches the date part, not reported as naming nothing',
    marks('s11-date-name'),
    () => {
      const { model, report } = read(dated());
      expect(report.held).toEqual([]);
      expect(report.reported.filter((f) => f.cause === 'P1')).toEqual([]);
      const rule = siteRules(model, 'R1').find((one) => one.where.question === 'q2');
      const types =
        rule === undefined
          ? undefined
          : typesOf(rule, (n) => n['kind'] === 'questionValue' && n['part'] === 'date');
      expect(types).toEqual(['date']);
    },
  );
});

describe('scenario 12: last-visit values are typed from the dictionary', () => {
  const lookup = (concept: string): string => `HD.getObject('prevEnc').getValue('${concept}')`;
  const lastVisit = (n: Json): boolean => n['kind'] === 'lastVisit';

  test("s12-number: a numeric concept's last-visit value is a number", marks('s12-number'), () => {
    const { model, report } = read(
      madeUp('last visit', [numberQuestion('q1', { historicalExpression: lookup(NUMERIC) })]),
    );
    expect(report.held).toEqual([]);
    const rule = siteRules(model, 'R13')[0];
    expect(rule === undefined ? undefined : typesOf(rule, lastVisit)).toEqual(['number']);
  });
  test(
    "s12-coded: a coded concept's last-visit value is a coded answer",
    marks('s12-coded'),
    () => {
      const { model, report } = read(
        madeUp('last visit', [
          codedQuestion('q1', 'select', { historicalExpression: lookup(CODED) }),
        ]),
      );
      expect(report.held).toEqual([]);
      const rule = siteRules(model, 'R13')[0];
      expect(rule === undefined ? undefined : typesOf(rule, lastVisit)).toEqual(['coded']);
    },
  );
  test(
    's12-missing: a concept not in the dictionary file is held (H10)',
    marks('s12-missing'),
    () => {
      const { report } = read(
        madeUp('last visit', [numberQuestion('q1', { historicalExpression: lookup(MISSING) })]),
      );
      expect(causesOf(report.held)).toEqual(['H10']);
      expect(report.held[0]?.where.question).toBe('q1');
    },
  );
  test(
    's12-myValue: a last-visit rule naming myValue is reported (P6)',
    marks('s12-myValue'),
    () => {
      const { report } = read(
        madeUp('last visit', [
          numberQuestion('q1', {
            historicalExpression: `isEmpty(myValue) ? ${lookup(NUMERIC)} : myValue`,
          }),
        ]),
      );
      expect(report.held).toEqual([]);
      expect(report.reported.filter((f) => f.cause === 'P6').map((f) => f.where.question)).toEqual([
        'q1',
      ]);
    },
  );
});
