// The builder's own tests of sprint 2's later work; the locked checks are in e2e/forms/. A made-up
// form and dictionary, as this package's tests touch no file. Every patient is made up.
import { describe, expect, it } from 'vitest';
import { readForm, workOut, type Dictionary, type FormInput } from '../index.js';

const dictionary: Dictionary = {
  concepts: {
    'c-pulse': {
      source: 'made-up',
      datatype: 'Numeric',
      allowDecimal: false,
      limits: { lowAbsolute: 10, hiAbsolute: 200 },
    },
    'c-height': {
      source: 'made-up',
      datatype: 'Numeric',
      limits: { lowAbsolute: 10, hiAbsolute: 228 },
    },
    'c-weight': { source: 'made-up', datatype: 'Numeric' },
    'c-z': { source: 'made-up', datatype: 'Numeric' },
    'c-one': { source: 'made-up', datatype: 'Numeric' },
  },
};
const question = (id: string, more: object, options: object): object => ({
  id,
  label: id,
  type: 'obs',
  ...more,
  questionOptions: options,
});
const text = JSON.stringify({
  name: 'made-up',
  pages: [
    {
      label: 'P',
      sections: [
        {
          label: 'S',
          questions: [
            question(
              'pulse',
              {},
              { rendering: 'number', concept: 'c-pulse', min: '0', max: '230' },
            ),
            question(
              'height',
              {},
              { rendering: 'number', concept: 'c-height', min: '0', max: '272' },
            ),
            question('weight', {}, { rendering: 'number', concept: 'c-weight' }),
            question(
              'hfa',
              { readOnly: true },
              {
                rendering: 'number',
                concept: 'c-z',
                calculate: {
                  calculateExpression: 'calcHeightForAgeZscore(heightForAgeRef, height, weight)',
                },
              },
            ),
            question('sameA', {}, { rendering: 'number', concept: 'c-one' }),
            question('sameB', {}, { rendering: 'number', concept: 'c-one' }),
          ],
        },
      ],
    },
  ],
});
const { model } = readForm(text, dictionary);
if (!model) throw new Error('the made-up form has no model');

const boy: FormInput['patient'] = { sex: 'M', birthDate: { year: 2021, month: 10, day: 21 } };
const on = { year: 2026, month: 12, day: 21 };
const work = (answers: FormInput['answers'], patient = boy) =>
  workOut(model, { patient, encounterDate: on, answers });
const at = (state: ReturnType<typeof work>, id: string) => {
  const found = state.questions.find((q) => q.address === id);
  if (!found) throw new Error(id);
  return found;
};

describe('growth z-scores in the state', () => {
  it('holds the band, needing no weight for height-for-age', () => {
    expect(at(work({ height: 108 }), 'hfa').value).toBe(-1);
    expect(work({ height: 108 }).differences.map((d) => d.id)).toContain('O4');
    expect(work({ height: 108, weight: 17 }).differences.map((d) => d.id)).not.toContain('O4');
  });

  it('says there is no birth date', () => {
    const s = work({ height: 108 }, { sex: 'M', birthDate: null });
    expect(at(s, 'hfa').calculation?.because).toContain('no birth date');
  });
});

describe('the dictionary in the state', () => {
  it('refuses a decimal where it says whole, and keeps the tighter limits', () => {
    expect(at(work({ pulse: 96.5 }), 'pulse').refused.map((r) => r.kind)).toEqual(['wholeNumber']);
    expect(at(work({ pulse: 5 }), 'pulse').refused.map((r) => r.kind)).toEqual(['limits']);
    expect(at(work({ pulse: 210 }), 'pulse').refused.map((r) => r.kind)).toEqual(['limits']);
    expect(at(work({ height: 250 }), 'height').refused.map((r) => r.kind)).toEqual(['limits']);
    expect(at(work({ height: 150 }), 'height').refused).toEqual([]);
  });
});

describe('findings', () => {
  it('names two shown questions that save to one concept', () => {
    const s = work({});
    expect(s.findings).toHaveLength(1);
    expect(s.findings[0]?.questions).toEqual(['sameA', 'sameB']);
    expect(s.findings[0]?.concept).toBe('c-one');
  });
});
