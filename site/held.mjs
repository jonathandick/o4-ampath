#!/usr/bin/env node
// node site/held.mjs   (after modules/form/scripts/prepare.mjs, before the site is built)
// The forms of the chart's list that do not open here, and why: the form module's panel says so
// before the engine is asked to open them (scenario 10). It is this distribution's own knowledge
// of its own test server (site/forms-here.json). Written into the module here, and not by the
// module, because a module may not read outside its own folder.
import { readFileSync, writeFileSync } from 'node:fs';
import process from 'node:process';
import { formsHere } from './why.mjs';

const root = new URL('../', import.meta.url);
const settings = JSON.parse(readFileSync(new URL('forms/forms.json', root), 'utf8'));
const { forms } = await formsHere();
const held = {};
for (const [record, entry] of Object.entries(settings.forms)) {
  const known = forms.find((f) => f.file === entry.file);
  if (!known) {
    process.stderr.write(`held: site/forms-here.json does not have "${entry.file}"\n`);
    process.exit(1);
  }
  if (!known.opensHere) held[record] = { name: entry.name, reasons: known.reasons };
}
writeFileSync(
  new URL('modules/form/src/generated/held.js', root),
  `export const held = ${JSON.stringify(held, null, 2)};\n`,
);
process.stdout.write(`held: ${String(Object.keys(held).length)} of them do not open here\n`);
