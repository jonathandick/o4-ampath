#!/usr/bin/env node
// node modules/form/scripts/prepare.mjs
// Copies the form files that forms/forms.json maps into this module (src/generated/), and writes
// src/generated/forms.js, which hands them to the screen. A module may not read files outside
// its own folder, so the files are copied in when the site is built; forms/ stays the one place
// they are kept. A file the map names that is not in forms/files/ stops the build.
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const formsDir = path.resolve(here, '../../../forms');
const out = path.resolve(here, '../src/generated');
const settings = JSON.parse(readFileSync(path.join(formsDir, 'forms.json'), 'utf8'));

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
copyFileSync(path.join(formsDir, 'corrections.json'), path.join(out, 'corrections.json'));

const lines = ["import corrections from './corrections.json';"];
const files = [];
let n = 0;
for (const [record, entry] of Object.entries(settings.forms)) {
  const from = path.join(formsDir, 'files', entry.file);
  if (!existsSync(from)) {
    process.stderr.write(`prepare: forms/forms.json names "${entry.file}", which is not in forms/files/\n`);
    process.exit(1);
  }
  const name = `form-${String(n)}.json`;
  copyFileSync(from, path.join(out, name));
  lines.push(`import form${String(n)} from './${name}';`);
  files.push(`    ${JSON.stringify(record)}: JSON.stringify(form${String(n)}),`);
  n += 1;
}
lines.push(
  '',
  'export const forms = {',
  `  providerRole: ${JSON.stringify(settings.providerRole)},`,
  '  corrections,',
  '  files: {',
  ...files,
  '  },',
  '};',
  '',
);
writeFileSync(path.join(out, 'forms.js'), lines.join('\n'));
process.stdout.write(`prepare: ${String(n)} form file(s) handed to the form module\n`);
