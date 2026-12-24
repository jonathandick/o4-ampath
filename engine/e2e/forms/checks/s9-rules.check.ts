// The rules newly read, at the core (specs/o4-forms-s9-amendment.md, S9-Ha to He, Rc and Jd;
// the design note, section 22e, item 4, "`isFinite`, the pattern, the empty
// length"). Written from those and from AMPATH's form files; the engine's code was not read. The
// numbers and names are made up.
import { performance } from 'node:perf_hooks';
import { describe, expect, test } from 'vitest';
import { marks, read, readFile, type FormModel } from '../support/forms.js';
import { ENC, PULSE } from '../support/s6.js';
import {
  KIND_UNNAMED,
  at7,
  fill7,
  opened,
  refusals,
  without,
  wordsOf,
  type Answers,
  type Json,
} from '../support/s7.js';
import { at8, eightOf, hiddenWhen, num, refusedWhen } from '../support/s8.js';
import { cannotBeSaid, gives } from '../support/s5.js';
import { DEFAULTER, NCD, oneOf, textQuestion } from '../support/s9.js';

const VALID_NUMBER = 'Enter a valid numeric value.';
const VALID_PHONE = 'Enter a valid phone number, with an optional country code.';
const answersOf = (question: Json): string[] =>
  (question['questionOptions'] as { answers: { concept: string }[] }).answers.map((a) => a.concept);

describe('a number asked whether it is one', () => {
  const DRUG = without(oneOf(NCD, 'currDrug'), 'hide', 'validators', 'required');
  /** What a search for a drug could have found: an existing concept, any. */
  const A_DRUG = PULSE;
  /** The four questions of a drug's dose, each asked once "Drug:" is answered. */
  const ASKED = ['noTabs', 'noCaps', 'noMg', 'noMl'];
  test(
    's9-Ha-opens: NCD encounter v1.1 opens, its five rules that ask `isFinite` and its phone pattern read',
    marks('s9-Ha-opens'),
    () => {
      expect(readFile(NCD).report.held.map(wordsOf)).toEqual([]);
    },
  );
  test(
    's9-Ha: "If tabs, number": 2 is taken, and an empty box refuses nothing; 0 is refused by the form’s other rule alone',
    marks('s9-Ha'),
    () => {
      const { model } = opened(eightOf(DRUG, ...ASKED.map((id) => oneOf(NCD, id))));
      for (const id of ASKED) {
        const refusalsWith = (value: number | null): string[] => {
          const w = fill7(model, [{ ...ENC, currDrug: A_DRUG, [id]: value }]);
          expect(at7(w, id).shown, id).toBe(true);
          return refusals(w, id);
        };
        expect(refusalsWith(2), id).toEqual([]);
        expect(refusalsWith(null), id).toEqual([]);
        expect(refusalsWith(0), id).toEqual(['Dose quantities must be greater than zero.']);
        expect(refusalsWith(0)).not.toContain(VALID_NUMBER);
      }
    },
  );
  test(
    's9-Ha-empty: `isFinite(Number(x))` and `isFinite(x)` are yes for a number, 0 and a negative one too; of an empty box neither can be worked out, and a rule that asks only that refuses nothing',
    marks('s9-Ha-empty'),
    () => {
      for (const rule of ['isFinite(Number(n1))', 'isFinite(n1)']) {
        for (const n1 of [2, 0, -3, 2.5]) gives(rule, true, { values: { n1 } });
        cannotBeSaid(rule, { values: { n1: null } });
      }
      const { model } = opened(eightOf(num('q0', refusedWhen('!isFinite(Number(myValue))', 'M'))));
      expect(refusals(fill7(model, [ENC]), 'q0')).toEqual([]);
      expect(refusals(fill7(model, [{ ...ENC, q0: 60 }]), 'q0')).toEqual([]);
    },
  );
});

// ---- A pattern written out.

const PHONE = '/^[+]?[0-9][0-9 ()-]{5,19}$/';
const patternForm = (pattern: string): Json =>
  eightOf(textQuestion('t0', refusedWhen(`!isEmpty(myValue) && !${pattern}.test(myValue)`, 'No')));
/** Whether the engine finds the text met by the pattern. */
const met = (model: FormModel, text: string): boolean =>
  refusals(fill7(model, [{ ...ENC, t0: text }]), 't0').length === 0;

describe('a pattern', () => {
  /**
   * "Revisit". The amendment's rows say that the number is asked at a return visit and not at a
   * first; by the form's own rules it is the other way about (e2e/forms/README.md, sprint 9). The
   * checks go by the form.
   */
  const REVISIT = 'a8a4812e-1350-11df-a1f1-0026b9348838';
  const phoneForm = (): FormModel =>
    opened(
      eightOf(
        without(oneOf(NCD, 'visitType'), 'hide', 'validators', 'historicalExpression'),
        without(oneOf(NCD, 'tSupporterNames'), 'hide', 'validators', 'historicalExpression'),
        oneOf(NCD, 'treatmentSupportedNumber'),
      ),
    ).model;
  const [NEW = ''] = answersOf(oneOf(NCD, 'visitType')).filter((c) => c !== REVISIT);
  /** In a visit of a kind the form does not name, with a supporter named. */
  const asked = (model: FormModel, answers: Answers) =>
    at7(
      fill7(
        model,
        [{ ...ENC, visitType: NEW, tSupporterNames: 'Synthetic Supporter', ...answers }],
        { facts: { visitTypeUuid: KIND_UNNAMED } },
      ),
      'treatmentSupportedNumber',
    );
  test(
    's9-Hb: where the form asks it, with a supporter named, "+254 700 000 000" and "0700000000" are taken; "07 call me", "12345", and a number inside other words are refused, in the form’s own words',
    marks('s9-Hb'),
    () => {
      const model = phoneForm();
      const given = (text: string): string[] =>
        asked(model, { treatmentSupportedNumber: text }).refused.map((r) => r.message);
      for (const taken of ['+254 700 000 000', '0700000000', '020-700 (000)'])
        expect(given(taken), taken).toEqual([]);
      for (const refused of [
        '07 call me',
        '12345',
        'call 0700000000 now',
        '0700000000 now',
        'call 0700000000',
        '++254700000000',
        '0'.repeat(21),
      ])
        expect(given(refused), refused).toEqual([VALID_PHONE]);
    },
  );
  test(
    's9-Hc: the same box empty is not refused; with no supporter named it is not asked',
    marks('s9-Hc'),
    () => {
      const model = phoneForm();
      const empty = asked(model, {});
      expect([empty.shown, empty.refused]).toEqual([true, []]);
      expect(asked(model, { tSupporterNames: null }).shown).toBe(false);
    },
  );
  test(
    's9-Hc-kind: nor is it asked where "Visit type:" is answered with the one the form’s rule leaves out, whatever kind of visit she is in',
    marks('s9-Hc-kind'),
    () => {
      const model = phoneForm();
      expect(asked(model, { visitType: REVISIT }).shown).toBe(false);
      expect(asked(model, { visitType: NEW }).shown).toBe(true);
    },
  );
  test(
    's9-Hb-parts: every part on the closed list is matched as a pattern is, over texts that meet it and texts that do not: a character, an escaped one, a set, its ranges, the counts, the start and the end; with neither it is met anywhere in the text',
    marks('s9-Hb-parts'),
    () => {
      const patterns = [
        'abc',
        '^abc',
        'abc$',
        '^abc$',
        'a?b',
        '^a*b$',
        '^a+b$',
        '^[0-9]{3}$',
        '^[0-9]{2,4}$',
        '[a-cx]+[0-9]',
        '^1\\.5\\+$',
        '^[A-Z][a-z]*-[0-9]{1,2}$',
        '^[a.]+$',
        '^a{0,2}$',
        PHONE.slice(1, -1),
      ];
      const texts = [
        ...['abc', 'xabcx', 'abcx', 'xabc', 'ab', 'b', 'aab', 'aabb', '12', '123', '1234'],
        ...['12345', 'x9', 'c9 ', '1.5+', '1x5+', 'Ward-12', 'Ward-123', 'ward-1', 'a.a', 'a,a'],
        ...['a', 'aa', 'aaa', '+254 700 000 000', ' 0700000000', 'ABC', 'a\nb'],
      ];
      for (const pattern of patterns) {
        const { model } = opened(patternForm(`/${pattern}/`));
        // What a pattern means is the language's own; here it is only the measure.
        const measure = new RegExp(pattern);
        for (const text of texts)
          expect(met(model, text), `/${pattern}/ on ${JSON.stringify(text)}`).toBe(
            measure.test(text),
          );
      }
    },
  );
  /** A pattern with one part off the closed list, and that part. */
  const OFF_THE_LIST: [pattern: string, part: string][] = [
    ['/^07|^01/', '|'],
    ['/^(07)+$/', '('],
    ['/^0.$/', '.'],
    ['/^\\d+$/', '\\d'],
    ['/^\\w+$/', '\\w'],
    ['/a\\b/', '\\b'],
    ['/^a{2,}$/', '{2,}'],
    ['/^a+?$/', '?'],
    ['/^(?=a)a$/', '(?='],
    ['/^abc$/i', 'i'],
  ];
  test(
    's9-Hd: a pattern with any part not on the closed list holds the form, at its question',
    marks('s9-Hd'),
    () => {
      for (const [pattern] of OFF_THE_LIST)
        expect(
          read(patternForm(pattern)).report.held.map((f) => [f.cause, f.where.question]),
          pattern,
        ).toEqual([['H4', 't0']]);
      // The parts beside them are on the list: it is that part, and not the pattern, that holds it.
      expect(read(patternForm('/^\\.[a-z]{2,3}$/')).report.held).toEqual([]);
    },
  );
  test('s9-Hd-named: the report names the part', marks('s9-Hd-named'), () => {
    for (const [pattern, part] of OFF_THE_LIST) {
      const [held] = read(patternForm(pattern)).report.held;
      // The rule's own text is beside the words, and does not count as naming it.
      const words = held?.what.replaceAll(pattern, '') ?? '';
      const quoted = ['`', '"', "'", '“', '‘'].some((mark) => words.includes(`${mark}${part}`));
      expect(quoted, `${pattern}: ${words}`).toBe(true);
    }
  });
  test(
    's9-He: a text of 10,000 characters is answered at once, by the phone pattern and by one that a matcher which tries every way would not finish',
    marks('s9-He'),
    () => {
      const took = (model: FormModel, text: string, expected: boolean): number => {
        const from = performance.now();
        expect(met(model, text)).toBe(expected);
        return performance.now() - from;
      };
      const { model: phone } = opened(patternForm(PHONE));
      for (const text of ['0'.repeat(10_000), `${'0 '.repeat(4_999)}xx`])
        expect(took(phone, text, false)).toBeLessThan(1_000);
      // 2,500 first: a matcher that tries every way takes many seconds here, and years on 10,000.
      const { model: many } = opened(patternForm('/^[0-9]*[0-9]*[0-9]*$/'));
      expect(took(many, `${'0'.repeat(2_500)}x`, false)).toBeLessThan(1_000);
      expect(took(many, `${'0'.repeat(9_999)}x`, false)).toBeLessThan(1_000);
      expect(took(many, '0'.repeat(10_000), true)).toBeLessThan(1_000);
    },
  );
});

describe('the length of an empty box', () => {
  /** Two questions that refuse, and two that hide, for the length of a number and of a text. */
  const asksLength = (rule: (name: string) => string) =>
    opened(
      eightOf(
        num('n0', refusedWhen(rule('myValue'), 'Too short')),
        textQuestion('t0', refusedWhen(rule('myValue'), 'Too short')),
        num('n1', refusedWhen(rule('n0'), 'Too short')),
        num('n2', hiddenWhen(rule('n0'))),
      ),
    ).model;
  const SHORTER = (name: string): string => `${name}.length < 3`;
  test(
    's9-Rc: a rule that asks the length of an empty number box cannot be worked out: nothing is refused and nothing hidden for it, at the question itself or at another; filled, it is read as before',
    marks('s9-Rc'),
    () => {
      const model = asksLength(SHORTER);
      const empty = fill7(model, [{ ...ENC, n1: 50 }]);
      expect([refusals(empty, 'n0'), refusals(empty, 'n1')]).toEqual([[], []]);
      expect(at8(empty, 'n2').shown).toBe(true);
      const said = empty.state.rules.filter((r) => r.where.question?.startsWith('n'));
      expect(said.map((r) => r.outcome)).toEqual(['cannotBeSaid', 'cannotBeSaid', 'cannotBeSaid']);
      const short = fill7(model, [{ ...ENC, n0: 12, n1: 50 }]);
      expect([refusals(short, 'n0'), refusals(short, 'n1')]).toEqual([
        ['Too short'],
        ['Too short'],
      ]);
      expect(at8(short, 'n2').shown).toBe(false);
      expect(refusals(fill7(model, [{ ...ENC, n0: 123 }]), 'n0')).toEqual([]);
    },
  );
  test('s9-Rc-text: a text box is as before: empty, its length is 0', marks('s9-Rc-text'), () => {
    const model = asksLength(SHORTER);
    expect(refusals(fill7(model, [ENC]), 't0')).toEqual(['Too short']);
    expect(refusals(fill7(model, [{ ...ENC, t0: 'ab' }]), 't0')).toEqual(['Too short']);
    expect(refusals(fill7(model, [{ ...ENC, t0: 'abc' }]), 't0')).toEqual([]);
  });
});

test(
  's9-Jd: defaulter tracing v1.2 stays shut, for its list with no source alone',
  marks('s9-Jd'),
  () => {
    const { report } = readFile(DEFAULTER);
    expect(report.held.map((f) => [f.cause, f.where.question])).toEqual([['H9', 'facilityDrugs']]);
    expect(report.state).toBe('held');
  },
);
