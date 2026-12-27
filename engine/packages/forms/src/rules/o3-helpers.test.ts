// The two helpers that joined for the O3 dialect (docs/one-engine/experiment-rulings.md, 1 and 6).
import { describe, expect, it } from 'vitest';
import { evaluateRule, MORE_HELPERS, parseRule, typeRule, type Scope } from '../index.js';

function worked(text: string, values: Scope['values']) {
  const parsed = parseRule(text, MORE_HELPERS);
  if (!parsed.ok) throw new Error(parsed.reason);
  const typed = typeRule(parsed.tree, {
    site: 'R6',
    myValueType: null,
    resultType: text.startsWith('calcEDD') ? 'date' : 'yesNo',
    questionTypes: new Map([
      ['a', 'date'],
      ['b', 'date'],
    ]),
    dictionary: { concepts: {} },
    moreHelpers: MORE_HELPERS,
  });
  const scope: Scope = {
    values,
    patient: { age: 30, sex: 'F' },
    encounterDate: { year: 2026, month: 12, day: 27 },
  };
  return { findings: typed.findings, outcome: evaluateRule(typed.tree, scope) };
}

describe('calcEDD', () => {
  it('is the date 280 days after the date given, and no date gives no date', () => {
    expect(worked('calcEDD(a)', { a: '2026-01-01' }).outcome).toMatchObject({
      value: '2026-10-08',
    });
    expect(worked('calcEDD(a)', { a: null }).outcome).toMatchObject({ value: null });
  });
});

describe('isDateBefore', () => {
  it('is yes for an earlier calendar day only, whatever the time of day', () => {
    const before = (a: string) =>
      worked("isDateBefore(a, '1980-01-01')", { a }).outcome as { value?: unknown };
    expect(before('1979-12-31').value).toBe(true);
    expect(before('1980-01-01').value).toBe(false);
    expect(before('1980-01-01T23:59:00.000+0300').value).toBe(false);
    expect(before('1980-01-02').value).toBe(false);
  });
  it('takes a date or a text written year-month-day, and holds any other text', () => {
    expect(
      worked('isDateBefore(a, b)', { a: '2026-01-01', b: '2026-01-02' }).outcome,
    ).toMatchObject({ value: true });
    for (const text of ['1 January 1980', '1980-02-30', '1980-1-1'])
      expect(worked(`isDateBefore(a, '${text}')`, {}).findings.map((f) => f.cause)).toEqual(['H5']);
  });
  it('is no when either is empty', () => {
    for (const values of [
      { a: null, b: '2026-01-01' },
      { a: '2026-01-01', b: null },
    ])
      expect(worked('isDateBefore(a, b)', values).outcome).toMatchObject({ value: false });
  });
});
