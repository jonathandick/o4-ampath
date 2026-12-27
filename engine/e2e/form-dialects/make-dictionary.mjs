#!/usr/bin/env node
/* global process, URL */
// Writes made-up-dictionary.json: one entry for every concept the five demo forms name, and for the
// worked example of docs/design/one-engine-many-schemas.md. The datatypes are guessed from how each
// question is drawn, the names are the forms' own labels marked "made up", and no dictionary was
// asked: it exists so that a missing concept does not mask a fault of the schema, and for nothing else.
//   node e2e/form-dialects/make-dictionary.mjs && npx prettier --write e2e/form-dialects/made-up-dictionary.json
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const here = (name) => fileURLToPath(new URL(name, import.meta.url));
const DATATYPE = {
  number: 'Numeric',
  text: 'Text',
  textarea: 'Text',
  date: 'Date',
  datetime: 'Datetime',
  group: 'N/A',
  repeating: 'N/A',
  file: 'Complex',
  'ui-select-extended': 'Text',
};
const concepts = {};
const add = (id, name, role, datatype) => {
  const entry = (concepts[id] ??= { source: 'made-up', namedAs: [], names: {} });
  if (!entry.namedAs.includes(role)) entry.namedAs.push(role);
  entry.names.fullySpecified ??= `Made up: ${name}`;
  // How a question is drawn says more than being an answer, whichever comes first.
  if (role === 'question' || entry.datatype === undefined) entry.datatype = datatype;
  entry.class ??= datatype === 'N/A' && role === 'question' ? 'ConvSet' : 'Misc';
  if (datatype === 'Numeric' && role === 'question') entry.allowDecimal = true;
  return entry;
};
const question = (q) => {
  const options = q.questionOptions ?? {};
  if (options.concept) {
    const drawn = DATATYPE[options.rendering] ?? 'Coded';
    const entry = add(options.concept, q.label ?? q.id, 'question', drawn);
    for (const answer of options.answers ?? []) {
      add(answer.concept, answer.label ?? answer.concept, 'answer', 'N/A');
      entry.answers = [...new Set([...(entry.answers ?? []), answer.concept])];
    }
    const members = (q.questions ?? []).map((inner) => inner.questionOptions?.concept);
    if (members.length > 0) entry.setMembers = members.filter(Boolean);
  }
  for (const order of options.selectableOrders ?? [])
    add(order.concept, order.label, 'orderable', 'N/A');
  if (options.diagnosis?.conceptSet)
    add(options.diagnosis.conceptSet, `the set of ${q.label}`, 'set', 'N/A');
  for (const inner of q.questions ?? []) question(inner);
};
const files = readdirSync(here('forms'))
  .filter((name) => name.endsWith('.json'))
  .sort()
  .map((name) => JSON.parse(readFileSync(here(`forms/${name}`), 'utf8')));
files.push(JSON.parse(readFileSync(here('worked-example.json'), 'utf8')));
for (const form of files)
  for (const page of form.pages)
    for (const section of page.sections ?? []) for (const q of section.questions ?? []) question(q);

const about =
  'Made up, for the checks of e2e/form-dialects and nothing else. One entry for every concept the five demo forms and the worked example name. The identifiers are the forms’; the names, datatypes, answers and sets are guessed from the forms, not read from any dictionary. Written by make-dictionary.mjs. No person.';
writeFileSync(
  here('made-up-dictionary.json'),
  JSON.stringify({ about, concepts: Object.fromEntries(Object.entries(concepts).sort()) }, null, 2),
);
process.stdout.write(`${String(Object.keys(concepts).length)} concepts\n`);
