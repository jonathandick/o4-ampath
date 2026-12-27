// The builder's own small tests of a repeating group inside a repeating group (slice B, the state
// and the plan). These are NOT the locked checks. Everything here is made up.
import { describe, expect, it } from 'vitest';
import { parseRule, pathOf, planSave, typeRule, workOut } from '../index.js';
import type { FormModel, Question, Rule, RuleSite } from '../model/model.js';
import type { Value } from '../rules/evaluate.js';

const rule = (site: RuleSite, text: string, question: string): Rule => {
  const parsed = parseRule(text);
  if (!parsed.ok) throw new Error(parsed.reason);
  const { tree } = typeRule(parsed.tree, {
    site,
    myValueType: 'number',
    questionTypes: new Map([
      ['direct', 'number'],
      ['beside', 'number'],
    ]),
    dictionary: { concepts: {} },
  });
  return { site, text, where: { question }, acts: true, tree };
};
const question = (id: string, more: Partial<Question> = {}): Question => ({
  id,
  label: id,
  kind: 'number',
  save: 'obs',
  valueType: 'number',
  concept: `concept-${id}`,
  answers: [],
  settings: {},
  rules: [],
  questions: [],
  ...more,
});
const group = (id: string, kind: 'group' | 'repeating', questions: Question[]): Question =>
  question(id, { kind, save: 'obsGroup', valueType: 'record', questions });
const modelOf = (questions: Question[]): FormModel => ({
  name: 'made-up',
  pages: [{ label: 'p', rules: [], sections: [{ label: 's', rules: [], questions }] }],
});

const ROWS = modelOf([
  group('outer', 'repeating', [
    question('direct'),
    group('inner', 'repeating', [
      question('beside'),
      question('deep', {
        settings: { required: true },
        rules: [rule('R1', 'isEmpty(direct) || direct < 30', 'deep')],
      }),
      question('sum', { rules: [rule('R6', 'direct + beside', 'sum')] }),
    ]),
  ]),
]);

const work = (model: FormModel, answers: Record<string, Value>, rows?: Record<string, number[]>) =>
  workOut(model, {
    patient: { sex: 'F', birthDate: null },
    encounterDate: { year: 2026, month: 12, day: 22 },
    answers,
    ...(rows ? { rows } : {}),
  });
const of = (state: ReturnType<typeof work>, id: string) =>
  state.questions.filter((each) => each.id === id);

describe('a repeating group inside a repeating group', () => {
  it('gives each inner row its own address, and reads a name from the rows shared', () => {
    const state = work(ROWS, { 'direct#0': 40, 'direct#1': 50, 'beside#0#0': 1, 'beside#1#2': 2 });
    expect(of(state, 'sum').map((each) => [each.address, each.value])).toEqual([
      ['sum#0#0', 41],
      ['sum#1#0', null],
      ['sum#1#1', null],
      ['sum#1#2', 52],
    ]);
    expect(of(state, 'sum').at(-1)).toMatchObject({ row: 2, outerRows: [1] });
    expect(of(state, 'direct').map((each) => [each.address, each.row, each.outerRows])).toEqual([
      ['direct#0', 0, undefined],
      ['direct#1', 1, undefined],
    ]);
  });

  it('takes the rows as told for each outer row, and shows an inner question by that row', () => {
    const state = work(
      ROWS,
      { 'direct#0': 20, 'direct#1': 40 },
      { outer: [0, 1], inner: [7], 'inner#0': [0], 'inner#1': [3] },
    );
    expect(of(state, 'deep').map((each) => [each.address, each.shown])).toEqual([
      ['deep#0#0', false],
      ['deep#1#3', true],
    ]);
    expect(of(state, 'deep')[1]?.refused.map((each) => each.kind)).toEqual(['required']);
  });

  it('plans the inner group as a member of its outer row, at a path with both rows', () => {
    const model = modelOf([
      question('when', { save: 'encounterDatetime', valueType: 'date', kind: 'date' }),
      question('where', { save: 'encounterLocation', valueType: 'text', kind: 'text' }),
      question('who', { save: 'encounterProvider', valueType: 'text', kind: 'text' }),
      ...ROWS.pages[0]!.sections[0]!.questions,
    ]);
    const answers = {
      when: '2026-12-22',
      where: 'a place',
      who: 'a provider',
      'direct#0': 20,
      'direct#1': 40,
      'deep#1#3': 9,
    };
    const planned = planSave(
      model,
      work(model, answers, { outer: [0, 1], 'inner#0': [], 'inner#1': [3] }),
      answers,
      { patient: 'p', form: 'f', providerRole: 'r', encounterType: 'e' },
      { day: '2026-12-22', instant: '2026-12-22T05:00:00.000Z' },
    );
    if (!planned.planned) throw new Error(JSON.stringify(planned.stops));
    const [first, second] = planned.plan.observations;
    expect(first?.members?.map((each) => each.path)).toEqual(['o4-forms-direct-0']);
    expect(second).toMatchObject({ path: 'o4-forms-outer-1', row: 1 });
    expect(second?.members?.[1]).toMatchObject({
      path: 'o4-forms-inner-1-3',
      row: 3,
      outerRows: [1],
      members: [{ path: 'o4-forms-deep-1-3', row: 3, outerRows: [1] }],
    });
    expect(pathOf('deep', [1, 3])).toBe('o4-forms-deep-1-3');
    expect(pathOf('direct', 1)).toBe('o4-forms-direct-1');
    expect(pathOf('deep')).toBe('o4-forms-deep');
  });
});
