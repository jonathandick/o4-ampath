// A form that contradicts itself is refused, and its report says what and where
// (specs/o4-forms-s6-amendment.md, S6-Ra to S6-Rc, Q11 as decided in part 0a;
// the design note, section 19, item 3, and section 20, item 7). Written by
// session 6D from those alone; the engine's code was not read. Every form of S6-Rb is made up here,
// one for each kind section 19 names. (S7 of part 0a, the length of a number, opens since sprint 8.)
//
// Not here, by part 0a's ruling: two questions that write one detail of the person.
import { describe, expect, test } from 'vitest';
import {
  NUMERIC,
  madeUp,
  marks,
  numberQuestion,
  read,
  readFile,
  type Finding,
} from '../support/forms.js';
import type { Json } from '../support/s6.js';

const SHEET = 'poc treatment sheet v1.0.json';
const DENTAL = 'poc dental clinical form v1.0.json';
const hiddenWhen = (id: string, rule: string): Json =>
  numberQuestion(id, { hide: { hideWhenExpression: rule } });
const AUTHOR = /^For the form's author:/;
/** The words of a finding, wherever in it they stand. */
const wordsOf = (f: Finding): string => JSON.stringify(f);

describe('S6-Ra: one id on two questions', () => {
  // Corrected by session 7D with the project owner's yes (the decisions record, 22 Dec 2026; section 21, item 9, of the design note): by his rule "B" the treatment sheet is no longer
  // refused, so dental clinical v1.0 has its place here, and the sheet is held open and reported.
  // Changed for sprint 8 with the owner's yes (the same file, 22 Dec 2026): dental opens too, and
  // its report names both questions as its refusal did.
  test(
    's6-Ra: the dental clinical form opens, its id reported once with both questions, each by label, group, section and page; and so the treatment sheet',
    marks('s6-Ra'),
    () => {
      const { report } = readFile(DENTAL);
      expect(report.held).toEqual([]);
      const found = report.reported.filter((f) => f.what.includes('OtherSpecificComplaints'));
      expect(found.map((f) => f.cause)).toEqual(['P9']);
      expect(found[0]?.toDo).toMatch(AUTHOR);
      const text = found[0]?.what ?? '';
      // The label of both is the same, so what tells them apart is where each one is.
      for (const words of [
        'Presenting complaints',
        'Complaints and History of complaints',
        'Patient History',
        'Patient Details',
        'Patient Examination',
      ])
        expect(text, words).toContain(words);
      expect(text.match(/Specify other complaints:/g)?.length ?? 0).toBeGreaterThanOrEqual(2);

      const sheet = readFile(SHEET).report;
      expect(sheet.held).toEqual([]);
      const reported = sheet.reported.filter((f) => f.what.includes('medicationFrequency'));
      expect(reported).toHaveLength(1);
      for (const words of [
        'Encounter Details',
        'Medication record',
        'Medication entry',
        'Treatment record',
      ])
        expect(reported[0]?.what, words).toContain(words);
      expect(reported[0]?.what.match(/\bFrequency\b/g)?.length ?? 0).toBeGreaterThanOrEqual(2);
    },
  );

  // Changed for sprint 8 with the project owner's yes (the decisions record, 23 Dec 2026): the same form
  // opens, and its report names both questions as its refusal did.
  test('s6-Ra-both: made up: each of the two is told from the other', marks('s6-Ra-both'), () => {
    const twice = (label: string): Json => ({ ...numberQuestion('dose'), label });
    const group: Json = {
      label: 'Morning group',
      type: 'obsGroup',
      id: 'morning',
      questionOptions: { rendering: 'group', concept: NUMERIC },
      questions: [twice('Morning dose')],
    };
    const form = madeUp('one id on two questions', [group]);
    (form['pages'] as Json[]).push({
      label: 'Page 2',
      sections: [{ label: 'Evening section', questions: [twice('Evening dose')] }],
    });
    const { report } = read(form);
    expect(report.held).toEqual([]);
    const found = report.reported.filter((f) => f.cause === 'P9');
    expect(found).toHaveLength(1);
    for (const words of [
      'dose',
      'Morning dose',
      'Morning group',
      'Section 1',
      'Page 1',
      'Evening dose',
      'Evening section',
      'Page 2',
    ])
      expect(found[0]?.what, words).toContain(words);
  });
});

// [check id, the kind, the form, what its finding must name, the rule's text where there is one]
const KINDS: [string, string, Json, string[], string | null][] = [
  [
    's6-Rb-empty-id',
    'an empty id',
    madeUp('an empty id', [
      numberQuestion('q0'),
      { ...numberQuestion(''), label: 'Made-up number with no id' },
    ]),
    ['Made-up number with no id', 'Page 1', 'Section 1'],
    null,
  ],
  [
    's6-Rb-own-answer',
    'a question hidden by its own answer',
    madeUp('hidden by its own answer', [hiddenWhen('q1', 'q1 > 5')]),
    ['q1', 'Page 1', 'Section 1'],
    'q1 > 5',
  ],
  [
    's6-Rb-section-inside',
    'a section hidden by a question inside it',
    madeUp(
      'a section hidden from inside',
      [numberQuestion('q1')],
      {},
      { hide: { hideWhenExpression: 'q1 > 5' } },
    ),
    ['q1', 'Page 1', 'Section 1'],
    'q1 > 5',
  ],
  [
    's6-Rb-page-inside',
    'a page hidden by a question inside it',
    ((): Json => {
      const form = madeUp('a page hidden from inside', [numberQuestion('q1')]);
      for (const page of form['pages'] as Json[]) page['hide'] = { hideWhenExpression: 'q1 > 5' };
      return form;
    })(),
    ['q1', 'Page 1'],
    'q1 > 5',
  ],
  [
    's6-Rb-unreadable-rule',
    'a rule that cannot be read',
    madeUp('a rule that cannot be read', [numberQuestion('q0'), hiddenWhen('q1', 'q0 > > 5')]),
    ['q1', 'Page 1', 'Section 1'],
    'q0 > > 5',
  ],
  [
    's6-Rb-no-source',
    'a list of answers with no source',
    madeUp('a list with no source', [
      {
        label: 'Made-up choice q1',
        type: 'obs',
        id: 'q1',
        questionOptions: { rendering: 'select', concept: NUMERIC, answers: [] },
      },
    ]),
    ['q1', 'Page 1', 'Section 1'],
    null,
  ],
  [
    's6-Rb-number-with-text',
    'a rule that compares a number with a text',
    madeUp('a number with a text', [numberQuestion('q0'), hiddenWhen('q1', "q0 === 'high'")]),
    ['q1', 'Page 1', 'Section 1'],
    "q0 === 'high'",
  ],
];

describe('S6-Rb: one made-up form for each kind of contradiction', () => {
  // Changed for sprint 8 with the project owner's yes (the decisions record, 23 Dec 2026): the same form
  // opens, so it is no longer among the kinds above; its shared id is reported, held to the same words.
  test(
    's6-Rb-doubled-id: one id on two questions: the form opens and its id is reported',
    marks('s6-Rb-doubled-id'),
    () => {
      const { report } = read(
        madeUp('one id on two questions', [numberQuestion('q1'), numberQuestion('q1')]),
      );
      expect(report.held, 'the form opens').toEqual([]);
      expect(report.reported.map((f) => f.cause)).toEqual(['P9']);
      const found = report.reported[0];
      if (!found) return;
      expect(found.what).toContain('The id "q1" is on two questions');
      for (const words of ['q1', 'Page 1', 'Section 1'])
        expect(wordsOf(found), words).toContain(words);
      expect(found.toDo).toMatch(AUTHOR);
      expect(wordsOf(found).toLowerCase()).not.toContain('correction');
    },
  );

  // Changed for sprint 8 with the project owner's yes (the decisions record, 23 Dec 2026): the same form
  // opens, so it is no longer among the kinds above; its rule is reported, held to the same words.
  test(
    's6-Rb-length-of-number: a rule that asks the length of a number: the form opens and the rule is reported',
    marks('s6-Rb-length-of-number'),
    () => {
      const { report } = read(
        madeUp('the length of a number', [numberQuestion('q0'), hiddenWhen('q1', 'q0.length > 3')]),
      );
      expect(report.held, 'the form opens').toEqual([]);
      expect(report.reported, 'one line').toHaveLength(1);
      const found = report.reported[0];
      if (!found) return;
      expect(found.what.length).toBeGreaterThan(10);
      for (const words of ['q1', 'Page 1', 'Section 1'])
        expect(wordsOf(found), words).toContain(words);
      expect(found.ruleText ?? found.what).toContain('q0.length > 3');
      expect(wordsOf(found).toLowerCase()).not.toContain('correction');
    },
  );

  for (const [id, kind, form, named, rule] of KINDS)
    test(`${id}: ${kind}`, marks(id), () => {
      const { report } = read(form);
      expect(report.held, 'the form is refused').toHaveLength(1);
      const found = report.held[0];
      if (!found) return;
      expect(found.what.length).toBeGreaterThan(10);
      for (const words of named) expect(wordsOf(found), words).toContain(words);
      if (rule !== null) expect(found.ruleText ?? found.what).toContain(rule);
      expect(found.toDo).toMatch(AUTHOR);
      expect(wordsOf(found).toLowerCase()).not.toContain('correction');
    });
});

describe('S6-Rc: two rules that hide each other’s question', () => {
  test('s6-Rc: each question is named with its own rule', marks('s6-Rc'), () => {
    const { report } = read(
      madeUp('hidden by each other', [hiddenWhen('q1', 'q2 > 5'), hiddenWhen('q2', 'q1 > 7')]),
    );
    const text = report.held.map(wordsOf).join('\n');
    for (const words of ['q1', 'q2', 'q2 > 5', 'q1 > 7']) expect(text, words).toContain(words);
    expect(report.held.map((f) => f.toDo ?? '').filter((t) => !AUTHOR.test(t))).toEqual([]);
    expect(text.toLowerCase()).not.toContain('correction');
  });
});
