// The command over every one of AMPATH's files, against the 2020 export: scenarios 1, 4 and 5 by
// the checks' own count, 18, 19, 21, 23, 24 and the last sentence of 28 (specs/form-checker.md,
// part 5). It is run five times, side by side, on copies of the files; every check below reads
// those five runs. Written from the spec and the how page; the tool's code was not read.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { beforeAll, describe, expect, test } from 'vitest';
import {
  dictionary,
  formFiles,
  formText,
  formsDir,
  forms,
  type Finding,
} from '../../forms/support/forms.js';
import {
  at,
  copyForms,
  datesDrawnOtherwise,
  filesWhere,
  fingerprints,
  isOneOfTheFive,
  parsed,
  rawQuestions,
  type Json,
} from '../support/files.js';
import { marks } from '../support/made-up.js';
import {
  DICTIONARY,
  EXPORT_NAME,
  FROM_FILE,
  GRADES,
  KINDS,
  MEETS,
  MEETS_WORDS,
  PROBABLY,
  RESULTS,
  dataOf,
  headingOf,
  newFolder,
  ofKind,
  pointers,
  readWords,
  run,
  type Fault,
  type FaultPlace,
  type FormCheck,
  type PrintedFault,
  type Run,
} from '../support/tool.js';
import {
  blocksOf,
  foldedOf,
  holdsNumber,
  moreIn,
  ofReader,
  placesOf,
  pointersIn,
  pointersOf,
  shelved,
  shown,
  warnings,
  type SortedFault,
  type SortedPlace,
} from '../support/shelves.js';

interface Runs {
  folder: string;
  before: Record<string, string>;
  outFile: string;
  data: Run;
  words: Run;
  owners: Run;
  otherData: Run;
  otherWords: Run;
}
let runs: Runs;
let checks: FormCheck[];

beforeAll(async () => {
  const folder = copyForms(path.join(newFolder(), 'forms'));
  const other = copyForms(path.join(newFolder(), 'elsewhere', 'forms'), true);
  const outFile = path.join(newFolder(), 'report.json');
  const before = fingerprints(folder);
  const far = {
    cwd: newFolder(),
    otherMachine: true,
    env: {
      TZ: 'Pacific/Kiritimati',
      LANG: 'tr_TR.UTF-8',
      LC_ALL: 'tr_TR.UTF-8',
      HOME: newFolder(),
    },
  };
  const [data, words, owners, otherData, otherWords] = await Promise.all([
    run([folder, ...DICTIONARY, '--json', '--out', outFile]),
    run([folder, ...DICTIONARY]),
    run([folder, ...DICTIONARY, '--json', '--owners-own']),
    run([other, ...DICTIONARY, '--json'], far),
    run([other, ...DICTIONARY], far),
  ]);
  runs = { folder, before, outFile, data, words, owners, otherData, otherWords };
  checks = existsSync(outFile) ? dataOf(readFileSync(outFile, 'utf8')) : [];
}, 180_000);

const checkOf = (file: string): FormCheck => {
  const found = checks.find((check) => check.form.file === file);
  if (!found) throw new Error(`the report has nothing of ${file}`);
  return found;
};
const filesWith = (kind: string): string[] =>
  formFiles().filter((file) => ofKind(checkOf(file), kind).length > 0);

describe('counts over every file, made by the checks’ own script', () => {
  // Catches a pair left out, a pair called a warning, and a pair seen where there is none.
  test(
    'fc1-every-form: the questions with one of the five pairs are those the checks’ own script finds, in every file; not one is certain',
    marks('fc1-every-form'),
    () => {
      let all = 0;
      for (const file of formFiles()) {
        const mine = rawQuestions(parsed(file)).filter(isOneOfTheFive);
        const found = ofKind(checkOf(file), 'answer-kind').filter((f) => f.certainty !== 'warning');
        expect(pointers(found), file).toEqual(mine.map((q) => q.pointer).sort());
        expect(new Set(found.map((f) => f.certainty)).has('certain'), file).toBe(false);
        all += mine.length;
      }
      // So that a script that finds nothing does not agree with a tool that finds nothing.
      expect(all).toBeGreaterThan(40);
    },
  );

  // Catches a file missed, a tenth flagged, or the wrong question named.
  test(
    'fc4-nine-files: visit-field-kind on exactly the nine files that write the visit’s date as a list, on that question, certain',
    marks('fc4-nine-files'),
    () => {
      const mine = filesWhere((questions) => datesDrawnOtherwise(questions).length > 0);
      expect(mine).toHaveLength(9);
      expect(filesWith('visit-field-kind')).toEqual(mine);
      for (const file of mine) {
        const found = ofKind(checkOf(file), 'visit-field-kind');
        expect(pointers(found), file).toEqual(
          datesDrawnOtherwise(rawQuestions(parsed(file))).map((q) => q.pointer),
        );
        for (const fault of found)
          expect(fault, file).toMatchObject({
            certainty: 'certain',
            against: FROM_FILE,
            meets: 'wrong or lost record',
          });
      }
    },
  );

  // Catches a question with no id that is missed, and one with an id that is flagged.
  test(
    'fc5-every-form: every question that takes an answer and has no id is a no-id fault, and nothing that has an id is',
    marks('fc5-every-form'),
    () => {
      let all = 0;
      for (const file of formFiles()) {
        const none = rawQuestions(parsed(file)).filter((q) => (q.id ?? '').trim() === '');
        const found = pointers(ofKind(checkOf(file), 'no-id'));
        const answered = none.filter((q) => q.type === 'obs').map((q) => q.pointer);
        expect(found, file).toEqual(expect.arrayContaining(answered));
        expect(
          none.map((q) => q.pointer),
          file,
        ).toEqual(expect.arrayContaining(found));
        expect(new Set(found).size, file).toBe(found.length);
        all += answered.length;
      }
      expect(all).toBeGreaterThan(5);
    },
  );
});

// ---- 18. The reader's findings, each looked for by its cause and its place, never by its words:
// a later batch may put a finding under a kind of its own and word it afresh, or make one fault of
// many findings with every place kept.

/** What a fault or a note of the checker carries of the reader's: its cause, its kind, its place. */
interface Carried {
  cause: string;
  kind: string;
  place: FaultPlace;
}
const carriedBy = (faults: Fault[]): Carried[] =>
  faults.flatMap((f) =>
    f.where.map((place) => ({ cause: f.readerCause ?? '', kind: f.kind, place })),
  );
const placeOf = ({ cause, where }: Finding): string =>
  JSON.stringify([cause, where.page, where.section, where.question]);
/** The findings with no fault of their own among those carried: as many as the reader has of one
 *  cause at one place, or a kind of the checker's own that has taken that cause and place over. */
function notCarried(findings: Finding[], carried: Carried[]): string[] {
  const groups = new Map<string, Finding[]>();
  for (const f of findings) groups.set(placeOf(f), [...(groups.get(placeOf(f)) ?? []), f]);
  return [...groups].flatMap(([key, group]) => {
    const { cause, where } = group[0]!;
    const here = carried.filter(
      (c) =>
        c.cause === cause &&
        (where.page === undefined || c.place.page === where.page) &&
        (where.section === undefined || c.place.section === where.section) &&
        (where.question === undefined || (c.place.id ?? '') === where.question),
    );
    return here.length >= group.length || here.some((c) => c.kind !== 'reader')
      ? []
      : [`${key}: ${String(group.length)} by the reader, ${String(here.length)} in the list`];
  });
}
/** The reader's one line for questions with no id: the checker says it once for each (kind 3). */
const isNoIdLine = (f: Finding): boolean =>
  f.cause === 'H8' && /^(The id "" is on|A question has no id)/.test(f.what);

/** The same form against dictionaries that say other things: what the reader then no longer finds
 *  rested on the dictionary. This is the checks' own reading of "rests on the dictionary". */
const otherDictionaries = (() => {
  const ids = Object.keys((dictionary as { concepts: Json }).concepts);
  const all = (datatype: string): Json => ({
    concepts: Object.fromEntries(ids.map((id) => [id, { source: 'made-up', datatype }])),
  });
  return [{ concepts: {} }, all('Numeric'), all('Text')];
})();
const whole = (f: Finding): string => JSON.stringify([f.cause, f.where, f.what, f.ruleText]);

describe('18: the reader’s findings are all there', () => {
  // Catches a cause dropped, one finding of many dropped, and one put at another question.
  test(
    'fc18-none-lost: file by file, every finding of the reader is in the list, as a fault or a note, with its cause and its place',
    marks('fc18-none-lost'),
    () => {
      const lost: string[] = [];
      const causes = new Set<string>();
      for (const file of formFiles()) {
        const { report } = forms.readForm(formText(file), dictionary);
        const { faults, notes } = checkOf(file);
        const carried = [
          ...carriedBy(faults),
          ...notes.map((n) => ({
            cause: n.readerCause ?? '',
            kind: 'reader',
            place: { pointer: '' },
          })),
        ];
        const findings = [...report.held, ...report.reported];
        lost.push(
          ...notCarried(
            findings.filter((f) => !isNoIdLine(f)),
            carried,
          ).map((l) => `${file}: ${l}`),
        );
        if (
          findings.some(isNoIdLine) &&
          !faults.some((f) => f.kind === 'no-id' && f.readerCause === 'H8')
        )
          lost.push(`${file}: the line of no id`);
        if (notes.filter((n) => n.kind === 'not judged').length < report.notBuilt.length)
          lost.push(`${file}: a part not built`);
        for (const f of findings) causes.add(f.cause);
      }
      expect(lost).toEqual([]);
      // The causes AMPATH's files show, so that an empty report does not pass.
      expect(causes.size).toBeGreaterThan(14);
    },
  );

  // Catches a finding of the reader that rests on the dictionary and is called certain, whatever
  // its cause: the reader is asked again with other dictionaries.
  test(
    'fc18-none-certain: no finding of the reader that rests on the dictionary is certain',
    marks('fc18-none-certain'),
    () => {
      const wrong: string[] = [];
      let resting = 0;
      for (const file of formFiles()) {
        const text = formText(file);
        const { report } = forms.readForm(text, dictionary);
        const findings = [...report.held, ...report.reported].filter(
          (f) => f.cause !== 'P11' && !isNoIdLine(f),
        );
        const others = otherDictionaries.map((other) => {
          const again = forms.readForm(text, other).report;
          return new Set([...again.held, ...again.reported].map(whole));
        });
        const rests = findings.filter((f) => others.some((other) => !other.has(whole(f))));
        const against = checkOf(file).faults.filter(
          (f) => f.against !== FROM_FILE && f.certainty !== 'certain',
        );
        resting += rests.length;
        wrong.push(...notCarried(rests, carriedBy(against)).map((l) => `${file}: ${l}`));
      }
      expect(wrong).toEqual([]);
      expect(resting).toBeGreaterThan(20);
    },
  );

  // Catches a finding put at the first of two questions it could be about. Three questions of
  // telecare v1.4 have no kind; two of them lie in one section and neither has an id.
  test(
    'fc18-right-question: telecare v1.4: each question with no kind has its own finding, at its own place in the file',
    marks('fc18-right-question'),
    () => {
      const file = 'poc telecare form v1.4.json';
      const without = rawQuestions(parsed(file)).filter((q) => q.rendering === undefined);
      const found = checkOf(file).faults.filter((f) => f.readerCause === 'H2');
      expect(without).toHaveLength(3);
      expect(pointers(found)).toEqual(without.map((q) => q.pointer));
    },
  );
});

describe('19, 21: what the command leaves alone', () => {
  // Catches an exit code that follows what was found.
  test(
    'fc19-exit-0: exit code 0 over every file, with certain faults among them, in words and in data, and under --owners-own',
    marks('fc19-exit-0'),
    () => {
      const { data, words, owners } = runs;
      expect([data, words, owners].map((r) => [r.code, r.err])).toEqual(Array(3).fill([0, '']));
      expect(checks.map((check) => check.form.file)).toEqual(formFiles());
      expect(checks.some((check) => check.result === 'certain faults')).toBe(true);
      expect(dataOf(owners.out)).toHaveLength(formFiles().length);
    },
  );

  // Catches a tool that mends a form, or tidies its file.
  test(
    'fc19-forms-unchanged: every form file is byte for byte what it was, and none was added or taken away',
    marks('fc19-forms-unchanged'),
    () => {
      expect(fingerprints(runs.folder)).toEqual(runs.before);
      const kept = Object.fromEntries(
        Object.entries(fingerprints(formsDir)).filter(([name]) => name.endsWith('.json')),
      );
      expect(kept).toEqual(runs.before);
    },
  );

  // Catches a second file written: a copy, a cache, a log.
  test(
    'fc19-only-out: no file is written but the one named by --out, none without --out, and no program is started',
    marks('fc19-only-out'),
    () => {
      const acts = (r: Run): string[] =>
        r.acts.filter((a) => a.act !== 'network').map((a) => `${a.act} ${a.what}`);
      expect([...new Set(acts(runs.data))]).toEqual([`write ${runs.outFile}`]);
      for (const r of [runs.words, runs.owners, runs.otherData, runs.otherWords])
        expect(acts(r)).toEqual([]);
    },
  );

  // Catches any request at all, a refused one too: support/watch.mjs writes it down before it
  // refuses it (fc21-watch shows that it does).
  test(
    'fc21-no-request: with no --server, on a machine that refuses the network, no request is attempted over every file',
    marks('fc21-no-request'),
    () => {
      for (const r of [runs.data, runs.words, runs.owners, runs.otherData, runs.otherWords]) {
        expect(r.code).toBe(0);
        expect(r.acts.filter((a) => a.act === 'network')).toEqual([]);
      }
    },
  );
});

describe('23: the same list every time', () => {
  // Catches an order that follows the folder's listing, a date, a language, a path or chance.
  test(
    'fc23-other-machine: another computer, folder, clock, language and listing order give the same words and data, character for character',
    marks('fc23-other-machine'),
    () => {
      expect(runs.otherData.out).toBe(readFileSync(runs.outFile, 'utf8'));
      expect(runs.otherWords.out).toBe(runs.words.out);
    },
  );

  // Catches a list in the reader's order, or one that buries what stops a nurse. Neither page says
  // whether a section comes before its own questions, so a place inside another is not judged.
  test(
    'fc23-order: faults come by grade, then by what a user meets, then by the form’s order',
    marks('fc23-order'),
    () => {
      const inFile = (pointer: string): number[] =>
        pointer
          .split('/')
          .filter((part) => /^\d+$/.test(part))
          .map(Number);
      const before = (a: number[], b: number[]): number => {
        if (a.length === 0 || b.length === 0) return a.length - b.length;
        for (let i = 0; i < Math.min(a.length, b.length); i++)
          if (a[i] !== b[i]) return a[i]! - b[i]!;
        return 0;
      };
      const order = (a: Fault, b: Fault): number =>
        GRADES.indexOf(a.certainty) - GRADES.indexOf(b.certainty) ||
        Number(a.probablyMeant ?? false) - Number(b.probablyMeant ?? false) ||
        MEETS.indexOf(a.meets) - MEETS.indexOf(b.meets) ||
        before(inFile(a.where[0]!.pointer), inFile(b.where[0]!.pointer));
      for (const check of checks)
        for (const [i, fault] of check.faults.entries())
          if (i > 0)
            expect(
              order(check.faults[i - 1]!, fault),
              `${check.form.file ?? ''}: ${fault.what}`,
            ).toBeLessThanOrEqual(0);
    },
  );
});

describe('24: the data and the words', () => {
  const plain = (text: string | undefined): string => (text ?? '').replaceAll(/\s+/g, ' ').trim();
  const count = (n: number, one: string, rest = ''): string =>
    `${String(n)} ${one}${n === 1 ? '' : 's'}${rest}`;
  const counts = (list: Fault[]): string => {
    const n = (grade: string): number => list.filter((f) => f.certainty === grade).length;
    return [
      count(n('certain'), 'certain fault'),
      count(n('against the dictionary'), 'fault', ` against ${EXPORT_NAME}`),
      count(n('warning'), 'warning'),
    ].join(', ');
  };
  const placeSaid = (place: FaultPlace): string =>
    [
      ...(place.page === undefined ? [] : [`page "${place.page}"`]),
      ...(place.section === undefined ? [] : [`section "${place.section}"`]),
      ...(place.id !== undefined
        ? [`id ${place.id}`]
        : place.label !== undefined
          ? [`label "${place.label}"`]
          : []),
      place.pointer === '' ? 'at the whole file' : `at ${place.pointer}`,
    ].join(', ');
  const expected = (fault: Fault, number: number): PrintedFault => ({
    heading: fault.probablyMeant ? PROBABLY : headingOf(fault.certainty, EXPORT_NAME),
    number,
    first: `${MEETS_WORDS[fault.meets] ?? '?'}: ${
      fault.where[0]?.label === undefined ? 'the form' : `"${fault.where[0].label}"`
    }`,
    fields: {
      Kind: [
        fault.kind +
          (fault.readerCause === undefined ? '' : ` (the reader's cause ${fault.readerCause})`),
      ],
      Where: fault.where.map(placeSaid),
      ...(fault.facts?.setting === undefined ? {} : { Key: [fault.facts.setting] }),
      What: [fault.what],
      Why: [fault.why],
      Mend: [fault.mend],
    },
  });
  const graded = (check: FormCheck, grade: string): boolean =>
    check.faults.some((fault) => fault.certainty === grade);
  const flat = (fault: PrintedFault): string => {
    const fields = ['Kind', 'Where', 'Key', 'What', 'Why', 'Mend'].map((name) =>
      (fault.fields[name] ?? []).map(plain),
    );
    return JSON.stringify([fault.heading, fault.number, plain(fault.first), fields]);
  };

  // Holds until the sorting is built; removed by the sorting's builder in the same change that turns
  // the new `fc24-same-faults` green, and by nobody else.
  // Catches a fault printed and left out of the data, or in the data and not printed; a fault under
  // another grade's heading; a place, a cause or a sentence that differs between the two.
  test(
    'fc24-same-faults-before-sorting: for every form, each fault of the data is in the words once, under the heading of its grade, with the same places and sentences, and nothing else is; each note too',
    marks('fc24-same-faults-before-sorting'),
    () => {
      const { forms: printed } = readWords(runs.words.out);
      expect(printed).toHaveLength(checks.length);
      for (const [i, check] of checks.entries()) {
        const block = printed[i]!;
        const numbers = new Map<string, number>();
        const wanted = check.faults.map((fault) => {
          const { heading } = expected(fault, 0);
          numbers.set(heading, (numbers.get(heading) ?? 0) + 1);
          return flat(expected(fault, numbers.get(heading)!));
        });
        expect(block.faults.map(flat), check.form.file).toEqual(wanted);
        expect(block.notes.map(plain), check.form.file).toEqual(
          check.notes.map((note) => plain(note.what)),
        );
        expect(block.headings, check.form.file).toEqual([
          ...numbers.keys(),
          ...(check.notes.length > 0 ? ['NOTES'] : []),
        ]);
      }
    },
  );

  // Holds until the sorting is built; removed by the sorting's builder in the same change that turns
  // the new `fc24-counts` green, and by nobody else.
  // Catches counts that are not those of the list, and a report that does not say whose dictionary
  // it read or that no form was changed.
  test(
    'fc24-counts-before-sorting: each form’s result line, and the table that ends the report, count the faults of the data by grade',
    marks('fc24-counts-before-sorting'),
    () => {
      const { forms: printed, table } = readWords(runs.words.out);
      for (const [i, check] of checks.entries()) {
        const { lines, title } = printed[i]!;
        expect(title).toContain(check.form.name);
        expect(lines['File']).toBe(check.form.file);
        expect(lines['Checked against']).toBe(
          `${EXPORT_NAME}. Not the form owner's own dictionary.`,
        );
        expect(lines['Result']).toBe(
          `${check.result}: ${counts(check.faults)}. Not changed: this tool never edits a form.`,
        );
      }
      const all = checks.flatMap((check) => check.faults);
      const n = (list: Fault[], grade: string): string =>
        String(list.filter((f) => f.certainty === grade).length);
      expect(table).toEqual([
        'Certain | Against the 2020 export | Warnings | Result | Form',
        ...checks.map(({ faults, result, form }) =>
          [...GRADES.map((grade) => n(faults, grade)), result, form.file].join(' | '),
        ),
        `Total: ${String(checks.length)} forms: ${counts(all)}.`,
      ]);
    },
  );

  // ---- The two checks above as ruling B2 changes them (specs/form-checker-rulings.md, second
  // sitting). docs/form-checker/fc24-changed-for-sorting.md has the before and the after of each.

  const SHELF_NAMES = ['A', 'B', 'C', 'D', 'PROBABLY'] as const;
  /** The words without what stands under WARNINGS: what the ruling leaves as it was. */
  const withoutWarnings = (words: string): string =>
    words.replaceAll(/^WARNINGS$[\s\S]*?(?=^NOTES$|^Form check: |^ALL FORMS$|(?![\s\S]))/gm, '');
  /** A `Where:` line once the sorting is built: the line of today, whole, then which answer the
   *  place is for (sixth sitting, F5). `placeSaid` is the check above's and stays as it is. */
  const placeSaidSorted = (place: SortedPlace): string => {
    const { answer } = place;
    if (answer === undefined) return placeSaid(place);
    const label = answer.label === undefined ? '' : ` "${answer.label}"`;
    return `${placeSaid(place)}, answer${label} at ${answer.pointer}`;
  };
  const expectedSorted = (fault: SortedFault, number: number): PrintedFault => {
    const said = expected(fault, number);
    return { ...said, fields: { ...said.fields, Where: fault.where.map(placeSaidSorted) } };
  };
  /** Where each text stands, one after the other; it throws at the first that is not there. */
  const inTurn = (words: string, texts: string[], what: string): [number, number][] => {
    let from = 0;
    return texts.map((text) => {
      const start = words.indexOf(text, from);
      if (start < 0) throw new Error(`${what}: not printed, or not in its turn: ${text}`);
      from = start + text.length;
      return [start, from];
    });
  };

  // Catches what the check above catches, but for the places the ruling cuts: a grave fault that is
  // shortened, left out or under another heading, by default or with --all; a warning under another
  // shelf's heading, printed twice or left out; a place dropped from the data; and with --all a
  // place, a cause or a sentence that differs between the words and the data.
  test(
    'fc24-same-faults: for every form, every place of every fault is in the data; certain faults, faults against the dictionary and notes are printed whole, as the data has them; each warning is under its shelf’s heading once, with the places the ruling prints; with --all every place and every sentence of it is in the words; and nothing else is',
    marks('fc24-same-faults'),
    async () => {
      // The data: a place for each finding of the reader's, and as many of the others as ever.
      for (const check of checks) {
        const spot = (...parts: (string | undefined)[]): string =>
          JSON.stringify(parts.map((part) => part ?? ''));
        expect(
          ofReader(check)
            .flatMap((fault) => fault.where.map((p) => spot(p.page, p.section, p.id)))
            .sort(),
          check.form.file,
        ).toEqual(
          foldedOf(formText(check.form.file!))
            .flatMap(({ findings }) =>
              findings.map(({ where: w }) => spot(w.page, w.section, w.question)),
            )
            .sort(),
        );
      }
      const all = checks.flatMap((check) => check.faults);
      expect(
        GRADES.slice(0, 2).map((grade) => placesOf(all.filter((f) => f.certainty === grade))),
      ).toEqual([1043, 50]);

      const everything = await run([runs.folder, ...DICTIONARY, '--all']);
      for (const [name, words] of [
        ['by default', runs.words.out],
        ['with --all', everything.out],
      ] as const) {
        const { forms: printed } = readWords(withoutWarnings(words));
        const blocks = blocksOf(words);
        expect([printed.length, blocks.length], name).toEqual([checks.length, checks.length]);
        for (const [i, check] of checks.entries()) {
          const file = `${check.form.file ?? ''}, ${name}`;
          // The certain faults, those against the dictionary, and the notes: as before, whole.
          const block = printed[i]!;
          const numbers = new Map<string, number>();
          const wanted = check.faults
            .filter((fault) => fault.certainty !== 'warning')
            .map((fault) => {
              const { heading } = expectedSorted(fault, 0);
              numbers.set(heading, (numbers.get(heading) ?? 0) + 1);
              return flat(expectedSorted(fault, numbers.get(heading)!));
            });
          expect(block.faults.map(flat), file).toEqual(wanted);
          expect(block.notes.map(plain), file).toEqual(check.notes.map((note) => plain(note.what)));
          expect(block.headings, file).toEqual([
            ...numbers.keys(),
            ...(check.notes.length > 0 ? ['NOTES'] : []),
          ]);

          // The warnings: each under its shelf's heading, in the data's order, and nothing else.
          const { headings, under } = blocks[i]!;
          const on = shelved(check);
          expect(Object.values(on).flat(), file).toHaveLength(warnings(check).length);
          expect(headings, file).toEqual([
            ...(graded(check, 'certain') ? ['CERTAIN'] : []),
            ...(graded(check, 'against the dictionary') ? ['AGAINST'] : []),
            ...(graded(check, 'warning') ? ['WARNINGS'] : []),
            ...(['A', 'B', 'C', 'PROBABLY', 'D'] as const).filter((shelf) => on[shelf].length > 0),
            ...(check.notes.length > 0 ? ['NOTES'] : []),
          ]);
          expect(pointersIn(under.WARNINGS), file).toEqual([]);
          for (const shelf of SHELF_NAMES) {
            const faults = on[shelf];
            const inFull = name === 'with --all';
            const oneLine = !inFull && (shelf === 'C' || shelf === 'D');
            const places = (fault: SortedFault): SortedPlace[] =>
              inFull ? fault.where : oneLine ? [] : shown(fault);
            const lines = under[shelf];
            const text = plain(lines.join('\n'));
            expect(pointersIn(lines), `${file}, ${shelf}`).toEqual(
              pointersOf(faults.map((fault) => ({ where: places(fault) }))),
            );
            const stands = inTurn(
              text,
              faults.flatMap((fault) =>
                places(fault).map((place) => plain(placeSaidSorted(place))),
              ),
              `${file}, ${shelf}`,
            );
            // How many places are not printed is always said: after three, or as the line's count.
            expect(moreIn(lines), `${file}, ${shelf}`).toEqual(
              oneLine
                ? []
                : faults.map((f) => f.where.length - places(f).length).filter((n) => n > 0),
            );
            if (oneLine) {
              expect(lines, `${file}, ${shelf}`).toHaveLength(faults.length);
              for (const [n, { where }] of faults.entries())
                if (where.length > 1)
                  expect(holdsNumber(lines[n]!, where.length), `${file}: ${lines[n]!}`).toBe(true);
            }
            if (!inFull) continue;
            // The rest of a warning stands between the last place of the one before it and the first
            // place of the one after. How it is laid out there the ruling does not say.
            let first = 0;
            for (const fault of faults) {
              const next = first + fault.where.length;
              const around = text.slice(
                first === 0 ? 0 : stands[first - 1]![1],
                stands[next]?.[0] ?? text.length,
              );
              first = next;
              const { first: opening, fields } = expected(fault, 0);
              for (const said of [
                opening,
                ...['Kind', 'Key', 'What', 'Why', 'Mend'].flatMap((field) => fields[field] ?? []),
              ])
                expect(around, `${file}, ${shelf}`).toContain(plain(said));
            }
          }
        }
      }
      expect([everything.code, everything.err]).toEqual([0, '']);
    },
  );

  // Catches what the check above catches, in the ruling's words: counts that are not those of the
  // list, places counted as warnings, and shelf A counted wrongly or by its places.
  test(
    'fc24-counts: each form’s result line counts the faults of the data by grade, then says the warnings’ places and how many may mislead; the table that ends the report has the five columns it had, and one more for the warnings of shelf A',
    marks('fc24-counts'),
    () => {
      const { forms: printed, table } = readWords(runs.words.out);
      const mislead = (check: FormCheck): number => shelved(check).A.length;
      /** The counts as before, then the places, then shelf A: every way the ruling's words allow. */
      const ruled = (list: Fault[], onA: number): string[] => {
        const places = placesOf(list.filter((fault) => fault.certainty === 'warning'));
        const words = places === 1 ? ['1 place', '1 places'] : [`${String(places)} places`];
        return words.flatMap((said) => [
          `${counts(list)} (${said}), ${String(onA)} of them may mislead a user or lose what was entered`,
          // Where none may mislead, that part may be left out.
          ...(onA === 0 ? [`${counts(list)} (${said})`] : []),
        ]);
      };
      expect(printed).toHaveLength(checks.length);
      for (const [i, check] of checks.entries()) {
        const { lines, title } = printed[i]!;
        expect(title).toContain(check.form.name);
        expect(lines['File']).toBe(check.form.file);
        expect(lines['Checked against']).toBe(
          `${EXPORT_NAME}. Not the form owner's own dictionary.`,
        );
        expect(
          // With no warning there is no place to say, and the line is as it was (fc26-clean).
          (graded(check, 'warning')
            ? ruled(check.faults, mislead(check))
            : [counts(check.faults)]
          ).map((said) => `${check.result}: ${said}. Not changed: this tool never edits a form.`),
          check.form.file,
        ).toContain(lines['Result']);
      }

      const all = checks.flatMap((check) => check.faults);
      const n = (list: Fault[], grade: string): string =>
        String(list.filter((f) => f.certainty === grade).length);
      const known = 'Certain | Against the 2020 export | Warnings | Result | Form';
      const heads = (table[0] ?? '').split(' | ');
      const added = heads.findIndex((name) => !known.split(' | ').includes(name));
      expect(added, `a column more than: ${table[0] ?? ''}`).toBeGreaterThanOrEqual(0);
      const rows = table.slice(0, -1).map((line) => line.split(' | '));
      expect(rows.slice(1).map((row) => row[added])).toEqual(
        checks.map((check) => String(mislead(check))),
      );
      // Without the new column it is the table it was, line for line.
      expect(rows.map((row) => row.filter((_, column) => column !== added).join(' | '))).toEqual([
        known,
        ...checks.map(({ faults, result, form }) =>
          [...GRADES.map((grade) => n(faults, grade)), result, form.file].join(' | '),
        ),
      ]);
      // The ruling does not name the last line: it may stay as it was, or say the places too.
      const onA = checks.reduce((sum, check) => sum + mislead(check), 0);
      expect(
        [counts(all), ...ruled(all, onA)].map(
          (said) => `Total: ${String(checks.length)} forms: ${said}.`,
        ),
      ).toContain(table.at(-1));
    },
  );

  // Catches a name off the closed lists, a fault with no place, a place that is not in the file, and
  // a result that is not the gravest grade there is.
  test(
    'fc24-shape: every fault has a kind, a grade and a meeting from the closed lists, its sentences, and places that are in the file; the result is the gravest grade',
    marks('fc24-shape'),
    () => {
      for (const check of checks) {
        const form = parsed(check.form.file!);
        expect(RESULTS).toContain(check.result);
        const gravest = check.faults.map((f) => GRADES.indexOf(f.certainty)).sort()[0];
        expect(check.result, check.form.file).toBe(
          gravest === undefined
            ? 'no faults found'
            : ['certain faults', 'faults against the dictionary', 'warnings only'][gravest],
        );
        for (const fault of check.faults) {
          expect(KINDS).toContain(fault.kind);
          expect(GRADES).toContain(fault.certainty);
          expect(MEETS).toContain(fault.meets);
          for (const sentence of [fault.what, fault.why, fault.mend])
            expect(sentence.trim()).not.toBe('');
          expect(fault.where.length).toBeGreaterThan(0);
          for (const place of fault.where) {
            const part = at(form, place.pointer) as Json | undefined;
            expect(part, `${check.form.file ?? ''} ${place.pointer}`).toBeDefined();
            if (place.id !== undefined) expect(part!['id']).toBe(place.id);
            if (place.label !== undefined) expect(part!['label'] ?? '').toBe(place.label);
          }
        }
      }
    },
  );
});

describe('28: over every file, against the 2020 export', () => {
  // Catches a fault that rests on the dictionary and is certain without the statement, or that does
  // not say what it rests on; and one that rests on the file and claims the dictionary.
  test(
    'fc28-every-form: without the statement no fault that is not against the file itself is certain, and each says "against the 2020 export"; no fault against the file itself does',
    marks('fc28-every-form'),
    () => {
      const all = checks.flatMap((check) => check.faults);
      const other = all.filter((fault) => fault.against !== FROM_FILE);
      expect(other.length).toBeGreaterThan(40);
      expect(other.filter((fault) => fault.certainty === 'certain')).toEqual([]);
      expect(other.filter((fault) => !fault.what.includes('against the 2020 export'))).toEqual([]);
      const ofFile = all.filter((fault) => fault.against === FROM_FILE);
      expect(ofFile.filter((f) => /against the 2020 export/i.test(f.what))).toEqual([]);
      expect(ofFile.filter((f) => f.certainty === 'against the dictionary')).toEqual([]);
      expect(checks.every((check) => !check.against.ownersOwn)).toBe(true);
    },
  );

  // Catches a statement that changes more than the grade, or that promotes a warning.
  test(
    'fc28-owners-own: with --owners-own the same faults are listed, those against the dictionary are certain, and warnings stay warnings',
    marks('fc28-owners-own'),
    () => {
      const key = (fault: Fault, grade: string): string =>
        JSON.stringify([fault.kind, grade, fault.against, fault.meets, fault.where, fault.what]);
      for (const [i, own] of dataOf(runs.owners.out).entries()) {
        const check = checks[i]!;
        expect(own.against.ownersOwn).toBe(true);
        expect(own.faults.map((f) => key(f, f.certainty)).sort(), check.form.file).toEqual(
          check.faults.map((f) => key(f, f.certainty === 'warning' ? 'warning' : 'certain')).sort(),
        );
      }
    },
  );
});
