/* global process, console */
// Writes src/who-tables.ts from WHO's own LMS files (harness/forms-dictionary/who-growth-tables.md
// names them, their commit and their sha256 sums). Usage: node scripts/make-who-tables.mjs <dir>
// where <dir> holds wfhanthro.txt, wflanthro.txt, lenanthro.txt, bmianthro.txt (WorldHealthOrganization/anthro
// at b776d8a) and hfawho2007.txt, bfawho2007.txt (WorldHealthOrganization/anthroplus at 7cfcdb3).
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const dir = process.argv[2];
if (!dir) throw new Error('give the folder holding the six WHO files');

/** [file, name, key column, first key, step]; rows must run without gaps from the first key. */
const TABLES = [
  ['lenanthro.txt', 'lengthForAgeDays', 'age', 0, 1],
  ['bmianthro.txt', 'bmiForAgeDays', 'age', 0, 1],
  ['hfawho2007.txt', 'heightForAgeMonths', 'age', 60, 1],
  ['bfawho2007.txt', 'bmiForAgeMonths', 'age', 60, 1],
  ['wflanthro.txt', 'weightForLength', 'length', 45, 0.1],
  ['wfhanthro.txt', 'weightForHeight', 'height', 65, 0.1],
];

const sums = [];
let out = `// Written by scripts/make-who-tables.mjs from WHO's own LMS tables. Do not edit by hand.
// Sources (harness/forms-dictionary/who-growth-tables.md): WorldHealthOrganization/anthro at
// b776d8a12b1c97369c748b561159fd2ec4f4db58 and WorldHealthOrganization/anthroplus at
// 7cfcdb39026e9a55de55732bc3cf14c82261bcf7, folder data-raw/growthstandards/.
// Each table is one text per sex (boys, then girls) of "L M S" triples, one per step from the first key.

export interface LmsTable {
  /** The key of the first row: a day, a month, or a centimetre. */
  first: number;
  /** The step between rows, in the key's own unit. */
  step: number;
  boys: string;
  girls: string;
}

`;
for (const [file, name, keyColumn, first, step] of TABLES) {
  const text = readFileSync(path.join(dir, file), 'utf8');
  sums.push(`${file} ${createHash('sha256').update(text).digest('hex')}`);
  const [header, ...lines] = text.trim().split(/\r?\n/);
  const cols = header.split('\t');
  const at = (c) => cols.indexOf(c);
  const by = { 1: [], 2: [] };
  for (const line of lines) {
    const f = line.split('\t');
    by[f[at('sex')]].push([Number(f[at(keyColumn)]), f[at('l')], f[at('m')], f[at('s')]]);
  }
  for (const rows of Object.values(by))
    rows.forEach(([key], i) => {
      if (Math.abs(key - (first + i * step)) > 1e-6) throw new Error(`${file}: gap at row ${i}`);
    });
  const join = (rows) => rows.map(([, l, m, s]) => `${l} ${m} ${s}`).join(';');
  out += `export const ${name}: LmsTable = {\n  first: ${first},\n  step: ${step},\n  boys: '${join(by[1])}',\n  girls: '${join(by[2])}',\n};\n\n`;
}
out += `/** The sha256 of each source file the tables above were made from. */\nexport const WHO_SOURCE_SUMS: readonly string[] = ${JSON.stringify(sums, null, 2)};\n`;
writeFileSync(path.join(import.meta.dirname, '../src/who-tables.ts'), out);
console.log(sums.join('\n'));
