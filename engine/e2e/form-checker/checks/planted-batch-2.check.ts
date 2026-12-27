// The checks added at the sitting that planted faults in batch 2's code (specs/form-checker-rulings.md,
// B5): kinds 6, 8, 9, 10, 11, 14 and 15, and the corrections B1a and B1b. Each stands beside the
// checks written before the build and holds what a planted fault showed they do not
// (docs/form-checker/planted-faults-batch-2.md, where each fault has its number). Written from the
// rulings and the how page. Every form, concept and dictionary here is made up.
import { describe, expect, test } from 'vitest';
import type { Json } from '../support/files.js';
import {
  ANSWERS,
  HOLDS,
  VISIT,
  check,
  dictionaryOf,
  formOf,
  listQuestion,
  madeUpId,
  marks,
  pointerTo,
  question,
} from '../support/made-up.js';
import {
  FROM_FILE,
  ofKind,
  only,
  pointers,
  said,
  type Fault,
  type FormCheck,
} from '../support/tool.js';

const certain = { certainty: 'certain', against: FROM_FILE };
const hidden = (rule: string): Json => ({ hide: { hideWhenExpression: rule } });
const number = (id: string, more: Json = {}): Json => question(id, 'number', HOLDS.number, more);
const text = (id: string, more: Json = {}): Json => question(id, 'text', HOLDS.text, more);
const emptyList = (id: string): Json =>
  listQuestion(id, HOLDS.list, { questionOptions: { answers: [] } });
const failsWhen = (rule: string): Json => ({
  validators: [{ type: 'js_expression', failsWhenExpression: rule, message: 'Made up' }],
});
const names = (result: FormCheck): [string[] | undefined, string[]][] =>
  ofKind(result, 'rule-names-missing').map((f) => [
    f.facts?.names,
    f.where.map((place) => place.pointer),
  ]);
const held = (datatype: string): Json => ({ source: 'made-up', datatype });

describe('one finding, one fault', () => {
  // Faults 4 and 4a to 4d. Catches a finding given a kind of its own and listed under `reader` too.
  test(
    'fc-one-finding-one-fault: a made-up form with one fault of each of kinds 6, 8, 10, 11 and 15 has those five faults, each once, and no other',
    marks('fc-one-finding-one-fault'),
    () => {
      const result = check(
        formOf([
          number('misplaced', { rows: 3 }),
          question('malformed', 'text', 'made-up-short-id'),
          text('ruled', hidden('isEmpty(notThere)')),
          emptyList('noAnswers'),
          question('code', 'number', madeUpId(31), failsWhen('myValue.length !== 5')),
        ]),
        dictionaryOf({ 'made-up-short-id': held('Text'), [madeUpId(31)]: held('Numeric') }),
      );
      const list = result.faults.map((f) => [f.kind, f.readerCause ?? '', ...pointers([f])]);
      expect(list.sort()).toEqual([
        ['code-as-number', 'P4', pointerTo(4)],
        ['concept-id-malformed', 'P4', pointerTo(1)],
        ['list-without-source', 'H9', pointerTo(3)],
        ['rule-names-missing', 'P1', pointerTo(2)],
        ['setting-misplaced', 'P3', pointerTo(0)],
      ]);
    },
  );
});

describe('kind 10: rule-names-missing', () => {
  // Faults 1a and 1b. Catches the helpers and the names of the rules' own language that fc14-helpers
  // does not use.
  test(
    'fc14-own-language: arrayContains, isEmpty, includes, myValue, sex and age are not names of questions; one name that is not there, among them, is the only one found',
    marks('fc14-own-language'),
    () => {
      const ruled = (missing: string): Json =>
        formOf([
          listQuestion('chosen'),
          number(
            'ruled',
            failsWhen(`isEmpty(myValue) || myValue > 5 || age < 15 || sex === 'M'${missing}`),
          ),
          text('also', hidden(`arrayContains(['${ANSWERS[0]!}', '${ANSWERS[1]!}'], chosen)`)),
          text('last', hidden(`['${ANSWERS[0]!}'].includes(chosen)`)),
        ]);
      expect(names(check(ruled('')))).toEqual([]);
      expect(names(check(ruled(' || isEmpty(notThere)')))).toEqual([
        [['notThere'], [pointerTo(1)]],
      ]);
    },
  );

  // Faults 2, 18 and 21. Catches one fault for each rule, two names taken for one, and a fault that
  // does not hold the name in its facts.
  test(
    'fc14-each-name: one fault for each name whatever the rules that use it: three rules name `notThere`, one names `NotThere`, one names both `notThere` and `another`: three faults',
    marks('fc14-each-name'),
    () => {
      const result = check(
        formOf([
          text('a', hidden('isEmpty(notThere)')),
          text('b', hidden('notThere > 3')),
          text('c', hidden('isEmpty(NotThere)')),
          text('d', hidden('isEmpty(notThere) || isEmpty(another)')),
        ]),
      );
      expect(names(result)).toEqual([
        [['notThere'], [pointerTo(0), pointerTo(1), pointerTo(3)]],
        [['NotThere'], [pointerTo(2)]],
        [['another'], [pointerTo(3)]],
      ]);
      for (const fault of ofKind(result, 'rule-names-missing'))
        expect(fault).toMatchObject({ ...certain, meets: 'wrong or lost record' });
    },
  );

  // Faults 19 and 20. The reader tells rules first and the short ways after them, so the first
  // question is told last. Catches the short ways left under `reader`, and places in the reader's
  // order.
  test(
    'fc14-short-ways: a name in a short hide, in "required when" and in a rule is one fault, with its places in the order of the file',
    marks('fc14-short-ways'),
    () => {
      const result = check(
        formOf([
          text('a', { hide: { field: 'notThere', value: ['made up'] } }),
          text('b', hidden('isEmpty(notThere)')),
          text('c', {
            required: {
              type: 'conditionalRequired',
              message: 'Made up',
              referenceQuestionId: 'notThere',
              referenceQuestionAnswers: [ANSWERS[0]],
            },
          }),
        ]),
      );
      expect(names(result)).toEqual([[['notThere'], [pointerTo(0), pointerTo(1), pointerTo(2)]]]);
      expect(result.faults.filter((f) => f.kind === 'reader' && f.readerCause === 'P1')).toEqual(
        [],
      );
    },
  );

  // No fault planted: found in the code as built. The grade is told from words that hold the form's
  // own names. Catches a form's name or id taken for the reader's word.
  test(
    'fc14-name-says-dictionary: a missing name, and a malformed id, that has the word "dictionary" in it is a certain fault of the file like any other, and is found with no dictionary given',
    marks('fc14-name-says-dictionary'),
    () => {
      const malformed = 'made-up dictionary id';
      const form = formOf([
        text('a', hidden('isEmpty(dictionaryUsed)')),
        question('b', 'text', malformed),
      ]);
      for (const given of [dictionaryOf({ [malformed]: held('Text') }), { concepts: {} }]) {
        const result = check(form, given);
        expect(only(ofKind(result, 'rule-names-missing'), 'the name')).toMatchObject(certain);
        expect(only(ofKind(result, 'concept-id-malformed'), 'the id')).toMatchObject(certain);
      }
    },
  );
});

describe('kind 8: concept-id-malformed', () => {
  // Faults 8 and 22. Catches a mapping flagged, and an id that is not given in the facts.
  test(
    'fc12-mapping: `CIEL:5089` is not malformed and is still told; an id one character short and one a character long, beside it, are, each with the id as written',
    marks('fc12-mapping'),
    () => {
      const short = HOLDS.text.slice(0, -1);
      const long = `${HOLDS.text}0`;
      const result = check(
        formOf([
          question('mapped', 'text', 'CIEL:5089'),
          question('short', 'text', short),
          question('long', 'text', long),
        ]),
        dictionaryOf(
          Object.fromEntries(['CIEL:5089', short, long].map((id) => [id, held('Text')])),
        ),
      );
      const found = ofKind(result, 'concept-id-malformed');
      expect(found.map((f) => [f.facts?.concept, ...pointers([f])])).toEqual([
        [short, pointerTo(1)],
        [long, pointerTo(2)],
      ]);
      expect(found.map((f) => [/\b35\b/.test(f.what), /\b37\b/.test(f.what)])).toEqual([
        [true, false],
        [false, true],
      ]);
      const mapped = result.faults.filter((f) => f.what.includes('CIEL:5089'));
      expect(mapped.map((f) => [f.kind, f.certainty])).toEqual([['reader', 'warning']]);
    },
  );

  // No fault planted: found in the code as built. The brief for batch 2, step 3: "A short id is
  // caught as a wrong character is."
  test(
    'fc12-wrong-character: an id of 36 characters, one of which no id can have (a question mark, a space), is malformed, certain',
    marks('fc12-wrong-character'),
    () => {
      const wrong = ['?', ' '].map((c) => `${HOLDS.text.slice(0, -2)}${c}1`);
      const result = check(
        formOf(wrong.map((id, i) => question(`q${String(i)}`, 'text', id))),
        dictionaryOf(Object.fromEntries(wrong.map((id) => [id, held('Text')]))),
      );
      const found = ofKind(result, 'concept-id-malformed');
      expect(pointers(found)).toEqual([pointerTo(0), pointerTo(1)]);
      for (const fault of found) expect(fault).toMatchObject(certain);
    },
  );
});

describe('kind 6: setting-misplaced', () => {
  // Fault 10. Catches every P3 sentence taken for a misplaced setting.
  test(
    'fc9-other-settings: an empty limit is still told, a warning and no misplaced setting; `rows` in the wrong place, beside it, is one',
    marks('fc9-other-settings'),
    () => {
      const result = check(
        formOf([
          number('a', { questionOptions: { min: '', max: '' } }),
          question('b', 'number', madeUpId(31), { rows: 3 }),
        ]),
        dictionaryOf({ [madeUpId(31)]: held('Numeric') }),
      );
      expect(pointers(ofKind(result, 'setting-misplaced'))).toEqual([pointerTo(1)]);
      const other = result.faults.filter((f) => pointers([f]).includes(pointerTo(0)));
      expect(other.length).toBeGreaterThan(0);
      expect(
        new Set(other.map((f) => `${f.kind}, ${f.certainty}, ${f.readerCause ?? ''}`)),
      ).toEqual(new Set(['reader, warning, P3']));
    },
  );

  // Faults 23 and 24. Catches a key that no engine reads left under `reader`, and a setting that is
  // the reader's path and not the key.
  test(
    'fc9-setting-named: a key in the wrong place, and one no engine reads, are each certain, with the key itself as the setting',
    marks('fc9-setting-named'),
    () => {
      const result = check(
        formOf([
          number('a', { readonly: true }),
          text('b', {
            validators: [
              {
                type: 'conditionalAnswered',
                message: 'Made up',
                referenceQuestionId: 'a',
                referenceQuestionAnswers: [ANSWERS[0]],
              },
            ],
          }),
        ]),
      );
      const found = ofKind(result, 'setting-misplaced');
      expect(found.map((f) => [f.facts?.setting, ...pointers([f])])).toEqual([
        ['readonly', pointerTo(0)],
        ['referenceQuestionId', pointerTo(1)],
        ['referenceQuestionAnswers', pointerTo(1)],
      ]);
      for (const fault of found)
        expect(fault).toMatchObject({ ...certain, meets: 'nothing a user sees' });
      expect(said(found[0]!)).toContain('readOnly');
    },
  );
});

describe('kind 9: label-is-identifier', () => {
  // Faults 25, 26 and 27. Catches a warning for each place, a page's heading passed over, and words
  // flagged because one of them has a capital in its middle.
  test(
    'fc13-each-label: "madeUpWord" as the heading of a page and of a section and as a label is one warning with three places; "Pressure in mmHg" is none',
    marks('fc13-each-label'),
    () => {
      const word = 'madeUpWord';
      const result = check(
        formOf([], {
          pages: [
            { label: 'Visit', sections: [{ label: 'The visit', questions: VISIT }] },
            {
              label: word,
              sections: [
                {
                  label: word,
                  questions: [
                    text('a', { label: word }),
                    number('b', { label: 'Pressure in mmHg' }),
                  ],
                },
              ],
            },
          ],
        }),
      );
      const fault = only(ofKind(result, 'label-is-identifier'), 'label-is-identifier');
      expect(pointers([fault])).toEqual([
        '/pages/1',
        '/pages/1/sections/0',
        '/pages/1/sections/0/questions/0',
      ]);
      expect(fault).toMatchObject({ certainty: 'warning', meets: 'shown badly' });
    },
  );
});

describe('kind 11: list-without-source', () => {
  // Fault 30. Catches the empty lists of a form folded into one fault: a certain fault is never folded.
  test(
    'fc15-each-list: two lists with no entries and no source are two faults, one at each',
    marks('fc15-each-list'),
    () => {
      const result = check(formOf([emptyList('a'), text('between'), emptyList('b')]));
      expect(ofKind(result, 'list-without-source').map((f) => pointers([f]))).toEqual([
        [pointerTo(0)],
        [pointerTo(2)],
      ]);
    },
  );
});

describe('kind 15: code-as-number', () => {
  // Faults 28 and 29. Catches a warning that does not give the rule, and another sentence about a
  // number taken for this one.
  test(
    'fc-code-rule: the warning gives the rule that asks the length; a rule that compares a number with a text is not one',
    marks('fc-code-rule'),
    () => {
      const rule = 'myValue.length !== 5';
      const result = check(
        formOf([number('code', failsWhen(rule)), text('other', hidden(`code === '5'`))]),
      );
      const fault = only(ofKind(result, 'code-as-number'), 'code-as-number');
      expect(pointers([fault])).toEqual([pointerTo(0)]);
      expect(fault.what).toContain(rule);
      expect(result.faults.filter((f) => pointers([f]).includes(pointerTo(1)))).toHaveLength(1);
    },
  );
});

describe('the grade of a finding with a kind of its own', () => {
  // Fault 13. The answers of `doses` are numbers, so its kind follows the kind of its concept: only
  // where the dictionary says "a list" does the rule compare it with a concept, which is then a
  // malformed one. Catches the grade taken from the table.
  test(
    'fc28-own-kinds: a malformed id that is one only by what the dictionary says of another concept is against the dictionary and not certain; the same id asked of a question is certain',
    marks('fc28-own-kinds'),
    () => {
      const doses = question('doses', 'select', HOLDS.number, {
        questionOptions: {
          answers: [1, 2].map((n) => ({ concept: n, label: `Made-up ${String(n)}` })),
        },
      });
      const malformed = (questions: Json[]): Fault => {
        const given = dictionaryOf({
          [HOLDS.number]: held('Coded'),
          'made-up-short-id': held('Text'),
        });
        return only(ofKind(check(formOf(questions), given), 'concept-id-malformed'), 'the id');
      };
      const rests = malformed([doses, text('ruled', hidden(`doses === 'made-up-short-id'`))]);
      expect(rests.against).toBe('the dictionary given');
      expect(rests.certainty).not.toBe('certain');
      expect(malformed([question('asked', 'text', 'made-up-short-id')])).toMatchObject(certain);
    },
  );
});

describe('B1a: a pointer is never a guess', () => {
  const doubt = (n: number): string =>
    `(One of the ${String(n)} questions with this id in this section; the reader does not say which.)`;

  // Faults 14, 34, 35 and 36. The first of two questions that share an id has two findings of one
  // cause and the second has none; the model shows neither. Catches one put at each, both put at the
  // first alone, the two made one, and the doubt not said.
  test(
    'fc18-cannot-tell: two findings on the first of two questions that share an id: two faults, each with both questions as its places, each saying that the reader does not say which',
    marks('fc18-cannot-tell'),
    () => {
      const key = { madeUpKey: 'made up' };
      const result = check(
        formOf([text('same', { ...key, questionOptions: key }), text('same'), text('other')]),
      );
      const found = result.faults.filter((f) => f.what.includes('madeUpKey'));
      expect(found.map((f) => f.where.map((place) => place.pointer))).toEqual([
        [pointerTo(0), pointerTo(1)],
        [pointerTo(0), pointerTo(1)],
      ]);
      for (const fault of found) {
        expect(fault).toMatchObject(certain);
        expect(fault.what.endsWith(doubt(2)), fault.what).toBe(true);
      }
    },
  );

  // Faults 14, 34 and 35 again, for a finding with a kind of its own.
  test(
    'fc18-cannot-tell-own-kind: a list with no entries and a setting in the wrong place, each on the second of two questions that share an id, are put at both, and say so',
    marks('fc18-cannot-tell-own-kind'),
    () => {
      for (const [kind, second] of [
        ['list-without-source', emptyList('same')],
        ['setting-misplaced', number('same', { rows: 3 })],
      ] as const) {
        const fault = only(ofKind(check(formOf([text('same'), second])), kind), kind);
        expect(pointers([fault])).toEqual([pointerTo(0), pointerTo(1)]);
        expect(fault.what.endsWith(doubt(2)), fault.what).toBe(true);
      }
    },
  );

  // No fault planted: found in the code as built. Two of three questions that share an id have one
  // rule, and it names two questions that are not there. Catches a count of the places given as the
  // count of the questions with the id.
  test(
    'fc18-count-said: where a fault says how many questions have the id in the section, that is how many there are',
    marks('fc18-count-said'),
    () => {
      const rule = hidden('isEmpty(notThere) || isEmpty(another)');
      const result = check(formOf([text('same', rule), text('same', rule), number('same')]));
      const found = ofKind(result, 'rule-names-missing');
      expect(found.map((f) => pointers([f]))).toEqual(Array(2).fill([pointerTo(0), pointerTo(1)]));
      const counts = found.flatMap((f) =>
        [...f.what.matchAll(/One of the (\d+) questions with this id/g)].map((m) => Number(m[1])),
      );
      expect(counts.filter((n) => n !== 3)).toEqual([]);
    },
  );
});

describe('B1b: a visit’s field that is hidden', () => {
  // The date is on the first page. The place and the provider are on the second, each with what is
  // given for it; so are their section and their page. The date's id is not `encDate`.
  const notAsked = (more: {
    place?: Json;
    provider?: Json;
    section?: Json;
    page?: Json;
  }): string[] =>
    ofKind(
      check(
        formOf([], {
          pages: [
            {
              label: 'Visit',
              sections: [{ label: 'The visit', questions: [VISIT[0]!, text('other')] }],
            },
            {
              label: 'Who and where',
              sections: [
                {
                  label: 'The place and the provider',
                  questions: [
                    { ...VISIT[1], ...more.place },
                    { ...VISIT[2], ...more.provider },
                  ],
                  ...more.section,
                },
              ],
              ...more.page,
            },
          ],
        }),
      ),
      'visit-field-not-asked',
    ).flatMap((f) => f.where.map((place) => place.id ?? ''));
  const both = ['visitPlace', 'visitProvider'];

  // Faults 15, 15a, 31, 32 and 37. Catches the word `encDate` looked for, a space that hides the
  // rule, a section's or a page's rule passed over, an always-yes rule passed over, and the second
  // of two fields not told.
  test(
    'fc-hidden-not-asked: hidden once the date is filled, by the date’s own id and with spaces or none, or always hidden, on the question, its section or its page: a warning for each field',
    marks('fc-hidden-not-asked'),
    () => {
      expect(notAsked({ place: hidden('!isEmpty(visitDate)') })).toEqual(['visitPlace']);
      expect(notAsked({ provider: hidden(' ! isEmpty( visitDate ) ') })).toEqual(['visitProvider']);
      expect(notAsked({ place: hidden('true'), provider: hidden('1 === 1') })).toEqual(both);
      for (const rule of ['!isEmpty(visitDate)', '!isEmpty( visitDate )', 'true']) {
        expect(notAsked({ section: hidden(rule) }), `section: ${rule}`).toEqual(both);
        expect(notAsked({ page: hidden(rule) }), `page: ${rule}`).toEqual(both);
      }
    },
  );

  // Faults 15b and 33. W2, W3, W4 and W5 of the ruling, and no rule at all. Catches a field called
  // not asked that is asked on one path, or whose rule is never yes, or that cannot be changed.
  test(
    'fc-hidden-still-asked: hidden until another question is answered, or unless it has one answer, or by a rule that is never yes, or not hidden and never changeable: no warning',
    marks('fc-hidden-still-asked'),
    () => {
      for (const more of [
        {},
        hidden('isEmpty(other)'),
        hidden(`isEmpty(other) || other !== 'made up'`),
        hidden('isEmpty(other) && (false)'),
        { disable: 'true' },
      ])
        expect(notAsked({ place: more, provider: more }), JSON.stringify(more)).toEqual([]);
      for (const rule of ['isEmpty(other)', 'isEmpty(other) && (false)']) {
        expect(notAsked({ section: hidden(rule) }), `section: ${rule}`).toEqual([]);
        expect(notAsked({ page: hidden(rule) }), `page: ${rule}`).toEqual([]);
      }
    },
  );
});
