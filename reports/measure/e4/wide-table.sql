-- Sitting E4: the walk's rows, from the file store.ts wrote, as the wide table. MADE-UP DATA ONLY.
create or replace table visit_state as
select * from read_csv('wide.tsv', auto_detect = false, header = false, delim = '\t', quote = '', escape = '', nullstr = 'NULL',
  columns = {'encounter_id': 'integer', 'person_id': 'integer', 'encounter_datetime': 'timestamp', 'encounter_type': 'integer',
    'location_id': 'integer', 'is_clinical': 'tinyint', 'not_read': 'tinyint', 'return_date': 'date', 'return_date_obs': 'integer',
    'death_date': 'date', 'regimen_on_record': 'tinyint', 'art_start_date': 'date', 'art_start_rule': 'varchar',
    'art_start_location_id': 'integer'});
