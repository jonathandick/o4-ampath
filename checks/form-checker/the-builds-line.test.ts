// The form checker's line in the distribution's build (specs/form-checker.md, part 11, last
// paragraph): one line that runs the command over forms/files/ against the 2020 export, without
// --owners-own, with --out. It is not built yet: `fc-builds-line` is on
// engine/e2e/form-checker/pending.json, and engine/harness/check-form-checker.sh runs this file.
// ./check does not. It stands here and not in engine/ because nothing in engine/ may read the
// distribution's folders. That the command ends 0 whatever it finds is held by fc19-exit-0.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

const root = path.resolve(import.meta.dirname, '../..');
// Not the build: the engine itself, the pages that describe it, the checks, the form files.
const elsewhere =
  /^(engine|specs|docs|checks|foundation|forms|\.[^/]+)(\/|$)|\.md$|package-lock\.json$/;

// Catches a build with no such line, one that states what only the form owner may state, one that
// asks a server, and one that keeps no report.
test('fc-builds-line: the distribution’s build runs the form checker over every form file against the 2020 export, keeps the report, and does not state that the dictionary is the form owner’s own', () => {
  const files = execFileSync('git', ['ls-files', '-z'], {
    cwd: root,
    encoding: 'utf8',
  })
    .split('\0')
    .filter((file) => file !== '' && !elsewhere.test(file));
  const lines = files.flatMap((file) =>
    readFileSync(path.join(root, file), 'utf8')
      .replaceAll(/\\\n/g, ' ')
      .split('\n')
      .filter((line) => !/^\s*(#|\/\/)/.test(line))
      .flatMap((line) => line.split(/&&|;/))
      .filter((line) => /check-form\.mjs|forms:check/.test(line)),
  );
  assert.equal(lines.length, 1, 'one command of the build runs the form checker');
  const [line = ''] = lines;
  for (const part of ['forms/files', '--dictionary', 'ampath-dictionary.json', '--out'])
    assert.ok(line.includes(part), `the build's line has ${part}`);
  for (const part of ['--owners-own', '--server'])
    assert.ok(!line.includes(part), `the build's line does not have ${part}`);
});
