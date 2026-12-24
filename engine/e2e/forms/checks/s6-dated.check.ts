// An answer's own date at the core (specs/o4-forms-s6-amendment.md, S6-Ta to S6-Td, read with "an
// answer chosen" for "a file chosen" as part 0a has it; the design note,
// section 20, item 5, as section 20a, item 1, corrects it). Written by session 6D from those two alone; the engine's code was not read.
// Pending until item 5 is built. The question is FOUR's made-up "GeneXpert result", on `s6-slice`.
//
// The date is at `date_<id>`, a row of its own in the state with its own refusals (section 20a, item
// 1, corrected here by session 6E). Assumed, since the note names the address and not the function:
// it is handed to `workOut`, `dropHidden`, `planSave` and `planEdit` among the answers.
import { describe, expect, test } from 'vitest';
import { marks, type FormModel } from '../support/forms.js';
import type { PlannedObservation } from '../support/save.js';
import {
  DAY,
  DETECTED,
  ENC,
  MALARIA,
  NOT_DETECTED,
  differencesOf,
  editOf,
  edited,
  engine,
  fill,
  held6,
  openForm,
  planned6,
  sliceWith,
  type Answers,
  type Held6,
  type Plan6,
  type Work,
} from '../support/s6.js';

const model = (): FormModel => openForm('the slice with a dated answer', sliceWith([ID]));
const ID = 'genexpertResult';
const AT = `date_${ID}`;
const BASE: Answers = { ...ENC, pulse: 80, primaryDiagnosis: MALARIA };
const DATED: Answers = { ...BASE, [ID]: DETECTED, [AT]: '2026-12-20' };
const filled = (...sets: Answers[]): Work => fill(model(), sets);
const refusedAt = (w: Work): { kind: string; message: string }[] =>
  w.state.questions.filter((x) => x.id === AT).flatMap((x) => x.refused);
const resultIn = (plan: Plan6): (PlannedObservation & { date?: string }) | undefined =>
  plan.observations.find((o) => o.question === ID);

describe('an answer’s own date', () => {
  test(
    's6-Ta: an answer with no date is refused with the form’s own message; no answer, no refusal',
    marks('s6-Ta'),
    () => {
      expect(refusedAt(filled(BASE))).toEqual([]);
      expect(refusedAt(filled({ ...BASE, [ID]: DETECTED }))).toEqual([
        expect.objectContaining({ kind: 'check', message: 'Date of result is required.' }),
      ]);
      expect(refusedAt(filled(DATED))).toEqual([]);
    },
  );

  test(
    's6-Tb: after the visit’s day, or before birth: refused; the visit’s day and the birthday are not',
    marks('s6-Tb'),
    () => {
      const kinds = (day: string): string[] =>
        refusedAt(filled({ ...DATED, [AT]: day })).map((r) => r.kind);
      expect(kinds('2026-12-23')).toEqual(['check']);
      expect(kinds('1992-03-31')).toEqual(['check']);
      expect(kinds(DAY)).toEqual([]);
      expect(kinds('1992-04-01')).toEqual([]);
    },
  );

  test(
    's6-Tc-plan: the answer is planned with its date; no other answer has one',
    marks('s6-Tc-plan'),
    () => {
      const plan = planned6(filled(DATED));
      expect(resultIn(plan)).toMatchObject({ value: DETECTED, date: '2026-12-20' });
      expect(plan.observations.filter((o) => 'date' in o).map((o) => o.question)).toEqual([ID]);
      expect(plan.observations).toHaveLength(2);
    },
  );

  test(
    's6-Tc-read: opened to edit, the date is back at its address; nothing changed is nothing',
    marks('s6-Tc-read'),
    () => {
      const held = held6(planned6(filled(DATED)));
      expect(engine.readAnswers(model(), held)).toMatchObject({
        [ID]: DETECTED,
        [AT]: '2026-12-20',
      });
      expect(editOf(model(), held, []).result).toEqual({ nothingChanged: true });
    },
  );

  test(
    's6-Tc-edit: the date alone changed is an edit, and carries the new date',
    marks('s6-Tc-edit'),
    () => {
      const held = held6(planned6(filled(DATED)));
      const text = JSON.stringify(edited(editOf(model(), held, [{ [AT]: '2026-12-19' }])));
      expect(text).toContain('2026-12-19');
      const both = edited(editOf(model(), held, [{ [ID]: NOT_DETECTED, [AT]: '2026-12-19' }]));
      expect(JSON.stringify(both)).toContain(NOT_DETECTED);
      expect(JSON.stringify(both)).toContain('2026-12-19');
    },
  );

  test(
    's6-Tc-compare: a planned date that is not held so is another value',
    marks('s6-Tc-compare'),
    () => {
      const plan = planned6(filled(DATED));
      expect(differencesOf(plan, held6(plan))).toEqual([]);
      const redated = (date: string | undefined): Held6 => {
        const held = held6(plan);
        for (const o of held.observations as { path: string | null; date?: string }[])
          if (o.path === `o4-forms-${ID}`) {
            if (date === undefined) delete o.date;
            else o.date = date;
          }
        return held;
      };
      expect(differencesOf(plan, redated('2026-12-19')).map((d) => d.kind)).toEqual(['otherValue']);
      expect(differencesOf(plan, redated(undefined)).map((d) => d.kind)).toEqual(['otherValue']);
    },
  );

  test(
    's6-Td: the answer cleared: its date goes with it, and does not come back',
    marks('s6-Td'),
    () => {
      const cleared = filled(DATED, { [ID]: null });
      expect(Object.keys(cleared.answers)).not.toContain(AT);
      expect(resultIn(planned6(cleared))).toBeUndefined();
      expect(
        refusedAt(filled(DATED, { [ID]: null }, { [ID]: NOT_DETECTED })).map((r) => r.kind),
      ).toEqual(['check']);
    },
  );
});
