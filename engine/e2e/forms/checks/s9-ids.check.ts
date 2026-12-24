// Ids of any shape, the core's own reason beside the screen's, and the census, at the core
// (specs/o4-forms-s9-amendment.md, S9-Pb to Pd, Pf, Cd and Sa; the design note,
// section 22e, item 4). Written from those; the engine's code was not read. NINE's odd ids are made
// up for these checks.
import { execFileSync } from 'node:child_process';
import { describe, expect, test } from 'vitest';
import {
  forms,
  formFiles,
  formText,
  marks,
  readFile,
  repoRoot,
  type FormModel,
} from '../support/forms.js';
import { writtenQuestions } from '../support/s5.js';
import { ENC, MALARIA, PULSE, edited, held6, type Answers, type Held6 } from '../support/s6.js';
import { FP_GROUP, at7, fill7, groupOf, opened, planned7, type Json } from '../support/s7.js';
import { eightOf, hiddenWhen, num } from '../support/s8.js';
import {
  NUMBER_ENTRY,
  byIds,
  conceptsNamed,
  editByIds,
  formsInUse,
  idOf,
  numberOn,
  readWith,
  withConcepts,
  type ConceptIds,
  type Entry,
} from '../support/s9.js';
import { BOY_OF_4, WOMAN_OF_27, api, triage, type QuestionState } from '../support/state.js';

/** What section 22e adds beside a calculation's reason. */
type Calculation = NonNullable<QuestionState['calculation']> & { cause?: unknown };

// ---- NINE: questions and answers with ids of 9, 35 and 37 characters, and one written CIEL:5622.

const LENGTHS = [9, 35, 37];
const [Q9 = '', Q35 = '', Q37 = ''] = LENGTHS.map((n) => idOf(n, 'q'));
const [A9 = '', A35 = '', A37 = ''] = LENGTHS.map((n) => idOf(n, 'a'));
const CHOICE = idOf(36, 'c');
const OTHER = 'CIEL:5622';
/** CIEL 5622, "Other", under the server's own id. */
const OTHER_HELD = `5622${'A'.repeat(32)}`;
const WEIGHT = 'CIEL:5089';
const WEIGHT_HELD = `5089${'A'.repeat(32)}`;
const ANSWERS = [A9, A35, A37, OTHER, MALARIA];
const N_A: Entry = { source: 'server', datatype: 'N/A' };
const HANDED = withConcepts({
  ...Object.fromEntries([Q9, Q35, Q37].map((id) => [id, { ...NUMBER_ENTRY, uuid: id }])),
  ...Object.fromEntries([A9, A35, A37, MALARIA].map((id) => [id, { ...N_A, uuid: id }])),
  [CHOICE]: { source: 'server', datatype: 'Coded', answers: ANSWERS, uuid: CHOICE },
  [OTHER]: { ...N_A, uuid: OTHER_HELD },
  [WEIGHT]: { ...NUMBER_ENTRY, uuid: WEIGHT_HELD },
});
const IDS: ConceptIds = {
  ...Object.fromEntries(
    [Q9, Q35, Q37, A9, A35, A37, CHOICE, MALARIA].map((id): [string, string] => [id, id]),
  ),
  [OTHER]: OTHER_HELD,
  [WEIGHT]: WEIGHT_HELD,
};
const choiceOf = (id: string, answers = ANSWERS): Json => ({
  label: `Made-up choice ${id}`,
  type: 'obs',
  id,
  questionOptions: {
    rendering: 'select',
    concept: CHOICE,
    answers: answers.map((concept, i) => ({ concept, label: `Answer ${String(i)}` })),
  },
});
const nineOf = (...questions: Json[]): FormModel => {
  const { model, report } = readWith(eightOf(...questions), HANDED);
  expect(report.held).toEqual([]);
  if (!model) throw new Error('NINE has no model');
  return model;
};
const nine = (): FormModel =>
  nineOf(numberOn('n9', Q9), numberOn('n35', Q35), numberOn('n37', Q37), choiceOf('c1'));
/** What the server would hold: every id that it has under another, under its own (trial 6). */
const asHeld = (held: Held6): Held6 => ({
  ...held,
  observations: held.observations.map((o) => ({
    ...o,
    concept: IDS[o.concept] ?? o.concept,
    value: typeof o.value === 'string' ? (IDS[o.value] ?? o.value) : o.value,
  })),
});

describe('ids of any shape', () => {
  const NUMBERS: Answers = { ...ENC, n9: 61, n35: 62, n37: 63 };
  test(
    's9-Pb: ids of 9, 35 and 37 characters, of questions and of answers, are planned as the form writes them, told as saved, opened to edit, and changed one at a time, as any other',
    marks('s9-Pb'),
    () => {
      const model = nine();
      for (const answer of [A9, A35, A37]) {
        const given = { ...NUMBERS, c1: answer };
        const plan = planned7(fill7(model, [given]));
        expect(plan.observations.map((o) => [o.concept, o.value])).toEqual([
          [Q9, 61],
          [Q35, 62],
          [Q37, 63],
          [CHOICE, answer],
        ]);
        const held = asHeld(held6(plan));
        expect(byIds.compareSaved(plan, held, IDS)).toEqual({ same: true });
        const same = editByIds(model, held, [], IDS, ENC);
        expect(same.opened).toEqual(given);
        expect(same.result).toEqual({ nothingChanged: true });
        const edit = edited(editByIds(model, held, [{ n37: 64 }], IDS, ENC));
        expect(edit.replace).toMatchObject([{ concept: Q37, value: 64 }]);
        expect([edit.void, edit.add]).toEqual([[], []]);
      }
    },
  );
  test(
    's9-Pb-named: `conceptsNamed` gives every concept the form names, questions’, answers’ and those inside rules, each as written and whatever its shape; it gives no question’s id and nothing else a rule compares with; and over the 125 forms it leaves out no concept of a question or an answer',
    marks('s9-Pb-named'),
    () => {
      const inRule = idOf(9, 'r');
      const form = eightOf(
        numberOn('n9', Q9),
        numberOn('n37', Q37),
        choiceOf('c1', [A35, OTHER]),
        num('q0', hiddenWhen(`c1 === '${inRule}' || c1 === '${MALARIA}' || sex === 'F'`)),
        groupOf('g', 'Group', FP_GROUP, [numberOn('n1', PULSE)]),
      );
      const { concept } = num('q0')['questionOptions'] as { concept: string };
      const expected = [Q9, Q37, CHOICE, A35, OTHER, inRule, MALARIA, concept, FP_GROUP, PULSE];
      const named = conceptsNamed(JSON.stringify(form));
      expect([...new Set(named)].sort()).toEqual([...expected].sort());
      for (const file of formFiles()) {
        const text = formText(file);
        const written = writtenQuestions((JSON.parse(text) as Json)['pages']).flatMap((x) => {
          const o = x['questionOptions'] as {
            concept?: unknown;
            answers?: { concept?: unknown }[];
          };
          return [o.concept, ...(Array.isArray(o.answers) ? o.answers : []).map((a) => a.concept)];
        });
        const all = new Set(conceptsNamed(text));
        const ids = written.filter((c): c is string => typeof c === 'string' && c.trim() !== '');
        expect(
          ids.filter((c) => !all.has(c)),
          file,
        ).toEqual([]);
      }
    },
  );
  test(
    's9-Pc: an answer written CIEL:5622, held under the server’s own id: told as saved; opened to edit the box holds the answer as the form writes it; nothing changed sends nothing; changed, one answer goes; another concept there is not taken for it',
    marks('s9-Pc'),
    () => {
      const model = nine();
      const given = { ...NUMBERS, c1: OTHER };
      const plan = planned7(fill7(model, [given]));
      expect(plan.observations.at(-1)).toMatchObject({ concept: CHOICE, value: OTHER });
      const held = asHeld(held6(plan));
      expect(held.observations.at(-1)?.value).toBe(OTHER_HELD);
      expect(byIds.compareSaved(plan, held, IDS)).toEqual({ same: true });
      const same = editByIds(model, held, [], IDS, ENC);
      expect(same.opened).toEqual(given);
      expect(same.result).toEqual({ nothingChanged: true });
      const edit = edited(editByIds(model, held, [{ c1: MALARIA }], IDS, ENC));
      expect(edit.replace).toMatchObject([
        { uuid: held.observations.at(-1)?.uuid, concept: CHOICE, value: MALARIA },
      ]);
      expect([edit.void, edit.add]).toEqual([[], []]);
      const wrong = structuredClone(held);
      for (const o of wrong.observations) if (o.value === OTHER_HELD) o.value = MALARIA;
      expect(byIds.compareSaved(plan, wrong, IDS).same).toBe(false);
    },
  );
  test(
    's9-Pc-question: a question whose own concept is written CIEL:5089 likewise; and an id written in other letters than the server’s is the same id',
    marks('s9-Pc-question'),
    () => {
      const model = nineOf(numberOn('kg', WEIGHT), choiceOf('c1'));
      const given = { ...ENC, kg: 64, c1: A35 };
      const plan = planned7(fill7(model, [given]));
      expect(plan.observations[0]).toMatchObject({ concept: WEIGHT, value: 64 });
      const held = asHeld(held6(plan));
      expect(held.observations[0]?.concept).toBe(WEIGHT_HELD);
      const loud: Held6 = {
        ...held,
        observations: held.observations.map((o) => ({
          ...o,
          concept: o.concept.toUpperCase(),
          value: typeof o.value === 'string' ? o.value.toUpperCase() : o.value,
        })),
      };
      for (const each of [held, loud]) {
        expect(byIds.compareSaved(plan, each, IDS)).toEqual({ same: true });
        const same = editByIds(model, each, [], IDS, ENC);
        expect(same.opened).toEqual(given);
        expect(same.result).toEqual({ nothingChanged: true });
      }
    },
  );
  test(
    's9-Pd-refused: one id with # or & in it, which the dictionary lacks: the form is refused for that concept alone, by its id as written',
    marks('s9-Pd-refused'),
    () => {
      for (const lacked of ['o4#nine', 'o4&nine', 'o4+nine', 'o4%nine']) {
        const { report } = readWith(
          eightOf(numberOn('n9', Q9), numberOn('bad', lacked), choiceOf('c1')),
          HANDED,
        );
        expect(report.held.map((f) => [f.cause, f.where.question])).toEqual([['H10', 'bad']]);
        expect(report.held[0]?.what).toContain(lacked);
      }
    },
  );
});

describe('ids of any shape, told to the form’s author', () => {
  const linesFor = (report: { reported: { cause: string; what: string }[] }, id: string) =>
    report.reported.filter((f) => f.cause === 'P4' && f.what.includes(id));
  test(
    's9-Pf: one line for each id that is not 36 characters, however often the form writes it, and none for one that is',
    marks('s9-Pf'),
    () => {
      const { report } = readWith(
        eightOf(
          numberOn('n9', Q9),
          numberOn('again', Q9),
          numberOn('n35', Q35),
          numberOn('n37', Q37),
          choiceOf('c1'),
          choiceOf('c2'),
          num('q0'),
        ),
        HANDED,
      );
      for (const odd of [Q9, Q35, Q37, A9, A35, A37, OTHER])
        expect(linesFor(report, odd), odd).toHaveLength(1);
      for (const plain of [CHOICE, MALARIA]) expect(linesFor(report, plain), plain).toEqual([]);
      expect(report.reported.filter((f) => f.cause === 'P4')).toHaveLength(7);
    },
  );
  test(
    's9-Pf-forms: each of AMPATH’s forms that writes such an id has its line for each, and still says so in the printed report',
    marks('s9-Pf-forms'),
    () => {
      const ODD: Record<string, string[]> = {
        'poc mental health treatment form v1.0.json': [
          'a8aaf3e2-1350-11df-a1f1-0026b93488382',
          '6259_diag',
        ],
        'poc newborn admission form v1.0.json': ['C6EC84F2-E451-4919-97ED-DE930325B33'],
        'poc critical assessment form v1.0.json': ['15658a3x1-0a85-4a1f-b561-dcc8577bc028'],
        'poc maternal and perinatal death notification form v1.0.json': [
          '0a8aaf3e2-1350-11df-a1f1-0026b9348838',
        ],
        'poc orthopedic clnic form v1.0.json': [169405, 169402, 168619, 169403].map(
          (n) => `CIEL:${String(n)}`,
        ),
        'poc sgbv encounter form v1.0.json': ['concept needed'],
      };
      for (const [file, odd] of Object.entries(ODD)) {
        const { report } = readFile(file);
        for (const id of odd) {
          const lines = linesFor(report, id);
          expect(lines, `${file}: ${id}`).toHaveLength(1);
          expect(forms.printReport(report)).toContain(lines[0]?.what);
        }
      }
    },
  );
});

// ---- The core's own reason, and the cause beside it for the screen's words.

const calculated = (id: string, rule: string): Json =>
  num(id, {
    questionOptions: {
      ...(num(id)['questionOptions'] as Json),
      calculate: { calculateExpression: rule },
    },
  });
const calculationAt = (w: ReturnType<typeof fill7>, address: string): Calculation => {
  const calculation: Calculation | undefined = at7(w, address).calculation;
  if (!calculation) throw new Error(`${address} is not worked out`);
  return calculation;
};

describe('why an answer is not worked out', () => {
  test(
    's9-Cd: the core’s own reason is unchanged, by the form’s ids: at triage v1.2 with nothing entered, in the state and in what the case prints',
    marks('s9-Cd'),
    () => {
      const state = api.workOut(triage, {
        patient: WOMAN_OF_27,
        encounterDate: { year: 2026, month: 12, day: 21 },
        answers: {},
      });
      const because = (id: string): string | undefined =>
        state.questions.find((x) => x.address === id)?.calculation?.because;
      expect([because('tewsCategory'), because('bmi')]).toEqual([
        'tewsScore is empty',
        expect.stringMatching(/^(weightForBMI|heightForBMI) is empty$/),
      ]);
      expect(because('tewsScore')).toMatch(/^\w+ is empty$/);
      const printed = api.printState(state, triage);
      for (const id of ['tewsCategory', 'bmi', 'tewsScore'])
        expect(printed, id).toContain(because(id));
      const { model } = opened(eightOf(num('q0'), num('q1'), calculated('c0', 'q0 / q1')));
      const zero = fill7(model, [{ ...ENC, q0: 60, q1: 0 }]);
      expect(calculationAt(zero, 'c0').because).toBe('a division by zero');
    },
  );
  test(
    's9-Cd-cause: beside it the state gives the cause itself: the question that is empty, by its address, in a row too; a division by nothing; outside WHO’s table; none for an answer that is worked out',
    marks('s9-Cd-cause'),
    () => {
      const { model } = opened(
        eightOf(
          num('q0'),
          num('q1'),
          calculated('c0', 'q0 / q1'),
          groupOf(
            'g',
            'Rows',
            FP_GROUP,
            [numberOn('r0', PULSE), calculated('r1', 'r0 / 2')],
            'repeating',
          ),
        ),
      );
      const causeOf = (answers: Answers, address = 'c0'): unknown =>
        calculationAt(fill7(model, [{ ...ENC, ...answers }]), address).cause;
      expect(causeOf({ q0: 60 })).toEqual({ kind: 'empty', question: 'q1' });
      expect(causeOf({ q1: 60 })).toEqual({ kind: 'empty', question: 'q0' });
      expect(causeOf({ q0: 60, q1: 0 })).toEqual({ kind: 'divisionByZero' });
      expect(causeOf({ q0: 60, q1: 20 })).toBeUndefined();
      const rows = { 'r0#0': 60, 'r0#1': 80 };
      expect(causeOf(rows, 'r1#1')).toBeUndefined();
      // A boy of four, 200 cm tall: WHO's table of weight for height has no such row.
      const { model: tall } = opened(
        eightOf(num('q0'), num('q1'), calculated('c0', 'calcWeightForHeightZscore(q0, q1)')),
      );
      const outside = calculationAt(
        fill7(tall, [{ ...ENC, q0: 200, q1: 17 }], { patient: BOY_OF_4 }),
        'c0',
      );
      expect(outside.outcome).toBe('notCalculated');
      expect(outside.cause).toEqual({ kind: 'outsideTable' });
    },
  );
});

// ---- The census: the forms in use.

test(
  's9-Sa: the census also prints how many of the 72 forms in use open, by the survey’s own list, and how many the screen would open on a server that has every concept they name',
  marks('s9-Sa'),
  () => {
    const used = formsInUse();
    expect(new Set(used).size).toBe(72);
    expect(used.filter((file) => !formFiles().includes(file))).toEqual([]);
    const printed = execFileSync('npm', ['run', '--silent', 'forms:census'], {
      cwd: repoRoot,
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
    });
    const open = used.filter((file) => readFile(file).report.held.length === 0);
    expect(printed).toContain(`Forms in use that open: ${String(open.length)} of 72`);
    // The screen reads a form with what the server gives for the concepts the core says it names.
    const { concepts } = withConcepts({}) as { concepts: Record<string, Entry> };
    const onScreen = open.filter((file) => {
      const given = conceptsNamed(formText(file)).flatMap((id): [string, Entry][] => {
        const entry = concepts[id];
        return entry ? [[id, entry]] : [];
      });
      const { report } = forms.readForm(formText(file), { concepts: Object.fromEntries(given) });
      return report.held.length === 0;
    });
    expect(printed).toContain(
      `Forms in use that the screen would open, with every concept on the server: ${String(onScreen.length)} of 72`,
    );
  },
);
