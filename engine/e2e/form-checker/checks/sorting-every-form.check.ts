// The sorting of the warnings over every one of AMPATH's files, against the 2020 export: scenarios
// 31 and 32 by the checks' own count (specs/form-checker-rulings.md, second sitting, B2). The reader
// is asked what it says of each file, the checks fold and shelve it by the ruling's words
// (support/shelves.ts), and the tool must agree. The command is run twice, side by side. The tool's
// code was not read. Each is on pending.json until the sorting is built.
import { beforeAll, describe, expect, test } from 'vitest';
import { formFiles, formText } from '../../forms/support/forms.js';
import { copyForms } from '../support/files.js';
import { marks } from '../support/made-up.js';
import {
  TABLE,
  UNKNOWN,
  blocksOf,
  foldedOf,
  holdsNumber,
  inOrder,
  moreIn,
  ofReader,
  placesOf,
  pointersIn,
  pointersOf,
  shelfOf,
  shelved,
  shown,
  sorted,
  warnings,
  warningsSaid,
  type Folded,
  type SortedFault,
} from '../support/shelves.js';
import {
  DICTIONARY,
  GRADES,
  checker,
  dataOf,
  newFolder,
  run,
  type FormCheck,
  type Run,
} from '../support/tool.js';

let all: Run;
let checks: FormCheck[];
let words: string;
let folded: Map<string, Folded[]>;

beforeAll(async () => {
  const folder = copyForms(newFolder());
  const [data, everything] = await Promise.all([
    run([folder, ...DICTIONARY, '--json']),
    run([folder, ...DICTIONARY, '--all']),
  ]);
  all = everything;
  checks = dataOf(data.out);
  // What the command prints by default is what printChecks gives (fc-interface).
  words = checker.printChecks(checks);
  folded = new Map(formFiles().map((file) => [file, foldedOf(formText(file))]));
}, 180_000);

const wantedOf = (check: FormCheck): Folded[] => folded.get(check.form.file!)!;
const graded = (check: FormCheck, grade: string): SortedFault[] =>
  sorted(check).filter((fault) => fault.certainty === grade);
const plain = (text: string | undefined): string => (text ?? '').replaceAll(/\s+/g, ' ').trim();

describe('31: the fold, over every file', () => {
  // Catches a cause not folded, two sentences made one, a finding dropped, a place put at another
  // question, a rule lost, and places out of the file's order.
  test(
    'fc31-every-form: file by file, one warning for each cause and sentence of the reader’s, with a place and a rule for each finding, in the file’s order: 314 warnings of 1,626 places',
    marks('fc31-every-form'),
    () => {
      const wantedKeys = (check: FormCheck): string[] =>
        wantedOf(check)
          .map(({ cause, findings }) =>
            JSON.stringify([
              cause,
              findings.length,
              findings
                .map(({ where, ruleText }) =>
                  JSON.stringify([
                    where.page,
                    where.section,
                    where.question ?? '',
                    plain(ruleText),
                  ]),
                )
                .sort(),
            ]),
          )
          .sort();
      const foundKeys = (check: FormCheck): string[] =>
        ofReader(check)
          .map(({ readerCause, where, facts }) =>
            JSON.stringify([
              readerCause,
              facts?.count ?? 1,
              where
                .map((place) =>
                  JSON.stringify([place.page, place.section, place.id ?? '', plain(place.rule)]),
                )
                .sort(),
            ]),
          )
          .sort();
      for (const check of checks) {
        expect(foundKeys(check), check.form.file).toEqual(wantedKeys(check));
        for (const { where } of ofReader(check))
          for (const [i, place] of where.entries())
            if (i > 0)
              expect(
                inOrder(where[i - 1]!.pointer, place.pointer),
                `${check.form.file ?? ''} ${place.pointer}`,
              ).toBe(true);
      }
      const faults = checks.flatMap(ofReader);
      expect([faults.length, placesOf(faults)]).toEqual([314, 1626]);
    },
  );

  // Catches a grade changed by the sorting, a warning dropped or counted twice, and a form told
  // something else than before. A shared concept is left out: that kind comes after the sorting.
  test(
    'fc31-totals: with the warnings folded, the totals are those of before: 737 certain, 50 against the 2020 export, 1,686 warnings (the reader’s by place); and 100, 2, 8 and 15 forms with each result',
    marks('fc31-totals'),
    () => {
      const faults = checks.flatMap(sorted).filter((fault) => fault.kind !== 'shared-concept');
      const [certain, against, warned] = GRADES.map((grade) =>
        faults.filter((fault) => fault.certainty === grade),
      ) as [SortedFault[], SortedFault[], SortedFault[]];
      const reader = warned.filter((fault) => fault.kind === 'reader');
      expect(reader.length).toBeLessThan(placesOf(reader));
      expect([
        certain.length,
        against.length,
        placesOf(reader) + warned.length - reader.length,
      ]).toEqual([737, 50, 1686]);
      expect([certain, against].map(placesOf)).toEqual([960, 50]);
      const results = GRADES.map(() => 0).concat(0);
      for (const check of checks) {
        const grades = sorted(check)
          .filter((fault) => fault.kind !== 'shared-concept')
          .map((fault) => GRADES.indexOf(fault.certainty));
        results[Math.min(...grades, GRADES.length)]! += 1;
      }
      expect(results).toEqual([100, 2, 8, 15]);
    },
  );
});

describe('32: the shelves and the words, over every file', () => {
  // Catches a line of the table left out or on the wrong shelf, and a sentence of no line of it
  // that is anywhere but on shelf A.
  test(
    'fc32-table: each line of the ruling’s table is on its shelf, with the count the ruling gives; a sentence that is in no line is on shelf A',
    marks('fc32-table'),
    () => {
      const counts = new Map<string, number>();
      for (const check of checks)
        for (const { cause, row, shelf, findings } of wantedOf(check)) {
          counts.set(row, (counts.get(row) ?? 0) + findings.length);
          const { page, section, question } = findings[0]!.where;
          const found = ofReader(check).filter(
            (fault) =>
              fault.readerCause === cause &&
              fault.where.length === findings.length &&
              fault.where.some(
                (place) =>
                  place.page === page &&
                  place.section === section &&
                  (place.id ?? '') === (question ?? ''),
              ),
          );
          expect(found.map(shelfOf), `${check.form.file ?? ''}: ${row}`).toContain(shelf);
        }
      expect(Object.fromEntries(counts)).toEqual({
        ...Object.fromEntries(TABLE.map(({ row, count }) => [row, count])),
        [UNKNOWN]: 8,
      });
      const places = { A: 0, B: 0, C: 0, D: 0 };
      for (const check of checks)
        for (const fault of ofReader(check))
          places[shelfOf(fault) as keyof typeof places] += fault.where.length;
      expect(places).toEqual({ A: 366, B: 75, C: 42, D: 1143 });
    },
  );

  // Catches a warning left out of the words, a cut that is not told, a cut of what is never cut, and
  // a shelf printed out of its order.
  test(
    'fc32-default-every-form: in every form’s words each grave fault has every place; shelves A and B have the first three places of each warning and the number of the others; C and D a line and a count for each; every note is there',
    marks('fc32-default-every-form'),
    () => {
      const blocks = blocksOf(words);
      expect(blocks).toHaveLength(formFiles().length);
      let cut = 0;
      for (const [i, check] of checks.entries()) {
        const { headings, under } = blocks[i]!;
        const file = check.form.file;
        const on = shelved(check);
        const wanted = [
          ...(graded(check, 'certain').length > 0 ? ['CERTAIN'] : []),
          ...(graded(check, 'against the dictionary').length > 0 ? ['AGAINST'] : []),
          ...(warnings(check).length > 0 ? ['WARNINGS'] : []),
          ...(['A', 'B', 'C', 'PROBABLY', 'D'] as const).filter((name) => on[name].length > 0),
          ...(check.notes.length > 0 ? ['NOTES'] : []),
        ];
        expect(headings, file).toEqual(wanted);
        expect(pointersIn(under.CERTAIN), file).toEqual(pointersOf(graded(check, 'certain')));
        expect(pointersIn(under.AGAINST), file).toEqual(
          pointersOf(graded(check, 'against the dictionary')),
        );
        for (const shelf of ['A', 'B'] as const) {
          expect(pointersIn(under[shelf]), file).toEqual(
            pointersOf(on[shelf].map((fault) => ({ where: shown(fault) }))),
          );
          const more = on[shelf].map((f) => f.where.length - shown(f).length).filter((n) => n > 0);
          expect(moreIn(under[shelf]), file).toEqual(more);
          cut += more.length;
        }
        for (const shelf of ['C', 'D'] as const) {
          expect(under[shelf], file).toHaveLength(on[shelf].length);
          expect(pointersIn(under[shelf]), file).toEqual([]);
          for (const [n, { where }] of on[shelf].entries())
            if (where.length > 1)
              expect(holdsNumber(under[shelf][n]!, where.length), under[shelf][n]).toBe(true);
        }
        for (const { what } of check.notes)
          expect(plain(under.NOTES.join(' ')), file).toContain(plain(what));
      }
      // So that a report with nothing to cut does not pass.
      expect(cut).toBeGreaterThan(10);
    },
  );

  // Catches --all that leaves out a place, a shelf or a form.
  test(
    'fc32-all-every-form: with --all every place of every fault of every form is in the words, and nothing is said to be left out',
    marks('fc32-all-every-form'),
    () => {
      expect([all.code, all.err]).toEqual([0, '']);
      const blocks = blocksOf(all.out);
      expect(blocks).toHaveLength(checks.length);
      for (const [i, check] of checks.entries()) {
        const { under } = blocks[i]!;
        const on = shelved(check);
        for (const [heading, faults] of [
          ['CERTAIN', graded(check, 'certain')],
          ['AGAINST', graded(check, 'against the dictionary')],
          ['A', on.A],
          ['B', on.B],
          ['C', on.C],
          ['PROBABLY', on.PROBABLY],
          ['D', on.D],
        ] as const) {
          expect(pointersIn(under[heading]), `${check.form.file ?? ''} ${heading}`).toEqual(
            pointersOf(faults),
          );
          expect(moreIn(under[heading]), check.form.file).toEqual([]);
        }
      }
    },
  );

  // Catches a result line or a table that counts places as faults, or shelf A wrongly.
  test(
    'fc32-counts-every-form: each result line says the warnings, their places and how many are on shelf A; the table at the end has one column more, which is that number',
    marks('fc32-counts-every-form'),
    () => {
      const blocks = blocksOf(words);
      const [head = '', ...rows] = (words.split(/^ALL FORMS$/m)[1] ?? '')
        .split('\n')
        .filter(Boolean);
      const known = ['Certain', 'Against the 2020 export', 'Warnings', 'Result', 'Form'];
      const heads = head.split(' | ');
      expect(heads).toHaveLength(known.length + 1);
      expect(heads.filter((name) => known.includes(name))).toEqual(known);
      const added = heads.findIndex((name) => !known.includes(name));
      for (const [i, check] of checks.entries()) {
        const warned = warnings(check);
        const mislead = shelved(check).A.length;
        if (warned.length > 0)
          expect(warningsSaid(blocks[i]!.result), check.form.file).toEqual({
            faults: warned.length,
            places: placesOf(warned),
            mislead,
          });
        const row = rows[i]!.split(' | ');
        expect(row[added], check.form.file).toBe(String(mislead));
        expect(row.filter((_, n) => n !== added)).toEqual([
          String(graded(check, 'certain').length),
          String(graded(check, 'against the dictionary').length),
          String(warned.length),
          check.result,
          check.form.file,
        ]);
      }
      expect(rows.at(-1)).toMatch(/^Total: 125 forms: 737 certain faults, 50 faults against /);
    },
  );
});
