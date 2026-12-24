#!/usr/bin/env node
/* global process, URL */
// Prints a form's report. From the repo's root:
//   node packages/forms/bin/report.mjs "<form file>" [dictionary file] [--json]
// The core itself reads no file; this command reads the two files and hands their text over.
import fs from 'node:fs';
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

const args = process.argv.slice(2).filter((arg) => arg !== '--json');
const formFile = args[0] ?? 'harness/forms/ampath/poc triage encounter form v1.2.json';
const dictionaryFile = args[1] ?? 'harness/forms-dictionary/ampath-dictionary.json';
const { readForm, printReport } = await import(
  fileURLToPath(new URL('../src/index.ts', import.meta.url))
);
const { report } = readForm(
  fs.readFileSync(formFile, 'utf8'),
  JSON.parse(fs.readFileSync(dictionaryFile, 'utf8')),
);
process.stdout.write(
  process.argv.includes('--json') ? JSON.stringify(report, null, 2) + '\n' : printReport(report),
);
