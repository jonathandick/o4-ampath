-- Sitting E4, the large size: a sum over every row of what the narrow table must hold, worked out by
-- MySQL itself from the record, by sitting E3's own question (reports/measure/e3/narrow.sql) and
-- without writing its table. Each row's nineteen values and its kind are put in one text, that text
-- is fingerprinted (md5), and the first 52 bits of the fingerprints are added up, a tenth of the
-- patients to a line. The answers are read in the order of their numbers, a part at a time (@after and
-- @up_to, set by e4.sh), which changes the speed and not the sum. sums-store.sql does the same over the store's table. MADE-UP DATA ONLY.
select straight_join o.person_id % 10, count(*), sum(cast(conv(left(md5(concat_ws('|', o.person_id, e.encounter_datetime, o.encounter_id, o.obs_id,
    ifnull(e.encounter_type, '~'), ifnull(e.form_id, '~'), ifnull(e.location_id, '~'), ifnull(e.visit_id, '~'), o.concept_id,
    case when o.value_coded is not null then 'coded' when o.value_numeric is not null then 'numeric'
         when o.value_datetime is not null then 'datetime' when o.value_text is not null then 'text'
         when o.value_drug is not null then 'drug' when o.value_modifier is not null then 'modifier' else 'group' end,
    ifnull(o.value_coded, '~'), ifnull(o.value_numeric, '~'), ifnull(o.value_datetime, '~'), ifnull(o.value_text, '~'),
    ifnull(o.value_drug, '~'), ifnull(o.value_modifier, '~'), o.obs_datetime, ifnull(o.obs_group_id, '~'),
    ifnull(g.concept_id, '~'), o.date_created)), 13), 16, 10) as unsigned)) as fingerprints
from amrs.obs o
  join amrs.encounter e on e.encounter_id = o.encounter_id
  join amrs.person p on p.person_id = o.person_id
  left join amrs.obs g on g.obs_id = o.obs_group_id
where o.obs_id > @after and o.obs_id <= @up_to and o.voided = 0 and e.voided = 0 and p.voided = 0
group by 1 order by 1;
