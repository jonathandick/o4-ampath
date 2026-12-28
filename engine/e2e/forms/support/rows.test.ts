// The builder's own small test of the helpers that read a row from an address: for an address with
// no row or one row each gives what it gave before it read more. Not a locked check.
import { describe, expect, test } from 'vitest';
import { oneRowEach, questionAt } from '../../forms-count/support/answer.js';
import { forms, read, type Question } from './forms.js';
import { parted, pathAt } from './nested.js';
import { FP_GROUP, groupOf, seven } from './s7.js';

/** The two helpers as they were. */
const before = {
  questionAt: (address: string): string => address.replace(/#\d+$/, ''),
  parted: (address: string): [string, number?] => {
    const [, key = address, row] = /^(.*?)(?:#(\d+))?$/.exec(address) ?? [];
    return row === undefined ? [key] : [key, Number(row)];
  },
};
const ADDRESSES = ['a', 'a#0', 'a#12', 'date_a#1', 'a@g^2#3', 'a#b', 'a@g'];
const pathOf = (forms as unknown as { pathOf(key: string, row?: number): string }).pathOf;

describe('the helpers that read rows', () => {
  test('no row or one row: as before', () => {
    for (const address of ADDRESSES) {
      const [key, row] = before.parted(address);
      expect(parted(address), address).toEqual([key, row === undefined ? [] : [row]]);
      expect(pathAt(address), address).toBe(pathOf(key, row));
      const q = { id: address } as Question;
      expect(questionAt(new Map([[before.questionAt(address), q]]), address)).toBe(q);
    }
  });
  test('two rows', () => {
    expect(pathAt('deep#1#0')).toBe('o4-forms-deep-1-0');
    const q = { id: 'deep' } as Question;
    expect(questionAt(new Map([['deep', q]]), 'deep#1#0')).toBe(q);
  });
  test('rows told: as before where no group is inside a row; with one, its own key too', () => {
    const rows = (questions: Parameters<typeof seven>[0]) => {
      const { model } = read(seven(questions));
      if (!model) throw new Error('no model');
      return oneRowEach(model, forms as unknown as Parameters<typeof oneRowEach>[1]);
    };
    const made = (id: string, questions: Parameters<typeof seven>[0], rendering: string) =>
      groupOf(id, id, FP_GROUP, questions, rendering);
    expect(rows([made('outer', [], 'repeating')])).toEqual({ outer: [0] });
    expect(rows([made('outer', [made('inner', [], 'repeating')], 'group')])).toEqual({
      inner: [0],
    });
    expect(rows([made('outer', [made('inner', [], 'repeating')], 'repeating')])).toEqual({
      outer: [0],
      inner: [0],
      'inner#0': [0],
    });
  });
});
