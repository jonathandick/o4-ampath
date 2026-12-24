// Scenarios 3, 4 and 5 of specs/o4-forms-s1-amendment.md: each cause of "held" holds alone; each
// cause of "reported" reports and the form is not held; a rule naming a question that is not there
// is reported. Every form here is made up for these checks (support/forms.ts).
import { describe, expect, test } from 'vitest';
import {
  ANSWER_A,
  ANSWER_B,
  ANSWER_C,
  CODED,
  MISSING,
  NUMERIC,
  STAND_IN,
  causesOf,
  codedQuestion,
  madeUp,
  marks,
  numberQuestion,
  read,
} from '../support/forms.js';

type Json = Record<string, unknown>;

/** [check id, what, the form, the question the finding names (or null for the form itself)] */
const heldCases: [string, string, Json | string, string | null][] = [
  [
    's3-H1-key',
    'a key on no row of the key table',
    madeUp('H1', [numberQuestion('q1', { madeUpKeyOnNoRow: 'x' })]),
    'q1',
  ],
  [
    's3-H1-unknown',
    'a key classed unknown (isSimpleValue inside questionOptions)',
    madeUp('H1', [
      {
        label: 'Made-up date',
        type: 'obs',
        id: 'q1',
        questionOptions: { rendering: 'date', concept: NUMERIC, isSimpleValue: 'true' },
      },
    ]),
    'q1',
  ],
  [
    's3-H1-value',
    'a value its row does not accept (required: "sometimes")',
    madeUp('H1', [numberQuestion('q1', { required: 'sometimes' })]),
    'q1',
  ],
  [
    's3-H2-kind',
    'a kind of question not on the closed list (rendering "coded")',
    madeUp('H2', [codedQuestion('q1', 'coded')]),
    'q1',
  ],
  [
    's3-H2-no-type',
    'no type on a question whose kind holds an answer',
    madeUp('H2', [
      {
        label: 'Made-up number',
        id: 'q1',
        questionOptions: { rendering: 'number', concept: NUMERIC },
      },
    ]),
    'q1',
  ],
  [
    's3-H3',
    'a rule that does not parse (a stray ")")',
    madeUp('H3', [
      numberQuestion('q1', { hide: { hideWhenExpression: 'q2 > 3)' } }),
      numberQuestion('q2'),
    ]),
    'q1',
  ],
  [
    's3-H4',
    'a rule that lowers to no kind (api.getPreviousEncounter)',
    madeUp('H4', [
      numberQuestion('q1', { hide: { hideWhenExpression: "api.getPreviousEncounter('x')" } }),
    ]),
    'q1',
  ],
  [
    's3-H5',
    "a number as a hide rule's result",
    madeUp('H5', [
      numberQuestion('q1', { hide: { hideWhenExpression: 'q2 + 1' } }),
      numberQuestion('q2'),
    ]),
    'q1',
  ],
  [
    's3-H6',
    'a loop of two hides',
    madeUp('H6', [
      numberQuestion('q1', { hide: { hideWhenExpression: 'q2 > 3' } }),
      numberQuestion('q2', { hide: { hideWhenExpression: 'q1 > 3' } }),
    ]),
    'q1',
  ],
  [
    's3-H7',
    'a question hidden by its own answer',
    madeUp('H7', [numberQuestion('q1', { hide: { hideWhenExpression: 'q1 > 3' } })]),
    'q1',
  ],
  // Changed for sprint 8 with the project owner's yes (the decisions record, 23 Dec 2026): an id on two
  // questions no longer refuses a form. Two questions with no id still do.
  ['s3-H8', 'two questions with no id', madeUp('H8', [numberQuestion(''), numberQuestion('')]), ''],
  [
    's3-H9',
    'a data source not on the closed list',
    madeUp('H9', [
      {
        label: 'Made-up pick',
        type: 'obs',
        id: 'q1',
        questionOptions: {
          rendering: 'ui-select-extended',
          concept: CODED,
          datasource: { name: 'madeUpSourceNotOnAnyList' },
        },
      },
    ]),
    'q1',
  ],
  [
    's3-H10',
    'a concept the dictionary file does not have',
    madeUp('H10', [
      {
        label: 'Made-up number',
        type: 'obs',
        id: 'q1',
        questionOptions: { rendering: 'number', concept: MISSING },
      },
    ]),
    'q1',
  ],
  [
    's3-H11-not-json',
    'a file that is not JSON',
    'This is not a form: made up for the forms checks.\n',
    null,
  ],
  [
    's3-H11-no-pages',
    'a file with no pages',
    { name: 'Made-up form with no pages', uuid: 'x' },
    null,
  ],
  [
    's3-H11-referenced',
    'a sub-form named in referencedForms',
    madeUp('H11', [numberQuestion('q1')], {
      referencedForms: [
        { formName: 'made_up_sub_form', alias: 'msf', ref: { uuid: 'x', display: 'x' } },
      ],
    }),
    null,
  ],
];

describe('scenario 3: each cause of "held" holds, alone', () => {
  for (const [id, what, form, question] of heldCases) {
    const cause = id.split('-')[1] ?? '';
    test(`${id}: ${what} is held for ${cause} and nothing else`, marks(id), () => {
      const { model, report } = read(form);
      expect(report.state).toBe('held');
      expect(causesOf(report.held)).toEqual([cause]);
      for (const finding of report.held) {
        expect(finding.toDo, 'what to do').toBeTruthy();
        if (question !== null) expect(finding.where.question).toBe(question);
      }
      if (id === 's3-H11-not-json' || id === 's3-H11-no-pages') expect(model).toBeNull();
    });
  }
});

/** [check id, what, the form, the question the finding names (or null for the form itself)] */
const reportedCases: [string, string, Json, string | null][] = [
  [
    's4-P1',
    'a rule naming a question that is not in the form',
    madeUp('P1', [numberQuestion('q1', { hide: { hideWhenExpression: 'q9 > 3' } })]),
    'q1',
  ],
  [
    's4-P2',
    'an empty rule text',
    madeUp('P2', [numberQuestion('q1', { hide: { hideWhenExpression: '' } })]),
    'q1',
  ],
  [
    's4-P3',
    'a key no engine reads (disable.disableExpression)',
    madeUp('P3', [
      numberQuestion('q1', { disable: { disableExpression: 'q2 > 3' } }),
      numberQuestion('q2'),
    ]),
    'q1',
  ],
  [
    's4-P4-validators',
    'conditionalRequired inside validators',
    madeUp('P4', [
      numberQuestion('q1', {
        validators: [
          {
            type: 'conditionalRequired',
            message: 'Made-up message',
            referenceQuestionId: 'q2',
            referenceQuestionAnswers: [ANSWER_A],
          },
        ],
      }),
      codedQuestion('q2'),
    ]),
    'q1',
  ],
  [
    's4-P4-comma',
    'a "required when" with ids joined by commas as one',
    madeUp('P4', [
      numberQuestion('q1', {
        required: {
          type: 'conditionalRequired',
          message: 'Made-up message',
          referenceQuestionId: 'q2',
          referenceQuestionAnswers: [`${ANSWER_A}, ${ANSWER_B}`],
        },
      }),
      codedQuestion('q2'),
    ]),
    'q1',
  ],
  // Review 1 (21 Dec 2026), item 4, fault 5: "a made-up form whose 'required when' names `a,b`
  // with no space is reported P4".
  [
    's4-P4-comma-no-space',
    'a "required when" with ids joined by a comma and no space as one',
    madeUp('P4', [
      numberQuestion('q1', {
        required: {
          type: 'conditionalRequired',
          message: 'Made-up message',
          referenceQuestionId: 'q2',
          referenceQuestionAnswers: [`${ANSWER_A},${ANSWER_B}`],
        },
      }),
      codedQuestion('q2'),
    ]),
    'q1',
  ],
  [
    's4-P5',
    "myValue === '<id>' on a drop-down's answer",
    madeUp('P5', [
      {
        ...codedQuestion('q1', 'select'),
        questionOptions: {
          rendering: 'select',
          concept: CODED,
          answers: [
            { concept: ANSWER_A, label: 'Made-up answer A' },
            {
              concept: ANSWER_B,
              label: 'Made-up answer B',
              disableWhenExpression: `myValue === '${ANSWER_A}'`,
            },
          ],
        },
      },
    ]),
    'q1',
  ],
  [
    's4-P6',
    'a last-visit rule that names myValue',
    madeUp('P6', [
      numberQuestion('q1', {
        historicalExpression: `isEmpty(myValue) ? HD.getObject('prevEnc').getValue('${NUMERIC}') : myValue`,
      }),
    ]),
    'q1',
  ],
  [
    's4-P7',
    'a hide that folds to never yes',
    madeUp('P7', [
      numberQuestion('q1', { hide: { hideWhenExpression: 'q2 > 3 && (false)' } }),
      numberQuestion('q2'),
    ]),
    'q1',
  ],
  [
    's4-P8',
    "a calculation that may give a concept not among its question's answers",
    madeUp('P8', [
      codedQuestion('q1', 'select', {
        questionOptions: {
          rendering: 'select',
          concept: CODED,
          answers: [
            { concept: ANSWER_A, label: 'Made-up answer A' },
            { concept: ANSWER_B, label: 'Made-up answer B' },
          ],
          calculate: { calculateExpression: `q2 > 3 ? '${ANSWER_C}' : '${ANSWER_A}'` },
        },
      }),
      numberQuestion('q2'),
    ]),
    'q1',
  ],
  ['s4-P9', 'an id with a space at its end', madeUp('P9', [numberQuestion('q1 ')]), 'q1 '],
  [
    's4-P10',
    'a tick-box list compared with one answer (kind 6)',
    madeUp('P10', [
      numberQuestion('q1', { hide: { hideWhenExpression: `q2 === '${ANSWER_A}'` } }),
      codedQuestion('q2', 'checkbox'),
    ]),
    'q1',
  ],
  [
    's4-P11',
    'a stand-in concept',
    madeUp('P11', [
      {
        ...codedQuestion('q1'),
        questionOptions: {
          rendering: 'select',
          concept: CODED,
          answers: [
            { concept: ANSWER_A, label: 'Made-up answer A' },
            { concept: STAND_IN, label: 'Made-up answer with a stand-in concept' },
          ],
        },
      },
    ]),
    // P11 is one line for the form (the amendment: "counted beside the form"; the interface).
    null,
  ],
];

describe('scenario 4: each cause of "reported" reports, and the form is not held', () => {
  for (const [id, what, form, question] of reportedCases) {
    const cause = /-(P\d+)/.exec(id)?.[1] ?? '';
    test(`${id}: ${what} is reported (${cause}), not held`, marks(id), () => {
      const { report } = read(form);
      expect(report.held).toEqual([]);
      expect(report.state).not.toBe('held');
      const lines = report.reported.filter((f) => f.cause === cause);
      expect(lines.length, `no ${cause} line`).toBeGreaterThan(0);
      if (question !== null) expect(lines.map((f) => f.where.question)).toContain(question);
      if (cause === 'P11') expect(report.counts.standInConcepts).toBe(1);
    });
  }
});

describe('scenario 5: a rule naming a question that is not there is reported', () => {
  test('s5-cxr: a hide rule naming cxrResult is reported (P1), not held', marks('s5-cxr'), () => {
    const { report } = read(
      madeUp('P1, cxrResult', [
        numberQuestion('q1', { hide: { hideWhenExpression: 'isEmpty(cxrResult)' } }),
      ]),
    );
    expect(report.held).toEqual([]);
    const p1 = report.reported.filter((f) => f.cause === 'P1');
    expect(p1).toHaveLength(1);
    expect(p1[0]?.where.question).toBe('q1');
    expect(p1[0]?.what).toContain('cxrResult');
  });
});
