// The sorting of the warnings on made-up forms: scenario 31, the fold, and scenario 32, the shelves
// and the default words (specs/form-checker-rulings.md, second sitting, B2). Written from the
// ruling and the stated interface; the tool's code was not read. Each is on pending.json until the
// sorting is built. What was read into the ruling: docs/form-checker/sorting-checks.md. Every form,
// concept and dictionary is made up.
import { describe, expect, test } from 'vitest';
import type { Json } from '../support/files.js';
import {
  ANSWERS,
  HOLDS,
  LACKED,
  check,
  formOf,
  group,
  madeUpId,
  marks,
  pointerTo,
  question,
  written,
  type Dictionary,
} from '../support/made-up.js';
import {
  SHELVES,
  blocksOf,
  holdsNumber,
  moreIn,
  ofReader,
  placesOf,
  pointersIn,
  pointersOf,
  shelfOf,
  shelved,
  sorted,
  warnings,
  warningsSaid,
  type Block,
  type SortedFault,
} from '../support/shelves.js';
import { checker, only, pointers, run, type Fault, type FormCheck } from '../support/tool.js';
import {
  A_NUMBER,
  CHOICE,
  TICKS,
  alwaysHidden,
  cannotHold,
  emptyFill,
  formWithoutProvider,
  identifierShown,
  ids,
  joined,
  keptElsewhere,
  lengthAsked,
  listOnNumber,
  neitherDaysNorWeeks,
  neverYes,
  noLimit,
  noText,
  notActedOn,
  notOffered,
  numberAsText,
  secondValue,
  spaced,
  ticked,
  twoKeys,
  warnedDictionary,
  weeks,
} from '../support/warned.js';

/**
 * The form with a concept of its own on each question that has one of HOLDS, and the dictionary with
 * each of them held as the first was. The made-up questions were written before kind 5 was built, and
 * give one concept to many: a true `shared-concept` fault beside those a form is made for. So the
 * form is corrected and no line of what a check expects is (rulings, E1).
 */
function apart(form: Json): [Json, Dictionary] {
  const { concepts } = warnedDictionary();
  const own: Record<string, Json> = {};
  const holds = new Set<unknown>(Object.values(HOLDS));
  const copy = JSON.parse(
    JSON.stringify(form, (key, value: unknown) => {
      if (key !== 'questionOptions') return value;
      const options = value as Json;
      const entry = holds.has(options['concept']) && concepts[options['concept'] as string];
      if (!entry) return value;
      const concept = madeUpId(5000 + Object.keys(own).length);
      own[concept] = entry;
      return { ...options, concept };
    }),
  ) as Json;
  return [copy, warnedDictionary(own)];
}

const checked = (form: Json): FormCheck => check(form, warnedDictionary());
const checkedApart = (form: Json): FormCheck => check(...apart(form));
const words = (result: FormCheck): Block => only(blocksOf(checker.printCheck(result)), 'the words');
const at = (result: FormCheck, id: string): SortedFault[] =>
  warnings(result).filter((fault) => fault.where.some((place) => place.id === id));
const idsOf = (fault: SortedFault): (string | undefined)[] => fault.where.map((place) => place.id);

describe('31: one fault for each cause in a form', () => {
  // Catches no fold at all, places dropped or out of order, a place without its rule, and a count
  // that is not that of the places.
  test(
    'fc31-fold: one thing the reader says five times, in two sections and inside a group, is one warning with a count of five and every place in the file’s order, each with its page, section, id, label, pointer and own rule',
    marks('fc31-fold'),
    () => {
      const form = formOf([], {
        pages: [
          {
            label: 'First page',
            sections: [
              { label: 'One', questions: [TICKS, ticked('t1'), ticked('t2', ANSWERS[1])] },
              { label: 'Two', questions: [group('g', HOLDS.nothing, [ticked('t3', ANSWERS[2])])] },
            ],
          },
          {
            label: 'Second page',
            sections: [{ label: 'Three', questions: [ticked('t4', ANSWERS[3]), ticked('t5')] }],
          },
        ],
      });
      const fault = only(ofReader(checked(form)), 'the reader’s warnings');
      expect(fault).toMatchObject({ readerCause: 'P10', facts: { count: 5 } });
      const place = (
        page: string,
        section: string,
        id: string,
        pointer: string,
        answer: string,
      ): Json => ({
        page,
        section,
        id,
        label: `Made-up ${id}`,
        pointer,
        rule: `ticks === '${answer}'`,
      });
      const [a, b, c, d] = ANSWERS as [string, string, string, string];
      expect(fault.where).toEqual([
        place('First page', 'One', 't1', '/pages/0/sections/0/questions/1', a),
        place('First page', 'One', 't2', '/pages/0/sections/0/questions/2', b),
        place('First page', 'Two', 't3', '/pages/0/sections/1/questions/0/questions/0', c),
        place('Second page', 'Three', 't4', '/pages/1/sections/0/questions/0', d),
        place('Second page', 'Three', 't5', '/pages/1/sections/0/questions/1', a),
      ]);
    },
  );

  // Catches a fold by cause alone, a fold by the shelf, and names or figures that keep two apart.
  test(
    'fc31-sentences: two sentences of one cause stay two warnings, and so do two causes; sentences that differ only in a quoted name or a figure are one',
    marks('fc31-sentences'),
    () => {
      const result = checked(
        formOf([
          TICKS,
          CHOICE,
          A_NUMBER,
          ticked('t1'),
          weeks('w1'),
          ticked('t2'),
          weeks('w2'),
          spaced('left'),
          spaced('right'),
          numberAsText('n1', '5'),
          numberAsText('n2', '60'),
          joined('j1'),
          joined('j2'),
        ]),
      );
      expect(
        ofReader(result)
          .map((fault) => [fault.readerCause, ...idsOf(fault)].join(' '))
          .sort(),
      ).toEqual(['P10 t1 t2', 'P10 w1 w2', 'P4 j1 j2', 'P4 n1 n2', 'P9 left  right ']);
    },
  );

  // Catches a place dropped because the question is there already, or its rule with it.
  test(
    'fc31-same-question: three findings at one question are one warning with a count of three and three places, each with its rule',
    marks('fc31-same-question'),
    () => {
      const fault = only(ofReader(checked(formOf([notActedOn('drop', 3)]))), 'the warnings');
      expect(fault.facts?.count).toBe(3);
      expect(fault.where.map((place) => [place.id, place.pointer, place.rule])).toEqual(
        Array(3).fill(['drop', pointerTo(0), `myValue === '${ANSWERS[0]!}'`]),
      );
    },
  );

  // Catches a fold that keeps the first sentence and throws away what the others quoted.
  test(
    'fc31-names-kept: of sentences folded that differ in the name they quote, every name is still in the data of the fault',
    marks('fc31-names-kept'),
    () => {
      const result = checked(formOf([twoKeys('k1'), twoKeys('k2')]));
      const fault = only(ofReader(result), 'the warnings');
      expect(fault.facts?.count).toBe(4);
      for (const key of ['useMostRecentValue', 'autoPopulateWithMostRecentValue'])
        expect(JSON.stringify(fault)).toMatch(new RegExp(`\\b${key}\\b`));
    },
  );

  // Catches a fold of everything the reader says alike, whatever its grade.
  test(
    'fc31-warnings-only: beside a warning that is folded, certain faults with one cause and one sentence stay one each, and so do faults against the dictionary',
    marks('fc31-warnings-only'),
    () => {
      const result = checked(
        formOf([
          TICKS,
          ...ids('t', 4).map((id) => ticked(id)),
          ...ids('kind', 4).map((id) => question(id, 'made-up-kind', HOLDS.number)),
          ...ids('n', 4).map((id) => question(id, 'number', HOLDS.list)),
          ...ids('time', 4).map((id) => question(id, 'time', HOLDS.number)),
        ]),
      );
      expect(ofReader(result).map((fault) => fault.where.length)).toEqual([4]);
      const graver = result.faults.filter((fault) => fault.certainty !== 'warning');
      const each = (grade: string, kind: string): number[] =>
        graver
          .filter((fault) => fault.certainty === grade && fault.kind === kind)
          .map((fault) => fault.where.length);
      expect(each('certain', 'reader')).toEqual([1, 1, 1, 1]);
      expect(each('against the dictionary', 'reader')).toEqual([1, 1, 1, 1]);
      expect(each('against the dictionary', 'answer-kind')).toEqual([1, 1, 1, 1]);
      expect(graver).toHaveLength(12);
    },
  );
});

describe('32: the shelves', () => {
  // Catches a cause on the wrong shelf, a shelf told by cause alone, and the mark on anything else.
  test(
    'fc32-shelves: each cause is on the shelf of the ruling’s table, the reader’s and the kinds of their own; only shelf D carries the mark',
    marks('fc32-shelves'),
    () => {
      const wanted: [string, Json[]][] = [
        [
          'A',
          [
            notActedOn('a1'),
            spaced('a2'),
            alwaysHidden('a3'),
            notOffered('a4'),
            joined('a5'),
            weeks('a6'),
            keptElsewhere('a7'),
            listOnNumber('a8'),
            lengthAsked('a9', 'aNumber'),
          ],
        ],
        ['B', [secondValue('b1'), cannotHold('b2'), identifierShown('b3', 'madeUpLabel')]],
        ['C', [noText('c1'), neverYes('c2')]],
        ['D', [ticked('d1'), noLimit('d2'), numberAsText('d3', '5'), twoKeys('d4')]],
      ];
      const result = checkedApart(
        formWithoutProvider([TICKS, CHOICE, A_NUMBER, ...wanted.flatMap(([, each]) => each)]),
      );
      for (const [shelf, questions] of wanted)
        for (const { id } of questions) {
          const found = at(result, id as string);
          expect(found.length, String(id)).toBeGreaterThan(0);
          expect([...new Set(found.map(shelfOf))], String(id)).toEqual([shelf]);
        }
      const notAsked = result.faults.filter((fault) => fault.kind === 'visit-field-not-asked');
      expect(notAsked.map((fault) => shelfOf(fault as SortedFault))).toEqual(['C']);
    },
  );

  // Catches a sentence nobody has sorted that is put last, dropped, or left where its cause was.
  test(
    'fc32-unknown: a sentence that is not in the table is on shelf A, whatever its cause, and is printed there',
    marks('fc32-unknown'),
    () => {
      const result = checkedApart(
        formOf([
          TICKS,
          ticked('t1'),
          emptyFill('u1'),
          neitherDaysNorWeeks('u2'),
          question('u3', 'number', 'CIEL:5089'),
        ]),
      );
      for (const id of ['u1', 'u2', 'u3']) expect(at(result, id).map(shelfOf), id).toEqual(['A']);
      expect(at(result, 't1').map(shelfOf)).toEqual(['D']);
      expect(pointersIn(words(result).under.A).sort()).toEqual([2, 3, 4].map(pointerTo));
    },
  );
});

/** A form with a warning of many places and one of few on every shelf. */
const everyShelf = (): Json =>
  formWithoutProvider([
    TICKS,
    CHOICE,
    A_NUMBER,
    ...ids('d', 11).map((id) => ticked(id)),
    noLimit('dOne'),
    ...ids('c', 7).map(noText),
    ...ids('b', 6).map(secondValue),
    ...ids('bFew', 2).map(cannotHold),
    ...ids('a', 5).map(alwaysHidden),
    ...ids('aFew', 3).map(spaced),
    listOnNumber('aOne'),
  ]);

describe('32: the words by default, and with --all', () => {
  // Catches shelves out of order, a fourth place, places on shelf C or D, a cut that is not told,
  // and a warning of a lower shelf left out.
  test(
    'fc32-default: shelves A to D in order under WARNINGS; on A and B each warning’s count, its first three places and how many more; on C and D one line for each warning with its count and no place',
    marks('fc32-default'),
    () => {
      const result = checkedApart(everyShelf());
      const { headings, under } = words(result);
      expect(headings).toEqual(['WARNINGS', 'A', 'B', 'C', 'D']);
      const on = shelved(result);
      expect([on.A, on.B, on.C, on.D].map((list) => list.map((f) => f.where.length))).toEqual([
        [1, 5, 3],
        [6, 2],
        expect.arrayContaining([1, 7]),
        [11, 1],
      ]);
      for (const shelf of ['A', 'B'] as const) {
        expect(pointersIn(under[shelf]), shelf).toEqual(
          on[shelf].flatMap((fault) => pointersOf([fault]).slice(0, 3)),
        );
        expect(moreIn(under[shelf]), shelf).toEqual(
          on[shelf].filter((f) => f.where.length > 3).map((f) => f.where.length - 3),
        );
        for (const { where } of on[shelf].filter((f) => f.where.length > 1))
          expect(under[shelf].some((line) => holdsNumber(line, where.length))).toBe(true);
      }
      for (const shelf of ['C', 'D'] as const) {
        expect(under[shelf], shelf).toHaveLength(on[shelf].length);
        expect(pointersIn(under[shelf]), shelf).toEqual([]);
        for (const [i, { where }] of on[shelf].entries())
          if (where.length > 1) expect(holdsNumber(under[shelf][i]!, where.length)).toBe(true);
      }
    },
  );

  // Catches a heading with nothing under it, and one shelf's heading standing for another.
  test(
    'fc32-empty-shelf: a shelf with nothing on it has no heading',
    marks('fc32-empty-shelf'),
    () => {
      const headings = (questions: Json[]): string[] =>
        words(checked(formOf(questions))).headings.filter((name) => name !== 'WARNINGS');
      expect(headings([TICKS, ticked('d')])).toEqual(['D']);
      expect(headings([noText('c'), alwaysHidden('a')])).toEqual(['A', 'C']);
      expect(headings([secondValue('b')])).toEqual(['B']);
    },
  );

  // Catches --all that is refused, that opens some shelves only, or that changes the data; and data
  // that is cut without it.
  test(
    'fc32-all: --all prints every place of every warning on every shelf and cuts nothing; the data is the same with it and without it, and holds every place',
    marks('fc32-all'),
    async () => {
      const files = written(...apart(everyShelf()));
      const given = [files.form, '--dictionary', files.dictionary];
      const [all, data, allData] = await Promise.all([
        run([...given, '--all']),
        run([...given, '--json']),
        run([...given, '--all', '--json']),
      ]);
      expect([all, data, allData].map((r) => [r.code, r.err])).toEqual(Array(3).fill([0, '']));
      expect(allData.out).toBe(data.out);
      const result = only(JSON.parse(data.out) as FormCheck[], 'the report');
      expect(placesOf(warnings(result))).toBe(37);
      const { headings, under } = only(blocksOf(all.out), 'the words');
      expect(headings).toEqual(['WARNINGS', 'A', 'B', 'C', 'D']);
      const on = shelved(result);
      for (const shelf of ['A', 'B', 'C', 'D'] as const) {
        expect(pointersIn(under[shelf]), shelf).toEqual(pointersOf(on[shelf]));
        expect(moreIn(under[shelf]), shelf).toEqual([]);
      }
    },
  );

  // Catches the cut to three put to every fault, a graver fault moved onto a shelf, and notes
  // dropped or counted because warnings are.
  test(
    'fc32-never-cut: beside a warning cut to three places, certain faults and faults against the dictionary are printed with every place, and every note is printed, "not judged" among them',
    marks('fc32-never-cut'),
    () => {
      const form = formOf([
        ...ids('a', 5).map(alwaysHidden),
        ...ids('names', 5).map((id) =>
          question(id, 'text', HOLDS.text, { hide: { hideWhenExpression: 'isEmpty(nobody)' } }),
        ),
        ...ids('kind', 5).map((id) => question(id, 'made-up-kind', HOLDS.text)),
        ...ids('lacked', 5).map((id) => question(id, 'text', LACKED)),
        ...ids('n', 5).map((id) => question(id, 'number', HOLDS.list)),
        question('aStandIn', 'text', HOLDS.standIn),
        question('unknown', 'text', HOLDS.time),
      ]);
      const result = check(
        form,
        warnedDictionary({
          [HOLDS.standIn]: { source: 'stand-in', datatype: 'Text' },
          [HOLDS.time]: { source: 'made-up' },
        }),
      );
      const { under } = words(result);
      expect(moreIn(under.A)).toEqual([2]);
      const graded = (grade: string): Fault[] =>
        result.faults.filter((fault) => fault.certainty === grade);
      for (const [heading, grade] of [
        ['CERTAIN', 'certain'],
        ['AGAINST', 'against the dictionary'],
      ] as const) {
        expect(Math.max(...graded(grade).map((fault) => fault.where.length))).toBe(5);
        expect(pointersIn(under[heading]), heading).toEqual(pointersOf(graded(grade)));
        expect(moreIn(under[heading]), heading).toEqual([]);
      }
      expect(new Set(result.notes.map((note) => note.kind))).toEqual(
        new Set(['stand-in concepts', 'not judged']),
      );
      for (const note of result.notes)
        expect(under.NOTES.filter((line) => line.includes(note.what))).toHaveLength(1);
    },
  );

  // The two faults are written here and given to printCheck: no form has to give them. Catches the
  // cut to three put to shared concepts, and "probably meant" printed out of its place.
  test(
    'fc32-shared-whole: a shared concept is printed with every one of its places, among the warnings of shelf A; one probably meant too, under its own heading after shelf C and before shelf D',
    marks('fc32-shared-whole'),
    () => {
      const result = checkedApart(
        formOf([
          TICKS,
          ...ids('a', 5).map(alwaysHidden),
          ...ids('c', 2).map(noText),
          ...ids('d', 4).map((id) => ticked(id)),
        ]),
      );
      const shared = (from: number, concept: string, probablyMeant: boolean): Fault => ({
        kind: 'shared-concept',
        certainty: 'warning',
        against: 'the file itself',
        meets: 'wrong or lost record',
        where: [0, 1, 2, 3, 4].map((n) => ({
          page: 'Questions',
          section: 'The questions',
          id: `shared${String(from + n)}`,
          label: `Made-up shared${String(from + n)}`,
          pointer: pointerTo(from + n),
        })),
        what: 'Made-up words on a shared concept.',
        why: 'Made-up reason.',
        mend: 'Made-up mending.',
        ...(probablyMeant ? { probablyMeant } : {}),
        facts: { concept },
      });
      const [plain, probable] = [
        shared(100, HOLDS.text, false),
        shared(200, HOLDS.date, true),
      ] as const;
      const { headings, under } = words({
        ...result,
        faults: [plain, ...result.faults, probable],
      });
      expect(headings).toEqual(['WARNINGS', 'A', 'C', 'PROBABLY', 'D']);
      expect(pointersIn(under.A)).toEqual([...pointers([plain]), ...[1, 2, 3].map(pointerTo)]);
      expect(moreIn(under.A)).toEqual([2]);
      expect(pointersIn(under.PROBABLY)).toEqual(pointers([probable]));
      expect(moreIn(under.PROBABLY)).toEqual([]);
    },
  );

  // Catches a line that counts places as warnings, or shelf A's places as its warnings.
  test(
    'fc32-result-line: the result line counts warnings as faults, then says their places and how many may mislead; the graver counts and the result stand as they did',
    marks('fc32-result-line'),
    () => {
      const said = (form: Json): [string, ReturnType<typeof warningsSaid>] => {
        const { result } = words(checkedApart(form));
        return [result.split(': ')[1] ?? '', warningsSaid(result)];
      };
      expect(said(everyShelf())).toEqual(['warnings only', { faults: 9, places: 37, mislead: 3 }]);
      expect(
        said(formOf([...ids('a', 4).map(alwaysHidden), question('x', 'made-up-kind', HOLDS.text)])),
      ).toEqual(['certain faults', { faults: 1, places: 4, mislead: 1 }]);
    },
  );

  // Catches shelf D moved to the notes, or left out when a form's result is worked out.
  test(
    'fc32-result-kept: a form whose only warnings are "how O4 reads this form" still has them among its faults and still reads "warnings only"',
    marks('fc32-result-kept'),
    () => {
      const result = checkedApart(formOf([TICKS, ticked('d1'), ticked('d2'), noLimit('d3')]));
      expect(sorted(result).map((fault) => [fault.certainty, shelfOf(fault)])).toEqual(
        Array(2).fill(['warning', 'D']),
      );
      expect([result.result, result.notes]).toEqual(['warnings only', []]);
      expect(checker.printCheck(result)).toContain(SHELVES.D);
    },
  );
});
