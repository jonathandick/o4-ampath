// The sweep (docs/forms/nested-groups-finding.md, at the top of the repository, section 7, "One sweep
// for the rest"), over the forms in use: question by question, the fullest answer its kind allows is
// given, and what the plan holds at its place is the whole of it, or a stop names the question.
// "Something is there" is not a pass. What is asked, and what is not, is in ../support/sweep.ts; the
// forms not in use are in sweep-not-in-use.check.ts. The core alone; the engine's code was not read.
import { describe, expect, test } from 'vitest';
import { codedQuestion, marks, numberQuestion } from '../support/forms.js';
import { formsInUse, textQuestion, timeQuestion } from '../support/s9.js';
import { FP_GROUP, groupOf, opened, seven } from '../support/s7.js';
import { FULLEST, sweepOver } from '../support/sweep.js';
import { fourJson, rawIn } from '../support/s6.js';
import { walk } from '../support/nested.js';

describe('the sweep, over the forms in use', () => {
  sweepOver('in use', formsInUse());
  test(
    'sweep-fullest: the sweep gives a time of day, digits that begin with 0, every tick, a row’s answer and an answer’s own date, and each is taken',
    marks('sweep-fullest'),
    () => {
      const form = seven([
        timeQuestion('at'),
        textQuestion('digits'),
        codedQuestion('ticks', 'multiCheckbox'),
        groupOf('rows', 'Made-up rows', FP_GROUP, [numberQuestion('inRow')], 'repeating'),
        structuredClone(rawIn(fourJson, 'genexpertResult')),
      ]);
      const w = walk(opened(form).model, [], 2000, FULLEST);
      expect(w.lost).toEqual([]);
      const given = Object.fromEntries(w.given.map((g) => [g.address, g]));
      expect(w.given.every((g) => g.taken)).toBe(true);
      expect(given).toMatchObject({
        at: { value: '09:05' },
        digits: { value: '0071' },
        ticks: { full: true },
        'inRow#0': {},
        genexpertResult: { dated: true },
      });
      expect(given['ticks']?.value).toHaveLength(2);
    },
  );
});
