#!/usr/bin/env node
/* global process, URL */
// The form checker's command. specs/form-checker.md; specs/form-checker-how.md has its exact
// arguments and what it prints. From anywhere:
//   node engine/packages/forms/bin/check-form.mjs <form file or folder>... [--dictionary <file>]
//     [--dictionary-name <words>] [--server <address>] [--owners-own] [--json] [--all] [--out <file>]
// Without --all the words show three places of a graver warning and one line of a lighter one.
// It reads the files named and writes nothing but the file named by --out. It makes no network
// request but with --server, and then only asks that server for concepts (GET). It ends 0 whatever
// it finds, and 1 only when it could not do its work.
import fs from 'node:fs';
import path from 'node:path';
import { registerHooks } from 'node:module';
import { fileURLToPath } from 'node:url';

// The package's sources import each other as './x.js' (TypeScript's NodeNext way); run from
// source, that file is './x.ts'.
registerHooks({
  resolve(specifier, context, next) {
    if (
      specifier.startsWith('.') &&
      specifier.endsWith('.js') &&
      /\/packages\/(forms|clinical)\/src\//.test(context.parentURL ?? '')
    ) {
      return next(specifier.slice(0, -3) + '.ts', context);
    }
    return next(specifier, context);
  },
});

/** The name printed for the dictionary file kept in this repository. */
const KEPT_HERE = { file: 'ampath-dictionary.json', name: 'the 2020 export' };

function couldNotRun(why) {
  process.stderr.write(`Form check could not run: ${why}\n`);
  process.exit(1);
}

const TAKES_VALUE = ['--dictionary', '--dictionary-name', '--out', '--server'];
const FLAGS = ['--owners-own', '--json', '--all'];
const options = {};
const named = [];
const args = process.argv.slice(2);
for (let at = 0; at < args.length; at += 1) {
  const arg = args[at];
  if (TAKES_VALUE.includes(arg)) {
    const value = args[at + 1];
    if (value === undefined) couldNotRun(`${arg} needs a value after it.`);
    options[arg] = value;
    at += 1;
  } else if (FLAGS.includes(arg)) options[arg] = true;
  else if (arg.startsWith('--')) couldNotRun(`the option ${arg} is not one this tool has.`);
  else named.push(arg);
}
if (named.length === 0) couldNotRun('no form file or folder was named.');

// Every file to check, in the order named; a folder gives its .json files in the order of their names.
const files = [];
for (const name of named) {
  let stat;
  try {
    stat = fs.statSync(name);
  } catch {
    couldNotRun(`there is no file or folder "${name}".`);
  }
  if (stat.isDirectory()) {
    const inside = fs
      .readdirSync(name)
      .filter((each) => each.endsWith('.json'))
      .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
    for (const each of inside) files.push(path.join(name, each));
  } else files.push(name);
}
if (files.length === 0) couldNotRun('the folder named holds no .json file.');

let dictionary = { concepts: {} };
let dictionaryName;
if (options['--dictionary'] !== undefined) {
  const file = options['--dictionary'];
  try {
    dictionary = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    couldNotRun(`the dictionary file "${file}" could not be read as JSON.`);
  }
  if (
    typeof dictionary !== 'object' ||
    dictionary === null ||
    typeof dictionary.concepts !== 'object' ||
    dictionary.concepts === null
  )
    couldNotRun(`the dictionary file "${file}" has no "concepts".`);
  dictionaryName =
    options['--dictionary-name'] ??
    (path.basename(file) === KEPT_HERE.file ? KEPT_HERE.name : path.basename(file));
}

const { checkForm, conceptsNamed, printChecks, countsOf } = await import(
  fileURLToPath(new URL('../src/check/index.ts', import.meta.url))
);
// Every file is read before a server is asked anything.
const texts = files.map((file) => {
  try {
    return fs.readFileSync(file, 'utf8');
  } catch {
    return couldNotRun(`the file "${file}" could not be read.`);
  }
});

const server = options['--server'];
let asked = [];
let held = new Map();
if (server !== undefined) {
  asked = texts.map((text) => conceptsNamed(text));
  const each = new Map(asked.flat().map((concept) => [concept.toLowerCase(), concept]));
  const { askServer, ServerProblem } = await import('./_ask-server.mjs');
  try {
    const answered = await askServer(server, [...each.values()], {
      user: process.env.OPENMRS_USER ?? '',
      password: process.env.OPENMRS_PASSWORD ?? '',
    });
    held = new Map([...answered].map(([concept, entry]) => [concept.toLowerCase(), entry]));
  } catch (problem) {
    couldNotRun(problem instanceof ServerProblem ? problem.message : 'asking the server failed.');
  }
}

/**
 * One form's dictionary under --server: what the server said of each concept it was asked for, by
 * the concept as that form writes it. One it was not asked for (a concept only a rule names) is as
 * the dictionary file has it, where one was given.
 */
const fromServer = (concepts) => {
  const askedHere = new Set(concepts.map((concept) => concept.toLowerCase()));
  return {
    concepts: Object.fromEntries([
      ...Object.entries(dictionary.concepts).filter(([id]) => !askedHere.has(id.toLowerCase())),
      ...concepts.flatMap((concept) => {
        const entry = held.get(concept.toLowerCase());
        return entry ? [[concept, entry]] : [];
      }),
    ]),
  };
};

const checks = files.map((file, at) =>
  checkForm(texts[at], server === undefined ? dictionary : fromServer(asked[at]), {
    fileName: path.basename(file),
    ...(dictionaryName !== undefined ? { dictionaryName } : {}),
    ...(server !== undefined ? { serverName: server, beside: dictionary } : {}),
    ownersOwn: options['--owners-own'] === true,
  }),
);

const report =
  options['--json'] === true
    ? JSON.stringify(checks, null, 2) + '\n'
    : printChecks(checks, { all: options['--all'] === true });
if (options['--out'] !== undefined) {
  try {
    fs.writeFileSync(options['--out'], report);
  } catch {
    couldNotRun(`the report could not be written to "${options['--out']}".`);
  }
  const total = { certain: 0, againstTheDictionary: 0, warnings: 0 };
  for (const check of checks) {
    const counts = countsOf(check);
    total.certain += counts.certain;
    total.againstTheDictionary += counts.againstTheDictionary;
    total.warnings += counts.warnings;
  }
  const against = server ?? dictionaryName ?? 'the dictionary given';
  process.stdout.write(
    `Form check: ${String(checks.length)} form(s) checked: ${String(total.certain)} certain fault(s), ${String(total.againstTheDictionary)} fault(s) against ${against}, ${String(total.warnings)} warning(s). The report is in ${options['--out']}. No form was changed.\n`,
  );
} else process.stdout.write(report);
