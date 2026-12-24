#!/usr/bin/env node
/* global process */
// Prints, for the forms' authors, every form with an id on two questions or more: each such id,
// the questions and how each rule that names it was read. From the repo's root:
//   npm run --silent forms:shared-names [forms folder] [dictionary file]
// The words are the form report's own.
import fs from 'node:fs';
import path from 'node:path';
import { forms } from './_load.mjs';

const dir = process.argv[2] ?? 'harness/forms/ampath';
const dictionaryFile = process.argv[3] ?? 'harness/forms-dictionary/ampath-dictionary.json';
const dictionary = JSON.parse(fs.readFileSync(dictionaryFile, 'utf8'));
const found = [];
for (const name of fs
  .readdirSync(dir)
  .filter((file) => file.endsWith('.json'))
  .sort()) {
  const { report } = forms.readForm(fs.readFileSync(path.join(dir, name), 'utf8'), dictionary);
  const shared = [...report.reported, ...report.held].filter((f) => f.what.startsWith('The id "'));
  // Questions with no id at all are not a shared name.
  const lines = shared.filter(
    (f) => !f.what.startsWith('The id "" ') && / is on (two|\d+) questions: /.test(f.what),
  );
  if (lines.length > 0) found.push({ file: name.replace(/\.json$/, ''), lines });
}
const ids = found.reduce((sum, each) => sum + each.lines.length, 0);
let out = `Ids on two or more questions: ${String(ids)} ids in ${String(found.length)} forms.\n`;
for (const { file, lines } of found) {
  out += `\n${file}\n`;
  for (const line of lines) out += `- ${line.what}\n`;
}
process.stdout.write(out);
