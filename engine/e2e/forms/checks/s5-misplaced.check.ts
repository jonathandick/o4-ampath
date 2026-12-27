// Sprint 5, the closed list of misplaced and misspelt settings: part 2 of
// specs/o4-forms-s5-amendment.md and rows S5-La to S5-Le, with part 0a (P2 to P5). Written by
// session 5D from the amendment; the engine's code was not read. Each made-up form is written
// twice, once in the wrong place and once in the right one, and the two must say the same.
import { describe, expect, test } from 'vitest';
import { LIST_KEYS, keyTable, misplacedList, onClosedList } from '../support/amendment.js';
import {
  CODED,
  NUMERIC,
  allQuestions,
  causesOf,
  formFiles,
  formText,
  forms,
  madeUp,
  marks,
  numberQuestion,
  read,
  readFile,
  type FormReport,
} from '../support/forms.js';
import { wronglyHeld } from '../support/holds.js';
import { GROUP, REQUIRED, settingsOf, wrongWith } from '../support/s8-settings.js';
import { WOMAN_OF_27, q, refusalKinds } from '../support/state.js';
import {
  SECOND,
  lifted,
  messages,
  openModel,
  saysOf,
  work,
  writtenQuestions,
  type Json,
} from '../support/s5.js';

const Q = 'pages.sections.questions';
const DATE_CONCEPT = String(
  (lifted(SECOND, 'nextVisitDate')['questionOptions'] as Json)['concept'],
);
const dateQuestion = (id: string, extra: Json = {}, options: Json = {}): Json => ({
  label: `Made-up date ${id}`,
  type: 'obs',
  id,
  questionOptions: { rendering: 'date', concept: DATE_CONCEPT, ...options },
  ...extra,
});
const number = (id: string, extra: Json = {}, options: Json = {}): Json =>
  numberQuestion(id, {
    questionOptions: { rendering: 'number', concept: NUMERIC, ...options },
    ...extra,
  });
const DECIMAL = [{ type: 'decimal', decimalPlace: 1 }];
const dated = {
  hide: { hideWhenExpression: 'isEmpty(q1)' },
  validators: [
    { type: 'date', allowFutureDates: 'false' },
    {
      type: 'js_expression',
      failsWhenExpression: '!isEmpty(q1) && isEmpty(myValue)',
      message: 'Made-up: the date is required.',
    },
  ],
};
const hidden = { hideWhenExpression: 'q2 > 100' };
/** `questionOptions` with a date part, which L7 and L10 belong to. */
const showDate = { showDate: 'true' };

interface Entry {
  id: string;
  what: string;
  /** Where it is written wrongly: the key, by its place, as the key table writes it. */
  key: string;
  /** What the report line must name as the place it is read at. */
  readAt: RegExp;
  wrong: Json[];
  right: Json[];
  /** The right place already taken by something else: with the misplaced one beside it, and without. */
  taken: Json[];
  kept: Json[];
}
const other = number('q2');
const ENTRIES: Entry[] = [
  {
    id: 's5-La-L1-validators',
    what: 'checks inside questionOptions',
    key: `${Q}.questionOptions.validators`,
    readAt: /validators/,
    wrong: [number('q1', { validators: [] }, { validators: DECIMAL })],
    right: [number('q1', { validators: DECIMAL })],
    taken: [
      number('q1', { validators: [{ type: 'decimal', decimalPlace: 2 }] }, { validators: DECIMAL }),
    ],
    kept: [number('q1', { validators: [{ type: 'decimal', decimalPlace: 2 }] })],
  },
  {
    id: 's5-La-L2-required',
    what: 'required inside questionOptions',
    key: `${Q}.questionOptions.required`,
    readAt: /required/,
    wrong: [number('q1', {}, { required: true })],
    right: [number('q1', { required: true })],
    taken: [number('q1', { required: 'false' }, { required: true })],
    kept: [number('q1', { required: 'false' })],
  },
  {
    // P5: on the owner's approved list, so read as approved; he may object (part 0a). A score is
    // then worked out and shown, and not saved.
    id: 's5-La-L3-control',
    what: 'type "control" inside questionOptions (P5: ten scores shown and not saved)',
    key: `${Q}.questionOptions.type`,
    readAt: /type/,
    wrong: [number('q1', { type: undefined }, { type: 'control' })],
    right: [number('q1', { type: 'control' })],
    taken: [number('q1', { type: 'obs' }, { type: 'control' })],
    kept: [number('q1', { type: 'obs' })],
  },
  {
    id: 's5-La-L3-obs',
    what: 'type "obs" inside questionOptions',
    key: `${Q}.questionOptions.type`,
    readAt: /type/,
    wrong: [number('q1', { type: undefined }, { type: 'obs' })],
    right: [number('q1', { type: 'obs' })],
    taken: [number('q1', { type: 'control' }, { type: 'obs' })],
    kept: [number('q1', { type: 'control' })],
  },
  {
    id: 's5-La-L4-hide',
    what: 'hide inside questionOptions',
    key: `${Q}.questionOptions.hide`,
    readAt: /hide/,
    wrong: [number('q1', {}, { hide: hidden }), other],
    right: [number('q1', { hide: hidden }), other],
    taken: [number('q1', { hide: { hideWhenExpression: 'q2 < 50' } }, { hide: hidden }), other],
    kept: [number('q1', { hide: { hideWhenExpression: 'q2 < 50' } }), other],
  },
  {
    id: 's5-La-L5-readOnly',
    what: 'readOnly inside questionOptions',
    key: `${Q}.questionOptions.readOnly`,
    readAt: /readOnly/,
    wrong: [number('q1', {}, { readOnly: true })],
    right: [number('q1', { readOnly: true })],
    taken: [number('q1', { readOnly: 'false' }, { readOnly: true })],
    kept: [number('q1', { readOnly: 'false' })],
  },
  {
    id: 's5-La-L5-readonly',
    what: 'readonly, in small letters, inside questionOptions',
    key: `${Q}.questionOptions.readonly`,
    readAt: /readOnly/,
    wrong: [number('q1', {}, { readonly: 'true' })],
    right: [number('q1', { readOnly: 'true' })],
    taken: [number('q1', { readOnly: 'false' }, { readonly: 'true' })],
    kept: [number('q1', { readOnly: 'false' })],
  },
  {
    id: 's5-La-L6-allowFutureDates',
    what: 'allowFutureDates "false" inside questionOptions, with no date check to put it in',
    key: `${Q}.questionOptions.allowFutureDates`,
    readAt: /allowFutureDates/,
    wrong: [dateQuestion('q1', {}, { allowFutureDates: 'false' })],
    right: [dateQuestion('q1', { validators: [{ type: 'date', allowFutureDates: 'false' }] })],
    taken: [
      dateQuestion(
        'q1',
        { validators: [{ type: 'date', allowFutureDates: 'true' }] },
        { allowFutureDates: 'false' },
      ),
    ],
    kept: [dateQuestion('q1', { validators: [{ type: 'date', allowFutureDates: 'true' }] })],
  },
  {
    id: 's5-La-L7-shownDateOptions',
    what: "the date part's settings on the question",
    key: `${Q}.shownDateOptions`,
    readAt: /questionOptions/,
    wrong: [number('q1', { shownDateOptions: dated }, showDate)],
    right: [number('q1', {}, { ...showDate, shownDateOptions: dated })],
    taken: [
      number(
        'q1',
        { shownDateOptions: dated },
        { ...showDate, shownDateOptions: { hide: { hideWhenExpression: 'q1 > 100' } } },
      ),
    ],
    kept: [
      number(
        'q1',
        {},
        { ...showDate, shownDateOptions: { hide: { hideWhenExpression: 'q1 > 100' } } },
      ),
    ],
  },
  {
    id: 's5-La-L8-rows',
    what: "a long text's rows on the question",
    key: `${Q}.rows`,
    readAt: /questionOptions/,
    wrong: [number('q1', { rows: 3 }, { rendering: 'textarea' })],
    right: [number('q1', {}, { rendering: 'textarea', rows: 3 })],
    taken: [number('q1', { rows: 3 }, { rendering: 'textarea', rows: 8 })],
    kept: [number('q1', {}, { rendering: 'textarea', rows: 8 })],
  },
  {
    id: 's5-La-L9-hideExpressionWhen',
    what: 'hideExpressionWhen for hideWhenExpression',
    key: `${Q}.hide.hideExpressionWhen`,
    readAt: /hideWhenExpression/,
    wrong: [number('q1', { hide: { hideExpressionWhen: 'q2 > 100' } }), other],
    right: [number('q1', { hide: hidden }), other],
    taken: [
      number('q1', { hide: { hideWhenExpression: 'q2 < 50', hideExpressionWhen: 'q2 > 100' } }),
      other,
    ],
    kept: [number('q1', { hide: { hideWhenExpression: 'q2 < 50' } }), other],
  },
  {
    id: 's5-La-L10-hde',
    what: "hde for hide, in the date part's settings",
    key: `${Q}.questionOptions.shownDateOptions.hde`,
    readAt: /hide/,
    wrong: [
      number('q1', {}, { ...showDate, shownDateOptions: { hde: dated.hide, validators: [] } }),
    ],
    right: [
      number('q1', {}, { ...showDate, shownDateOptions: { hide: dated.hide, validators: [] } }),
    ],
    taken: [
      number(
        'q1',
        {},
        {
          ...showDate,
          shownDateOptions: { hide: { hideWhenExpression: 'q1 > 100' }, hde: dated.hide },
        },
      ),
    ],
    kept: [
      number(
        'q1',
        {},
        { ...showDate, shownDateOptions: { hide: { hideWhenExpression: 'q1 > 100' } } },
      ),
    ],
  },
  {
    id: 's5-La-L11-validator',
    what: 'validator, empty, for validators',
    key: `${Q}.validator`,
    readAt: /validators/,
    wrong: [number('q1', { validator: [] })],
    right: [number('q1', { validators: [] })],
    taken: [number('q1', { validators: DECIMAL, validator: [] })],
    kept: [number('q1', { validators: DECIMAL })],
  },
  {
    id: 's5-La-L12-allowFutureDate-false',
    what: 'allowFutureDate "false" in a date check',
    key: `${Q}.validators.allowFutureDate`,
    readAt: /allowFutureDates/,
    wrong: [dateQuestion('q1', { validators: [{ type: 'date', allowFutureDate: 'false' }] })],
    right: [dateQuestion('q1', { validators: [{ type: 'date', allowFutureDates: 'false' }] })],
    taken: [
      dateQuestion('q1', {
        validators: [{ type: 'date', allowFutureDates: 'true', allowFutureDate: 'false' }],
      }),
    ],
    kept: [dateQuestion('q1', { validators: [{ type: 'date', allowFutureDates: 'true' }] })],
  },
];

const linesAt = (report: FormReport, key: string) =>
  report.reported.filter((f) => f.where.key === key);

describe('S5-La: each setting on the closed list is read where it belongs, and reported', () => {
  for (const e of ENTRIES)
    test(`${e.id}: ${e.what}: read as if written there; one report line`, marks(e.id), () => {
      const wrong = openModel(madeUp('misplaced', e.wrong));
      const right = openModel(madeUp('misplaced', e.right));
      expect(saysOf(wrong.model)).toEqual(saysOf(right.model));
      const lines = linesAt(wrong.report, e.key);
      expect(lines, 'one line, at the key as written').toHaveLength(1);
      expect(lines[0]?.where.question).toBe('q1');
      expect(lines[0]?.what, 'where it is read').toMatch(e.readAt);
      expect(lines[0]?.what, 'that it does nothing today').toMatch(/today/i);
      expect(linesAt(right.report, e.key), 'the form written rightly says nothing').toEqual([]);
    });

  test(
    's5-La-effects: what a nurse meets: 12.34 refused (L1); an empty answer refused (L2); a score not saved, an obs saved (L3); the question gone (L4, L9); not to be typed in (L5); a future date refused (L6, L12)',
    marks('s5-La-effects'),
    () => {
      const of = (id: string) => {
        const e = ENTRIES.find((x) => x.id === id);
        if (!e) throw new Error(id);
        return openModel(madeUp('misplaced', e.wrong)).model;
      };
      const at = (id: string, answers: Record<string, string | number>) =>
        work(of(id), WOMAN_OF_27, answers);
      expect(messages(at('s5-La-L1-validators', { q1: 12.34 }), 'q1')).toEqual([
        'Value must have at most 1 decimal place',
      ]);
      expect(refusalKinds(at('s5-La-L1-validators', { q1: 12.3 }), 'q1')).toEqual([]);
      expect(refusalKinds(at('s5-La-L2-required', {}), 'q1')).toEqual(['required']);
      expect(allQuestions(of('s5-La-L3-control'))[0]?.save).toBe('notSaved');
      expect(allQuestions(of('s5-La-L3-obs'))[0]?.save).toBe('obs');
      for (const id of ['s5-La-L4-hide', 's5-La-L9-hideExpressionWhen']) {
        expect(q(at(id, { q2: 101 }), 'q1').shown, id).toBe(false);
        expect(q(at(id, { q2: 100 }), 'q1').shown, id).toBe(true);
      }
      for (const id of ['s5-La-L5-readOnly', 's5-La-L5-readonly'])
        expect(q(at(id, {}), 'q1').enterable, id).toBe(false);
      for (const id of ['s5-La-L6-allowFutureDates', 's5-La-L12-allowFutureDate-false']) {
        expect(refusalKinds(at(id, { q1: '2026-12-22' }), 'q1'), id).toEqual(['futureDate']);
        expect(refusalKinds(at(id, { q1: '2026-12-21' }), 'q1'), id).toEqual([]);
      }
    },
  );

  test(
    's5-La-L13-section: a section\'s type "section", and its id where it has no questionOptions: not held, its questions as they were, each reported',
    marks('s5-La-L13-section'),
    () => {
      const plain = openModel(madeUp('section', [number('q1')]));
      const wrong = openModel(
        madeUp('section', [number('q1')], {}, { type: 'section', id: 'madeUpSection' }),
      );
      const questions = (m: typeof plain) =>
        m.model.pages.flatMap((p) =>
          p.sections.map((s) => [s.label, saysOfQuestions(s.questions)]),
        );
      expect(questions(wrong)).toEqual(questions(plain));
      expect(linesAt(wrong.report, 'pages.sections.type')).toHaveLength(1);
      expect(linesAt(wrong.report, 'pages.sections.id')).toHaveLength(1);
      expect(linesAt(wrong.report, 'pages.sections.id')[0]?.where.section).toBe('Section 1');
    },
  );

  test(
    's5-La-L14-id: a second id inside questionOptions: not read, not held, reported; the question keeps its own id',
    marks('s5-La-L14-id'),
    () => {
      const plain = openModel(madeUp('second id', [number('q1')]));
      const wrong = openModel(madeUp('second id', [number('q1', {}, { id: 'other1' })]));
      expect(saysOf(wrong.model)).toEqual(saysOf(plain.model));
      expect(linesAt(wrong.report, `${Q}.questionOptions.id`)).toHaveLength(1);
    },
  );
  test(
    "s5-11c-second-id: a rule that names a question's second id (L14) names a question that is not there: it never acts, and is reported (P1) with the name",
    marks('s5-11c-second-id'),
    () => {
      const { model, report } = openModel(
        madeUp('second id', [
          number('q1', {}, { id: 'other1' }),
          number('q2', { hide: { hideWhenExpression: 'other1 > 50' } }),
          number('q3', { hide: { hideWhenExpression: 'isEmpty(other1)' } }),
        ]),
      );
      for (const answers of [{}, { q1: 60 }]) {
        const s = work(model, WOMAN_OF_27, answers);
        expect([q(s, 'q2').shown, q(s, 'q3').shown]).toEqual([true, true]);
      }
      const p1 = report.reported.filter((f) => f.cause === 'P1');
      expect(p1.map((f) => f.where.question).sort()).toEqual(['q2', 'q3']);
      for (const line of p1) expect(line.what).toContain('other1');
    },
  );
  test(
    "s5-La-L15-allowFutureDate-true: not read (P2, the owner's): the form is not held, it is reported, and a date in the future stays refused",
    marks('s5-La-L15-allowFutureDate-true'),
    () => {
      const { model, report } = openModel(
        madeUp('L15', [
          dateQuestion('q1', { validators: [{ type: 'date', allowFutureDate: 'true' }] }),
        ]),
      );
      expect(linesAt(report, `${Q}.validators.allowFutureDate`)).toHaveLength(1);
      expect(refusalKinds(work(model, WOMAN_OF_27, { q1: '2026-12-22' }), 'q1')).toEqual([
        'futureDate',
      ]);
      expect(refusalKinds(work(model, WOMAN_OF_27, { q1: '2026-12-21' }), 'q1')).toEqual([]);
    },
  );
});

function saysOfQuestions(questions: unknown[]): unknown {
  return saysOf({
    name: '',
    pages: [{ label: '', rules: [], sections: [{ label: '', rules: [], questions }] }],
  } as never);
}

describe('S5-Lb: the right place already taken', () => {
  test(
    's5-Lb-right-place-taken: each of L1 to L12 with the right place taken by something else: the right place wins, and the misplaced one is reported',
    marks('s5-Lb-right-place-taken'),
    () => {
      for (const e of ENTRIES) {
        const taken = openModel(madeUp('taken', e.taken));
        const kept = openModel(madeUp('taken', e.kept));
        expect(saysOf(taken.model), e.id).toEqual(saysOf(kept.model));
        expect(linesAt(taken.report, e.key), `${e.id}: reported`).toHaveLength(1);
      }
      // By what a nurse meets, the two the model may say nothing of.
      const l1 = ENTRIES.find((e) => e.id === 's5-La-L1-validators');
      const two = openModel(madeUp('taken', l1?.taken ?? [])).model;
      expect(refusalKinds(work(two, WOMAN_OF_27, { q1: 12.34 }), 'q1')).toEqual([]);
      const l12 = ENTRIES.find((e) => e.id === 's5-La-L12-allowFutureDate-false');
      const future = openModel(madeUp('taken', l12?.taken ?? [])).model;
      expect(refusalKinds(work(future, WOMAN_OF_27, { q1: '2026-12-22' }), 'q1')).toEqual([]);
    },
  );
});

describe('S5-Lc and S5-Ld: what is not on the list still holds', () => {
  test(
    's5-Lc-likeness-held: hideWhenExpresion, Validators, and Required inside questionOptions are likenesses, not on the list: held (H1)',
    marks('s5-Lc-likeness-held'),
    () => {
      for (const question of [
        number('q1', { hide: { hideWhenExpresion: 'q2 > 3' } }),
        number('q1', { Validators: DECIMAL }),
        number('q1', {}, { Required: 'true' }),
      ]) {
        const { report } = read(madeUp('a likeness', [question, other]));
        expect(causesOf(report.held), JSON.stringify(question)).toEqual(['H1']);
        expect(report.held[0]?.where.question).toBe('q1');
      }
    },
  );
  test(
    's5-Ld-left-out-held: a section written as a diagnosis or as a group that repeats, sections inside a question: held (H1), made up and in every file that has them; a section written as a group, and required on a section: not held, and reported, made up and in every file',
    marks('s5-Ld-left-out-held'),
    () => {
      // Changed for sprint 8 with the project owner's yes (the decisions record, 23 Dec 2026): a section
      // written as a group (S8-Sc) and `required` on a section (S8-Sd) no longer hold a form. The
      // group that repeats, which no row reads, is held as before and now has its own example.
      for (const [key, section] of [
        [GROUP, { type: 'obsGroup', questionOptions: { rendering: 'group', concept: CODED } }],
        [REQUIRED, { required: 'true' }],
      ] as const) {
        const { report } = read(madeUp('a section', [number('q1')], {}, section));
        expect(report.held, key).toEqual([]);
        expect(linesAt(report, key), key).toHaveLength(1);
      }
      for (const section of [
        { type: 'obsGroup', questionOptions: { rendering: 'repeating', concept: CODED } },
        { type: 'diagnosis', id: 'd1', questionOptions: { rendering: 'repeating' } },
      ])
        expect(
          causesOf(read(madeUp('a section', [number('q1')], {}, section)).report.held),
          JSON.stringify(section),
        ).toEqual(['H1']);
      expect(
        read(madeUp('sections', [number('q1', { sections: [] })])).report.held.map((f) => f.cause),
      ).toEqual(['H1']);
      // The files: 7 sections with questionOptions, 3 with required, 1 question with sections.
      const count = { written: 0, required: 0, inQuestion: 0 };
      // Of the ten on sections, the seven that a row reads: 5 groups, and required on 2 plain sections.
      let opened = 0;
      for (const file of formFiles()) {
        const form = JSON.parse(formText(file)) as { pages: { sections: Json[] }[] };
        const sections = form.pages.flatMap((p) => p.sections);
        const written = sections.filter((s) => 'questionOptions' in s).length;
        const required = sections.filter((s) => 'required' in s).length;
        // The question that holds sections has no questionOptions, so it is looked for by its key.
        const inQuestion = sections
          .flatMap((s) => (s['questions'] as Json[] | undefined) ?? [])
          .filter((x) => 'sections' in x).length;
        count.written += written;
        count.required += required;
        count.inQuestion += inQuestion;
        if (written + required + inQuestion === 0) continue;
        const { report } = readFile(file);
        const onSections = settingsOf(file).filter((s) => [GROUP, REQUIRED].includes(s.key));
        for (const setting of onSections.filter((s) => s.opens)) {
          opened += 1;
          expect([file, setting.section, wrongWith(report, setting)]).toEqual([
            file,
            setting.section,
            null,
          ]);
        }
        if (inQuestion > 0 || onSections.some((s) => !s.opens))
          expect([file, causesOf(report.held).includes('H1')]).toEqual([file, true]);
      }
      expect(opened).toBe(7);
      expect(count).toEqual({ written: 7, required: 3, inQuestion: 1 });
    },
  );
  // L16 (`readonly` in small letters) and `disable: "true"` are read since the owner answered, 21 Dec
  // 2026: s5-answered.check.ts holds them (s5-L16-readonly, s5-20c, s5-20d). The check that held them
  // closed until he did, s5-L16-waits, held nothing else and is gone (session 5E-2).
});

/** The forms that open whole on main at bdbcfaf (28, the amendment's part 6). */
const OPEN_TODAY = [
  'poc cardex form v1.0',
  'poc consent form v1.2',
  'poc continuation form v1.0',
  'poc death reporting form v1.0',
  'poc home visit form v1.2',
  'poc interfacility referral form v1.1',
  'poc maternity delivery form v1.0',
  'poc mental health review form v1.1',
  'poc moh 733 nutrition encounter form v1.0',
  'poc newborn admission form v1.0',
  'poc newborn and infant review form v1.0',
  'poc nutrition assessment form v1.0',
  'poc opd death reporting form v1.0',
  'poc otz activity form v1.1',
  'poc otz discontinuation form v1.1',
  'poc otz enrollment form v1.1',
  'poc post moterm form v1.0',
  'poc pre anaesthesia checklist v1.0',
  'poc pre operation checklist clinical form v1.0',
  'poc psychosocial counselling form v1.1',
  'poc sgbv encounter form v1.0',
  'poc surgical safety checklist (sign in) form v1.0',
  'poc surgical safety checklist (sign out) form v1.0',
  'poc tb screening form v1.0',
  'poc triage encounter form v1.0',
  'poc triage encounter form v1.1',
  'poc triage encounter form v1.2',
];
const stillHeld = (names: string[]): [string, unknown][] =>
  names
    .map((name): [string, unknown] => [name, readFile(`${name}.json`).report.held])
    .filter(([, held]) => (held as unknown[]).length > 0);

describe('S5-Le: the census (part 6)', () => {
  test(
    's5-Le-open-stay-open: the 27 forms that open today still open, but for those on the closed list, each for its one hold alone; the counselling form v1.0 is refused, for its question with no id',
    marks('s5-Le-open-stay-open'),
    () => {
      expect(OPEN_TODAY).toHaveLength(27);
      expect(wronglyHeld(OPEN_TODAY.map((name) => `${name}.json`))).toEqual([]);
      const refused = readFile('poc counselling form v1.0.json').report.held;
      expect(refused.map((f) => f.cause)).toEqual(['H8']);
    },
  );
  test(
    's5-Le-misplaced-five: with L1 to L15 read, five more open: lab order v1.3, maternal and perinatal death v1.0, outreach pre follow up v1.1, ward admission v1.0 and its test form v10.0',
    marks('s5-Le-misplaced-five'),
    () => {
      expect(
        stillHeld([
          'poc lab order encounter form v1.3',
          'poc maternal and perinatal death notification form v1.0',
          'poc outreach pre follow up form v1.1',
          'poc ward admission form v1.0',
          'poc ward admission test form v10.0',
        ]),
      ).toEqual([]);
    },
  );
  test(
    's5-Le-vocabulary-four: with !=, || for its value and a last answer for a tick list, four more open: breast and cervical screening v1.0, cancer screening v1.1, maternity labour and delivery v1.0, enhanced adherence v1.1',
    marks('s5-Le-vocabulary-four'),
    () => {
      expect(
        stillHeld([
          'poc breast and cervical cancer screening form v1.0',
          'poc cancer screening form v1.1',
          'poc maternity labour and delivery form v1.0',
          'poc enhanced adherence encounter form v1.1',
        ]),
      ).toEqual([]);
    },
  );
  test(
    "s5-Le-list-counted: part 2's counts are the files': L1 to L15, 155 entries",
    marks('s5-Le-list-counted'),
    () => {
      const counted = countList();
      for (const row of misplacedList)
        expect([row.id, counted[row.id]?.entries, counted[row.id]?.forms.size]).toEqual([
          row.id,
          row.entries,
          row.forms ?? counted[row.id]?.forms.size,
        ]);
      expect(misplacedList.filter((r) => r.id !== 'L16').reduce((n, r) => n + r.entries, 0)).toBe(
        155,
      );
    },
  );
  // Changed by 5H-C as section 18b, item 2 of the design note rules: in a form whose
  // `referencedForms` has entries the closed list is not read, so such a form is left out of both
  // counts; the last lines hold that departure for the one such form of the 125, mdt v1.3.
  test(
    "s5-Le-reported: over the forms that name no sub-form, each of the entries countList finds there (155 less mdt v1.3's) has its one report line, and none is a reason to hold; mdt v1.3, which names sub-forms, is held with H11, and with H1 at each key of the list it uses",
    marks('s5-Le-reported'),
    () => {
      const withSubForms = formFiles().filter(namesSubForms);
      expect(withSubForms).toEqual(['poc mdt form v1.3.json']);
      const readable = formFiles().filter((file) => !namesSubForms(file));
      const total = (counted: ReturnType<typeof countList>): number =>
        Object.entries(counted).reduce((n, [id, row]) => (id === 'L16' ? n : n + row.entries), 0);
      const counted = countList(readable);
      expect(total(counted)).toBe(total(countList()) - total(countList(withSubForms)));
      const expected: Record<string, number> = {};
      for (const [id, { byKey }] of Object.entries(counted))
        if (id !== 'L16')
          for (const [key, n] of Object.entries(byKey)) expected[key] = (expected[key] ?? 0) + n;
      const reported: Record<string, number> = {};
      const held: string[] = [];
      for (const file of readable) {
        const { report } = readFile(file);
        for (const key of Object.keys(expected))
          reported[key] = (reported[key] ?? 0) + linesAt(report, key).length;
        for (const f of report.held)
          // A section written as a group or a diagnosis is not on the list (part 2) and still holds.
          if (
            f.where.key &&
            onClosedList(f.where.key) &&
            !/^pages\.sections\.(type|id)$/.test(f.where.key)
          )
            held.push(`${file}: ${f.where.key}`);
      }
      expect(reported).toEqual(expected);
      expect(held).toEqual([]);

      for (const file of withSubForms) {
        const { report } = readFile(file);
        expect(causesOf(report.held), file).toContain('H11');
        const used = Object.entries(countList([file])).flatMap(([id, { byKey }]) =>
          id === 'L16' ? [] : Object.keys(byKey),
        );
        expect(used.length, `${file} uses no key of the list`).toBeGreaterThan(0);
        const unknown = report.held.filter((f) => f.cause === 'H1').map((f) => f.where.key);
        for (const key of used) expect(unknown, file).toContain(key);
      }
    },
  );
  test(
    's5-Le-key-table: every key of the list has a class of its own in KEY_TABLE: none unknown, each reported',
    marks('s5-Le-key-table'),
    () => {
      const rows = new Map(forms.KEY_TABLE.map((r) => [r.key, r]));
      for (const row of keyTable.filter((r) => onClosedList(r.key)))
        expect([row.key, rows.get(row.key)?.class], row.key).not.toEqual([row.key, 'unknown']);
      for (const key of LIST_KEYS) expect([key, rows.get(key)?.reported]).toEqual([key, true]);
      expect(rows.get(`${Q}.questionOptions.id`)?.class).toBe('notActedOn');
    },
  );
});

/** Whether a form's `referencedForms` has one entry or more (section 18b, item 2). */
function namesSubForms(file: string): boolean {
  const named = (JSON.parse(formText(file)) as { referencedForms?: unknown }).referencedForms;
  return Array.isArray(named) && named.length > 0;
}

/** The checks' own count of the list's entries in the files, by part 2's words. */
function countList(
  files: string[] = formFiles(),
): Record<string, { entries: number; forms: Set<string>; byKey: Record<string, number> }> {
  const out: ReturnType<typeof countList> = {};
  const hit = (id: string, file: string, key: string): void => {
    const row = (out[id] ??= { entries: 0, forms: new Set(), byKey: {} });
    row.entries += 1;
    row.forms.add(file);
    row.byKey[key] = (row.byKey[key] ?? 0) + 1;
  };
  for (const file of files) {
    const form = JSON.parse(formText(file)) as { pages: { sections: Json[] }[] };
    for (const section of form.pages.flatMap((p) => p.sections)) {
      if (section['type'] === 'section') hit('L13', file, 'pages.sections.type');
      if ('id' in section && !('questionOptions' in section)) hit('L13', file, 'pages.sections.id');
      for (const x of writtenQuestions(section['questions'])) {
        const options = x['questionOptions'] as Json;
        for (const [id, key] of [
          ['L1', 'validators'],
          ['L2', 'required'],
          ['L3', 'type'],
          ['L4', 'hide'],
          ['L5', 'readOnly'],
          ['L5', 'readonly'],
          ['L6', 'allowFutureDates'],
          ['L14', 'id'],
        ] as const)
          if (key in options) hit(id, file, `${Q}.questionOptions.${key}`);
        for (const [id, key] of [
          ['L7', 'shownDateOptions'],
          ['L8', 'rows'],
          ['L11', 'validator'],
          ['L16', 'readonly'],
        ] as const)
          if (key in x) hit(id, file, `${Q}.${key}`);
        if ('hideExpressionWhen' in ((x['hide'] as Json | undefined) ?? {}))
          hit('L9', file, `${Q}.hide.hideExpressionWhen`);
        if ('hde' in ((options['shownDateOptions'] as Json | undefined) ?? {}))
          hit('L10', file, `${Q}.questionOptions.shownDateOptions.hde`);
        for (const v of (x['validators'] as Json[] | undefined) ?? [])
          if ('allowFutureDate' in v)
            hit(
              String(v['allowFutureDate']) === 'true' ? 'L15' : 'L12',
              file,
              `${Q}.validators.allowFutureDate`,
            );
      }
    }
  }
  return out;
}

test(
  's5-L-right-forms-open: each made-up form written in the right place opens, so that S5-La compares with a form that is read',
  marks('s5-L-right-forms-open'),
  () => {
    for (const e of ENTRIES) {
      expect(read(madeUp('right', e.right)).report.held, e.id).toEqual([]);
      expect(read(madeUp('right', e.kept)).report.held, `${e.id}, kept`).toEqual([]);
    }
  },
);
