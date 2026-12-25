-- Sitting E4: the store's visit records beside E3's own (o4.visit_record).
-- Row for row by encounter_id, every column, nothing sampled. MADE-UP DATA ONLY.
create or replace temp table equality as
with theirs as (
  select *
  from read_csv('theirs-visits.tsv', auto_detect = false, header = false, delim = '\t', quote = '', escape = '', nullstr = 'NULL', max_line_size = 1000000,
    columns = {'person_id': 'integer', 'encounter_datetime': 'timestamp', 'encounter_id': 'integer', 'encounter_type': 'integer', 'form_id': 'integer', 'location_id': 'integer', 'visit_id': 'integer', 'answers': 'integer'})
)
select (select count(*) from theirs) as "theirs, rows", (select count(*) from visit_record) as "the store's, rows",
    count(*) filter (where a.encounter_id is not null and b.encounter_id is not null) as "in both",
    count(distinct b.encounter_id) as "the store's encounter_ids, each once",
    count(*) filter (where a.encounter_id is not null and b.encounter_id is not null and a.person_id is distinct from b.person_id) as "person_id differs",
    count(*) filter (where a.encounter_id is not null and b.encounter_id is not null and a.encounter_datetime is distinct from b.encounter_datetime) as "encounter_datetime differs",
    count(*) filter (where a.encounter_id is not null and b.encounter_id is not null and a.encounter_type is distinct from b.encounter_type) as "encounter_type differs",
    count(*) filter (where a.encounter_id is not null and b.encounter_id is not null and a.form_id is distinct from b.form_id) as "form_id differs",
    count(*) filter (where a.encounter_id is not null and b.encounter_id is not null and a.location_id is distinct from b.location_id) as "location_id differs",
    count(*) filter (where a.encounter_id is not null and b.encounter_id is not null and a.visit_id is distinct from b.visit_id) as "visit_id differs",
    count(*) filter (where a.encounter_id is not null and b.encounter_id is not null and a.answers is distinct from b.answers) as "answers differs"
from theirs a full join visit_record b on a.encounter_id = b.encounter_id;
