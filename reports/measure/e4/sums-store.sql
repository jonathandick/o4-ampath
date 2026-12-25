-- Sitting E4, the large size: the other side of sums-record.sql, over the store's own narrow table.
-- MADE-UP DATA ONLY.
create or replace temp table equality as
select person_id % 10 as tenth, count(*) as answers, sum(cast('0x' || left(md5(concat_ws('|', person_id, encounter_datetime, encounter_id, obs_id,
    ifnull(encounter_type::varchar, '~'), ifnull(form_id::varchar, '~'), ifnull(location_id::varchar, '~'), ifnull(visit_id::varchar, '~'), concept_id,
    value_kind::varchar, ifnull(value_coded::varchar, '~'),
    ifnull(case when value_numeric = trunc(value_numeric) and abs(value_numeric) < 1e15
      then cast(cast(value_numeric as bigint) as varchar) else cast(value_numeric as varchar) end, '~'),
    ifnull(value_datetime::varchar, '~'), ifnull(value_text, '~'), ifnull(value_drug::varchar, '~'), ifnull(value_modifier, '~'),
    obs_datetime, ifnull(obs_group_id::varchar, '~'), ifnull(group_concept_id::varchar, '~'), date_created)), 13) as bigint)) as fingerprints
from answer group by 1 order by 1;
