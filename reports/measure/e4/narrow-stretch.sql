-- Sitting E4: narrow.sql for one stretch of patients (`after` and `up_to`, set by store.ts), added to
-- the table: for the large size, where the whole in one statement does not fit in 4 GB. The one thing
-- taken for granted that narrow.sql does not: a group's row is of the same patient as its members.
-- MADE-UP DATA ONLY.
insert into answer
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
  left join (select obs_id, concept_id from record_obs where person_id > getvariable('after') and person_id <= getvariable('up_to')) g
    on g.obs_id = o.obs_group_id
where o.voided = 0 and e.voided = 0 and p.voided = 0
  and o.person_id > getvariable('after') and o.person_id <= getvariable('up_to')
order by o.person_id, e.encounter_datetime, o.encounter_id, o.obs_id;

