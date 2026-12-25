// The replica on MySQL: writes, as SQL on its output, a copy of the tables of the test backend that
// AMPATH's programs read, for the replica's own server. Reads the backend's database; never writes it.
//
//   node reports/replica/copy.mjs > a file to be given to the replica's server
//
// WHY A COPY. The layer `amrs` was views over the backend's tables; a view cannot reach another
// server. So the backend's tables are copied into a database named `openmrs` on the replica's
// server, and the layer is then made over them by the same two scripts as before, unchanged
// (reports/step-1b/layer.mjs, reports/step-2/layer.mjs). What differs between the two replicas is
// so the server, and nothing in the layer.
//
// WHAT IS COPIED. Eight tables whole, every column and row, and of two more only the backend's
// number and the long identifier, which the layer needs for its pairs. No name of any person is in
// them: person_name, patient_identifier and the rest are not asked for.
//
// WHAT IS CHANGED ON THE WAY. The character set: utf8mb4 there, utf8 here (as OpenMRS makes its
// database on a MySQL 5.7). The rules that tie a table to others (foreign keys) are left out, since
// most of the others are not here. Every index is kept.
import { execFileSync } from 'node:child_process';
import { BACKEND_CLIENT, backendQuery } from '../step-1b/db.mjs';

export const WHOLE = [
  'obs',
  'encounter',
  'person',
  'person_attribute',
  'visit',
  'orders',
  'location',
  'person_address',
];
const IDENTIFIERS = [
  ['concept', 'concept_id'],
  ['encounter_type', 'encounter_type_id'],
];

const dump = execFileSync(
  'docker',
  [
    ...BACKEND_CLIENT.slice(0, BACKEND_CLIENT.indexOf('mysql')),
    'mysqldump',
    '-uroot',
    '-popenmrs',
    '--skip-comments',
    '--skip-triggers',
    '--single-transaction',
    '--default-character-set=utf8mb4',
    'openmrs',
    ...WHOLE,
  ],
  { encoding: 'utf8', maxBuffer: 1024 * 1024 * 1024 },
);

const out = [
  `-- Written by reports/replica/copy.mjs. The test backend's tables that AMPATH's programs read. Made-up data only.
drop database if exists openmrs;
create database openmrs character set utf8 collate utf8_general_ci;
use openmrs;`,
];
// A row's text never begins a line (the dump writes a line's end inside a text as \n), so a line
// is a table's shape or a whole statement of rows, and only the shapes are changed.
let table = null;
for (const line of dump.split('\n')) {
  if (line.startsWith('/*M!')) continue; // a word to MariaDB's own client
  if (line.startsWith('CREATE TABLE')) table = [];
  if (table === null) {
    out.push(line);
    continue;
  }
  if (!line.startsWith('  CONSTRAINT ')) table.push(line);
  if (!line.startsWith(')')) continue;
  const end = table
    .pop()
    .replace(/ (DEFAULT )?CHARSET=\w+/, ' DEFAULT CHARSET=utf8')
    .replace(/ COLLATE=\w+/, '');
  table[table.length - 1] = table[table.length - 1].replace(/,$/, '');
  const shape = [...table, end].join('\n');
  if (/utf8mb4/.test(shape)) throw new Error(`a column has a character set of its own:\n${shape}`);
  out.push(shape);
  table = null;
}
for (const [name, number] of IDENTIFIERS) {
  const rows = backendQuery(`select ${number}, uuid from openmrs.${name} order by ${number}`);
  out.push(`create table ${name} (${number} int primary key, uuid char(38) not null unique);
insert into ${name} values
  ${rows.map(([id, uuid]) => `(${Number(id)},'${uuid.replace(/[^\w-]/g, '')}')`).join(',\n  ')};`);
}
process.stdout.write(`${out.join('\n')}\n`);

const counts = backendQuery(
  WHOLE.map(
    (name) =>
      `select '${name}', (select count(*) from openmrs.${name}), (select count(*) from information_schema.columns where table_schema = 'openmrs' and table_name = '${name}')`,
  ).join(' union all '),
);
console.error(
  `replica: copied from the test backend: ${counts.map(([n, rows, cols]) => `${n} (${rows} rows, ${cols} columns)`).join(', ')}; ` +
    `of ${IDENTIFIERS.map(([n]) => n).join(' and ')} the number and the long identifier only`,
);
