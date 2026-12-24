// The digits of a number, at the core: a rule that asks the length of a number
// (specs/o4-forms-s8-amendment.md, S8-Tc and Q7; the design note, section 22's
// ruling on Q7 and question 4 of section 22a, answered on 23 Dec 2026: read everywhere, and each such
// rule reported). Written from those and AMPATH's form files. The length is the count of the
// characters of the number as O4 holds it: a minus and a decimal point count, a leading zero does not.
import { describe, expect, test } from 'vitest';
import { marks, numberQuestion, read, readFile, type Finding } from '../support/forms.js';
import { ENC, PULSE } from '../support/s6.js';
import { ENC_21, at7, fill7, from21, opened, refusals, without, wordsOf } from '../support/s7.js';
import {
  allLifted,
  at8,
  eightOf,
  hiddenWhen,
  num,
  openedFile,
  refusedWhen,
} from '../support/s8.js';

const REFILL = 'poc medication refill encounter form v1.6.json';
const TRACING = 'poc defaulter tracing form v1.2.json';
const RULE = '(myValue).length > 5';
const TOO_MANY = 'MFL code should not have more than 5 digits';
/** A kind of visit the refill form asks "Which facility did the patient pick drugs from" in. */
const REFILL_VISIT = 'fcc9a836-0200-45f2-81b4-b4a687a10247';
const NOT_AMRS = '7e381b07-81d5-4425-be84-f188b61b4bd1';
/** The lines of a report that are about a rule, by its text. */
const about = (found: Finding[], rule: string): Finding[] =>
  found.filter((f) => f.ruleText === rule);
/** A number that takes decimals, on creatinine as v2.1 asks it. */
const decimal = (id: string) => ({
  ...without(from21('creatinine_test'), 'hide', 'validators', 'historicalExpression'),
  id,
});

describe('the digits of a number', () => {
  test(
    's8-Tc: medication refill v1.6 opens; "Facility MFL code:" takes 12345, and fewer; 123456 is refused with the form’s own words; an empty box is not refused by this rule',
    marks('s8-Tc'),
    () => {
      const { model } = openedFile(REFILL);
      const given = (mfl: number | null): string[] => {
        const w = fill7(model, [{ ...ENC, ...ENC_21, facilityDrugs: NOT_AMRS, mfl }], {
          facts: { visitTypeUuid: REFILL_VISIT },
        });
        expect(at7(w, 'mfl').shown, 'the code is asked').toBe(true);
        return refusals(w, 'mfl');
      };
      for (const taken of [12345, 1234, 0]) expect(given(taken), String(taken)).toEqual([]);
      for (const refused of [123456, 1234567]) expect(given(refused)).toEqual([TOO_MANY]);
      // Empty, the form's other rule speaks, and this one does not.
      expect(given(null)).toEqual(['Please provide MFL code.']);
    },
  );
  test(
    's8-Tc-reported: the rule is reported once, at its question and its key, in its own words, and holds nothing; in defaulter tracing v1.2 too, which stays held for its list with no source alone',
    marks('s8-Tc-reported'),
    () => {
      for (const [file, section] of [
        [REFILL, 'Refill Details'],
        [TRACING, 'Reason For Missed Visit'],
      ] as const) {
        const { report } = readFile(file);
        expect(about(report.held, RULE).map(wordsOf), file).toEqual([]);
        const found = about(report.reported, RULE);
        expect(found, file).toHaveLength(1);
        expect(found[0]?.where).toMatchObject({
          section,
          question: 'mfl',
          key: 'pages.sections.questions.validators.failsWhenExpression',
        });
        expect(found[0]?.what).toMatch(/length|digits|characters/i);
      }
      expect(readFile(REFILL).report.held).toEqual([]);
      expect(readFile(TRACING).report.held.map((f) => [f.cause, f.where.question])).toEqual([
        ['H9', 'facilityDrugs'],
      ]);
    },
  );
  test(
    's8-Tc-counted: read wherever a rule asks it, in a hide and in a calculation as in a question’s own check; a minus and a decimal point are counted',
    marks('s8-Tc-counted'),
    () => {
      const { model, report } = opened(
        eightOf(
          decimal('q0'),
          num('q1', hiddenWhen('q0.length > 3')),
          num('q2', {
            questionOptions: {
              rendering: 'number',
              concept: PULSE,
              calculate: { calculateExpression: 'q0.length' },
            },
          }),
          { ...decimal('q3'), ...refusedWhen('myValue.length > 3', 'Too long') },
        ),
      );
      for (const rule of ['q0.length > 3', 'q0.length', 'myValue.length > 3'])
        expect(about(report.reported, rule), rule).toHaveLength(1);
      const lengths: [value: number, length: number][] = [
        [0, 1],
        [123, 3],
        [1234, 4],
        [72.5, 4],
        [7.5, 3],
        [-12, 3],
        [-123, 4],
      ];
      for (const [value, length] of lengths) {
        const w = fill7(model, [{ ...ENC, q0: value, q3: value }]);
        const said = `${String(value)} is ${String(length)}`;
        expect(at7(w, 'q2').value, said).toBe(length);
        expect(at8(w, 'q1').shown, said).toBe(length <= 3);
        expect(refusals(w, 'q3').includes('Too long'), said).toBe(length > 3);
      }
      // An empty box has no digits: nothing is hidden and nothing refused for it.
      const empty = fill7(model, [{ ...ENC, q0: null }]);
      expect(at8(empty, 'q1').shown).toBe(true);
      expect(refusals(empty, 'q3')).toEqual([]);
    },
  );
  test(
    's8-Tc-held: only the length is read: another test of a text on a number, and the length of a date, hold the form as before',
    marks('s8-Tc-held'),
    () => {
      const day = without(from21('rtc'), 'hide', 'validators', 'historicalExpression');
      for (const rule of ["q0.includes('5')", "q0.indexOf('5') > 0", 'when.length > 3']) {
        const form = eightOf(
          numberQuestion('q0'),
          { ...day, id: 'when' },
          num('q2', hiddenWhen(rule)),
        );
        expect(
          read(form).report.held.map((f) => [f.cause, f.where.question]),
          rule,
        ).toEqual([['H5', 'q2']]);
      }
    },
  );
  test(
    's8-Tc-text: the length of a text is counted as before, and is not reported',
    marks('s8-Tc-text'),
    () => {
      const [text] = allLifted(REFILL, 'subcounty');
      const { model, report } = opened(
        eightOf(
          { ...without(text ?? {}, 'hide', 'validators'), id: 'q0' },
          num('q1', hiddenWhen('q0.length > 3')),
        ),
      );
      expect(about(report.reported, 'q0.length > 3')).toEqual([]);
      const shown = (q0: string): boolean => at8(fill7(model, [{ ...ENC, q0 }]), 'q1').shown;
      expect([shown('012'), shown('0123')]).toEqual([true, false]);
    },
  );
});
