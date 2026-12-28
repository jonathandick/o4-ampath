// The builder's own small tests of the two stops on an edit the server would refuse and might keep
// part of. These are NOT the locked checks. Everything here is made up.
import { describe, expect, it } from 'vitest';
import {
  planEdit,
  PROVIDER_WITH_STRUCK_DIAGNOSIS,
  readAnswers,
  TEST_ADDED_WITH_REMOVAL_OR_DATE,
  workOut,
} from '../index.js';
import type { HeldEncounter } from './compare.js';
import type { FormModel, Question } from '../model/model.js';
import type { Value } from '../rules/evaluate.js';

const question = (id: string, more: Partial<Question> = {}): Question => ({
  id,
  label: id,
  kind: 'text',
  save: 'obs',
  valueType: 'text',
  concept: `concept-${id}`,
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
            question('when', { save: 'encounterDatetime', valueType: 'date', kind: 'date' }),
            question('where', { save: 'encounterLocation' }),
            question('who', { save: 'encounterProvider' }),
            question('note'),
            question('problems', {
              save: 'diagnosis',
              valueType: 'codedList',
              settings: { rank: 1 },
            }),
            question('tests', {
              save: 'testOrder',
              valueType: 'codedList',
              settings: { careSetting: 'care' },
              answers: [
                { concept: 'test-a', label: 'Test A', rules: [] },
                { concept: 'test-b', label: 'Test B', rules: [] },
              ] as unknown as Question['answers'],
            }),
          ],
        },
      ],
    },
  ],
};
const NOW = { day: '2026-12-22', instant: '2026-12-22T05:00:00.000Z' };

const HELD = {
  instant: NOW.instant,
  location: 'a place',
  providers: [{ uuid: 'row', provider: 'a provider', role: 'r' }],
  observations: [
    {
      uuid: 'obs-note',
      namespace: 'o4-forms',
      path: 'o4-forms-note',
      concept: 'concept-note',
      value: 'first words',
      group: null,
    },
  ],
  diagnoses: [
    {
      uuid: 'dx-1',
      namespace: 'o4-forms',
      path: 'o4-forms-problems',
      concept: 'problem-a',
      rank: 1,
      certainty: 'CONFIRMED',
    },
  ],
  orders: [{ uuid: 'order-a', concept: 'test-a', orderer: 'a provider', display: 'Test A' }],
} as unknown as HeldEncounter;

function planned(change: Record<string, Value>) {
  const answers: Record<string, Value> = {
    when: NOW.day,
    where: 'a place',
    who: 'a provider',
    ...readAnswers(FORM, HELD),
    ...change,
  };
  for (const [address, value] of Object.entries(change))
    if (value === null) delete answers[address];
  const state = workOut(FORM, {
    patient: { sex: 'F', birthDate: null },
    encounterDate: { year: 2026, month: 12, day: 22 },
    answers,
  });
  return planEdit(FORM, state, answers, HELD, NOW);
}

const STOPPED = {
  planned: false,
  stops: [{ kind: 'encounterField', message: PROVIDER_WITH_STRUCK_DIAGNOSIS }],
};

describe('a change of provider with a diagnosis struck out', () => {
  // A plan that was not made holds no edit, so there is nothing that could be sent.
  it('is stopped, alone', () => {
    expect(planned({ who: 'another', problems: null })).toEqual(STOPPED);
  });

  it('is stopped with another diagnosis in its place', () => {
    expect(planned({ who: 'another', problems: ['problem-b'] })).toEqual(STOPPED);
  });

  // The date changed and a test swapped also meet the other stop; both are said.
  it('is stopped with the date, the answers and the orders changed too', () => {
    expect(
      planned({
        who: 'another',
        problems: ['problem-b'],
        when: '2026-12-20',
        note: 'other words',
        tests: ['test-b'],
      }),
    ).toEqual({
      planned: false,
      stops: [
        ...STOPPED.stops,
        { kind: 'encounterField', message: TEST_ADDED_WITH_REMOVAL_OR_DATE },
      ],
    });
  });

  it('is not stopped for the provider alone, or with a diagnosis only added', () => {
    expect(planned({ who: 'another' })).toMatchObject({
      planned: true,
      edit: { encounter: { provider: { provider: 'another' } } },
    });
    expect(planned({ who: 'another', problems: ['problem-a', 'problem-b'] })).toMatchObject({
      planned: true,
    });
  });

  it('is not stopped for a diagnosis struck out alone, or with everything but the provider', () => {
    expect(planned({ problems: null })).toMatchObject({
      planned: true,
      edit: { diagnoses: { void: [{ uuid: 'dx-1' }] } },
    });
    expect(planned({ problems: ['problem-b'], tests: [] })).toMatchObject({
      planned: true,
      edit: { orders: { void: [{ uuid: 'order-a' }] } },
    });
  });
});

describe('a test added with a test struck out or the date changed', () => {
  const stopped = {
    planned: false,
    stops: [{ kind: 'encounterField', message: TEST_ADDED_WITH_REMOVAL_OR_DATE }],
  };

  it('is stopped for a test added and one struck out', () => {
    expect(planned({ tests: ['test-b'] })).toEqual(stopped);
  });

  it('is stopped for a test added with the date changed', () => {
    expect(planned({ tests: ['test-a', 'test-b'], when: '2026-12-20' })).toEqual(stopped);
  });

  it('is stopped for all three', () => {
    expect(planned({ tests: ['test-b'], when: '2026-12-20' })).toEqual(stopped);
  });

  it('is not stopped for any one of them alone, or a test struck out with the date', () => {
    expect(planned({ tests: ['test-a', 'test-b'] })).toMatchObject({ planned: true });
    expect(planned({ tests: [] })).toMatchObject({ planned: true });
    expect(planned({ when: '2026-12-20' })).toMatchObject({ planned: true });
    expect(planned({ tests: [], when: '2026-12-20' })).toMatchObject({ planned: true });
  });
});
