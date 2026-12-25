-- Sitting E4: the store's narrow table beside E3's own (o4.answer), as MySQL exported it.
-- Row for row by obs_id, every column, nothing sampled. MADE-UP DATA ONLY.
create or replace temp table equality as
with theirs as (
  select * exclude (value_text_hex), decode(unhex(value_text_hex)) as value_text
  from read_csv('theirs-answer.tsv', auto_detect = false, header = false, delim = '\t', quote = '', escape = '', nullstr = 'NULL', max_line_size = 1000000,
    columns = {'person_id': 'integer', 'encounter_datetime': 'timestamp', 'encounter_id': 'integer', 'obs_id': 'integer', 'encounter_type': 'integer', 'form_id': 'integer', 'location_id': 'integer', 'visit_id': 'integer', 'concept_id': 'integer', 'value_kind': 'varchar', 'value_coded': 'integer', 'value_numeric': 'double', 'value_datetime': 'timestamp', 'value_text_hex': 'varchar', 'value_drug': 'integer', 'value_modifier': 'varchar', 'obs_datetime': 'timestamp', 'obs_group_id': 'integer', 'group_concept_id': 'integer', 'date_created': 'timestamp'})
)
select (select count(*) from theirs) as "theirs, rows", (select count(*) from answer) as "the store's, rows",
    count(*) filter (where a.obs_id is not null and b.obs_id is not null) as "in both",
    count(distinct b.obs_id) as "the store's obs_ids, each once",
    count(*) filter (where a.obs_id is not null and b.obs_id is not null and a.person_id is distinct from b.person_id) as "person_id differs",
    count(*) filter (where a.obs_id is not null and b.obs_id is not null and a.encounter_datetime is distinct from b.encounter_datetime) as "encounter_datetime differs",
    count(*) filter (where a.obs_id is not null and b.obs_id is not null and a.encounter_id is distinct from b.encounter_id) as "encounter_id differs",
    count(*) filter (where a.obs_id is not null and b.obs_id is not null and a.encounter_type is distinct from b.encounter_type) as "encounter_type differs",
    count(*) filter (where a.obs_id is not null and b.obs_id is not null and a.form_id is distinct from b.form_id) as "form_id differs",
    count(*) filter (where a.obs_id is not null and b.obs_id is not null and a.location_id is distinct from b.location_id) as "location_id differs",
    count(*) filter (where a.obs_id is not null and b.obs_id is not null and a.visit_id is distinct from b.visit_id) as "visit_id differs",
    count(*) filter (where a.obs_id is not null and b.obs_id is not null and a.concept_id is distinct from b.concept_id) as "concept_id differs",
    count(*) filter (where a.obs_id is not null and b.obs_id is not null and a.value_kind is distinct from b.value_kind) as "value_kind differs",
    count(*) filter (where a.obs_id is not null and b.obs_id is not null and a.value_coded is distinct from b.value_coded) as "value_coded differs",
    count(*) filter (where a.obs_id is not null and b.obs_id is not null and a.value_numeric is distinct from b.value_numeric) as "value_numeric differs",
    count(*) filter (where a.obs_id is not null and b.obs_id is not null and a.value_datetime is distinct from b.value_datetime) as "value_datetime differs",
    count(*) filter (where a.obs_id is not null and b.obs_id is not null and a.value_text is distinct from b.value_text) as "value_text differs",
    count(*) filter (where a.obs_id is not null and b.obs_id is not null and a.value_drug is distinct from b.value_drug) as "value_drug differs",
    count(*) filter (where a.obs_id is not null and b.obs_id is not null and a.value_modifier is distinct from b.value_modifier) as "value_modifier differs",
    count(*) filter (where a.obs_id is not null and b.obs_id is not null and a.obs_datetime is distinct from b.obs_datetime) as "obs_datetime differs",
    count(*) filter (where a.obs_id is not null and b.obs_id is not null and a.obs_group_id is distinct from b.obs_group_id) as "obs_group_id differs",
    count(*) filter (where a.obs_id is not null and b.obs_id is not null and a.group_concept_id is distinct from b.group_concept_id) as "group_concept_id differs",
    count(*) filter (where a.obs_id is not null and b.obs_id is not null and a.date_created is distinct from b.date_created) as "date_created differs"
from theirs a full join answer b on a.obs_id = b.obs_id;
