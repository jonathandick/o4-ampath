-- Sitting E4: the narrow table of standing answers in the column store, from the copied tables.
-- The same rows and the same columns as reports/measure/e3/narrow.sql makes in MySQL, in the same
-- order; no index and no key is made (the store reads by column and by stretches of the order).
-- MADE-UP DATA ONLY.
create or replace table answer as
select o.person_id, e.encounter_datetime, o.encounter_id, o.obs_id, e.encounter_type, e.form_id,
  e.location_id, e.visit_id, o.concept_id,
  cast(case when o.value_coded is not null then 'coded' when o.value_numeric is not null then 'numeric'
       when o.value_datetime is not null then 'datetime' when o.value_text is not null then 'text'
       when o.value_drug is not null then 'drug' when o.value_modifier is not null then 'modifier'
       else 'group' end as enum('coded','numeric','datetime','text','drug','modifier','group')) as value_kind,
  o.value_coded, o.value_numeric, o.value_datetime, o.value_text, o.value_drug, o.value_modifier,
  o.obs_datetime, o.obs_group_id, g.concept_id as group_concept_id, o.date_created
from record_obs o
  join record_encounter e on e.encounter_id = o.encounter_id
  join record_person p on p.person_id = o.person_id
  left join record_obs g on g.obs_id = o.obs_group_id
where o.voided = 0 and e.voided = 0 and p.voided = 0
order by o.person_id, e.encounter_datetime, o.encounter_id, o.obs_id;

create or replace table visit_record as
select person_id, encounter_datetime, encounter_id, min(encounter_type) as encounter_type,
  min(form_id) as form_id, min(location_id) as location_id, min(visit_id) as visit_id,
  cast(count(*) as integer) as answers
from answer group by person_id, encounter_datetime, encounter_id
order by person_id, encounter_datetime, encounter_id;
