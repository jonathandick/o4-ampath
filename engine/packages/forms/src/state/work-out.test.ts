// The slice author's own small tests. These are NOT the locked checks of sprint 2.
import { describe, expect, it } from 'vitest';
import { evaluateRule, parseRule, printState, typeRule, workOut, type Scope } from '../index.js';
import type { FormModel, Question, Rule, RuleSite } from '../model/model.js';

const tree = (text: string) => {
  const parsed = parseRule(text);
  if (!parsed.ok) throw new Error(parsed.reason);
  return typeRule(parsed.tree, {
    site: 'R1',
    myValueType: null,
    questionTypes: new Map([
      ['h', 'number'],
      ['w', 'number'],
    ]),
    dictionary: { concepts: {} },
  }).tree;
};
const scope = (values: Scope['values'], age: number | null = 27): Scope => ({
  values,
  patient: { age, sex: 'F' },
  encounterDate: { year: 2026, month: 12, day: 21 },
});
const rule = (site: RuleSite, text: string, question: string): Rule => ({
  site,
  text,
  where: { question },
  acts: true,
  tree: tree(text),
});
const number = (id: string, rules: Rule[] = []): Question => ({
  id,
  label: id,
  kind: 'number',
  save: 'obs',
  valueType: 'number',
  answers: [],
  settings: {},
  rules,
  questions: [],
});
const model: FormModel = {
  name: 'made-up',
  pages: [
    {
      label: 'p',
      rules: [],
      sections: [
        {
          label: 's',
          rules: [],
          questions: [
            number('h'),
            number('w', [rule('R1', 'isEmpty(h)', 'w')]),
            number('bmi', [rule('R6', 'calcBMI(h, w)', 'bmi')]),
          ],
        },
      ],
    },
  ],
};
const input = (answers: Record<string, number | null>) => ({
  patient: { sex: 'F' as const, birthDate: { year: 1999, month: 6, day: 15 } },
  encounterDate: { year: 2026, month: 12, day: 21 },
  answers,
});

describe('evaluateRule', () => {
  it('passes "cannot be said" up through "not" and names a missing question', () => {
    expect(evaluateRule(tree('!(age > 5)'), scope({}, null))).toEqual({
      kind: 'cannotBeSaid',
      because: 'no birth date',
    });
    expect(evaluateRule(tree('!isEmpty(w)'), scope({}))).toEqual({
      kind: 'cannotBeSaid',
      because: 'w is not in this form',
    });
  });
  it('works BMI out through the clinical package and names the first empty input', () => {
    expect(evaluateRule(tree('calcBMI(h, w)'), scope({ h: 160, w: 60 }))).toEqual({
      kind: 'value',
      value: 23.4,
    });
    expect(evaluateRule(tree('calcBMI(h, w)'), scope({ h: 160, w: null }))).toEqual({
      kind: 'value',
      value: null,
      because: 'w is empty',
    });
  });
});

describe('workOut', () => {
  it('empties a hidden answer, says why nothing is calculated, and is the same twice', () => {
    const state = workOut(model, input({ w: 60 }));
    const [, w, bmi] = state.questions;
    expect(w).toMatchObject({ shown: false, hiddenBy: 'isEmpty(h)', value: null });
    expect(bmi).toMatchObject({
      enterable: false,
      value: null,
      calculation: { outcome: 'notCalculated', because: 'h is empty' },
    });
    expect(JSON.stringify(workOut(model, input({ w: 60 })))).toBe(JSON.stringify(state));
    expect(printState(state).endsWith('\n')).toBe(true);
  });
  it('refuses an answer offered to a calculated question and keeps the calculated value', () => {
    const state = workOut(model, input({ h: 160, w: 60, bmi: 99 }));
    expect(state.questions[2]).toMatchObject({ value: 23.4, refused: [{ kind: 'notEnterable' }] });
    expect(state.canSave).toBe(false);
  });
});
