// The slice author's own small unit tests. These are NOT the locked checks of sprint 1
// (session 1C writes those, from the amendment and the stated interface).
import { describe, expect, it } from 'vitest';
import { parseRule, printReport, readForm, type Dictionary } from './index.js';

// Triage v1.2 itself is read by the command `npm run forms:report` and by the locked checks;
// this package's own tests touch no file, as the core touches none.
const dictionary: Dictionary = {
  concepts: {
    'c-weight': { source: 'made-up', datatype: 'Numeric' },
    '00000001-0000-4000-8000-000000000001': { source: 'made-up', datatype: 'Numeric' },
    '00000002-0000-4000-8000-000000000002': {
      source: 'stand-in',
      datatype: 'Coded',
      answers: ['00000003-0000-4000-8000-000000000003', '00000004-0000-4000-8000-000000000004'],
    },
    '00000003-0000-4000-8000-000000000003': { source: 'made-up', datatype: 'N/A' },
    '00000004-0000-4000-8000-000000000004': { source: 'made-up', datatype: 'N/A' },
  },
};
const question = (id: string, more: object, options: object): object => ({
  id,
  label: id,
  type: 'obs',
  ...more,
  questionOptions: options,
});
const form = (...questions: object[]): string =>
  JSON.stringify({
    name: 'made-up',
    pages: [{ label: 'P', sections: [{ label: 'S', questions }] }],
  });

describe('the slice, on a made-up form', () => {
  const text = form(
    question(
      'weight',
      { hide: { hideWhenExpression: 'age < 5 || isEmpty(state)' } },
      { rendering: 'number', concept: '00000001-0000-4000-8000-000000000001' },
    ),
    question(
      'state',
      {},
      {
        rendering: 'select',
        concept: '00000002-0000-4000-8000-000000000002',
        answers: [
          { concept: '00000003-0000-4000-8000-000000000003', label: 'One' },
          { concept: '00000004-0000-4000-8000-000000000004', label: 'Two' },
        ],
        calculate: {
          calculateExpression:
            "isEmpty(weight) ? '' : Number(weight) < 10 ? '00000003-0000-4000-8000-000000000003' : 'a-9'",
        },
      },
    ),
  );
  const { model, report } = readForm(text, dictionary);

  it('reads it, types both rules with their sites, and waves none through', () => {
    expect(model?.pages[0]?.sections[0]?.questions.map((q) => q.rules[0]?.site)).toEqual([
      'R1',
      'R6',
    ]);
    expect(report.held).toEqual([]);
    expect(report.notBuilt).toEqual([]);
    expect(report.counts).toMatchObject({
      rules: 2,
      rulesTyped: 2,
      rulesWavedThrough: 0,
      standInConcepts: 1,
    });
    expect(report.reported.map((finding) => finding.cause)).toEqual(['P8', 'P11']);
    expect(report.state).toBe('would open whole, with things reported');
  });

  it('gives the same report text every time', () => {
    expect(printReport(readForm(text, dictionary).report)).toBe(printReport(report));
  });

  it('holds an unknown key, a number as a hide rule, and a date against a number', () => {
    const bad = form(
      question(
        'weight',
        { hideExpressionWhen: 'x', hide: { hideWhenExpression: 'weight + 1' } },
        { rendering: 'number', concept: 'c-weight' },
      ),
    );
    expect(readForm(bad, dictionary).report.held.map((finding) => finding.cause)).toEqual([
      'H1',
      'H5',
      // The question is hidden by its own answer: H7, built in sprint 1's second session.
      'H7',
    ]);
  });
});

describe('parse', () => {
  it('holds what does not parse and what is outside the vocabulary', () => {
    expect(parseRule('age > )')).toMatchObject({ ok: false, cause: 'H3' });
    expect(parseRule('window')).toMatchObject({ ok: false, cause: 'H4' });
    expect(parseRule('now()')).toMatchObject({ ok: false, cause: 'H4' });
  });
});
