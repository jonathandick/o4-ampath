// Sprint 5, the rest of the rule vocabulary: rows S5-4e and S5-4f and tables 3a and 3b of
// specs/o4-forms-s5-amendment.md, one rule at a time through `typeRule` and `evaluateRule`
// (the design note, section 12). Written by session 5D from the amendment;
// the engine's code was not read. Each expected value was worked out by hand from the tables.
import { describe, expect, test } from 'vitest';
import {
  ANSWER_A,
  ANSWER_B,
  ANSWER_C,
  CODED,
  NUMERIC,
  allNodes,
  allRules,
  causesOf,
  codedQuestion,
  dictionary,
  formFiles,
  forms,
  madeUp,
  marks,
  numberQuestion,
  read,
  readFile,
} from '../support/forms.js';
import { ENCOUNTER, WOMAN_OF_27, api, date, type Value } from '../support/state.js';
import {
  TYPES,
  cannotBeSaid,
  gives,
  openModel,
  outcome,
  underTwoClocks,
  work,
} from '../support/s5.js';

/** Day pairs: an ordinary day, 29 February, a year's end. */
const PAIRS: [earlier: string, later: string][] = [
  ['2026-12-20', '2026-12-21'],
  ['2028-02-28', '2028-02-29'],
  ['2028-02-29', '2028-03-01'],
  ['2026-12-31', '2027-01-01'],
];
const WRITTEN = [
  (x: string): string => `moment(${x})`,
  (x: string): string => `new moment(${x})`,
  (x: string): string => `dayjs(${x})`,
];

describe('S5-4e: dates in rules (table 3a)', () => {
  test(
    "s5-4e-before-after-same: isBefore, isAfter and isSame by the day, each way of writing a date, on the day before, the same day and the day after, 29 February and a year's end; the same day is neither before nor after",
    marks('s5-4e-before-after-same'),
    () => {
      for (const d of WRITTEN)
        for (const [earlier, later] of PAIRS)
          for (const [d1, d2, before, after, same] of [
            [earlier, later, true, false, false],
            [later, earlier, false, true, false],
            [later, later, false, false, true],
          ] as const) {
            const values = { d1, d2 };
            gives(`${d('d1')}.isBefore(${d('d2')}, 'day')`, before, { values });
            gives(`${d('d1')}.isAfter(${d('d2')}, 'day')`, after, { values });
            gives(`${d('d1')}.isSame(${d('d2')}, 'day')`, same, { values });
          }
    },
  );
  test(
    's5-4e-empty: with either date empty, isBefore, isAfter and isSame are all "no", whatever the clock says: an empty date is never today',
    marks('s5-4e-empty'),
    () => {
      underTwoClocks(() => {
        for (const d of WRITTEN)
          for (const values of [
            { d1: null, d2: '2026-12-21' },
            { d1: '2026-12-21', d2: null },
            { d1: null, d2: '1990-01-01' },
            { d1: null, d2: '2050-01-01' },
          ])
            for (const method of ['isBefore', 'isAfter', 'isSame'])
              gives(`${d('d1')}.${method}(${d('d2')}, 'day')`, false, { values });
      });
    },
  );
  test(
    's5-4e-now: moment() is the day given to the core, under two clocks and on two days given',
    marks('s5-4e-now'),
    () => {
      underTwoClocks(() => {
        gives("moment().isSame(moment(d1), 'day')", true, { values: { d1: '2026-12-21' } });
        gives("moment().isSame(moment(d1), 'day')", false, { values: { d1: '2026-12-22' } });
        gives("moment().diff(moment(d1), 'weeks')", 2, {
          site: 'R6',
          values: { d1: '2026-12-07' },
        });
        gives("moment().isSame(moment(d1), 'day')", true, {
          values: { d1: '2027-01-05' },
          day: date('2027-01-05'),
        });
        gives("moment().format('YYYY-MM-DD')", '2026-12-21', { site: 'R6' });
      });
    },
  );
  test(
    's5-4e-diff: whole days and weeks, cut toward zero (13 days is 1 week, 13 days earlier -1); with an empty date it cannot be said',
    marks('s5-4e-diff'),
    () => {
      for (const [d1, days, weeks] of [
        ['2026-12-21', 0, 0],
        ['2026-12-27', 6, 0],
        ['2026-12-28', 7, 1],
        ['2027-01-03', 13, 1],
        ['2027-01-04', 14, 2],
        ['2026-12-15', -6, 0],
        ['2026-12-08', -13, -1],
        ['2026-12-07', -14, -2],
      ] as const) {
        const values = { d1, d2: '2026-12-21' };
        for (const d of WRITTEN) {
          gives(`${d('d1')}.diff(${d('d2')}, 'days')`, days, { site: 'R6', values });
          gives(`${d('d1')}.diff(${d('d2')}, 'weeks')`, weeks, { site: 'R6', values });
        }
      }
      // Across 29 February.
      gives("moment(d1).diff(moment(d2), 'days')", 2, {
        site: 'R6',
        values: { d1: '2028-03-01', d2: '2028-02-28' },
      });
      for (const unit of ['days', 'weeks'])
        for (const values of [
          { d1: null, d2: '2026-12-21' },
          { d1: '2026-12-21', d2: null },
        ])
          cannotBeSaid(`moment(d1).diff(moment(d2), '${unit}') < 3`, { values });
    },
  );
  test(
    's5-4e-add-subtract: 280 days added, by the calendar; a year taken from 29 February is 28 February',
    marks('s5-4e-add-subtract'),
    () => {
      const at = (rule: string, d1: string, expected: string): void => {
        gives(rule, expected, { site: 'R6', values: { d1 } });
      };
      // 1 Dec 2026 and 280 days: 7 Sep 2027 (the amendment's own, S5-20c).
      at("moment(d1).add(280, 'days').toDate()", '2026-12-01', '2027-09-07');
      at("moment(d1).add(1, 'days').toDate()", '2026-12-31', '2027-01-01');
      at("moment(d1).add(1, 'days').toDate()", '2028-02-28', '2028-02-29');
      at("moment(d1).subtract(1, 'years').toDate()", '2028-02-29', '2027-02-28');
      at("moment(d1).subtract(1, 'years').toDate()", '2026-12-21', '2025-12-21');
    },
  );
  test(
    "s5-4e-day-valid-format: startOf('day') and toDate() give the day; isValid() is no for an empty date and yes otherwise; format gives that text",
    marks('s5-4e-day-valid-format'),
    () => {
      const values = { d1: '2026-12-21' };
      gives("moment(d1).startOf('day').toDate()", '2026-12-21', { site: 'R6', values });
      gives('moment(d1).toDate()', '2026-12-21', { site: 'R6', values });
      gives("moment(d1).format('YYYY-MM-DD')", '2026-12-21', { site: 'R6', values });
      underTwoClocks(() => {
        gives('moment(d1).isValid()', true, { values });
        gives('moment(d1).isValid()', false, { values: { d1: null } });
        // The forms' own words for a due date: nothing from an empty one.
        const due = "moment(d1).isValid() ? moment(d1).add(280, 'days').toDate() : ''";
        gives(due, '2027-09-27', { site: 'R6', values });
        gives(due, null, { site: 'R6', values: { d1: null } });
      });
    },
  );
  test(
    's5-4e-absent: a date rule on a question that is not in the form cannot be said, and says the name',
    marks('s5-4e-absent'),
    () => {
      cannotBeSaid("moment(x9).isBefore(moment(d1), 'day')", { values: { d1: '2026-12-21' } });
      expect(JSON.stringify(outcome('moment(x9).isValid()'))).toContain('x9');
    },
  );
});

describe('S5-4f: every date rule of every form that opens', () => {
  test(
    's5-4f-date-rules-of-open-forms: over filled dates and answers, each gives a value, never "cannot be said"',
    marks('s5-4f-date-rules-of-open-forms'),
    () => {
      const SAMPLE: Record<string, Value> = {
        date: '2026-12-14',
        number: 5,
        coded: ANSWER_A,
        codedList: [ANSWER_A, ANSWER_B],
        text: 'synthetic text',
      };
      const wrong: string[] = [];
      let looked = 0;
      for (const file of formFiles()) {
        const { model, report } = readFile(file);
        if (!model || report.state === 'held') continue;
        for (const rule of allRules(model)) {
          const nodes = allNodes(rule.tree);
          // A last visit's value is not an answer: those rules are the fill's (S5-19).
          if (rule.site === 'R13' || !nodes.some((n) => n.kind === 'dateOperation')) continue;
          looked += 1;
          const values: Record<string, Value> = {};
          let myValue: Value = SAMPLE['date'] ?? null;
          for (const n of nodes.filter((x) => x.kind === 'questionValue')) {
            const type = n.types.find((t) => t !== 'empty') ?? 'text';
            const sample = SAMPLE[type] ?? null;
            if (n['part'] === 'myValue') myValue = sample;
            else
              values[n['part'] === 'date' ? `date_${String(n['name'])}` : String(n['name'])] =
                sample;
          }
          const got = api.evaluateRule(rule.tree, {
            myValue,
            values,
            patient: { age: 27, sex: 'F' },
            encounterDate: ENCOUNTER,
          });
          if (got.kind !== 'value') wrong.push(`${file}: ${rule.text}: ${got.because}`);
        }
      }
      expect(looked, 'the forms that open have date rules').toBeGreaterThan(10);
      expect(wrong).toEqual([]);
    },
  );
});

describe('table 3b: lists', () => {
  const [A, B, X] = [ANSWER_A, ANSWER_B, ANSWER_C];
  test(
    's5-3b-array-contains: the list holds the answer, or every one of several; one answer is it, whole, never a part of its id; empty, or nothing asked for, is "no"',
    marks('s5-3b-array-contains'),
    () => {
      gives(`arrayContains(l1, '${A}')`, true, { values: { l1: [B, A] } });
      gives(`arrayContains(l1, '${A}')`, false, { values: { l1: [B] } });
      gives(`arrayContains(l1, '${A}')`, false, { values: { l1: null } });
      gives(`arrayContains(c1, '${A}')`, true, { values: { c1: A } });
      gives(`arrayContains(c1, '${A}')`, false, { values: { c1: B } });
      gives(`arrayContains(c1, '${A}')`, false, { values: { c1: null } });
      gives(`arrayContains(c1, '${A.slice(0, 8)}')`, false, { values: { c1: A } });
      gives(`arrayContains(l1, ['${A}', '${B}'])`, true, { values: { l1: [X, B, A] } });
      gives(`arrayContains(l1, ['${A}', '${B}'])`, false, { values: { l1: [A] } });
      gives('arrayContains(l1, [])', false, { values: { l1: [A] } });
      // The list written in the rule, the question asked for (the forms' commonest way).
      gives(`arrayContains(['${A}', '${B}'], c1)`, true, { values: { c1: B } });
      gives(`arrayContains(['${A}', '${B}'], c1)`, false, { values: { c1: X } });
      gives(`arrayContains(['${A}', '${B}'], c1)`, false, { values: { c1: null } });
      gives(`arrayContains(['${A}', '${B}'], l1)`, false, { values: { l1: null } });
    },
  );
  test(
    's5-3b-array-contains-any: any in common, whichever side the question is on; nothing in common with empty',
    marks('s5-3b-array-contains-any'),
    () => {
      for (const rule of [
        `arrayContainsAny(l1, ['${A}', '${B}'])`,
        `arrayContainsAny(['${A}', '${B}'], l1)`,
      ]) {
        gives(rule, true, { values: { l1: [X, B] } });
        gives(rule, false, { values: { l1: [X] } });
        gives(rule, false, { values: { l1: null } });
      }
      gives(`arrayContainsAny(c1, ['${A}', '${B}'])`, true, { values: { c1: A } });
      gives(`arrayContainsAny(c1, ['${A}', '${B}'])`, false, { values: { c1: X } });
      gives(`arrayContainsAny(c1, ['${A}', '${B}'])`, false, { values: { c1: null } });
      gives('arrayContainsAny(l1, [])', false, { values: { l1: [A] } });
      gives('arrayContainsAny([], l1)', false, { values: { l1: null } });
    },
  );
  test(
    's5-3b-length: how many are ticked, as the second form asks it',
    marks('s5-3b-length'),
    () => {
      gives('l1.length > 1', true, { values: { l1: [A, B] } });
      gives('l1.length > 1', false, { values: { l1: [A] } });
      gives('l1.length === 1', true, { values: { l1: [A] } });
    },
  );
});

describe('table 3b: values', () => {
  test(
    's5-3b-underscore-is-empty: _.isEmpty is isEmpty: a number, 0 too, is not empty; no answer is',
    marks('s5-3b-underscore-is-empty'),
    () => {
      for (const n1 of [5, 0]) gives('_.isEmpty(n1)', false, { values: { n1 } });
      gives('_.isEmpty(n1)', true);
      gives('_.isEmpty(c1)', false, { values: { c1: ANSWER_A } });
      gives('_.isEmpty(c1)', true);
      gives('_.isEmpty(l1)', false, { values: { l1: [ANSWER_A] } });
      gives('_.isEmpty(l1)', true);
      gives('_.isEmpty(d1)', true);
    },
  );
  test(
    's5-3b-loose-equal: == and != are === and !== where both sides are of one type',
    marks('s5-3b-loose-equal'),
    () => {
      gives('n1 == 3', true, { values: { n1: 3 } });
      gives('n1 == 3', false, { values: { n1: 4 } });
      gives('n1 != 3', true, { values: { n1: 4 } });
      gives('n1 != 3', false, { values: { n1: 3 } });
      gives("sex != 'M'", true, { patient: { age: 27, sex: 'F' } });
      gives("sex != 'M'", false, { patient: { age: 27, sex: 'M' } });
      gives(`c1 == '${ANSWER_A}'`, true, { values: { c1: ANSWER_A } });
      gives(`c1 != '${ANSWER_A}'`, true, { values: { c1: ANSWER_B } });
    },
  );
  test(
    's5-3b-loose-equal-held: a number compared by == with a text is still held for type (H5)',
    marks('s5-3b-loose-equal-held'),
    () => {
      const { report } = read(
        madeUp('== over two types', [
          numberQuestion('q1', { hide: { hideWhenExpression: "q2 == 'three'" } }),
          numberQuestion('q2'),
        ]),
      );
      expect(causesOf(report.held)).toEqual(['H5']);
    },
  );
  test(
    's5-3b-or-for-value: x || 0 is x, or the second when x is empty; 0 is not empty',
    marks('s5-3b-or-for-value'),
    () => {
      gives('Number(n1 || 0)', 5, { site: 'R6', values: { n1: 5 } });
      gives('Number(n1 || 0)', 0, { site: 'R6' });
      gives('Number(n1 || 7)', 0, { site: 'R6', values: { n1: 0 } });
      gives('Number(n1 || 7)', 7, { site: 'R6' });
      // A form's own words: hours and minutes of labour, the minutes left empty.
      gives('((Number(n1 || 0) * 60) + Number(n2 || 0)) / 60', 2, {
        site: 'R6',
        values: { n1: 2 },
      });
    },
  );
  test(
    "s5-3b-string: String(x) === '<id>' is the answer's id; an empty answer equals none",
    marks('s5-3b-string'),
    () => {
      gives(`String(c1) === '${ANSWER_A}'`, true, { values: { c1: ANSWER_A } });
      gives(`String(c1) === '${ANSWER_A}'`, false, { values: { c1: ANSWER_B } });
      gives(`String(c1) === '${ANSWER_A}'`, false);
    },
  );
  test(
    's5-3b-remainder: n % 1 !== 0 says a number is not whole; of an empty one it cannot be said',
    marks('s5-3b-remainder'),
    () => {
      gives('n1 % 1 !== 0', false, { values: { n1: 5 } });
      gives('n1 % 1 !== 0', true, { values: { n1: 5.5 } });
      gives('n1 % 3 === 2', true, { values: { n1: 5 } });
      gives('!isEmpty(n1) && (n1 < 1 || n1 % 1 !== 0)', false);
      cannotBeSaid('n1 % 1 !== 0');
    },
  );
  test(
    "s5-3b-rounding: parseInt, Math.round and Math.floor are JavaScript's (Math.round(-2.5) is -2); empty stays empty",
    marks('s5-3b-rounding'),
    () => {
      for (const [rule, n1, expected] of [
        ['parseInt(n1)', 12.7, 12],
        ['parseInt(n1)', -3.7, -3],
        ['Math.round(n1)', 2.5, 3],
        ['Math.round(n1)', -2.5, -2],
        ['Math.round(n1)', 2.4, 2],
        ['Math.floor(n1)', 2.9, 2],
        ['Math.floor(n1)', -1.5, -2],
      ] as const)
        gives(rule, expected, { site: 'R6', values: { n1 } });
      for (const rule of ['parseInt(n1)', 'Math.round(n1)', 'Math.floor(n1)'])
        gives(rule, null, { site: 'R6' });
    },
  );
  test(
    's5-3b-arithmetic: subtraction, multiplication and division, in the usual order',
    marks('s5-3b-arithmetic'),
    () => {
      const values = { n1: 12, n2: 8 };
      gives('n1 - n2', 4, { site: 'R6', values });
      gives('n1 * n2', 96, { site: 'R6', values });
      gives('n1 / n2', 1.5, { site: 'R6', values });
      gives('n1 - n2 * 2 / 4', 8, { site: 'R6', values });
      gives('(n1 - n2) * 2', 8, { site: 'R6', values });
      // A form's own words: AST 80 and platelets 200: ((80 ÷ 40) × 100) ÷ 200 = 1.
      gives('Math.round((((n1 / 40) * 100) / n2) * 100) / 100', 1, {
        site: 'R6',
        values: { n1: 80, n2: 200 },
      });
    },
  );
  test(
    's5-3b-body-surface: calcBSA(height, weight), two places (160 cm and 60 kg: 1.63); nothing when either is empty or 0',
    marks('s5-3b-body-surface'),
    () => {
      gives('calcBSA(n1, n2)', 1.63, { site: 'R6', values: { n1: 160, n2: 60 } });
      // √(180 × 80 ÷ 3600) = 2, exactly.
      gives('calcBSA(n1, n2)', 2, { site: 'R6', values: { n1: 180, n2: 80 } });
      for (const values of [{ n1: 160 }, { n2: 60 }, { n1: 0, n2: 60 }, { n1: 160, n2: 0 }])
        gives('calcBSA(n1, n2)', null, { site: 'R6', values });
    },
  );
  test(
    's5-3b-gravida: calcGravida(term, abortion): each whole number and one, added, and one less when both are given (2 and 1: 4)',
    marks('s5-3b-gravida'),
    () => {
      gives('calcGravida(n1, n2)', 4, { site: 'R6', values: { n1: 2, n2: 1 } });
      gives('calcGravida(n1, n2)', 1, { site: 'R6', values: { n1: 0, n2: 0 } });
      gives('calcGravida(n1, n2)', 3, { site: 'R6', values: { n1: 2 } });
      gives('calcGravida(n1, n2)', 2, { site: 'R6', values: { n2: 1 } });
      gives('calcGravida(n1, n2)', 2, { site: 'R6', values: { n1: 2.5, n2: 1 } });
    },
  );
  test(
    's5-3b-still-held: calcWeightForAgeZscore, addMonthsToDate, arrayAnyContains and now(), broken in every engine, still hold a form (H4)',
    marks('s5-3b-still-held'),
    () => {
      for (const rule of [
        'calcWeightForAgeZscore(q2, q2, q2, q2)',
        'addMonthsToDate(q2, 3)',
        'arrayAnyContains(q2, [1])',
        'now()',
      ]) {
        const { report } = read(
          madeUp(rule, [
            numberQuestion('q1', { hide: { hideWhenExpression: rule } }),
            numberQuestion('q2'),
          ]),
        );
        expect([rule, causesOf(report.held)]).toEqual([rule, ['H4']]);
      }
    },
  );
});

describe('table 3b: the last visit in rules', () => {
  const FROM_LAST = (concept: string): string =>
    `_.isEmpty(HD.getObject('prevEnc').getValue('${concept}')) ? undefined : HD.getObject('prevEnc').getValue('${concept}')`;
  const held = (concept: string, value: number | string): Record<string, unknown> => ({
    uuid: 'encounter-made-up-earlier',
    instant: '2026-11-21T10:15:00.000+0000',
    encounterType: 'encounter-type-made-up',
    form: 'form-made-up-1',
    location: 'location-made-up-1',
    visit: 'visit-made-up-earlier',
    providers: [],
    observations: [
      {
        uuid: 'obs-made-up',
        namespace: 'o4-forms',
        path: 'o4-forms-q1',
        concept,
        value,
        group: null,
      },
    ],
  });
  test(
    "s5-3b-last-visit-value: the last-visit rule gives the last visit's value, and no value when there is none",
    marks('s5-3b-last-visit-value'),
    () => {
      const { model } = openModel(
        madeUp('last visit', [numberQuestion('q1', { historicalExpression: FROM_LAST(NUMERIC) })]),
      );
      const rule = (lastVisit: unknown) =>
        work(model, WOMAN_OF_27, {}, { lastVisit }).rules.find((r) => r.site === 'R13');
      const found = rule(held(NUMERIC, 104));
      expect([found?.outcome, found?.value], JSON.stringify(found)).toEqual(['value', 104]);
      const none = rule(null);
      expect(none?.value ?? null, JSON.stringify(none)).toBeNull();
      expect(none?.because ?? '').not.toMatch(/not built/);
    },
  );
  test(
    's5-3b-one-answer-for-a-list: one coded answer of the last visit, given to tick-boxes, is a list of that one; the form is not held',
    marks('s5-3b-one-answer-for-a-list'),
    () => {
      const { model } = openModel(
        madeUp('last visit, a tick list', [
          codedQuestion('q1', 'checkbox', { historicalExpression: FROM_LAST(CODED) }),
        ]),
      );
      const found = work(model, WOMAN_OF_27, {}, { lastVisit: held(CODED, ANSWER_A) }).rules.find(
        (r) => r.site === 'R13',
      );
      expect([found?.outcome, found?.value], JSON.stringify(found)).toEqual(['value', [ANSWER_A]]);
    },
  );
});

test(
  "s5-types-known: the checks' made-up names are of types the core has",
  marks('s5-types-known'),
  () => {
    for (const type of Object.values(TYPES))
      expect((forms as unknown as { VALUE_TYPES: string[] }).VALUE_TYPES).toContain(type);
    expect(dictionary).toBeTruthy();
  },
);
