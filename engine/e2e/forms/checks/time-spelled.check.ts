// A question whose kind is spelled `Time` on a concept that holds a time of day
// (docs/forms/forms-not-opening-triage.md, cause B1). Every form and person is made up.
import { describe, expect, test } from 'vitest';
import { allQuestions, marks } from '../support/forms.js';
import { ENC } from '../support/s6.js';
import { differences7, fill7, opened, openedAgain, planned7, type Json } from '../support/s7.js';
import { eightOf, num } from '../support/s8.js';
import { START_TIME, heldWithTimes, timeQuestion } from '../support/s9.js';

const capital = (id: string): Json =>
  timeQuestion(id, START_TIME, {
    questionOptions: { rendering: 'Time', concept: START_TIME },
  });
const modelOf = () => opened(eightOf(capital('at'), num('q0'))).model;

describe('a question whose kind is spelled Time', () => {
  test(
    'time-spelled-read: on a concept that holds a time of day it is read as a question of the time',
    marks('time-spelled-read'),
    () => {
      expect(allQuestions(modelOf()).find((q) => q.id === 'at')).toMatchObject({
        kind: 'time',
        valueType: 'text',
      });
    },
  );
  test(
    'time-spelled-saved: 10:30 is planned as 10:30, a time; held as the server writes a time, it is told as saved and opens as 10:30',
    marks('time-spelled-saved'),
    () => {
      const model = modelOf();
      const plan = planned7(fill7(model, [{ ...ENC, at: '10:30', q0: 70 }]));
      expect(
        plan.observations.filter((o) => o.question === 'at').map((o) => [o.kind, o.value]),
      ).toEqual([['time', '10:30']]);
      const held = heldWithTimes(plan);
      expect(differences7(plan, held)).toEqual([]);
      expect(openedAgain(model, held)).toMatchObject({ at: '10:30' });
    },
  );
});
