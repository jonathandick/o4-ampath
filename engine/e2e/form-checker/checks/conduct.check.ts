// How the tool behaves: scenarios 20, 21, 23, 25 and 26, scenario 28 for the kinds the first slice
// has, and part 4, items 5 and 7 (specs/form-checker.md). Scenarios 19 and 24 are in
// every-form.check.ts. Written from the spec and specs/form-checker-how.md; the tool's code was not
// read. Every form, concept and dictionary called made-up is made up here.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import { formFiles, formText, readFile, repoRoot } from '../../forms/support/forms.js';
import { CLOSED_LIST, GROUP_HOLD, TIME_HOLD, isHeldForAlone } from '../../forms/support/holds.js';
import type { Json } from '../support/files.js';
import {
  HOLDS,
  LACKED,
  NAME,
  VISIT,
  check,
  dictionaryOf,
  formOf,
  listQuestion,
  marks,
  pointerTo,
  question,
  written,
} from '../support/made-up.js';
import {
  FROM_FILE,
  GRADES,
  KINDS,
  MEETS,
  checker,
  dataOf,
  newFolder,
  ofKind,
  only,
  pointers,
  readWords,
  run,
  type Fault,
  type FormCheck,
} from '../support/tool.js';

const clean = (): Json =>
  formOf([
    question('aNumber', 'number', HOLDS.number),
    question('someText', 'text', HOLDS.text),
    listQuestion('aChoice'),
  ]);
const one = (text: string): FormCheck => only(dataOf(text), 'the report');

describe('20: what it cannot do, and what it can', () => {
  // Catches a crash, a silent success and a stack of code where a sentence is due.
  test(
    'fc20-not-there: a file that is not there: exit code 1, one plain sentence that names it, and no report',
    marks('fc20-not-there'),
    async () => {
      const missing = path.join(newFolder(), 'no such form.json');
      const { code, out, err } = await run([missing]);
      expect(code).toBe(1);
      expect(out).toBe('');
      expect(err.trim().split('\n')).toHaveLength(1);
      expect(err).toMatch(/^Form check could not run: \S/);
      expect(err).toContain('no such form.json');
      expect(err).not.toMatch(/ENOENT|node:|\bat .*:\d+:\d+/);
    },
  );

  // Catches a file that is not a form and is called clean, or that stops the run.
  test(
    'fc20-not-a-form: a file that is not JSON, or is JSON and no form: exit code 0, "not a form" in the data and the words, never "no faults found"',
    marks('fc20-not-a-form'),
    async () => {
      const texts = [
        'Made-up words, not JSON {',
        '',
        'null',
        '[]',
        '"a form"',
        '7',
        '{}',
        '{"pages": 3}',
      ];
      const folder = newFolder();
      texts.forEach((text, i) => writeFileSync(path.join(folder, `${String(i)}.json`), text));
      const [data, words] = await Promise.all([run([folder, '--json']), run([folder])]);
      expect([data.code, words.code]).toEqual([0, 0]);
      const checks = dataOf(data.out);
      expect(checks.map((c) => c.result)).toEqual(texts.map(() => 'not a form'));
      expect(words.out).not.toContain('no faults found');
      expect(readWords(words.out).forms.map((f) => f.lines['Result']?.split(':')[0])).toEqual(
        texts.map(() => 'not a form'),
      );
    },
  );

  // Catches a tool that carries on without what it was told to use, so that a report looks whole.
  test(
    'fc20-could-not-run: nothing named, an empty folder, a dictionary that is not there, is not JSON or holds no concepts, an option it lacks or one with no value, a report it cannot write: exit code 1, a sentence, no report',
    marks('fc20-could-not-run'),
    async () => {
      const { form, folder, dictionary } = written(clean());
      const notADictionary = path.join(folder, 'not a dictionary.txt');
      writeFileSync(notADictionary, 'Made-up words');
      const noConcepts = path.join(folder, 'no concepts.txt');
      writeFileSync(noConcepts, '{"about": "made up"}');
      const cases = [
        [],
        [newFolder()],
        [form, '--dictionary', path.join(folder, 'none.json')],
        [form, '--dictionary', notADictionary],
        [form, '--dictionary', noConcepts],
        [form, '--fail-on-fault'],
        [form, '--dictionary'],
        [form, '--dictionary', dictionary, '--out', path.join(folder, 'no such folder', 'report')],
      ];
      const ran = await Promise.all(cases.map((args) => run(args)));
      for (const [i, { code, out, err }] of ran.entries()) {
        expect([code, out], cases[i]!.join(' ')).toEqual([1, '']);
        expect(err, cases[i]!.join(' ')).toMatch(/^Form check could not run: .+\n$/);
      }
    },
  );
});

describe('21: no server', () => {
  // Catches a watch that sees nothing: without this, fc21-no-request and fc19-only-out would pass
  // for any tool.
  test(
    'fc21-watch: the watch sees a request made in each way, each file written and each program started',
    marks('fc21-watch'),
    async () => {
      const folder = newFolder();
      const { acts } = await run([folder], {
        program: path.join(import.meta.dirname, '../support/naughty.mjs'),
      });
      const did = acts.map((a) => `${a.act} ${a.what}`);
      expect(did).toEqual(
        expect.arrayContaining([
          'network 127.0.0.1:50999',
          'network 127.0.0.2:50999',
          'network the address of made-up.invalid',
          ...['one', 'two', 'three'].map((name) => `write ${path.join(folder, name)}`),
          'program true',
        ]),
      );
    },
  );

  // Catches the planted fault of scenario 21: a request for what the dictionary does not have.
  test(
    'fc21-lacked: a concept the dictionary lacks, or a run with no dictionary, makes it ask nobody',
    marks('fc21-lacked'),
    async () => {
      const { form, dictionary } = written(formOf([question('lacked', 'text', LACKED)]));
      const ran = await Promise.all([run([form, '--dictionary', dictionary]), run([form])]);
      for (const { code, acts } of ran) expect([code, acts]).toEqual([0, []]);
    },
  );
});

describe('23, and the interface', () => {
  // Catches a tool that keeps something from one form to the next, or changes the dictionary.
  test(
    'fc23-twice: the same form and dictionary give the same data and words twice, with another form checked between',
    marks('fc23-twice'),
    () => {
      const dictionary = dictionaryOf();
      const form = formOf([question('numberOnList', 'number', HOLDS.list), listQuestion('fine')]);
      const first = check(form, dictionary);
      check(formOf([question('lacked', 'text', LACKED)]), dictionary);
      const second = check(form, dictionary);
      expect(second).toEqual(first);
      expect(checker.printCheck(second)).toBe(checker.printCheck(first));
      expect(dictionary).toEqual(dictionaryOf());
    },
  );

  // Catches a command that reports other than the function an agent calls, and a list of names that
  // is not the spec's.
  test(
    'fc-interface: the command prints what checkForm and printChecks give; the closed lists are the spec’s 16 kinds, three grades and five meetings',
    marks('fc-interface'),
    async () => {
      expect([...checker.FAULT_KINDS]).toEqual(KINDS);
      expect([...checker.CERTAINTIES]).toEqual(GRADES);
      expect([...checker.MEETS]).toEqual(MEETS);
      const form = formOf([question('numberOnList', 'number', HOLDS.list)]);
      const files = written(form);
      const given = [files.form, '--dictionary', files.dictionary, '--dictionary-name', NAME];
      const out = path.join(files.folder, 'report');
      const [data, words, kept] = await Promise.all([
        run([...given, '--json']),
        run(given),
        run([...given, '--out', out]),
      ]);
      const same = check(form, dictionaryOf(), { fileName: path.basename(files.form) });
      expect(one(data.out)).toEqual(same);
      expect(words.out).toBe(checker.printChecks([same]));
      expect(readFileSync(out, 'utf8')).toBe(words.out);
      expect(kept.out.trim().split('\n')).toHaveLength(1);
      expect(same.form).toMatchObject({ name: form['name'], version: '1', uuid: form['uuid'] });
    },
  );
});

describe('25: the entry engine does not know the checker', () => {
  const sources = (folder: string): string[] =>
    readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
      const full = path.join(folder, entry.name);
      if (entry.isDirectory()) return entry.name === 'node_modules' ? [] : sources(full);
      return /\.(ts|tsx|js|mjs)$/.test(entry.name) ? [full] : [];
    });
  const named = (text: string): string[] =>
    [
      ...text.matchAll(/(?:\bfrom|\bimport|\bimport\s*\(|\brequire\s*\()\s*['"`]([^'"`]+)['"`]/g),
    ].map((m) => m[1] ?? '');

  // Catches an import of the checker from the reader, the save, the screen or any other package,
  // however it is written. The checker's own folder and command are not read here.
  test(
    'fc25-imports: no file of the engine’s packages, but the checker’s own, names the checker: neither the screen nor the path from opening a form to saving it',
    marks('fc25-imports'),
    () => {
      const packages = path.join(repoRoot, 'packages');
      const own = [
        path.join(packages, 'forms/src/check') + path.sep,
        path.join(packages, 'forms/bin/check-form.mjs'),
      ];
      const files = sources(packages).filter((file) => !own.some((mine) => file.startsWith(mine)));
      expect(
        files.filter((file) => file.includes(`${path.sep}forms-ui${path.sep}`)).length,
      ).toBeGreaterThan(5);
      let imports = 0;
      const wrong = files.flatMap((file) =>
        named(readFileSync(file, 'utf8')).flatMap((name) => {
          imports += 1;
          const to = name.startsWith('.') ? path.resolve(path.dirname(file), name) : name;
          return /@o4\/forms\/check|check-form|forms\/src\/check(\/|\.|$)/.test(to)
            ? [`${path.relative(repoRoot, file)}: ${name}`]
            : [];
        }),
      );
      expect(wrong).toEqual([]);
      expect(imports).toBeGreaterThan(200);
    },
  );

  // Catches a reader that shuts a form for a kind added here. 91 is what the reader of the commit
  // before the checker opens; not a file of the reader changed in the checker's first slice.
  // Since the holds of docs/forms/nested-groups-finding.md (section 10), the forms that open are
  // counted with those held for one of the two alone: a form shut for anything else is missed.
  test(
    'fc25-forms-open: newborn admission v1.0 still opens, and 91 of the 125 forms open or are held for a group inside a group or a date with a time alone, as before the checker',
    marks('fc25-forms-open'),
    () => {
      const opens = formFiles().filter((file) => readFile(file).report.state !== 'held');
      expect(opens).toContain('poc newborn admission form v1.0.json');
      const heldForThis = formFiles().filter((file) =>
        isHeldForAlone(readFile(file).report, GROUP_HOLD, TIME_HOLD),
      );
      expect([opens.length + heldForThis.length, formFiles().length]).toEqual([91, 125]);
      // And a hold that reached a form it should not is no excuse for shutting it.
      expect(heldForThis.filter((file) => CLOSED_LIST[file] === undefined)).toEqual([]);
    },
  );
});

describe('26: a form with no fault', () => {
  // Catches a false alarm on a sound form, and a note for nothing.
  test(
    'fc26-clean: a made-up form with no fault, against a dictionary that holds all its concepts: "no faults found", no fault, no note, no heading',
    marks('fc26-clean'),
    () => {
      const result = check(clean());
      expect(result).toMatchObject({ result: 'no faults found', faults: [], notes: [] });
      const { headings, lines } = only(readWords(checker.printCheck(result)).forms, 'the words');
      expect(headings).toEqual([]);
      expect(lines['Result']).toMatch(
        /^no faults found: 0 certain faults, 0 faults against .*, 0 warnings\./,
      );
    },
  );

  // Catches a stand-in called a fault, and one that is passed over in silence.
  test(
    'fc26-stand-in: with a stand-in concept: a note, printed, and the result is still "no faults found"',
    marks('fc26-stand-in'),
    () => {
      const form = clean();
      const questions = ((form['pages'] as Json[])[1]!['sections'] as Json[])[0]![
        'questions'
      ] as Json[];
      questions.push(question('aStandIn', 'text', HOLDS.standIn));
      const held = dictionaryOf({ [HOLDS.standIn]: { source: 'stand-in', datatype: 'Text' } });
      const result = check(form, held);
      expect(result).toMatchObject({ result: 'no faults found', faults: [] });
      const note = only(result.notes, 'the notes');
      expect(note.kind).toBe('stand-in concepts');
      expect(note.what).toMatch(/\b1\b/);
      const words = only(readWords(checker.printCheck(result)).forms, 'the words');
      expect(words.headings).toEqual(['NOTES']);
      expect(words.notes).toEqual([note.what]);
    },
  );

  // Catches the planted fault of scenario 26: a part that could not be judged, not said.
  test(
    'fc26-not-judged: a concept whose kind the dictionary does not give, and a run with no dictionary, are each said in a printed note "not judged"',
    marks('fc26-not-judged'),
    () => {
      const unknown = dictionaryOf({ [HOLDS.number]: { source: 'made-up' } });
      for (const result of [check(clean(), unknown), check(clean(), { concepts: {} })]) {
        const note = only(
          result.notes.filter((n) => n.kind === 'not judged'),
          'not judged',
        );
        expect(ofKind(result, 'answer-kind')).toEqual([]);
        expect(only(readWords(checker.printCheck(result)).forms, 'the words').notes).toContain(
          note.what,
        );
      }
    },
  );

  // Catches a tool that does nothing without a dictionary, or calls every concept missing.
  test(
    'fc26-no-dictionary: with no dictionary the kinds that need none are still found, and no concept is called missing',
    marks('fc26-no-dictionary'),
    async () => {
      const { id, ...without } = question('named', 'number', HOLDS.number);
      expect(id).toBe('named');
      const date = { ...VISIT[0], questionOptions: { rendering: 'text' } };
      const questions = [date, ...VISIT.slice(1), without, question('lacked', 'text', LACKED)];
      const { form } = written(
        formOf([], { pages: [{ label: 'Page', sections: [{ label: 'Section', questions }] }] }),
      );
      const { code, out } = await run([form, '--json']);
      const result = one(out);
      expect(code).toBe(0);
      expect(result.faults.map((fault) => [fault.kind, fault.certainty])).toEqual([
        ['no-id', 'certain'],
        ['visit-field-kind', 'certain'],
      ]);
      expect(result.against.dictionary).toBeUndefined();
    },
  );
});

describe('28: what rests on the dictionary is not certain', () => {
  const noId = (): Json => {
    const { id, ...without } = question('named', 'number', HOLDS.number);
    expect(id).toBe('named');
    return without;
  };
  const graded = (faults: Fault[]): string[][] => faults.map((f) => [f.certainty, f.against]);
  const DICTIONARY = 'the dictionary given';

  // Catches a fault that rests on the dictionary and is certain without the statement, one that is
  // not certain with it, one that does not name the dictionary, and one of the file alone that does.
  // The slice says a missing concept under the reader's cause H10; fc28-five holds the whole scenario.
  test(
    'fc28-first-kinds: no id, one of the five pairs and a concept the dictionary lacks: without the statement the first is certain and names no dictionary, the others are against it and name it; with the statement all are certain',
    marks('fc28-first-kinds'),
    () => {
      const form = formOf([
        noId(),
        question('numberOnList', 'number', HOLDS.list),
        question('lacked', 'text', LACKED),
      ]);
      const parts = (ownersOwn: boolean): { result: FormCheck; found: Fault[] } => {
        const result = check(form, dictionaryOf(), { ownersOwn });
        const at = (n: number): Fault =>
          only(
            result.faults.filter((f) => pointers([f]).includes(pointerTo(n))),
            `question ${String(n)}`,
          );
        return { result, found: [at(0), at(1), at(2)] };
      };
      const without = parts(false);
      expect(graded(without.found)).toEqual([
        ['certain', FROM_FILE],
        ['against the dictionary', DICTIONARY],
        ['against the dictionary', DICTIONARY],
      ]);
      expect(without.found.map((f) => f.what.includes(`against ${NAME}`))).toEqual([
        false,
        true,
        true,
      ]);
      expect(without.result.result).toBe('certain faults');
      expect(checker.printCheck(without.result)).toContain(
        `1 certain fault, 2 faults against ${NAME}, 0 warnings`,
      );
      const { result, found } = parts(true);
      expect(graded(found)).toEqual([
        ['certain', FROM_FILE],
        ['certain', DICTIONARY],
        ['certain', DICTIONARY],
      ]);
      expect(found.map((f) => f.what)).toEqual(without.found.map((f) => f.what));
      expect(checker.printCheck(result)).toContain(`3 certain faults, 0 faults against ${NAME}`);
      expect(checker.printCheck(result)).toContain("Stated to be the form owner's own dictionary.");
    },
  );

  // Catches a tool that takes a name for the statement (part 10, decision 11).
  test(
    'fc28-never-inferred: a dictionary named as the form owner’s own is not taken for it without --owners-own',
    marks('fc28-never-inferred'),
    async () => {
      const files = written(formOf([question('numberOnList', 'number', HOLDS.list)]));
      const given = [files.form, '--dictionary', files.dictionary, '--json'];
      const named = await run([...given, '--dictionary-name', "the form owner's own dictionary"]);
      const stated = await run([...given, '--owners-own']);
      expect(one(named.out).against.ownersOwn).toBe(false);
      expect(one(named.out).faults.map((f) => f.certainty)).toEqual(['against the dictionary']);
      expect(one(stated.out).faults.map((f) => f.certainty)).toEqual(['certain']);
    },
  );

  // For each of the reader's held findings that another dictionary would lift: a time of day on a
  // number (H5), a place asked of a concept that does not hold text (H2), a lookup of the last visit
  // whose concept is missing (H10). Catches a cause whose findings are all called certain.
  test(
    'fc28-reader-held: a finding for which the reader holds the form, and which another dictionary lifts, is against the dictionary and not certain',
    marks('fc28-reader-held'),
    () => {
      const form = formOf([
        question('timeOnNumber', 'time', HOLDS.number),
        question('placeOnList', 'encounterLocation', HOLDS.list),
        question('ruled', 'number', HOLDS.number, {
          hide: { hideWhenExpression: `isEmpty(HD.getObject('prevEnc').getValue('${LACKED}'))` },
        }),
      ]);
      const held = check(form).faults.filter((f) => f.meets === 'does not open');
      expect(held.map((f) => f.readerCause).sort()).toEqual(['H10', 'H2', 'H5']);
      expect(new Set(graded(held).map(String))).toEqual(
        new Set([`against the dictionary,${DICTIONARY}`]),
      );
      const lifting = dictionaryOf({
        [HOLDS.number]: { source: 'made-up', datatype: 'Time' },
        [HOLDS.list]: { source: 'made-up', datatype: 'Text' },
        [LACKED]: { source: 'made-up', datatype: 'Text' },
      });
      expect(check(form, lifting).faults.filter((f) => f.meets === 'does not open')).toEqual([]);
    },
  );

  // The same rule for a list whose answers are numbers. The reader holds it when the concept holds
  // no number and opens it when it does, so the finding rests on the dictionary. Catches a tool that
  // tells the two sorts apart by reading the form with an empty dictionary alone.
  test(
    'fc28-numbers-in-a-list: a list whose answers are numbers opens on a concept that holds a number; where the dictionary says it holds a list, that finding is against the dictionary and not certain',
    marks('fc28-numbers-in-a-list'),
    () => {
      const form = formOf([
        question('doses', 'select', HOLDS.number, {
          questionOptions: {
            answers: [
              { concept: 1, label: 'Made-up one' },
              { concept: 2, label: 'Made-up two' },
            ],
          },
        }),
      ]);
      expect(check(form).faults).toEqual([]);
      const other = dictionaryOf({ [HOLDS.number]: { source: 'made-up', datatype: 'Coded' } });
      const found = check(form, other).faults.filter((f) => f.meets === 'does not open');
      expect(found.length).toBeGreaterThan(0);
      expect(new Set(graded(found).map(String))).toEqual(
        new Set([`against the dictionary,${DICTIONARY}`]),
      );
    },
  );
});

describe('part 4, item 7: a form’s rules are parsed, never run', () => {
  // Catches a tool that runs a rule to see what it gives.
  test(
    'fc-rules-not-run: rules that would write a file, end the program or ask a server do none of it',
    marks('fc-rules-not-run'),
    async () => {
      const mark = path.join(newFolder(), 'a rule was run');
      const rules = [
        `process.exit(3)`,
        `process.getBuiltinModule('node:fs').writeFileSync('${mark}', '')`,
        `fetch('http://127.0.0.1:50999/')`,
        `(() => { throw new Error('a rule was run') })()`,
      ];
      const { form, dictionary } = written(
        formOf(
          rules.map((rule, i) =>
            question(`q${String(i)}`, 'number', HOLDS.number, {
              hide: { hideWhenExpression: rule },
              questionOptions: { calculate: { calculateExpression: rule } },
            }),
          ),
        ),
      );
      const { code, acts, out } = await run([form, '--dictionary', dictionary, '--json']);
      expect([code, acts, existsSync(mark)]).toEqual([0, [], false]);
      // Each is said to be a rule the engine does not take: it was read.
      const about = one(out).faults.flatMap((fault) => fault.where.map((place) => place.id));
      expect(about).toEqual(expect.arrayContaining(['q0', 'q1', 'q2', 'q3']));
    },
  );

  // Catches a tool that stops at one form it finds hard, or that throws away the others.
  test(
    'fc20-one-of-many: a file that is not a form does not keep the others from being checked, in the order named',
    marks('fc20-one-of-many'),
    async () => {
      const folder = newFolder();
      const names = ['b.json', 'a.json', 'c.json'].map((name) => path.join(folder, name));
      const texts = [
        JSON.stringify(clean()),
        'Made-up words',
        formText('poc consent form v1.2.json'),
      ];
      names.forEach((name, i) => writeFileSync(name, texts[i]!));
      const { code, out } = await run([...names, '--json']);
      expect(code).toBe(0);
      expect(dataOf(out).map((c) => [c.form.file, c.result])).toEqual([
        ['b.json', 'no faults found'],
        ['a.json', 'not a form'],
        ['c.json', 'certain faults'],
      ]);
    },
  );
});
