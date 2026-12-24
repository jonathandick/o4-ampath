#!/usr/bin/env node
/* global process */
// Prints a form's logic sheet as a page of HTML, one question's row to a line. From the repo's root:
//   npm run --silent forms:logic-sheet -- "<form file>" [dictionary file]
import fs from 'node:fs';
import { forms } from './_load.mjs';

const formFile = process.argv[2] ?? 'harness/forms/ampath/poc triage encounter form v1.2.json';
const dictionaryFile = process.argv[3] ?? 'harness/forms-dictionary/ampath-dictionary.json';
const { model, report } = forms.readForm(
  fs.readFileSync(formFile, 'utf8'),
  JSON.parse(fs.readFileSync(dictionaryFile, 'utf8')),
);
if (model === null) {
  process.stderr.write(
    `${formFile} is not a form the engine can read: ${report.held.map((f) => f.what).join(' ')}\n`,
  );
  process.exit(1);
}
process.stdout.write(
  forms.logicSheet(model, report, JSON.parse(fs.readFileSync(dictionaryFile, 'utf8'))),
);
