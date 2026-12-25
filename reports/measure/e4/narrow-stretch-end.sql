-- Sitting E4: the visit records, once narrow-stretch.sql has filled the narrow table: as in narrow.sql.
-- MADE-UP DATA ONLY.
create or replace table visit_record as
select person_id, encounter_datetime, encounter_id, min(encounter_type) as encounter_type,
  min(form_id) as form_id, min(location_id) as location_id, min(visit_id) as visit_id,
  cast(count(*) as integer) as answers
from answer group by person_id, encounter_datetime, encounter_id
order by person_id, encounter_datetime, encounter_id;
