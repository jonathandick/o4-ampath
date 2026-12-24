/* global console */
// Makes src/reader/key-table.ts from the key table of specs/o4-forms-s1-amendment.md.
// The amendment is the source; the generated file is never edited by hand.
// Run from the repo's root: node packages/forms/scripts/make-key-table.mjs
import fs from 'node:fs';
import prettier from 'prettier';

const text = fs.readFileSync('specs/o4-forms-s1-amendment.md', 'utf8');
const lines = text.slice(text.indexOf('## The key table')).split('\n');
const classes = {
  'Acted on': 'actedOn',
  'Understood, not acted on': 'notActedOn',
  'Unknown: holds the form': 'unknown',
};
const rows = [];
for (const line of lines) {
  const cells = line.split('|').map((c) => c.trim());
  const key = /^`([^`]+)`/.exec(cells[1] ?? '');
  if (!key) continue;
  const cls = classes[cells[4]];
  if (!cls) throw new Error(`No class for ${key[1]}: ${cells[4]}`);
  const note = cells.slice(5, -1).join('|');
  rows.push({ key: key[1], class: cls, reported: note.startsWith('**Reported.**'), note });
}

// The second source: specs/o4-forms-s5-amendment.md, part 2 (the closed list, L1 to L16) and part 0a
// with section 18a, item 4 (the owner's answers). Sprint 1's amendment is not edited.
const Q = 'pages.sections.questions';
const moved = [
  ...['validators', 'required', 'type', 'hide', 'readOnly', 'readonly', 'allowFutureDates'].map(
    (k) => `${Q}.questionOptions.${k}`,
  ),
  `${Q}.shownDateOptions`,
  `${Q}.rows`,
  `${Q}.readonly`,
  `${Q}.hide.hideExpressionWhen`,
  `${Q}.questionOptions.shownDateOptions.hde`,
  `${Q}.validator`,
  `${Q}.validators.allowFutureDate`,
  'pages.sections.type',
  'pages.sections.id',
];
const answered = {
  [`${Q}.questionOptions.id`]: ['notActedOn', 'L14: a second id, not read; reported'],
  [`${Q}.questionOptions.useMostRecentValue`]: ['actedOn', 'The earlier value is shown beside'],
  [`${Q}.questionOptions.autoPopulateWithMostRecentValue`]: [
    'actedOn',
    'The earlier value is shown beside',
  ],
  [`${Q}.questionOptions.enablePreviousValue`]: ['notActedOn', 'Understood; does nothing more'],
};
for (const row of rows) {
  if (answered[row.key]) {
    [row.class, row.note] = answered[row.key];
    row.reported = true;
  } else if (moved.includes(row.key)) {
    row.class = 'notActedOn';
    row.reported = true;
    row.note = "On sprint 5's closed list of misplaced settings: read at its right place; reported";
  } else if (row.class === 'unknown' && moved.some((k) => row.key.startsWith(`${k}.`))) {
    row.class = 'notActedOn';
    row.reported = false;
    row.note = "Under a setting on sprint 5's closed list; goes with it";
  }
}

// The third source: specs/o4-forms-s8-amendment.md, the settings no engine reads (S8-Sb to Se).
const NOT_A_QUESTION = 'A section written as a group';
const eighth = {
  'pages.sections.questionOptions': [
    'actedOn',
    true,
    `${NOT_A_QUESTION}: its questions are saved outside any group; reported (S8-Sc)`,
  ],
  'pages.sections.questionOptions.concept': [
    'actedOn',
    false,
    'Read to tell a section written as a group; reported at the key above (S8-Sc)',
  ],
  'pages.sections.questionOptions.rendering': [
    'actedOn',
    false,
    'Read to tell a section written as a group; reported at the key above (S8-Sc)',
  ],
  'pages.sections.required': ['actedOn', true, 'Makes no question required; reported (S8-Sd)'],
  [`${Q}.questionOptions.isSimpleValue`]: [
    'actedOn',
    true,
    'Read on a detail of the person only, and reported; on any other question it holds (S8-Sb)',
  ],
  [`${Q}.questionOptions.units`]: [
    'actedOn',
    true,
    'The unit of a number: shown after the label, reported, never sent (S8-Se)',
  ],
};
for (const row of rows) if (eighth[row.key]) [row.class, row.reported, row.note] = eighth[row.key];

const TABLE = 'packages/forms/src/reader/key-table.ts';
const out =
  '// Written by packages/forms/scripts/make-key-table.mjs from the key table of\n' +
  '// specs/o4-forms-s1-amendment.md. Do not edit by hand.\n' +
  "import type { KeyRow } from '../model/model.js';\n\n" +
  `export const KEY_TABLE: readonly KeyRow[] = ${JSON.stringify(rows, null, 2)};\n`;
// Written as the repo formats it, so that a run changes nothing that is not a change of the table.
const style = await prettier.resolveConfig(TABLE);
fs.writeFileSync(TABLE, await prettier.format(out, { ...style, parser: 'typescript' }));
console.log(`${rows.length} rows`);
