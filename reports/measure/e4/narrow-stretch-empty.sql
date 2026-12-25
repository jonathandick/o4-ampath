-- Sitting E4: the empty table that narrow-stretch.sql fills. MADE-UP DATA ONLY.
create or replace table answer (person_id integer, encounter_datetime timestamp, encounter_id integer, obs_id integer,
  encounter_type integer, form_id integer, location_id integer, visit_id integer, concept_id integer,
  value_kind enum('coded','numeric','datetime','text','drug','modifier','group'), value_coded integer, value_numeric double,
  value_datetime timestamp, value_text varchar, value_drug integer, value_modifier varchar, obs_datetime timestamp,
  obs_group_id integer, group_concept_id integer, date_created timestamp);
