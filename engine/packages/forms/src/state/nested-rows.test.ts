// The builder's own small tests of a repeating group inside a repeating group (slice B, the state
// and the plan). These are NOT the locked checks. Everything here is made up.
import { describe, expect, it } from 'vitest';
import { parseRule, pathOf, planEdit, planSave, readAnswers, typeRule, workOut } from '../index.js';
import type { HeldEncounter, HeldObservation } from '../save/compare.js';
import type { PlannedObservation } from '../save/plan.js';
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

// ---- Read back and edited.

const FORM = modelOf([
  question('when', { save: 'encounterDatetime', valueType: 'date', kind: 'date' }),
  question('where', { save: 'encounterLocation', valueType: 'text', kind: 'text' }),
  question('who', { save: 'encounterProvider', valueType: 'text', kind: 'text' }),
  group('outer', 'repeating', [
    question('direct'),
    group('inner', 'repeating', [question('beside'), question('deep')]),
  ]),
]);
FORM.encounterType = 'e';
const NOW = { day: '2026-12-22', instant: '2026-12-22T05:00:00.000Z' };
const FILLED = { when: NOW.day, where: 'a place', who: 'a provider' };
const stateOf = (answers: Record<string, Value>) => work(FORM, answers) as ReturnType<typeof work>;

/** What a server would hold for the answers, each observation named by its path. */
function heldFor(answers: Record<string, Value>): HeldEncounter {
  const planned = planSave(
    FORM,
    stateOf(answers),
    answers,
    { patient: 'p', form: 'f', providerRole: 'r', encounterType: 'e' },
    NOW,
  );
  if (!planned.planned) throw new Error(JSON.stringify(planned.stops));
  const observations: HeldObservation[] = [];
  const add = (list: PlannedObservation[], above: string | null): void => {
    for (const each of list) {
      observations.push({
        uuid: each.path,
        namespace: 'o4-forms',
        path: each.path,
        concept: each.concept,
        value: each.value,
        group: above,
      });
      add(each.members ?? [], each.path);
    }
  };
  add(planned.plan.observations, null);
  return {
    instant: NOW.instant,
    location: 'a place',
    providers: [{ uuid: 'row', provider: 'a provider', role: 'r' }],
    observations,
  } as unknown as HeldEncounter;
}
/** Outer rows 0 and 2; inner rows 1 and 3 of the first, the same value in the second's. */
const SAVED = {
  ...FILLED,
  'direct#0': 20,
  'direct#2': 22,
  'deep#0#1': 7,
  'beside#0#3': 8,
  'deep#2#0': 7,
};
function edited(change: Record<string, Value>, held = heldFor(SAVED)) {
  const answers: Record<string, Value> = { ...FILLED, ...readAnswers(FORM, held) };
  Object.assign(answers, change);
  for (const [address, value] of Object.entries(change))
    if (value === null) delete answers[address];
  const result = planEdit(FORM, stateOf(answers), answers, held, NOW);
  if (!('planned' in result) || !result.planned) throw new Error(JSON.stringify(result));
  return {
    void: result.edit.void.map((each) => each.uuid).sort(),
    replace: result.edit.replace.map((each) => [each.uuid, each.group, each.above]),
    add: result.edit.add,
  };
}

describe('rows in rows, read back and edited', () => {
  it('reads every answer back at its own address, rows that do not run on among them', () => {
    const { when, where, who, ...entered } = SAVED;
    expect([when, where, who]).toHaveLength(3);
    expect(readAnswers(FORM, heldFor(SAVED))).toEqual(entered);
  });

  it('changes, clears and removes by path, and nothing else', () => {
    expect(edited({ 'deep#2#0': 9 })).toEqual({
      void: [],
      replace: [['o4-forms-deep-2-0', 'o4-forms-inner-2-0', ['o4-forms-outer-2']]],
      add: [],
    });
    expect(edited({ 'deep#2#0': null }).void).toEqual(['o4-forms-deep-2-0', 'o4-forms-inner-2-0']);
    expect(edited({ 'direct#0': null, 'deep#0#1': null, 'beside#0#3': null }).void).toEqual([
      'o4-forms-beside-0-3',
      'o4-forms-deep-0-1',
      'o4-forms-direct-0',
      'o4-forms-inner-0-1',
      'o4-forms-inner-0-3',
      'o4-forms-outer-0',
    ]);
  });

  it('adds inside the held groups', () => {
    expect(edited({ 'beside#0#1': 1 }).add).toMatchObject([
      {
        path: 'o4-forms-beside-0-1',
        inGroup: 'o4-forms-inner-0-1',
        above: ['o4-forms-outer-0'],
      },
    ]);
    expect(edited({ 'deep#0#4': 1 }).add).toMatchObject([
      { path: 'o4-forms-inner-0-4', inGroup: 'o4-forms-outer-0', members: [{ value: 1 }] },
    ]);
    expect(edited({ 'deep#3#0': 1 }).add).toMatchObject([
      { path: 'o4-forms-outer-3', members: [{ path: 'o4-forms-inner-3-0' }] },
    ]);
  });

  it('moves an observation held in the wrong group for its path', () => {
    const held = heldFor(SAVED);
    const wrong = held.observations.find((each) => each.uuid === 'o4-forms-deep-2-0');
    if (wrong) wrong.group = 'o4-forms-inner-0-1';
    const out = edited({}, held);
    expect(out.void).toEqual(['o4-forms-deep-2-0']);
    expect(out.add).toMatchObject([{ path: 'o4-forms-deep-2-0', inGroup: 'o4-forms-inner-2-0' }]);
  });
});

describe('a whole inner row held in the wrong place', () => {
  it.each(['o4-forms-outer-0', null])('is struck out with its answers, none kept (%s)', (to) => {
    const held = heldFor(SAVED);
    const wrong = held.observations.find((each) => each.uuid === 'o4-forms-inner-2-0');
    if (!wrong) throw new Error('no inner row');
    wrong.group = to;
    const out = edited({}, held);
    expect(out.void).toEqual(['o4-forms-deep-2-0', 'o4-forms-inner-2-0']);
    expect(out.add).toMatchObject([
      {
        path: 'o4-forms-inner-2-0',
        inGroup: 'o4-forms-outer-2',
        members: [{ path: 'o4-forms-deep-2-0', value: 7 }],
      },
    ]);
  });
});
