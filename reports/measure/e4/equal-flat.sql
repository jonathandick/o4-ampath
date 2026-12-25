-- Sitting E4: the store's packed table beside AMPATH's own (etl.flat_obs, made by its program unchanged).
-- Row for row by encounter_id, every column, nothing sampled. MADE-UP DATA ONLY.
create or replace temp table equality as
with theirs as (
  select * exclude (obs_hex, obs_datetimes_hex), decode(unhex(obs_hex)) as obs, decode(unhex(obs_datetimes_hex)) as obs_datetimes
  from read_csv('theirs-flat.tsv', auto_detect = false, header = false, delim = '\t', quote = '', escape = '', nullstr = 'NULL', max_line_size = 1000000,
    columns = {'person_id': 'integer', 'visit_id': 'integer', 'encounter_id': 'integer', 'encounter_datetime': 'timestamp', 'encounter_type': 'integer', 'location_id': 'integer', 'obs_hex': 'varchar', 'obs_datetimes_hex': 'varchar', 'max_date_created': 'timestamp'})
)
select (select count(*) from theirs) as "theirs, rows", (select count(*) from flat_obs) as "the store's, rows",
    count(*) filter (where a.encounter_id is not null and b.encounter_id is not null) as "in both",
    count(distinct b.encounter_id) as "the store's encounter_ids, each once",
    count(*) filter (where a.encounter_id is not null and b.encounter_id is not null and a.person_id is distinct from b.person_id) as "person_id differs",
    count(*) filter (where a.encounter_id is not null and b.encounter_id is not null and a.visit_id is distinct from b.visit_id) as "visit_id differs",
    count(*) filter (where a.encounter_id is not null and b.encounter_id is not null and a.encounter_datetime is distinct from b.encounter_datetime) as "encounter_datetime differs",
    count(*) filter (where a.encounter_id is not null and b.encounter_id is not null and a.encounter_type is distinct from b.encounter_type) as "encounter_type differs",
    count(*) filter (where a.encounter_id is not null and b.encounter_id is not null and a.location_id is distinct from b.location_id) as "location_id differs",
    count(*) filter (where a.encounter_id is not null and b.encounter_id is not null and a.obs is distinct from b.obs) as "obs differs",
    count(*) filter (where a.encounter_id is not null and b.encounter_id is not null and a.obs_datetimes is distinct from b.obs_datetimes) as "obs_datetimes differs",
    count(*) filter (where a.encounter_id is not null and b.encounter_id is not null and a.max_date_created is distinct from b.max_date_created) as "max_date_created differs",
    sum(length(a.obs)) as "letters, AMPATH's", sum(length(b.obs)) as "letters, the store's", max(length(b.obs)) as "the longest"
from theirs a full join flat_obs b on a.encounter_id = b.encounter_id;
