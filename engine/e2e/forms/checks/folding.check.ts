// Scenario 10 of specs/o4-forms-s1-amendment.md: fixed parts are folded before loops are looked for.
import { describe, expect, test } from 'vitest';
import { V14, causesOf, madeUp, marks, numberQuestion, read, readFile } from '../support/forms.js';

describe('scenario 10: fixed parts are folded before loops are looked for', () => {
  test('s10-v14-held: v1.4 is held', marks('s10-v14-held'), () => {
    expect(readFile(V14).report.state).toBe('held');
  });

  test(
    's10-v14-self-hide: motherEnrolled and fatherEnrolled are each hidden by their own answer (H7)',
    marks('s10-v14-self-hide'),
    () => {
      const h7 = readFile(V14)
        .report.held.filter((f) => f.cause === 'H7')
        .map((f) => f.where.question);
      expect(h7).toContain('motherEnrolled');
      expect(h7).toContain('fatherEnrolled');
    },
  );

  // Changed for sprint 8 with the project owner's yes (the decisions record, 22 Dec 2026): an id on
  // two questions no longer refuses a form. v1.4 is held for its other faults, and the id is reported.
  test(
    's10-v14-doubled-id: an id carried by two questions is reported with both, and is no longer a cause (H8)',
    marks('s10-v14-doubled-id'),
    () => {
      const { report } = readFile(V14);
      expect(report.held.filter((f) => f.cause === 'H8')).toEqual([]);
      const found = report.reported.filter(
        (f) => f.cause === 'P9' && f.what.includes('The id "sexual" is on two questions'),
      );
      expect(found).toHaveLength(1);
      expect(found[0]?.what.match(/forced to do something sexually/g)).toHaveLength(2);
      expect(found[0]?.what).toContain('worked out once for each of question 1, question 2');
      expect(found[0]?.toDo).toMatch(/^For the form's author:/);
    },
  );

  // Scenario 10 as corrected by Review 1 (21 Dec 2026, item 3): the onArt rule parses and reaches
  // outside what a rule may do, so it is held H4 (not H3), at its last-visit fill.
  test(
    's10-v14-onArt: the onArt rule that reaches outside what a rule may do (H4), at historicalExpression',
    marks('s10-v14-onArt'),
    () => {
      const h4 = readFile(V14).report.held.filter((f) => f.cause === 'H4');
      expect(
        h4.some(
          (f) =>
            f.where.question === 'onArt' && (f.where.key ?? '').endsWith('historicalExpression'),
        ),
      ).toBe(true);
    },
  );

  test(
    's10-v14-no-loop: no loop is found through a rule that folds to "never yes"',
    marks('s10-v14-no-loop'),
    () => {
      expect(causesOf(readFile(V14).report.held)).not.toContain('H6');
    },
  );

  test('s10-loop: a real loop of two hides is held (H6)', marks('s10-loop'), () => {
    const { report } = read(
      madeUp('a loop', [
        numberQuestion('q1', { hide: { hideWhenExpression: 'q2 > 3' } }),
        numberQuestion('q2', { hide: { hideWhenExpression: 'q1 > 3' } }),
      ]),
    );
    expect(causesOf(report.held)).toEqual(['H6']);
  });

  test('s10-folded: the same with && (false) on one rule is not held', marks('s10-folded'), () => {
    const { report } = read(
      madeUp('a loop folded away', [
        numberQuestion('q1', { hide: { hideWhenExpression: 'q2 > 3 && (false)' } }),
        numberQuestion('q2', { hide: { hideWhenExpression: 'q1 > 3' } }),
      ]),
    );
    expect(report.held).toEqual([]);
    expect(report.notBuilt).toEqual([]);
  });
});
