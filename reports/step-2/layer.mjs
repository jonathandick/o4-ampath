// Step 2: writes, as SQL on its output, what step 2 adds to the thin layer named `amrs`, after
// step 1b's layer (reports/step-1b/layer.mjs copy, run again by reports/2.sh and not edited).
// Nothing of AMPATH's is here; this is the rebuilt part. The backend's database is read, never
// written.
//
//   node reports/step-2/layer.mjs <antenatal>   <antenatal> is the number the antenatal kind of
//                                               visit is shown under: 265 or 10 (see KINDS below)
//
// 1. THE KINDS OF VISIT. Five of the backend's kinds get one of AMPATH's numbers; all the others
//    stay at 9,000,000 + the backend's number, made up, as step 1b left them.
// 2. FOUR MORE RECORD TABLES, each an ordinary view: visit, location, orders, person_address.
// docs/reports/steps/2.md says which program reads which, and where each number was read.
import { query } from '../step-1b/db.mjs';

// Where each number was read, in AMPATH/etl at commit f2c02d9:
//  2    adult return: etl-scripts/interesting_sql/data_monitoring_v1.1.sql line 13 counts
//       encounter_type=2 under the name adult_return. 2 is on the HIV summary's list of clinical
//       kinds (generate_hiv_summary_v15_12.sql line 297). READ, not guessed.
//  4    paediatric return: the same file's line 15 counts encounter_type=4 under the name peds_return.
//       Tied to the forms' PEDSRETURN by name only (docs/reports/moh-731/kinds-of-visit.json), as 2
//       is to ADULTRETURN. On both programs' lists of clinical kinds. Added for patients J and K.
//  1    adult initial, and
//  3    paediatric initial: the same file's lines 12 and 14 count encounter_type=1 and =3 under the
//       names adult_init and peds_initial. Tied to the forms' ADULTINITIAL and PEDSINITIAL by name
//       only, as 2 and 4 are. On both programs' lists of clinical kinds. Added for line 3.1's
//       patients (reports/4.sh --records); a backend without their records may lack the kinds.
//  265  antenatal, the likeliest: etl-scripts/stored-procedures/datalake/create_flat_moh_711.sql
//       line 32 says "ANC (encounter types 264, 265)". Which of the two this form's kind is cannot
//       be told from the public code: 265 is A GUESS between two. Neither is on the summary's list.
//  10   antenatal, the other candidate: data_monitoring_v1.1.sql line 16 counts encounter_type=10
//       under the name pmtct_anc; 10 IS on the summary's list of clinical kinds. Less likely to be
//       this form's kind (docs/reports/steps/2.md, "The kinds of visit").
const ADULT_INITIAL = '8d5b27bc-c2cc-11de-8d13-0010c6dffd0f';
const PAEDIATRIC_INITIAL = '8d5b2dde-c2cc-11de-8d13-0010c6dffd0f';
const ADULT_RETURN = '8d5b2be0-c2cc-11de-8d13-0010c6dffd0f';
const PAEDIATRIC_RETURN = '8d5b3108-c2cc-11de-8d13-0010c6dffd0f';
const ANTENATAL = '26bfc6b7-28d0-41ab-90c5-e101af46d06d';
const antenatal = Number(process.argv[2]);
if (![265, 10].includes(antenatal)) {
  console.error('Usage: node reports/step-2/layer.mjs 265|10');
  process.exit(64);
}
// The kind, AMPATH's number for it, and how sure (the column made_up, explained below).
const KINDS = [
  [ADULT_INITIAL, 1, 0],
  [PAEDIATRIC_INITIAL, 3, 0],
  [ADULT_RETURN, 2, 0],
  [PAEDIATRIC_RETURN, 4, 0],
  [ANTENATAL, antenatal, 2],
];

// AMPATH's programs treat kinds of whole visit 24, 25, 80 and 104 specially (the summary, lines
// 290 to 298), and the backend's own kinds of whole visit run from 1 to 25. So each is shown under
// 30,000 + the backend's number: MADE UP. (Not 9,000,000: the summary keeps this in a column that
// holds nothing above 32,767.)
const VISIT_KIND_FROM = 30_000;

const columns = (table) =>
  query(
    `select column_name from information_schema.columns
     where table_schema = 'openmrs' and table_name = '${table}' order by ordinal_position`,
  ).map(([name]) => name);

const out = [
  `-- Written by reports/step-2/layer.mjs (antenatal as ${antenatal}). Made-up data only.`,
];
for (const [uuid, number, madeUp] of KINDS) {
  const [[id] = []] = query(
    `select encounter_type_id from openmrs.encounter_type where uuid = '${uuid}'`,
  );
  // Only line 3.1's records have these two: with none of them there is nothing to show.
  if (!id && [ADULT_INITIAL, PAEDIATRIC_INITIAL].includes(uuid)) continue;
  if (!id) throw new Error(`the backend has no kind of visit ${uuid}: run reports/1a.sh first`);
  out.push(
    `update amrs.o4_visit_kind_pairs set ampath_number = ${number}, made_up = ${madeUp}
  where backend_encounter_type_id = ${id};`,
  );
}
out.push(`alter table amrs.o4_visit_kind_pairs
  modify made_up tinyint not null comment '0: read in AMPATH''s public programs. 1: made up, 9,000,000 + the backend''s. 2: one of AMPATH''s numbers, but which kind it is there is a guess';

create or replace view amrs.visit as select
  ${columns('visit')
    .map((name) =>
      name === 'visit_type_id'
        ? `${VISIT_KIND_FROM} + v.visit_type_id as visit_type_id`
        : `v.${name}`,
    )
    .join(',\n  ')}
from openmrs.visit v;

create or replace view amrs.orders as select
  ${columns('orders')
    .map((name) => (name === 'concept_id' ? 'q.ampath_number as concept_id' : `o.${name}`))
    .join(',\n  ')}
from openmrs.orders o
  join amrs.o4_concept_pairs q on q.backend_concept_id = o.concept_id;

create or replace view amrs.location as select * from openmrs.location;
create or replace view amrs.person_address as select * from openmrs.person_address;
`);
process.stdout.write(out.join('\n'));
