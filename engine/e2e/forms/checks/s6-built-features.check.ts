// Q12 of specs/o4-forms-s6-amendment.md (part 0a): one check each for four features that no check
// looked at. Written by session 6D from the earlier amendments' rows; the engine's code was not
// read. Where each comes from:
//   F003, a single tick box (`checkbox`): sprint 1's closed list of kinds, and section 12 of the
//     design note (`checkbox` is a list of concepts). NO ROW of an earlier amendment says more.
//   F006, a decimal (`decimal`): sprint 1's closed list of kinds, and sprint 2's difference 4 as
//     approved (section 11 of the design note): "a decimal is a number".
//   F038, the `number` check: sprint 1's key table, `validators.type`: "read and typed in sprint
//     1; refuses from sprint 2". NO ROW says what it refuses, but its name. The 125 forms have it
//     on number questions only (15, in two forms).
//   F044, a default: sprint 1's key table, `default`: "the answer a question starts with".
import { describe, expect, test } from 'vitest';
import {
  ANSWER_A,
  ANSWER_B,
  NUMERIC,
  allQuestions,
  codedQuestion,
  madeUp,
  marks,
  numberQuestion,
} from '../support/forms.js';
import { api, date } from '../support/state.js';
import {
  DAY,
  ENC,
  NOW,
  WOMAN_A,
  edited,
  engine,
  fill,
  held6,
  openForm,
  planned6,
  sliceJson,
  changed,
  type Answers,
  type Json,
  type Work,
} from '../support/s6.js';

const kinds = (w: Work, id: string): string[] =>
  w.state.questions.filter((x) => x.id === id).flatMap((x) => x.refused.map((r) => r.kind));
const valueIn = (w: Work, id: string): unknown => w.state.questions.find((x) => x.id === id)?.value;
/** The slice, its diagnosis taken out and one question put in: a form that can be planned. */
const withOne = (question: Json): ReturnType<typeof openForm> =>
  openForm(
    'the slice with one question more',
    changed(sliceJson, (f) => {
      const page = (f['pages'] as { sections: { questions: Json[] }[] }[])[0];
      page?.sections[1]?.questions.splice(1, 1, question);
    }),
  );

describe('four features built before sprint 6', () => {
  test(
    's6-F003-checkbox: a tick box holds the list of what is ticked, is refused when required and empty, and is planned',
    marks('s6-F003-checkbox'),
    () => {
      const box = withOne(codedQuestion('q1', 'checkbox', { required: 'true' }));
      expect(allQuestions(box).find((x) => x.id === 'q1')?.valueType).toBe('codedList');
      expect(kinds(fill(box, [ENC]), 'q1')).toEqual(['required']);
      const ticked = fill(box, [{ ...ENC, q1: [ANSWER_A] }]);
      expect(kinds(ticked, 'q1')).toEqual([]);
      expect(planned6(ticked).observations.map((o) => [o.question, o.kind, o.value])).toEqual([
        ['q1', 'coded', ANSWER_A],
      ]);
      const both = planned6(fill(box, [{ ...ENC, q1: [ANSWER_A, ANSWER_B] }]));
      expect(both.observations.map((o) => o.value)).toEqual([ANSWER_A, ANSWER_B]);
    },
  );

  test(
    's6-F006-decimal: a decimal is a number: held, limited, used in a rule and planned as one',
    marks('s6-F006-decimal'),
    () => {
      const model = withOne({
        label: 'Made-up decimal q1',
        type: 'obs',
        id: 'q1',
        questionOptions: {
          rendering: 'decimal',
          concept: 'a8a65fee-1350-11df-a1f1-0026b9348838',
          min: '25.00',
          max: '43.00',
        },
      });
      expect(allQuestions(model).find((x) => x.id === 'q1')?.valueType).toBe('number');
      const filled = fill(model, [{ ...ENC, q1: 36.6 }]);
      expect([valueIn(filled, 'q1'), kinds(filled, 'q1')]).toEqual([36.6, []]);
      expect(planned6(filled).observations.map((o) => [o.kind, o.value])).toEqual([
        ['number', 36.6],
      ]);
      expect(kinds(fill(model, [{ ...ENC, q1: 43.1 }]), 'q1')).toEqual(['limits']);
      expect(kinds(fill(model, [{ ...ENC, q1: 24.9 }]), 'q1')).toEqual(['limits']);
      const ruled = openForm(
        'a rule on a decimal',
        madeUp('a rule on a decimal', [
          { ...numberQuestion('q1'), questionOptions: { rendering: 'decimal', concept: NUMERIC } },
          numberQuestion('q2', { hide: { hideWhenExpression: 'q1 < 9.5' } }),
        ]),
      );
      const shown = (q1: number): boolean | undefined =>
        fill(ruled, [{ q1 }]).state.questions.find((x) => x.id === 'q2')?.shown;
      // As texts, "10.2" is before "9.5".
      expect([shown(10.2), shown(9.4)]).toEqual([true, false]);
    },
  );

  test(
    's6-F038-number: the `number` check refuses what is not a number, and refuses no number',
    marks('s6-F038-number'),
    () => {
      const model = openForm(
        'the number check',
        madeUp('the number check', [numberQuestion('q1', { validators: [{ type: 'number' }] })]),
      );
      const at = (q1: Answers[string]): string[] => kinds(fill(model, [{ q1 }]), 'q1');
      expect([at(null), at(12), at(12.5)]).toEqual([[], [], []]);
      expect(at('twelve')).toHaveLength(1);
    },
  );

  test(
    's6-F044-default: a question with a default starts with it, and what is entered replaces it',
    marks('s6-F044-default'),
    () => {
      const model = withOne(numberQuestion('q1', { default: 72 }));
      const opened = fill(model, [ENC]);
      expect(valueIn(opened, 'q1')).toBe(72);
      expect(valueIn(fill(model, [{ ...ENC, q1: 60 }]), 'q1')).toBe(60);
      // `default: ""`, as nearly all 207 are written, starts the question with no answer.
      expect(valueIn(fill(withOne(numberQuestion('q1', { default: '' })), [ENC]), 'q1')).toBeNull();
    },
  );

  // Written by session 6H-C from section 20a, item 4, of the design note.
  test(
    's6-F044-default-edit: a saved form with no answer for a question with a default opens with none: not in the answers, not in the state, and the edit adds nothing',
    marks('s6-F044-default-edit'),
    () => {
      const model = withOne(numberQuestion('q1', { default: 72 }));
      // What the server holds: a pulse, and nothing for q1, left empty when the form was saved.
      const held = held6(planned6(fill(model, [{ ...ENC, pulse: 80 }])));
      held.observations = held.observations.filter((o) => o.path !== 'o4-forms-q1');
      expect(held.observations.map((o) => o.path)).toEqual(['o4-forms-pulse']);
      const answers = { ...engine.readAnswers(model, held), ...ENC };
      expect(answers['q1'] ?? null).toBeNull();
      // The state is worked out with the encounter as `saved` (section 18, "The core").
      const work = (more: Answers): Work => {
        const all = { ...answers, ...more };
        const input = { patient: WOMAN_A, encounterDate: date(DAY), answers: all, saved: held };
        const state = api.workOut(model, input);
        return { model, state, answers: all };
      };
      const opened = work({});
      expect(valueIn(opened, 'pulse')).toBe(80);
      expect(valueIn(opened, 'q1')).toBeNull();
      expect(engine.planEdit(model, opened.state, opened.answers, held, NOW)).toMatchObject({
        nothingChanged: true,
      });
      const changedPulse = work({ pulse: 90 });
      expect(valueIn(changedPulse, 'q1')).toBeNull();
      const edit = edited({
        result: engine.planEdit(model, changedPulse.state, changedPulse.answers, held, NOW),
      });
      expect(edit.add).toEqual([]);
      expect(edit.void).toEqual([]);
      expect(edit.replace).toHaveLength(1);
      expect(JSON.stringify(edit)).not.toContain('o4-forms-q1');
    },
  );
});
