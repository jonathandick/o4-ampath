// The checks added at the sitting that planted faults in what rulings E3, E4 and E5 brought
// (specs/form-checker-rulings.md, fifth sitting): a concept that only a rule names, a server that
// has none of the concepts asked for, a dictionary's age under --server, and questions that have no
// id. Each holds what a planted fault showed no check did
// (docs/forms/form-checker-planted-faults.md, where each fault has its name). Written from the
// rulings and the how page. Every form, concept and server here is made up; no real server is asked.
import { afterEach, describe, expect, test } from 'vitest';
import type { Json } from '../support/files.js';
import {
  HOLDS,
  LACKED,
  check,
  dictionaryOf,
  formOf,
  madeUpId,
  marks,
  pointerTo,
  question,
  written,
  type Dictionary,
} from '../support/made-up.js';
import { LOGIN, standIn, type StandIn } from '../support/server.js';
import { dataOf, ofKind, only, pointers, run, said, type FormCheck } from '../support/tool.js';

const servers: StandIn[] = [];
afterEach(async () => {
  for (const server of servers.splice(0)) await server.close();
});
const serve = async (dictionary: Dictionary): Promise<StandIn> => {
  const server = await standIn(dictionary);
  servers.push(server);
  return server;
};
const ask = (server: StandIn, args: string[]) =>
  run([...args, '--server', server.address, '--json'], { env: LOGIN, letThrough: server.host });
const report = async (server: StandIn, args: string[]): Promise<FormCheck> => {
  const { code, out, err } = await ask(server, args);
  expect([code, err]).toEqual([0, '']);
  return only(dataOf(out), 'the report');
};
/** The concepts asked for, each as often as it was. */
const concepts = (server: StandIn): string[] =>
  server.asked.map(({ path }) => decodeURIComponent(path.split('/').at(-1) ?? '')).sort();
const held = (datatype: string): Json => ({ source: 'made-up', datatype });
const text = (id: string, more: Json = {}): Json => question(id, 'text', HOLDS.text, more);

describe('E3: a concept that only a rule names', () => {
  const [HELD, GROUP, MEMBER] = [41, 42, 43].map(madeUpId) as [string, string, string];
  const lookup = (id: string, concept: string): Json =>
    question(id, 'number', HOLDS.number, {
      historicalExpression: `HD.getObject('prevEnc').getValue('${concept}')`,
    });
  const form = formOf([
    lookup('looksUpHeld', HELD),
    lookup('looksUpLacked', LACKED),
    lookup('looksUpInside', `${GROUP}.${MEMBER}`),
  ]);
  const onServer = dictionaryOf({ [HELD]: held('Numeric'), [GROUP]: held('N/A') });

  // Faults E3a and E3b. Catches a rule's concept that is not asked for, and one asked for twice.
  test(
    'fc22-rule-asked: the server is asked, by one GET each, for the concepts that only a rule looks up, the one inside a group among them',
    marks('fc22-rule-asked'),
    async () => {
      const server = await serve(onServer);
      await report(server, [written(form).form]);
      expect(concepts(server)).toEqual([HOLDS.number, HELD, GROUP, MEMBER, LACKED].sort());
      expect(new Set(server.asked.map(({ method }) => method))).toEqual(new Set(['GET']));
    },
  );

  // Faults E3a to E3e. Catches a lacked one that is counted as not judged, laid at the dictionary's
  // door, or passed over because a dictionary file has it; and one the server has called missing.
  test(
    'fc22-rule-lacked: one the server lacks is a fault at the question whose rule names it, against the server given, though a dictionary file has it; one the server has is none; nothing is left not judged',
    marks('fc22-rule-lacked'),
    async () => {
      const server = await serve(onServer);
      const files = written(
        form,
        dictionaryOf(
          Object.fromEntries([HELD, GROUP, MEMBER, LACKED].map((id) => [id, held('Numeric')])),
        ),
      );
      const lacking = (result: FormCheck, certainty: string): void => {
        for (const [concept, at] of [
          [LACKED, 1],
          [MEMBER, 2],
        ] as const) {
          const fault = only(
            result.faults.filter(
              (each) => each.what.includes('does not have') && each.what.includes(concept),
            ),
            concept,
          );
          expect(fault).toMatchObject({ certainty, against: 'the server given' });
          expect(pointers([fault])).toEqual([pointerTo(at)]);
          expect(said(fault)).toContain('the server does not have');
          expect(said(fault)).not.toContain('dictionary file');
        }
        expect(result.faults.filter((each) => each.what.includes('does not have'))).toHaveLength(2);
        expect(result.notes.filter((note) => note.kind === 'not judged')).toEqual([]);
      };
      lacking(await report(server, [files.form]), 'against the dictionary');
      lacking(await report(server, [files.form, '--owners-own']), 'certain');
      lacking(
        await report(server, [files.form, '--dictionary', files.dictionary]),
        'against the dictionary',
      );
    },
  );
});

describe('E4: a wrong address, and a dictionary’s age', () => {
  const number = (id: string, concept: string): Json => question(id, 'number', concept);

  // Faults E4a, E4c and E4d. Catches a report in which everything is missing, one for two concepts
  // where three end the run, and a line that does not say what is wrong.
  test(
    'fc22-none-held: a server that has none of the two concepts asked for: exit code 1, no report, one line that names the address, says how many were asked for and that the address may be wrong',
    marks('fc22-none-held'),
    async () => {
      const server = await serve({ concepts: {} });
      const form = formOf([number('a', madeUpId(51)), number('b', madeUpId(52))]);
      const { code, out, err } = await ask(server, [written(form).form]);
      expect([code, out]).toEqual([1, '']);
      expect(err).toMatch(/^Form check could not run: .+\n$/);
      expect(err).toContain(server.address);
      expect(err.replaceAll(server.address, '')).toMatch(/none of the 2 concepts/);
      expect(err).toMatch(/address may not be/);
      expect(concepts(server)).toEqual([madeUpId(51), madeUpId(52)]);
    },
  );

  // Fault E4b. Catches a run that ends where the ruling asks for the report.
  test(
    'fc22-some-held: the one concept asked for is lacked, or one of two is: the report is made, and the lacked one is told',
    marks('fc22-some-held'),
    async () => {
      const lacked = number('lacked', LACKED);
      for (const [form, onServer] of [
        [formOf([lacked]), { concepts: {} }],
        [formOf([lacked, number('fine', HOLDS.number)]), dictionaryOf()],
      ] as const) {
        const result = await report(await serve(onServer), [written(form).form]);
        const fault = only(ofKind(result, 'concept-missing'), 'concept-missing');
        expect(pointers([fault])).toEqual([pointerTo(0)]);
      }
    },
  );

  // Faults E4e and E4f. Catches the doubt of an old dictionary where a server has just been asked,
  // with a dictionary file beside it or none; and the doubt left out where there is no server.
  test(
    'fc22-no-age: a number asked of a list, and of a concept that takes no answer: with --server no fault speaks of a dictionary’s age, with a dictionary file as well or without; with the file alone each does',
    marks('fc22-no-age'),
    async () => {
      const files = written(
        formOf([number('onList', HOLDS.list), number('onNothing', HOLDS.nothing)]),
      );
      const server = await serve(dictionaryOf());
      const age = /since the dictionary|dictionary was made/;
      for (const args of [[], ['--dictionary', files.dictionary]]) {
        const result = await report(server, [files.form, ...args]);
        expect(ofKind(result, 'answer-kind')).toHaveLength(2);
        for (const fault of result.faults) expect(said(fault)).not.toMatch(age);
      }
      const alone = await run([files.form, '--dictionary', files.dictionary, '--json']);
      const faults = ofKind(only(dataOf(alone.out), 'the report'), 'answer-kind');
      expect(faults).toHaveLength(2);
      for (const fault of faults) expect(fault.mend).toMatch(age);
    },
  );
});

describe('E5: questions that have no id', () => {
  const nameless = (more: Json = {}): Json => {
    const made = text('', more);
    delete made['id'];
    return made;
  };
  const ends = (result: FormCheck, word: string): string[] =>
    result.faults
      .filter((fault) => fault.what.includes(word))
      .map((fault) => /\(One of [^()]*\)$/.exec(fault.what)?.[0] ?? fault.what);

  // Faults E5a and E5c. Catches "with this id" said of questions that have none, and "with no id" of
  // three that share one.
  test(
    'fc18-no-id: a fault on one of two questions that have no id says "with no id"; one on one of three that share an id, in the same section, says "with this id"',
    marks('fc18-no-id'),
    () => {
      const key = (name: string): Json => ({ questionOptions: { [name]: 'made up' } });
      const result = check(
        formOf([
          nameless(key('madeUpKeyOne')),
          nameless(),
          text('same', key('madeUpKeyTwo')),
          text('same'),
          text('same'),
        ]),
      );
      expect(new Set(ends(result, 'madeUpKeyOne'))).toEqual(
        new Set([
          '(One of the 2 questions with no id in this section; the reader does not say which.)',
        ]),
      );
      expect(new Set(ends(result, 'madeUpKeyTwo'))).toEqual(
        new Set([
          '(One of the 3 questions with this id in this section; the reader does not say which.)',
        ]),
      );
    },
  );

  // Fault E5b. Two of three such questions have one rule, and the first has it twice, so there are
  // three findings for two questions. Catches the longer sentence left as it was.
  test(
    'fc18-no-id-listed: where two of three questions alike are listed, the longer sentence says "with no id" of those that have none and "with this id" of those that share one',
    marks('fc18-no-id-listed'),
    () => {
      const rule = 'isEmpty(notThere)';
      const once = { hide: { hideWhenExpression: rule } };
      const twice = {
        ...once,
        validators: [{ type: 'js_expression', failsWhenExpression: rule, message: 'Made up' }],
      };
      for (const [make, words] of [
        [nameless, 'with no id'],
        [(more: Json = {}): Json => text('same', more), 'with this id'],
      ] as const) {
        const result = check(formOf([make(twice), make(once), make()]));
        const fault = only(ofKind(result, 'rule-names-missing'), words);
        expect(pointers([fault])).toEqual([pointerTo(0), pointerTo(1)]);
        expect(ends(result, 'notThere')).toEqual([
          `(One of the 2 listed, of the 3 questions ${words} in this section; the reader does not say which.)`,
        ]);
      }
    },
  );
});
