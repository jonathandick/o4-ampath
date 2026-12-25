-- Sitting E4: the empty table that flat-stretch.sql fills. MADE-UP DATA ONLY.
create or replace table flat_obs (person_id integer, visit_id integer, encounter_id integer, encounter_datetime timestamp,
  encounter_type integer, location_id integer, obs varchar, obs_datetimes varchar, max_date_created timestamp);
