-- Sitting E4: AMPATH's packed table from the narrow one, in the column store: the grouping of
-- reports/measure/e3/flat-from-narrow.sql. Two things are said here that MySQL does by itself:
--   - empty codes come first in the order (MySQL's way; this store puts them last);
--   - a number is written as MySQL writes it: 120 and not 120.0. Whole numbers below 1e15 are
--     written as whole numbers; any other is left to the store's own shortest writing.
-- MADE-UP DATA ONLY.
create or replace table flat_obs as
select person_id, min(visit_id) as visit_id, encounter_id, encounter_datetime,
  min(encounter_type) as encounter_type, min(location_id) as location_id,
  string_agg('!!' || concept_id || '=' || case value_kind
      when 'coded' then cast(value_coded as varchar)
      when 'numeric' then case when value_numeric = trunc(value_numeric) and abs(value_numeric) < 1e15
        then cast(cast(value_numeric as bigint) as varchar) else cast(value_numeric as varchar) end
      when 'datetime' then cast(cast(value_datetime as date) as varchar)
      when 'text' then value_text
      when 'drug' then cast(value_drug as varchar)
      when 'modifier' then value_modifier end || '!!',
    ' ## ' order by concept_id, value_coded nulls first, obs_id) as obs,
  string_agg(case when value_kind <> 'group'
      then '!!' || concept_id || '=' || cast(cast(obs_datetime as date) as varchar) || '!!' end,
    ' ## ' order by concept_id, value_coded nulls first, obs_id) as obs_datetimes,
  max(date_created) as max_date_created
from answer
group by person_id, encounter_datetime, encounter_id;
