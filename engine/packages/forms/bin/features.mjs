#!/usr/bin/env node
/* global process */
// npm run --silent forms:features -- --results <file> [--results <file> ...] [--json]
// npm run --silent forms:features -- --all [--json]
// Counts the features of e2e/forms/features.json against a run's results, as vitest's JSON reporter
// writes them (specs/o4-forms-s2-amendment.md, part 7). A check's id is the part of a test's title
// before the first colon. A feature is proven only when it names at least one check and every check
// it names passed; a named check that is absent, skipped or pending "did not run". No clock is read.
//
// Several results files (Review 3, item 3 and item 6, the design note): the
// first is check:forms's (e2e/forms/.results/last-run.json), the others the other forms suites' of
// the same fresh run (check:forms-backend writes e2e/forms/.results/backend-last-run.json). A check
// failed in any file is failed; a check that passed in one and failed in none passed; a check in none
// did not run. With more than one file, two counts are printed: from the first file alone (the old
// count) and from all of them. With one file the output is as it was.
//
// --all (Review 4, section 17, item 4) reads the four suites' files where their commands write them:
// check:forms, check:forms-backend, check:forms-screen, check:forms-browser, in that order; one that
// is not there stops the count. A row whose `namedLate` names a sprint was given its checks after that
// sprint ended; with several files such rows are also printed apart, so that a later sprint's gain is
// not taken to hold them.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const json = args.includes('--json');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const resultsFiles = args.includes('--all')
  ? ['last-run', 'backend-last-run', 'screen-last-run', 'browser-last-run'].map((name) =>
      path.join(root, 'e2e/forms/.results', `${name}.json`),
    )
  : [];
args.forEach((arg, i) => {
  if (arg === '--results') resultsFiles.push(args[i + 1]);
});
const stop = (message) => {
  process.stderr.write(`forms:features: ${message}\n`);
  process.exit(1);
};
if (resultsFiles.length === 0 || resultsFiles.some((file) => !file))
  stop('give --results <the results file of the run just made>, or --all');

const read = (file, what) => {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return stop(`cannot read ${what} ${file}`);
  }
};
const listed = read(path.join(root, 'e2e/forms/features.json'), 'the features file').features;
const allResults = resultsFiles.map((file) => read(file, 'the results file'));

// One file's statuses, as before: the first status seen for an id stays, unless a later one failed.
const statusesOf = (results) => {
  const status = new Map();
  for (const file of results.testResults ?? [])
    for (const test of file.assertionResults ?? []) {
      const title = String(test.title ?? test.fullName ?? '');
      const id = title.split(':')[0].trim();
      if (!status.has(id) || test.status === 'failed') status.set(id, test.status);
    }
  return status;
};
// Several files: failed in any is failed; else passed in any is passed; else the first file's.
const merged = (maps) => {
  const status = new Map();
  for (const map of maps)
    for (const [id, result] of map) {
      const before = status.get(id);
      if (
        before === undefined ||
        result === 'failed' ||
        (result === 'passed' && before !== 'failed')
      )
        status.set(id, result);
    }
  return status;
};

const count = (status) => {
  const proven = [];
  const notYet = [];
  const checksNotRun = [];
  for (const feature of listed) {
    for (const check of feature.checks) {
      const result = status.get(check);
      if (result !== 'passed' && result !== 'failed' && !checksNotRun.includes(check))
        checksNotRun.push(check);
    }
    const ok =
      feature.checks.length > 0 && feature.checks.every((check) => status.get(check) === 'passed');
    (ok ? proven : notYet).push(feature.id);
  }
  return { proven, notYet, checksNotRun };
};

const maps = allResults.map(statusesOf);
const several = resultsFiles.length > 1;
const { proven, notYet, checksNotRun } = count(merged(maps));
const firstAlone = several ? count(maps[0]) : undefined;
// The proven rows named late, by the sprint they belong to.
const late = {};
for (const feature of several ? listed : [])
  if (feature.namedLate && proven.includes(feature.id))
    (late[feature.namedLate] ??= []).push(feature.id);

if (json) {
  const out = { denominator: listed.length, proven, notYet, checksNotRun };
  if (firstAlone)
    Object.assign(out, {
      results: resultsFiles,
      provenFromFirstAlone: firstAlone.proven,
      namedLate: late,
    });
  process.stdout.write(JSON.stringify(out) + '\n');
} else {
  const of = (n) => `${String(n)} of ${String(listed.length)}`;
  const lines = [
    'O4 forms engine: features proven',
    `Counted from e2e/forms/features.json (${String(listed.length)} listed) against ${resultsFiles.join(', ')}`,
    '',
    ...(firstAlone
      ? [
          `Proven, check:forms alone (the first file)   ${of(firstAlone.proven.length)}`,
          `Proven, all ${String(resultsFiles.length)} forms suites given        ${of(proven.length)}`,
          ...Object.entries(late).map(
            ([sprint, ids]) =>
              `  of them ${sprint}'s, named late           ${String(ids.length)} (${ids.join(', ')})`,
          ),
        ]
      : [`Proven      ${of(proven.length)}`]),
    `Not yet     ${String(notYet.length)}`,
    '',
    several
      ? 'A feature counts only when every check named for it in the file passed in this run, in any of the files given, and failed in none.'
      : 'A feature counts only when every check named for it in the file passed in this run.',
    'Proven:',
    ...proven.map((id) => `  ${id}  ${listed.find((feature) => feature.id === id).capability}`),
    `Checks named by a feature that did not run: ${String(checksNotRun.length)}`,
  ];
  process.stdout.write(lines.join('\n') + '\n');
}
