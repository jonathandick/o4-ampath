// The builder's own small tests of the store's rows for a group inside a row. These are NOT the
// locked checks. Everything here is made up.
import { describe, expect, it } from 'vitest';
import type { FormModel, Question } from '@o4/forms';
import { createFormStore } from './store.js';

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
const rows = (id: string, questions: Question[]): Question =>
  question(id, { kind: 'repeating', save: 'obsGroup', valueType: 'record', questions });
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
          questions: [rows('outer', [question('direct'), rows('inner', [question('deep')])])],
        },
      ],
    },
  ],
};
const open = (answers: Record<string, number>) =>
  createFormStore({
    model,
    patient: { sex: 'F', birthDate: null },
    today: '2026-12-22',
    answers,
  });

describe('rows of a group inside a row', () => {
  it('draws the rows a saved encounter names, at both levels, and adds after the highest', () => {
    const store = open({ 'direct#0': 1, 'deep#0#1': 2, 'deep#0#3': 3, 'deep#2#0': 4 });
    expect(store.rows('outer')).toEqual([0, 2]);
    expect(store.rows('inner', [0])).toEqual([1, 3]);
    expect(store.rows('inner', [2])).toEqual([0]);
    expect(store.addRow('inner', [0])).toBe(4);
    expect(store.addRow('inner', [2])).toBe(1);
    expect(store.addRow('outer')).toBe(3);
    expect(store.rows('inner', [3])).toEqual([]);
    expect(store.question('deep#0#4')?.shown).toBe(true);
  });

  it('removes an inner row alone, and an outer row with its inner rows and answers', () => {
    const store = open({ 'deep#0#0': 2, 'deep#0#1': 3, 'deep#1#0': 4, 'direct#1': 5 });
    store.removeRow('inner', 0, [0]);
    expect(store.answers()).toEqual({ 'deep#0#1': 3, 'deep#1#0': 4, 'direct#1': 5 });
    expect(store.rows('inner', [1])).toEqual([0]);
    store.removeRow('outer', 1);
    expect(store.answers()).toEqual({ 'deep#0#1': 3 });
    expect(store.rows('inner', [1])).toEqual([]);
    expect(store.state().questions.map((each) => each.address)).not.toContain('deep#1#0');
  });
});
