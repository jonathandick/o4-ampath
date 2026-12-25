-- Sitting E4, the large size: the other side of sums-packed.sql, over the store's packed table, for the
-- same one patient in fifty. MADE-UP DATA ONLY.
create or replace temp table equality as
select person_id % 500 // 50 as part, count(*) as visit_records, sum(cast('0x' || left(md5(concat_ws('|', person_id, ifnull(visit_id::varchar, '~'), encounter_id, encounter_datetime,
    ifnull(encounter_type::varchar, '~'), ifnull(location_id::varchar, '~'), ifnull(obs, '~'), ifnull(obs_datetimes, '~'),
    max_date_created)), 13) as bigint)) as fingerprints
from flat_obs where person_id % 50 = 0 group by 1 order by 1;
