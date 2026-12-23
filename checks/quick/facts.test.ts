// What can be held without a browser and without the test backend: the lists the site is made from,
// and the checks' own reading of AMPATH's form file. Run by ./check quick, after the guard.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import {
  conceptOf,
  expected,
  kindsNamedByTheForm,
  question,
  RETURN_FILE,
  RETURN_FORM,
  STABLE_WOMAN,
} from '../lib/answers.ts';
import { ampathModules, census, json, offeredForms, root, text } from '../lib/repo.ts';
import { LINE } from '../lib/line.ts';
import { lineOf } from '../lib/the-page.ts';

test('Q1: the four commands are written in bash that bash can read', () => {
  for (const command of ['start', 'stop', 'start-over', 'check'])
    execFileSync('bash', ['-n', path.join(root, command)]);
});

test('Q2: every form offered in the chart has its file, and no name or file is offered twice', () => {
  const offered = offeredForms();
  const files = readdirSync(path.join(root, 'forms/files'));
  assert.ok(offered.length > 0);
  for (const f of offered)
    assert.ok(files.includes(f.file), `${f.name}: ${f.file} is not in forms/files/`);
  assert.equal(new Set(offered.map((f) => f.name)).size, offered.length, 'a name offered twice');
  assert.equal(new Set(offered.map((f) => f.file)).size, offered.length, 'a file offered twice');
  assert.equal(offered.find((f) => f.file === RETURN_FILE)?.name, RETURN_FORM);
});

test('Q3: each of AMPATH’s 57 modules is in the site or named among what is left out', () => {
  const inSite = Object.keys(
    (json('site/modules.json') as { modules: Record<string, string> }).modules,
  );
  const leftOut = text('site/LEFT-OUT.md');
  const modules = ampathModules();
  assert.equal(modules.length, 57);
  const lost = modules.filter((m) => !inSite.includes(m) && !leftOut.includes(m));
  assert.deepEqual(lost, []);
});

test('Q4: every module of the site is held to one exact version', () => {
  const modules = (json('site/modules.json') as { modules: Record<string, string> }).modules;
  const loose = Object.entries(modules).filter(([, v]) => !/^\d+\.\d+\.\d+(-[\w.]+)?$/.test(v));
  assert.deepEqual(loose, []);
});

test('Q5: the forms engine at the pinned commit reads all 125 form files, and opens the adult return form', () => {
  const forms = census();
  assert.equal(forms.length, 125);
  const refused = forms.filter((f) => f.refused).length;
  process.stdout.write(
    `# the engine opens ${String(125 - refused)} of the 125 forms and refuses ${String(refused)}\n`,
  );
  assert.equal(forms.find((f) => `${f.file}.json` === RETURN_FILE)?.refused, false);
});

test('Q6: the README says first what this is not', () => {
  const words = text('README.md').slice(0, 400);
  assert.ok(words.includes(LINE), `the first lines carry "${LINE}"`);
});

test('Q7: a recorded second run names a whole commit', () => {
  const lines = text('checks/second-runs.txt')
    .split('\n')
    .filter((l) => l.trim() && !l.startsWith('#'));
  for (const l of lines) assert.match(l, /^[0-9a-f]{40}(\s|$)/);
});

test('Q8: the checks’ own answers are answers of AMPATH’s form, and it names 19 kinds of visit', () => {
  for (const [id, answer] of STABLE_WOMAN)
    for (const one of Array.isArray(answer) ? answer : [answer])
      if (typeof one === 'string' && question(id).questionOptions?.answers?.length)
        assert.ok(conceptOf(id, one));
  assert.ok(expected(STABLE_WOMAN).length > 40);
  assert.equal(kindsNamedByTheForm().length, 19);
});

test('Q9: a line of the "What this is" page is found by a whole name only', () => {
  const lines = ['Form v1.10: refused', 'Form v1.1: opens', '@x/esm-a-app-two'].map((words) => ({
    words,
    under: words,
  }));
  const page = { words: '', lines };
  assert.equal(lineOf(page, 'Form v1.1')?.words, 'Form v1.1: opens');
  assert.equal(lineOf(page, 'esm-a-app'), undefined);
  assert.equal(lineOf(page, 'nothing', 'Form v1.10')?.words, 'Form v1.10: refused');
});
