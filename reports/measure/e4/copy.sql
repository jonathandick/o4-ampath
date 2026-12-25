-- Sitting E4: the exported files read into the column store: three tables of the record, whole
-- (struck-out rows too, with their mark), only the columns the narrow table and the walk need.
-- Free text comes as hexadecimal digits (export.sh says why) and is turned back here.
-- The files are named from the folder the program stands in. MADE-UP DATA ONLY.
create or replace table record_obs as
select * exclude (value_text_hex), decode(unhex(value_text_hex)) as value_text
from read_csv('obs-*.tsv', auto_detect = false, header = false, delim = '\t', quote = '', escape = '', nullstr = 'NULL',
  columns = {'obs_id': 'integer', 'person_id': 'integer', 'encounter_id': 'integer', 'concept_id': 'integer',
    'value_coded': 'integer', 'value_numeric': 'double', 'value_datetime': 'timestamp', 'value_text_hex': 'varchar',
    'value_drug': 'integer', 'value_modifier': 'varchar', 'obs_datetime': 'timestamp', 'obs_group_id': 'integer',
    'date_created': 'timestamp', 'voided': 'tinyint'});
create or replace table record_encounter as
select * from read_csv('encounter.tsv', auto_detect = false, header = false, delim = '\t', quote = '', escape = '', nullstr = 'NULL',
  columns = {'encounter_id': 'integer', 'encounter_datetime': 'timestamp', 'encounter_type': 'integer', 'form_id': 'integer',
    'location_id': 'integer', 'visit_id': 'integer', 'voided': 'tinyint'});
create or replace table record_person as
select * from read_csv('person.tsv', auto_detect = false, header = false, delim = '\t', quote = '', escape = '', nullstr = 'NULL',
  columns = {'person_id': 'integer', 'gender': 'varchar', 'birthdate': 'date', 'dead': 'tinyint',
    'death_date': 'timestamp', 'voided': 'tinyint'});
