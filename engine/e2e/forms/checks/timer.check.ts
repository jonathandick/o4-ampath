// A "date" question marked `timer` on a concept that holds a time of day
// (docs/forms/in-use-forms-triage.md, cause B1). Every form and person is made up.
import { describe, expect, test } from 'vitest';
import { allQuestions, marks } from '../support/forms.js';
import { ENC } from '../support/s6.js';
import { differences7, fill7, opened, openedAgain, planned7, type Json } from '../support/s7.js';
import { eightOf, num } from '../support/s8.js';
import { START_TIME, heldWithTimes } from '../support/s9.js';

/** AMPATH's "PREMEDICATION ADMINISTRATION TIME": its concept holds a date and time. */
const HOLDS_BOTH = 'bb3724c9-fbcc-49c5-9702-6cde0be325ca';
const timer = (id: string, concept: string): Json => ({
  label: `Made-up time ${id}`,
  type: 'obs',
  id,
  datePickerFormat: 'timer',
  questionOptions: { rendering: 'date', concept },
});
const modelOf = () => opened(eightOf(timer('at', START_TIME), num('q0'))).model;
const asked = (id: string, concept: string) =>
  allQuestions(opened(eightOf(timer(id, concept), num('q0'))).model).find((q) => q.id === id);

describe('a date question marked timer', () => {
  test(
    'timer-read: on a concept that holds a time of day it is read as a question of the time',
    marks('timer-read'),
    () => {
      expect(asked('at', START_TIME)).toMatchObject({ kind: 'time', valueType: 'text' });
    },
  );
  test(
    'timer-saved: 10:30 is planned as 10:30, a time; held as the server writes a time, it is told as saved and opens as 10:30',
    marks('timer-saved'),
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
  test(
    'timer-moment-kept: on a concept that holds a date and time the question is read as before',
    marks('timer-moment-kept'),
    () => {
      expect(asked('at', HOLDS_BOTH)).toMatchObject({ kind: 'date', valueType: 'date' });
    },
  );
});
