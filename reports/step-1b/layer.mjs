// Step 1b: writes, as SQL on its output, the thin layer named `amrs`. Nothing of AMPATH's is here;
// this is the rebuilt part. It reads the test backend's tables (on MySQL the copy of them that
// reports/replica/copy.mjs made; never written) to learn the
// columns of four record tables and the backend's own number for each concept.
//
//   node reports/step-1b/layer.mjs views   every one of the four as an ordinary view
//   node reports/step-1b/layer.mjs copy    the same, but `amrs.obs` a copied table with the index
//                                          the flattening program names (see docs/reports/steps/1b.md)
//
// THE NUMBERS. AMPATH's programs find an answer by AMPATH's number for its concept. The test backend
// gives every concept a number of its own. The pairs come from the engine's dictionary file
// (`exportConceptId`, from AMPATH's public 2020 export), tied by the concept's long identifier.
// A concept with no number there is shown under 9,000,000 + the backend's number: MADE UP, and
// far above any number of AMPATH's, so that it can never be read as one. The kinds of visit have
// no public number at all: every one is shown under 9,000,000 + the backend's number, MADE UP.
import { readFileSync } from 'node:fs';
import { query } from './db.mjs';

export const MADE_UP_FROM = 9_000_000;
const mode = process.argv[2];
if (!['views', 'copy'].includes(mode)) {
  console.error('Usage: node reports/step-1b/layer.mjs views|copy');
  process.exit(64);
}

const dictionary = JSON.parse(
  readFileSync(
    new URL('../../engine/harness/forms-dictionary/ampath-dictionary.json', import.meta.url),
    'utf8',
  ),
).concepts;

const columns = (table) =>
  query(
    `select column_name from information_schema.columns
     where table_schema = 'openmrs' and table_name = '${table}' order by ordinal_position`,
  ).map(([name]) => name);

// One pair for every concept the backend holds.
const pairs = [];
const taken = new Map();
for (const [id, uuid] of query('select concept_id, uuid from openmrs.concept')) {
  const number = dictionary[uuid]?.exportConceptId ?? null;
  if (number !== null && number >= MADE_UP_FROM)
    throw new Error(`AMPATH's number ${number} is in the range kept for made-up numbers`);
  if (number !== null && taken.has(number))
    throw new Error(
      `AMPATH's number ${number} is given to two concepts of the backend: ${taken.get(number)} and ${uuid}`,
    );
  if (number !== null) taken.set(number, uuid);
  pairs.push([Number(id), number ?? MADE_UP_FROM + Number(id), number === null ? 1 : 0]);
}
const kinds = query('select encounter_type_id from openmrs.encounter_type').map(([id]) => [
  Number(id),
  MADE_UP_FROM + Number(id),
  1,
]);

const values = (rows) => rows.map((row) => `(${row.join(',')})`).join(',\n  ');
const out = [];
out.push(`-- Written by reports/step-1b/layer.mjs (${mode}). The thin layer named amrs. Made-up data only.
drop database if exists amrs;
create database amrs;

create table amrs.o4_concept_pairs (
  backend_concept_id int primary key,
  ampath_number int not null unique,
  made_up tinyint not null comment '1: no public number; shown under 9,000,000 + the backend''s'
) comment 'Step 1b. The backend''s number for a concept beside AMPATH''s (public 2020 export)';
insert into amrs.o4_concept_pairs values
  ${values(pairs)};

create table amrs.o4_visit_kind_pairs (
  backend_encounter_type_id int primary key,
  ampath_number int not null unique,
  made_up tinyint not null
) comment 'Step 1b. Kinds of visit. AMPATH''s numbers are not public: every one here is made up';
insert into amrs.o4_visit_kind_pairs values
  ${values(kinds)};
`);

const obsColumns = columns('obs').map((name) =>
  name === 'concept_id'
    ? 'q.ampath_number as concept_id'
    : name === 'value_coded'
      ? 'a.ampath_number as value_coded'
      : `o.${name}`,
);
const obsSelect = `select
  ${obsColumns.join(',\n  ')}
from openmrs.obs o
  join amrs.o4_concept_pairs q on q.backend_concept_id = o.concept_id
  left join amrs.o4_concept_pairs a on a.backend_concept_id = o.value_coded`;

if (mode === 'views') {
  out.push(`create view amrs.obs as\n${obsSelect};\n`);
} else {
  // The flattening program says "from amrs.obs o use index (date_created)". The database refuses
  // that of a view, and of the backend's own table too, which has no index of that name. So this
  // one is a copy, made again on every run, with the index the program names.
  out.push(`create view amrs.o4_obs_as_view as\n${obsSelect};
create table amrs.obs (
  primary key (obs_id),
  index date_created (date_created),
  index encounter_id (encounter_id),
  index person_datetime (person_id, obs_datetime)
) as select * from amrs.o4_obs_as_view;
`);
}

const encounterColumns = columns('encounter').map((name) =>
  name === 'encounter_type' ? 'k.ampath_number as encounter_type' : `e.${name}`,
);
out.push(`create view amrs.encounter as select
  ${encounterColumns.join(',\n  ')}
from openmrs.encounter e
  join amrs.o4_visit_kind_pairs k on k.backend_encounter_type_id = e.encounter_type;

create view amrs.person as select * from openmrs.person;
create view amrs.person_attribute as select * from openmrs.person_attribute;
`);

process.stdout.write(out.join('\n'));
console.error(
  `step 1b: the layer (${mode}): ${pairs.length} concepts, ${pairs.filter((p) => !p[2]).length} under AMPATH's number, ` +
    `${pairs.filter((p) => p[2]).length} under a made-up one; ${kinds.length} kinds of visit, all made up`,
);
