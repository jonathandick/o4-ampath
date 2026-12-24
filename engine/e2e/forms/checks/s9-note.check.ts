// A note of the same visit, at the core (specs/o4-forms-s9-amendment.md, S9-Ga to Gf, as mended in
// its part 0a; the design note, section 22e, item 4, "Fixed by the slice").
// Written from those and from AMPATH's inpatient discharge form v1.0; the slice's code was not read.
// The notes are made up.
import { describe, expect, test } from 'vitest';
import { allQuestions, forms, marks, read, type FormReport } from '../support/forms.js';
import { ENC } from '../support/s6.js';
import {
  FP_GROUP,
  at7,
  edit7,
  fill7,
  from21,
  groupOf,
  held6,
  opened,
  plan7,
  planned7,
  question,
  without,
  type Answers,
  type Json,
} from '../support/s7.js';
import { eight, eightOf, hiddenWhen, num, openedFile, refusedWhen } from '../support/s8.js';
import {
  ADDENDUM,
  DISCHARGE,
  HISTORICAL,
  RESULTS,
  RESULTS_ID,
  oneOf,
  type NoteGiven,
  type State9,
} from '../support/s9.js';

/** "Investigation results received:", required, word for word, and its one rule. */
const RECEIVED = oneOf(DISCHARGE, RESULTS_ID);
const RULE = RECEIVED['historicalExpression'] as string;
const LOOKUP = { encounterType: ADDENDUM, concept: RESULTS };
const NOTE: NoteGiven = {
  text: 'Haemoglobin 9.1.\nChest X-ray clear, SpO2 < 95.',
  instant: '2026-12-22T09:10:00.000+0000',
  from: 'Clinical addendum',
};
const asking = (rule: string): Json => ({ ...RECEIVED, historicalExpression: rule });
const lookupOf = (form: Json): unknown =>
  question(opened(form).model, RESULTS_ID).settings['noteLookup'];
const filled = (answers: Answers, notes?: Record<string, unknown>) =>
  fill7(opened(eightOf(RECEIVED, num('q0'))).model, [{ ...ENC, q0: 70, ...answers }], {
    ...(notes ? { facts: { notes } } : {}),
  });
const received = (w: ReturnType<typeof filled>): State9 => at7(w, RESULTS_ID);

describe('the rule that asks for a note of the same visit', () => {
  test(
    's9-Ga-opens: inpatient discharge v1.0 opens; "Investigation results received" has the lookup, by the kind of note and the concept the form names, and no rule for it; the report tells it once, with the rule’s own text',
    marks('s9-Ga-opens'),
    () => {
      const { model, report } = openedFile(DISCHARGE);
      const asked = question(model, RESULTS_ID);
      expect(asked.settings['noteLookup']).toEqual(LOOKUP);
      expect(asked.rules).toEqual([]);
      const others = allQuestions(model).filter((x) => x.settings['noteLookup'] !== undefined);
      expect(others.map((x) => x.id)).toEqual([RESULTS_ID]);
      const told = report.reported.filter((f) => f.ruleText === RULE);
      expect(told.map((f) => [f.cause, f.where.question, f.where.key])).toEqual([
        ['P7', RESULTS_ID, HISTORICAL],
      ]);
      expect(told[0]?.what).toMatch(/^The rule asks the server for a note of this same visit/);
      expect(forms.printReport(report)).toContain(told[0]?.what);
    },
  );
  test(
    's9-Ga-shape: the names of the three parameters, the spacing and the quotes are free; the two ids are read as written; in a group that does not repeat it is read too',
    marks('s9-Ga-shape'),
    () => {
      const renamed = RULE.replaceAll('addendum', 'a')
        .replace('encounter => encounter.uuid', 'e => e.uuid')
        .replace('obs => !obs.voided && obs.concept', 'o => !o.voided && o.concept');
      expect(renamed).not.toMatch(/addendum|encounter =>|obs =>/);
      for (const rule of [
        RULE,
        renamed,
        RULE.replaceAll(' ', ''),
        RULE.replaceAll(' ', '\n   '),
        RULE.replaceAll("'", '"'),
      ])
        expect(lookupOf(eightOf(asking(rule))), rule).toEqual(LOOKUP);
      const other = RULE.replace(ADDENDUM, 'kind-2').replace(RESULTS, FP_GROUP);
      expect(lookupOf(eightOf(asking(other)))).toEqual({
        encounterType: 'kind-2',
        concept: FP_GROUP,
      });
      expect(lookupOf(eightOf(groupOf('g', 'Group', FP_GROUP, [RECEIVED])))).toEqual(LOOKUP);
    },
  );
});

describe('the note, given', () => {
  test(
    's9-Ga: the note is the question’s to offer, and is not filled in: the box is empty and still required, and nothing is planned; what she puts there is hers, changed or not, and is what is planned',
    marks('s9-Ga'),
    () => {
      const w = filled({}, { [RESULTS_ID]: NOTE });
      expect(received(w).note).toEqual(NOTE);
      expect([received(w).value, received(w).enterable]).toEqual([null, true]);
      expect(received(w).refused.map((r) => r.kind)).toEqual(['required']);
      expect(w.answers).not.toHaveProperty(RESULTS_ID);
      expect(plan7(w).planned).toBe(false);
      for (const hers of [NOTE.text, `${NOTE.text} Repeated today.`]) {
        const put = filled({ [RESULTS_ID]: hers }, { [RESULTS_ID]: NOTE });
        expect([received(put).value, received(put).refused]).toEqual([hers, []]);
        expect(received(put).note).toEqual(NOTE);
        const plan = planned7(put);
        expect(plan.observations.map((o) => [o.concept, o.value])[0]).toEqual([RESULTS, hers]);
        expect(plan).toEqual(planned7(filled({ [RESULTS_ID]: hers })));
      }
    },
  );
  test(
    's9-Ga-not-saved: where the question need not be answered, a note not used is not planned, and the plan says nothing of it',
    marks('s9-Ga-not-saved'),
    () => {
      const { model } = opened(eightOf(without(RECEIVED, 'required'), num('q0')));
      const how = { facts: { notes: { [RESULTS_ID]: NOTE } } };
      const plan = planned7(fill7(model, [{ ...ENC, q0: 70 }], how));
      expect(plan.observations.map((o) => o.question)).toEqual(['q0']);
      expect(JSON.stringify(plan)).not.toContain('Haemoglobin');
    },
  );
  test(
    's9-Gc-none: with no note found, and for a question whose form asks for none, the state speaks of none',
    marks('s9-Gc-none'),
    () => {
      for (const notes of [undefined, {}, { q0: NOTE }]) {
        const w = filled({}, notes);
        expect(received(w).note).toBeUndefined();
        expect((at7(w, 'q0') as State9).note).toBeUndefined();
        expect(at7(w, 'q0').value).toBe(70);
      }
    },
  );
  test(
    's9-Gd-failed: where the look failed the state says so of that question alone, and the form is otherwise as it is with no note',
    marks('s9-Gd-failed'),
    () => {
      const failed = filled({}, { [RESULTS_ID]: 'failed' });
      expect(received(failed).note).toBe('failed');
      const plain = filled({});
      expect(failed.state.questions.map((x) => ({ ...x, note: undefined }))).toEqual(
        plain.state.questions.map((x) => ({ ...x, note: undefined })),
      );
      expect(failed.answers).toEqual(plain.answers);
    },
  );
  test(
    's9-Ge-edit: a saved form opened to edit with no note handed: her text is there, no note is spoken of, and nothing changed sends nothing',
    marks('s9-Ge-edit'),
    () => {
      const w = filled({ [RESULTS_ID]: NOTE.text }, { [RESULTS_ID]: NOTE });
      const { work, result } = edit7(w.model, held6(planned7(w)), []);
      expect(received(work).value).toBe(NOTE.text);
      expect(received(work).note).toBeUndefined();
      expect(result).toEqual({ nothingChanged: true });
    },
  );
});

describe('the same call written in any other way or place', () => {
  const heldAt = (report: FormReport): [string, string | undefined, string | undefined][] =>
    report.held.map((f) => [f.cause, f.where.question, f.where.key]);
  /** Each is the form's own rule with one thing changed. */
  const CHANGED: Record<string, string> = {
    'or, around it': `(${RULE}) || null`,
    'a part left out: the visit has notes': RULE.replace(' && visit.encounters.length', ''),
    'a part left out: not struck out': RULE.replace('!obs.voided && ', ''),
    'a part left out: of this visit': RULE.replace(
      /visit\.encounters\.some\(.*?\) \?/,
      'addendum.uuid ?',
    ),
    'the opposite: of another visit': RULE.replace('uuid === addendum', 'uuid !== addendum'),
    'the opposite: struck out': RULE.replace('!obs.voided', 'obs.voided'),
    'loosely the same': RULE.replace('uuid === addendum', 'uuid == addendum'),
    'a second call': RULE.replace(
      /null$/,
      `api.getPreviousEncounter(patient.id, '${ADDENDUM}').then(a => a)`,
    ),
    'another function': RULE.replace('getPreviousEncounter', 'getLatestObs'),
    'another object': RULE.replace('api.', 'window.'),
    'every one, not the first': RULE.replace('.find(', '.filter('),
    'another name of the patient': RULE.replace('patient.id', 'patient.uuid'),
    'one thing more handed': RULE.replace(`'${ADDENDUM}'`, `'${ADDENDUM}', 1`),
    'an id put together': RULE.replace(`'${ADDENDUM}'`, `'${ADDENDUM}' + ''`),
    'an id with other signs': RULE.replace(ADDENDUM, '4e346fd8?all=1'),
    'its value taken': RULE.replace(`'${RESULTS}')`, `'${RESULTS}').value`),
    'another parameter asked': RULE.replace('!obs.voided', '!addendum.voided'),
    'something else for nothing': RULE.replace(/null$/, "'None'"),
  };
  test(
    's9-Gf-written: with any one thing changed the form is held, at that question, as today; no lookup is made of it',
    marks('s9-Gf-written'),
    () => {
      for (const [what, rule] of Object.entries(CHANGED)) {
        expect(rule, what).not.toBe(RULE);
        const { model, report } = read(eightOf(asking(rule)));
        expect(heldAt(report), what).toEqual([['H4', RESULTS_ID, HISTORICAL]]);
        const asked = model ? allQuestions(model).find((x) => x.id === RESULTS_ID) : undefined;
        expect(asked?.settings['noteLookup'], what).toBeUndefined();
      }
    },
  );
  test(
    's9-Gf-placed: the same words anywhere else hold the form: a hide, a check, a calculation, a section’s hide; the last-visit rule of a number, a date or a list; a question in a group that repeats',
    marks('s9-Gf-placed'),
    () => {
      const plain = (id: string): Json =>
        without(from21(id), 'hide', 'validators', 'historicalExpression');
      const calculated = num('q0', {
        questionOptions: {
          ...(num('q0')['questionOptions'] as Json),
          calculate: { calculateExpression: RULE },
        },
      });
      const places: Record<string, [Json, string | undefined]> = {
        hide: [eightOf(num('q0', hiddenWhen(RULE))), 'q0'],
        'a check': [eightOf(num('q0', refusedWhen(RULE, 'Made up'))), 'q0'],
        'a calculation': [eightOf(calculated), 'q0'],
        'a hide of the text itself': [
          eightOf({ ...without(RECEIVED, 'historicalExpression'), ...hiddenWhen(RULE) }),
          RESULTS_ID,
        ],
        'a section’s hide': [
          eight([{ label: 'Section 2', questions: [num('q0')], ...hiddenWhen(RULE) }]),
          undefined,
        ],
        'a number': [eightOf(num('q0', { historicalExpression: RULE })), 'q0'],
        'a date': [eightOf({ ...plain('rtc'), historicalExpression: RULE }), 'rtc'],
        'a list': [eightOf({ ...plain('onArt'), historicalExpression: RULE }), 'onArt'],
        'a group that repeats': [
          eightOf(groupOf('g', 'Rows', FP_GROUP, [RECEIVED], 'repeating')),
          RESULTS_ID,
        ],
      };
      for (const [what, [form, at]] of Object.entries(places)) {
        const { model, report } = read(form);
        expect(
          heldAt(report).map(([cause, where]) => [cause, where]),
          what,
        ).toEqual([['H4', at]]);
        const made = (model ? allQuestions(model) : []).filter(
          (x) => x.settings['noteLookup'] !== undefined,
        );
        expect(made, what).toEqual([]);
      }
    },
  );
  test(
    's9-Gf-run: words added to the rule are not run, whether the form is held for them or the rule is read',
    marks('s9-Gf-run'),
    () => {
      const mark = globalThis as unknown as { o4RuleRan?: boolean };
      delete mark.o4RuleRan;
      for (const rule of [
        `${RULE}; globalThis.o4RuleRan = true`,
        `(globalThis.o4RuleRan = true) && ${RULE}`,
        RULE.replace('addendum =>', '(addendum = (globalThis.o4RuleRan = true)) =>'),
      ]) {
        const { report } = read(eightOf(asking(rule)));
        expect(report.held.map((f) => f.where.question)).toEqual([RESULTS_ID]);
        expect(mark.o4RuleRan).toBeUndefined();
      }
    },
  );
});
