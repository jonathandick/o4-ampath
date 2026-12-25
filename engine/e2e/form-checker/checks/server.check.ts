// Scenario 22 (specs/form-checker.md, part 5): the command with --server, pointed at a stand-in
// server on this computer that writes down what it is asked. No real server is asked anything. All
// of it is on pending.json: the spec gives --server to batch 3 and to no other step. Written from
// the spec, parts 3, 4 and 6; the tool's code was not read.
import { afterEach, describe, expect, test } from 'vitest';
import {
  HOLDS,
  LACKED,
  dictionaryOf,
  formOf,
  listQuestion,
  marks,
  question,
  written,
} from '../support/made-up.js';
import { LOGIN, standIn, type StandIn } from '../support/server.js';
import { dataOf, ofKind, only, run, said, type FormCheck, type Run } from '../support/tool.js';

const servers: StandIn[] = [];
afterEach(async () => {
  for (const server of servers.splice(0)) await server.close();
});
const serve = async (...given: Parameters<typeof standIn>): Promise<StandIn> => {
  const server = await standIn(...given);
  servers.push(server);
  return server;
};
const form = formOf([
  question('numberOnList', 'number', HOLDS.list),
  question('fine', 'number', HOLDS.number),
  listQuestion('aList'),
  question('lacked', 'text', LACKED),
]);
const ask = (server: StandIn, args: string[] = [], login = LOGIN): Promise<Run> =>
  run([written(form).form, '--server', server.address, ...args], {
    env: login,
    letThrough: server.host,
  });
const report = (ran: Run): FormCheck => {
  expect([ran.code, ran.err]).toEqual([0, '']);
  return only(dataOf(ran.out), 'the report');
};

describe('22: a live server', () => {
  // Catches a request to another host, a POST, a request for anything but a concept, and a login
  // that is printed.
  test(
    'fc22-get-only: every request is a GET for a concept the form names, none goes to another host, and the login is printed nowhere',
    marks('fc22-get-only'),
    async () => {
      const server = await serve(dictionaryOf());
      const [data, words] = [await ask(server, ['--json']), await ask(server)];
      report(data);
      expect(words.code).toBe(0);
      expect(server.asked.length).toBeGreaterThan(0);
      for (const { method, path, body } of server.asked) {
        expect([method, body]).toEqual(['GET', '']);
        expect(path).toMatch(/^\/openmrs\/ws\/rest\/v1\/concept(\/|$)/);
      }
      for (const id of [HOLDS.list, HOLDS.number, LACKED])
        expect(
          server.asked.some((a) => a.path.endsWith(`/${id}`)),
          id,
        ).toBe(true);
      for (const { acts, out, err } of [data, words]) {
        expect(new Set(acts.map((a) => `${a.act} ${a.what}`))).toEqual(
          new Set([`network ${server.host}`]),
        );
        expect(out + err).not.toContain(LOGIN.OPENMRS_PASSWORD);
      }
    },
  );

  // Catches a "not found" passed over, called certain, or laid at the dictionary's door.
  test(
    'fc22-not-found: a concept the server does not have is concept-missing against the server given, which it names, not certain; certain with --owners-own',
    marks('fc22-not-found'),
    async () => {
      const server = await serve(dictionaryOf());
      const [plain, owners] = [
        report(await ask(server, ['--json'])),
        report(await ask(server, ['--json', '--owners-own'])),
      ];
      expect(plain.against.server).toContain(server.host);
      for (const [result, certainty] of [
        [plain, 'against the dictionary'],
        [owners, 'certain'],
      ] as const) {
        const fault = only(ofKind(result, 'concept-missing'), 'concept-missing');
        expect(fault).toMatchObject({ certainty, against: 'the server given' });
        expect(said(fault)).toContain(server.host);
        expect(fault.where.map((place) => place.id)).toEqual(['lacked']);
      }
    },
  );

  // Catches a tool that goes on reading the file where the server says otherwise (part 3, item 3),
  // or that does not say that they differ (part 2, "Not faults of the form").
  test(
    'fc22-both-given: the server’s word is used in place of the dictionary file’s, and a note says where they differ',
    marks('fc22-both-given'),
    async () => {
      const server = await serve(dictionaryOf());
      const file = written(
        form,
        dictionaryOf({ [HOLDS.list]: { source: 'made-up', datatype: 'Numeric' } }),
      ).dictionary;
      const result = report(await ask(server, ['--json', '--dictionary', file]));
      const fault = only(ofKind(result, 'answer-kind'), 'answer-kind');
      expect(fault).toMatchObject({ against: 'the server given' });
      expect(fault.where.map((place) => place.id)).toEqual(['numberOnList']);
      expect(result.notes.map((note) => note.kind)).toContain('dictionary and server differ');
    },
  );

  // Catches a server that cannot be used and is passed over, so that a report made without it looks
  // whole. The first line asks for a server that works, so that a tool with no --server is red here.
  test(
    'fc22-cannot-reach: a server that refuses the login, or is not there: exit code 1, a sentence, no report',
    marks('fc22-cannot-reach'),
    async () => {
      const server = await serve(dictionaryOf());
      report(await ask(server, ['--json']));
      const refused = await ask(server, [], { ...LOGIN, OPENMRS_PASSWORD: 'made-up-wrong' });
      await server.close();
      const gone = await ask(server);
      for (const { code, out, err } of [refused, gone]) {
        expect([code, out]).toEqual([1, '']);
        expect(err).toMatch(/^Form check could not run: .+\n$/);
        expect(err).not.toContain('made-up-wrong');
      }
    },
  );
});
