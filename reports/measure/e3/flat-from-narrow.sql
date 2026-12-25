-- Sitting E3: AMPATH's packed table (`flat_obs`) made FROM the narrow table, into `o4.flat_obs`, to
-- be laid beside AMPATH's own `etl.flat_obs`. The same columns and the same words for each value as
-- AMPATH's flat_obs_v1.3.sql; what differs is said here and nowhere hidden:
--   - it reads `o4.answer`, where struck-out answers are already left out;
--   - within one visit record, answers to the same question with the same coded value are put in
--     the order of the answer's own number. AMPATH's program asks for no order among them, so its
--     order there is whatever the server happened to give.
-- MADE-UP DATA ONLY.
set session group_concat_max_len=100000;
set @boundary := '!!';
drop table if exists o4.flat_obs;
create table o4.flat_obs (
  person_id int,
  visit_id int,
  encounter_id int,
  encounter_datetime datetime,
  encounter_type int,
  location_id int,
  obs text,
  obs_datetimes text,
  max_date_created datetime,
  primary key (encounter_id),
  index person_date (person_id, encounter_datetime)
) engine=InnoDB default charset=latin1;

insert into o4.flat_obs
select person_id, visit_id, encounter_id, encounter_datetime, encounter_type, location_id,
  group_concat(
    case value_kind
      when 'coded' then concat(@boundary, concept_id, '=', value_coded, @boundary)
      when 'numeric' then concat(@boundary, concept_id, '=', value_numeric, @boundary)
      when 'datetime' then concat(@boundary, concept_id, '=', date(value_datetime), @boundary)
      when 'text' then concat(@boundary, concept_id, '=', value_text, @boundary)
      when 'drug' then concat(@boundary, concept_id, '=', value_drug, @boundary)
      when 'modifier' then concat(@boundary, concept_id, '=', value_modifier, @boundary)
    end
    order by concept_id, value_coded, obs_id separator ' ## '),
  group_concat(
    case when value_kind <> 'group' then concat(@boundary, concept_id, '=', date(obs_datetime), @boundary) end
    order by concept_id, value_coded, obs_id separator ' ## '),
  max(date_created)
from o4.answer
group by person_id, encounter_datetime, encounter_id;
