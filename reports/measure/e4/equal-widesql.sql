-- Sitting E4: the wide table by the store's own words (wide.sql), beside E3's own (o4.visit_state).
-- Row for row by encounter_id, every column, nothing sampled. MADE-UP DATA ONLY.
create or replace temp table equality as
with theirs as (
  select *
  from read_csv('theirs-wide.tsv', auto_detect = false, header = false, delim = '\t', quote = '', escape = '', nullstr = 'NULL', max_line_size = 1000000,
    columns = {'encounter_id': 'integer', 'person_id': 'integer', 'encounter_datetime': 'timestamp', 'encounter_type': 'integer', 'location_id': 'integer', 'is_clinical': 'tinyint', 'not_read': 'tinyint', 'return_date': 'date', 'return_date_obs': 'integer', 'death_date': 'date', 'regimen_on_record': 'tinyint', 'art_start_date': 'date', 'art_start_rule': 'varchar', 'art_start_location_id': 'integer'})
)
select (select count(*) from theirs) as "theirs, rows", (select count(*) from wide_by_sql) as "the store's, rows",
    count(*) filter (where a.encounter_id is not null and b.encounter_id is not null) as "in both",
    count(distinct b.encounter_id) as "the store's encounter_ids, each once",
    count(*) filter (where a.encounter_id is not null and b.encounter_id is not null and a.person_id is distinct from b.person_id) as "person_id differs",
    count(*) filter (where a.encounter_id is not null and b.encounter_id is not null and a.encounter_datetime is distinct from b.encounter_datetime) as "encounter_datetime differs",
    count(*) filter (where a.encounter_id is not null and b.encounter_id is not null and a.encounter_type is distinct from b.encounter_type) as "encounter_type differs",
    count(*) filter (where a.encounter_id is not null and b.encounter_id is not null and a.location_id is distinct from b.location_id) as "location_id differs",
    count(*) filter (where a.encounter_id is not null and b.encounter_id is not null and a.is_clinical is distinct from b.is_clinical) as "is_clinical differs",
    count(*) filter (where a.encounter_id is not null and b.encounter_id is not null and a.not_read is distinct from b.not_read) as "not_read differs",
    count(*) filter (where a.encounter_id is not null and b.encounter_id is not null and a.return_date is distinct from b.return_date) as "return_date differs",
    count(*) filter (where a.encounter_id is not null and b.encounter_id is not null and a.return_date_obs is distinct from b.return_date_obs) as "return_date_obs differs",
    count(*) filter (where a.encounter_id is not null and b.encounter_id is not null and a.death_date is distinct from b.death_date) as "death_date differs",
    count(*) filter (where a.encounter_id is not null and b.encounter_id is not null and a.regimen_on_record is distinct from b.regimen_on_record) as "regimen_on_record differs",
    count(*) filter (where a.encounter_id is not null and b.encounter_id is not null and a.art_start_date is distinct from b.art_start_date) as "art_start_date differs",
    count(*) filter (where a.encounter_id is not null and b.encounter_id is not null and a.art_start_rule is distinct from b.art_start_rule) as "art_start_rule differs",
    count(*) filter (where a.encounter_id is not null and b.encounter_id is not null and a.art_start_location_id is distinct from b.art_start_location_id) as "art_start_location_id differs"
from theirs a full join wide_by_sql b on a.encounter_id = b.encounter_id;
