-- Sitting E4, the large size: AMPATH's packed text made by MySQL itself, straight from the record, for
-- one patient in fifty, in the words of sitting E3's flat-from-narrow.sql (shown there to be AMPATH's
-- own, letter for letter), and each row fingerprinted. NOT AMPATH's own program, and not every
-- patient. sums-packed-store.sql does the same over the store's packed table. MADE-UP DATA ONLY.
set session group_concat_max_len=100000;
select person_id % 500 div 50, count(*), sum(cast(conv(left(md5(concat_ws('|', person_id, ifnull(visit_id, '~'), encounter_id, encounter_datetime,
    ifnull(encounter_type, '~'), ifnull(location_id, '~'), ifnull(obs, '~'), ifnull(obs_datetimes, '~'),
    max_date_created)), 13), 16, 10) as unsigned)) as fingerprints
from (
select person_id, visit_id, encounter_id, encounter_datetime, encounter_type, location_id,
  group_concat(
    case value_kind
      when 'coded' then concat('!!', concept_id, '=', value_coded, '!!')
      when 'numeric' then concat('!!', concept_id, '=', value_numeric, '!!')
      when 'datetime' then concat('!!', concept_id, '=', date(value_datetime), '!!')
      when 'text' then concat('!!', concept_id, '=', value_text, '!!')
      when 'drug' then concat('!!', concept_id, '=', value_drug, '!!')
      when 'modifier' then concat('!!', concept_id, '=', value_modifier, '!!')
    end
    order by concept_id, value_coded, obs_id separator ' ## ') as obs,
  group_concat(
    case when value_kind <> 'group' then concat('!!', concept_id, '=', date(obs_datetime), '!!') end
    order by concept_id, value_coded, obs_id separator ' ## ') as obs_datetimes,
  max(date_created) as max_date_created
from (
  select straight_join o.person_id, e.visit_id, o.encounter_id, e.encounter_datetime, e.encounter_type, e.location_id, o.obs_id, o.concept_id,
    case when o.value_coded is not null then 'coded' when o.value_numeric is not null then 'numeric'
         when o.value_datetime is not null then 'datetime' when o.value_text is not null then 'text'
         when o.value_drug is not null then 'drug' when o.value_modifier is not null then 'modifier' else 'group' end as value_kind,
    o.value_coded, o.value_numeric, o.value_datetime, o.value_text, o.value_drug, o.value_modifier, o.obs_datetime, o.date_created
  from amrs.person p
    join amrs.encounter e on e.patient_id = p.person_id
    join amrs.obs o on o.encounter_id = e.encounter_id
  where p.person_id % 50 = 0 and o.voided = 0 and e.voided = 0 and p.voided = 0
) standing
group by person_id, encounter_datetime, encounter_id
) packed
group by 1 order by 1;
