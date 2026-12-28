// The new count's rule of answering, held on made-up forms with the core and no backend, and the two
// lists held against each other (the design note, section 22i, item 3). Written
// from that section; the engine's code was not read.
import { describe, expect, test } from 'vitest';
import type { FormModel, Question } from '../../forms/support/forms.js';
import {
  ANSWER_A,
  ANSWER_B,
  NUMERIC,
  codedQuestion,
  numberQuestion,
} from '../../forms/support/forms.js';
import type { Value } from '../../forms/support/state.js';
import { FIELDS, changed } from '../../forms/support/s6.js';
import { groupOf, opened, seven, type Json } from '../../forms/support/s7.js';
import { hiddenWhen, refusedWhen } from '../../forms/support/s8.js';
import { textQuestion, timeQuestion } from '../../forms/support/s9.js';
import {
  PASSES,
  PHONE,
  PICTURE,
  SENTENCE,
  answerForm,
  sameAnswer,
  triesFor,
  type AnswerFailure,
  type AskedState,
  type Core,
  type Filled,
  type Listed,
} from '../support/answer.js';
import { canBeDatedAsWritten, core, notSent } from '../support/one-form.js';
import { failingList, firstList, openedSinceList, printPage } from '../support/page.js';

const PIECE = { tags: ['piece'] };
const DAYS = { today: '2026-12-24', yesterday: '2026-12-23', visitBegan: '2026-12-21' };
const LISTED: Listed = {
  providers: ['provider-1', 'provider-2'],
  places: ['place-1', 'place-2'],
  drug: ['drug-1', 'drug-2'],
  problem: ['problem-1'],
  diagnosis: ['diagnosis-1', 'diagnosis-2'],
  conceptAnswers: { asked: ['own-1', 'own-2'] },
  datatypes: { counted: 'Numeric', written: 'Text' },
  holds: (concept) => concept !== 'not-held',
};

// ---- One question at a time.

const asQuestion = (kind: string, more: Partial<Question> = {}): Question => ({
  id: 'x',
  label: 'Made up',
  kind,
  save: 'obs',
  valueType: ['checkbox', 'multiCheckbox'].includes(kind) ? 'codedList' : 'coded',
  answers: [],
  settings: {},
  rules: [],
  questions: [],
  ...more,
});
const asked = (more: Partial<AskedState> = {}): AskedState => ({
  address: 'x',
  id: 'x',
  shown: true,
  enterable: true,
  value: null,
  refused: [],
  ...more,
});
const tries = (q: Question, state: Partial<AskedState> = {}): Value[] =>
  triesFor(q, asked(state), LISTED, DAYS);
const five = ['a', 'not-held', 'b', 'c', 'd'].map((concept) => ({
  concept,
  label: concept,
  rules: [],
}));

describe('the tries, in order, by the kind of question', () => {
  const limits = (settings: Json, kind = 'number', dictionary?: Json): Value[] =>
    tries(asQuestion(kind, { settings, ...(dictionary ? { dictionary } : {}) }));
  test(
    'a number: the middle of its limits, the lower, the upper, 1; whole and rounded down, or one decimal place where it takes decimals',
    PIECE,
    () => {
      expect(limits({ min: 0, max: 95 })).toEqual([47, 0, 95, 1]);
      expect(limits({ min: 0, max: 95 }, 'decimal')).toEqual([47.5, 0, 95, 1]);
      expect(limits({ min: 0, max: 1.5, decimalPlaces: 2 })).toEqual([0.7, 0, 1.5, 1]);
      expect(limits({ max: 9 })).toEqual([9, 1]);
      expect(limits({ min: 5 })).toEqual([5, 1]);
      expect(limits({})).toEqual([1]);
    },
  );
  test(
    'its limits are the tighter of the form’s and the dictionary’s, and a concept of whole numbers takes no decimals',
    PIECE,
    () => {
      expect(limits({ min: 0, max: 95 }, 'number', { low: 10, high: 200 })).toEqual([
        52, 10, 95, 1,
      ]);
      expect(limits({ min: 0, max: 5 }, 'decimal', { wholeNumber: true })).toEqual([2, 0, 5, 1]);
    },
  );
  test(
    'a list written in the form: every one, in order, that the question allows and the server holds; one tick at a time where several may be ticked',
    PIECE,
    () => {
      expect(tries(asQuestion('select', { answers: five }))).toEqual(['a', 'b', 'c', 'd']);
      expect(tries(asQuestion('radio', { answers: five }))).toEqual(['a', 'b', 'c', 'd']);
      const list = asQuestion('multiCheckbox', { answers: five });
      expect(tries(list)).toEqual([['a'], ['b'], ['c'], ['d']]);
      expect(tries(list, { greyed: ['a'] })).toEqual([['b'], ['c'], ['d']]);
      const tests = asQuestion('repeating', { save: 'testOrder', answers: five });
      expect(tries(tests, { notOffered: ['a', 'b'] })).toEqual([['c'], ['d']]);
      expect(tries(asQuestion('checkbox', { answers: five.slice(0, 1) }))).toEqual([['a']]);
      const numbered = asQuestion('select', {
        settings: { numberChoices: [4, 3, 2, 1].map((value) => ({ value, label: '' })) },
      });
      expect(tries(numbered)).toEqual([4, 3, 2, 1]);
    },
  );
  test('dates, times, texts and a file', PIECE, () => {
    const three = ['2026-12-23', '2026-12-24', '2026-12-21'];
    expect(tries(asQuestion('date'))).toEqual([...three, '2027-01-23']);
    expect(tries(asQuestion('select', { answers: five }), { address: 'date_x' })).toEqual(three);
    expect(tries(asQuestion('datetime'))).toEqual(['2026-12-23T10:30']);
    expect(tries(asQuestion('time'))).toEqual(['10:30']);
    for (const kind of ['text', 'textarea']) {
      expect(tries(asQuestion(kind, { concept: 'written' }))).toEqual([SENTENCE, '30', PHONE]);
      expect(tries(asQuestion(kind, { concept: 'counted' }))).toEqual(['30']);
    }
    expect(tries(asQuestion('file'))).toEqual([PICTURE]);
  });
  test(
    'what only the server can list, and what it is searched for: its first, and no other',
    PIECE,
    () => {
      const drawn = 'ui-select-extended';
      expect(tries(asQuestion(drawn, { save: 'encounterProvider' }))).toEqual(['provider-1']);
      expect(tries(asQuestion(drawn, { save: 'encounterLocation' }))).toEqual(['place-1']);
      expect(tries(asQuestion(drawn, { save: 'personAttribute' }))).toEqual(['place-1']);
      expect(tries(asQuestion('encounter-location'))).toEqual(['place-1']);
      expect(tries(asQuestion('select-concept-answers', { concept: 'asked' }))).toEqual(['own-1']);
      expect(tries(asQuestion('drug'))).toEqual(['drug-1']);
      expect(tries(asQuestion('problem'))).toEqual(['problem-1']);
      expect(tries(asQuestion('repeating', { save: 'diagnosis' }))).toEqual([['diagnosis-1']]);
      expect(tries(asQuestion('remote-select', { save: 'diagnosis' }))).toEqual(['diagnosis-1']);
    },
  );
  test(
    'the encounter’s date: yesterday and no other where it is drawn as a date and not locked; else nothing',
    PIECE,
    () => {
      const save = 'encounterDatetime';
      expect(tries(asQuestion('date', { save }))).toEqual(['2026-12-23']);
      expect(tries(asQuestion('date', { save }), { enterable: false })).toEqual([]);
      expect(tries(asQuestion('ui-select-extended', { save }))).toEqual([]);
    },
  );
});

// ---- Whole forms, made up, worked out by the core.

const datatypes = { [NUMERIC]: 'Numeric' };
function fillUp(questions: Json[], with_: Partial<Core> = {}): Filled | AnswerFailure {
  return fillForm(opened(seven(questions)).model, with_);
}
const fillForm = (model: FormModel, with_: Partial<Core> = {}): Filled | AnswerFailure =>
  answerForm({
    model,
    core: { ...core, ...with_ },
    listed: { ...LISTED, datatypes, holds: () => true },
    days: DAYS,
    input: { patient: { sex: 'F', birthDate: { year: 1996, month: 9, day: 15 } } },
  });
function filled(questions: Json[]): Filled {
  const got = fillUp(questions);
  if ('cause' in got) throw new Error(JSON.stringify(got));
  return got;
}
const ENCOUNTER = { encDate: '2026-12-23', encProvider: 'provider-1', encLocation: 'place-1' };
const within = (id: string, min: number, max: number, more: Json = {}): Json =>
  changed(numberQuestion(id, more), (q) => {
    Object.assign(q['questionOptions'] as Json, { min: String(min), max: String(max) });
  });

describe('a form answered until nothing new is asked', () => {
  test(
    'every question shown is answered, required or not, in rows and groups too, and the encounter is dated yesterday; the form’s three encounter questions among them',
    PIECE,
    () => {
      const got = filled([
        within('a', 20, 100),
        codedQuestion('b'),
        textQuestion('c'),
        timeQuestion('d'),
        groupOf('g', 'Rows', NUMERIC, [within('e', 10, 20)], 'repeating'),
        groupOf('h', 'Group', NUMERIC, [within('f', 10, 40)]),
      ]);
      const { b, ...others } = Object.fromEntries(got.given);
      expect(others).toEqual({ ...ENCOUNTER, a: 60, c: SENTENCE, d: '10:30', 'e#0': 15, f: 25 });
      expect(typeof b).toBe('string');
      expect([got.day, got.datedTodayOnly]).toEqual(['2026-12-23', false]);
    },
  );
  test(
    'what an answer newly asks is answered on the next pass, and what that asks on the one after',
    PIECE,
    () => {
      const got = filled([
        within('a', 20, 100),
        within('b', 10, 20, hiddenWhen('isEmpty(a)')),
        within('c', 10, 40, hiddenWhen('isEmpty(b)')),
      ]);
      expect(Object.fromEntries(got.given)).toMatchObject({ a: 60, b: 15, c: 25 });
      expect(got.passes).toBe(3);
    },
  );
  test(
    'what stays hidden is not answered, a question inside a hidden group with it; nor what is worked out or locked',
    PIECE,
    () => {
      const got = filled([
        within('a', 20, 100),
        within('b', 10, 20, hiddenWhen('a > 1')),
        { ...groupOf('g', 'Group', NUMERIC, [within('c', 10, 20)]), ...hiddenWhen('a > 1') },
        { ...groupOf('r', 'Rows', NUMERIC, [within('d', 10, 20)], 'repeating'), ...hiddenWhen('a > 1') }, // prettier-ignore
        within('locked', 10, 20, { readonly: 'true' }),
      ]);
      expect([...got.given.keys()].sort()).toEqual(['a', 'encDate', 'encLocation', 'encProvider']);
    },
  );
  test(
    'an answer the question itself refuses gives way to the next try, and one taken stays',
    PIECE,
    () => {
      const got = filled([
        within('a', 20, 100, refusedWhen('myValue === 60', 'not sixty')),
        within('b', 20, 100, refusedWhen('myValue === 60 || myValue === 20', 'neither')),
        within('c', 20, 100),
      ]);
      expect(Object.fromEntries(got.given)).toMatchObject({ a: 20, b: 100, c: 60 });
    },
  );
  test(
    'two answers that exclude each other are not both kept, and a choice passed over is gone back to',
    PIECE,
    () => {
      const [yes, no] = [ANSWER_A, ANSWER_B];
      // Pass by pass: all take yes; treatment turns to no, the plan to no; the plan goes back to yes.
      const got = filled([
        codedQuestion('prophylaxis'),
        codedQuestion('treatment', 'select', refusedWhen(`prophylaxis === '${yes}' && myValue === '${yes}'`, 'both')), // prettier-ignore
        codedQuestion('plan', 'select', refusedWhen(`(treatment === '${yes}' && myValue === '${yes}') || (treatment === '${no}' && myValue === '${no}')`, 'not so')), // prettier-ignore
      ]);
      expect(Object.fromEntries(got.given)).toMatchObject({
        prophylaxis: yes,
        treatment: no,
        plan: yes,
      });
    },
  );
  test(
    'every try refused: the form fails at that question, with the tries and the question’s own words',
    PIECE,
    () => {
      const got = fillUp([textQuestion('a', refusedWhen('!isEmpty(myValue)', 'never'))]);
      expect(got).toEqual({
        cause: 'noAnswerTaken',
        address: 'a',
        tried: [SENTENCE, '30', PHONE],
        said: 'never',
      });
    },
  );
  test(
    'a form that asks something new on every pass fails after twenty, and not before',
    PIECE,
    () => {
      // Each question asks the next: one more than there are passes for, and one that just fits.
      const chain = (length: number): Json[] =>
        Array.from({ length }, (_, i) =>
          within(`q${String(i)}`, 10, 20, i === 0 ? {} : hiddenWhen(`isEmpty(q${String(i - 1)})`)),
        );
      expect(filled(chain(PASSES)).passes).toBe(PASSES);
      expect(fillUp(chain(PASSES + 2))).toMatchObject({ cause: 'neverSettles' });
    },
  );
  test(
    'a date drawn as a list, or locked, or not asked: the form is dated today only, and that is said before it is filled too',
    PIECE,
    () => {
      const dateDrawn = (change: (q: Json) => void): Json =>
        changed(seven([within('a', 10, 20)]), (form) => {
          const pages = form['pages'] as { sections: { questions: Json[] }[] }[];
          const list = pages[0]?.sections[0]?.questions ?? [];
          const at = list.findIndex((q) => q['id'] === 'encDate');
          change(list[at] ?? {});
          if (list[at]?.['gone'] === true) list.splice(at, 1);
        });
      const read = (form: Json): [boolean, Filled | AnswerFailure] => {
        const { model } = opened(form);
        return [canBeDatedAsWritten(model), fillForm(model)];
      };
      const list = read(
        dateDrawn((q) => (q['questionOptions'] = { rendering: 'ui-select-extended' })),
      );
      const none = read(dateDrawn((q) => (q['gone'] = true)));
      for (const [can, got] of [list, none]) {
        expect(can).toBe(false);
        expect(got).toMatchObject({ day: '2026-12-24', datedTodayOnly: true });
      }
      expect(read(dateDrawn(() => undefined))[0]).toBe(true);
    },
  );
  test('the same form gives the same answers on every run', PIECE, () => {
    const once = (): unknown => [...filled([within('a', 20, 100), codedQuestion('b')]).given];
    expect(once()).toEqual(once());
  });
});

// ---- An answer that is given and nowhere in what is sent (S10-Qf).

describe('an answer that is nowhere in what is sent', () => {
  const questions = [within('a', 20, 100), groupOf('g', 'Rows', NUMERIC, [within('b', 10, 20)], 'repeating')]; // prettier-ignore
  const { model } = opened(seven(questions));
  const got = fillForm(model) as Filled;
  const planned = core.planSave(model, got.state, got.answers, FIELDS, {
    day: DAYS.today,
    instant: `${DAYS.today}T09:30:00.000Z`,
  });
  if (!planned.planned) throw new Error(JSON.stringify(planned.stops));
  const { plan } = planned;
  test('nothing is lost: none is named', PIECE, () => {
    expect(notSent(model, plan, got)).toBeUndefined();
  });
  test(
    'an answer, a row’s answer, the place or the day taken out of the plan is named',
    PIECE,
    () => {
      const whole = { ...plan, date: { kind: 'day', sent: got.day } } as typeof plan;
      const but = (more: object): typeof plan => ({ ...whole, ...more });
      const kept = plan.observations.filter((o) => o.question !== 'a');
      expect(notSent(model, but({ observations: kept }), got)).toBe('a');
      const empty = plan.observations.map((o) => (o.members ? { ...o, members: [] } : o));
      expect(notSent(model, but({ observations: empty }), got)).toBe('b#0');
      expect(notSent(model, but({ location: 'elsewhere' }), got)).toBe('encLocation');
      expect(notSent(model, but({ date: { kind: 'day', sent: DAYS.today } }), got)).toBe('encDate');
    },
  );
  test(
    'a second question of the encounter’s place that she answered is named, though the first holds the same place',
    PIECE,
    () => {
      const second = {
        label: 'Another place',
        type: 'encounterLocation',
        id: 'another',
        questionOptions: { rendering: 'ui-select-extended' },
      };
      const { model: two } = opened(seven([second]));
      const filledTwo = fillForm(two) as Filled;
      expect(filledTwo.given.get('another')).toBe(filledTwo.given.get('encLocation'));
      const planTwo = { ...plan, observations: [], date: { kind: 'day', sent: got.day } };
      expect(notSent(two, planTwo as unknown as typeof plan, filledTwo)).toBe('another');
    },
  );
});

test(
  'what is held is what was entered: numbers by value, the same digits as text, a list in any order; nothing else',
  PIECE,
  () => {
    const same: [Value, unknown][] = [[30, 30], [712345, '712345'], ['10:30', '10:30'], [['a'], ['a']], [['a', 'b'], ['b', 'a']]]; // prettier-ignore
    const other: [Value, unknown][] = [[30, 31], [30, null], ['a', undefined], ['', 'a'], ['10:30', '10:31'], [['a'], ['a', 'b']], [['a'], []], [30, '']]; // prettier-ignore
    for (const [entered, held] of same) expect(sameAnswer(entered, held), JSON.stringify([entered, held])).toBe(true); // prettier-ignore
    for (const [entered, held] of other) expect(sameAnswer(entered, held), JSON.stringify([entered, held])).toBe(false); // prettier-ignore
  },
);

// ---- The list, and the page.

describe('the list of forms that fail', () => {
  test(
    'only shrinks: every form on failing.json is on first-count.json, or did not open then and is on opened-since.json, and none twice; its words may move',
    PIECE,
    () => {
      const first = firstList().map((f) => f.form);
      const names = failingList().map((f) => f.form);
      const since = openedSinceList();
      for (const { form, reason } of since) {
        expect(first).not.toContain(form);
        expect(reason.trim()).not.toBe('');
      }
      for (const name of names) expect([...first, ...since.map((o) => o.form)]).toContain(name);
      expect(new Set(names).size).toBe(names.length);
    },
  );
  test('first-count.json is the first run’s: 24 forms', PIECE, () => {
    expect(firstList()).toHaveLength(24);
  });
});
test(
  'the page: its first line, a failing form with its cause and its mark, a cause that has changed, and a form on which the count broke',
  PIECE,
  () => {
    const result = { datedTodayOnly: false, answered: 3, seconds: 1 };
    const failure = { cause: 'notSent', question: 'Q', required: true, words: 'Lost.' } as const;
    const run = {
      inUse: 5,
      open: 4,
      part: false,
      leftOut: [],
      noResult: ['four'],
      seconds: 3,
      results: [
        { form: 'one', failure: null, ...result },
        { form: 'two', failure: null, ...result, datedTodayOnly: true },
        { form: 'three', failure, ...result },
      ],
    };
    const page = printPage(run, [{ form: 'three', ...failure, cause: 'heldAtSave' }]);
    expect(page.split('\n')[0]).toBe(
      '**2 of 4 forms in use that open are filled, saved and read back (of 5 in use). 1 of the 2 are dated today only.**',
    );
    expect(page).toContain('- **three** · `notSent` · Lost. (“Q”, required)');
    expect(page).toContain('- **three** · was `heldAtSave`, is `notSent`');
    expect(page).toContain('neither passed nor failed here:** four.');
    expect(printPage({ ...run, part: true }, []).split('\n')[0]).toMatch(/^Not the whole count/);
  },
);
