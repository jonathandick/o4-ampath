// The builder's own small tests of which numbers a changed date or place will have judged again. These
// are NOT the locked checks. Everything here is made up.
import { describe, expect, it } from 'vitest';
import type { FormModel, Question } from '../model/model.js';
import type { HeldEncounter, HeldObservation } from './compare.js';
import type { EditPlan } from './edit.js';
import { judgedAgain } from './judged-again.js';
import { pathOf, FORM_FIELD_NAMESPACE } from './plan.js';

const question = (id: string, more: Partial<Question> = {}): Question => ({
  id,
  label: ` ${id} `,
  kind: 'number',
  save: 'obs',
  valueType: 'number',
  concept: 'pulse',
  answers: [],
  settings: {},
  rules: [],
  questions: [],
  ...more,
});
const FORM: FormModel = {
  name: 'made-up',
  encounterType: 'e',
  pages: [
    {
      label: 'p',
      rules: [],
      sections: [
        {
          label: 's',
          rules: [],
          questions: [
            question('alone'),
            question('group', {
              save: 'obsGroup',
              kind: 'group',
              concept: 'set',
              questions: [question('one'), question('two')],
            }),
          ],
        },
      ],
    },
  ],
};
const FIVE = { lowCritical: 65, lowNormal: 81, hiNormal: 117, hiCritical: 131 };
const TODAY = [
  { concept: 'pulse', lowCritical: 59, lowNormal: 74, hiNormal: 111, hiCritical: 123 },
];
const obs = (
  uuid: string,
  value: number,
  more: Partial<HeldObservation> = {},
): HeldObservation => ({
  uuid,
  namespace: FORM_FIELD_NAMESPACE,
  path: pathOf(uuid),
  concept: 'pulse',
  value,
  group: 'g',
  range: FIVE,
  ...more,
});
const held = (...observations: HeldObservation[]): HeldEncounter =>
  ({ observations }) as unknown as HeldEncounter;
const edit = (more: Partial<EditPlan> = {}): EditPlan => ({
  void: [],
  replace: [],
  add: [],
  keep: [],
  encounter: { location: 'elsewhere' },
  words: [],
  ...more,
});

describe('the numbers judged again', () => {
  it('names a number in a group whose mark will be another', () => {
    expect(judgedAgain(FORM, edit(), held(obs('two', 113), obs('one', 78)), TODAY)).toEqual([
      { label: 'one', value: 78, now: 'low', then: 'normal' },
      { label: 'two', value: 113, now: 'normal', then: 'high' },
    ]);
  });
  it('names none outside a group, with no range of its own, or with none today', () => {
    const none = held(obs('alone', 113, { group: null }), {
      ...obs('one', 113),
      range: undefined,
    } as unknown as HeldObservation);
    expect(judgedAgain(FORM, edit(), none, TODAY)).toEqual([]);
    expect(judgedAgain(FORM, edit(), held(obs('one', 113)), [{ concept: 'pulse' }])).toEqual([]);
  });
  it('judges a changed number by its new value, and names none struck out', () => {
    const changed = edit({
      replace: [{ uuid: 'one', path: pathOf('one'), concept: 'pulse', kind: 'number', value: 114, group: 'g' }], // prettier-ignore
      void: [{ uuid: 'two', path: pathOf('two'), group: 'g' }],
    });
    expect(judgedAgain(FORM, changed, held(obs('one', 100), obs('two', 113)), TODAY)).toEqual([
      { label: 'one', value: 114, now: 'normal', then: 'high' },
    ]);
  });
  it('names none where neither the date nor the place changes', () => {
    expect(judgedAgain(FORM, edit({ encounter: {} }), held(obs('one', 113)), TODAY)).toEqual([]);
  });
});
