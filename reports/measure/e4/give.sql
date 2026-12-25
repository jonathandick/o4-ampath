-- Sitting E4: the store's packed and wide tables as files MySQL's own loader reads: a tab, a line's
-- end and a backslash in a text are written the way that loader expects. The folder is the one the
-- timing server is allowed to see (reports/measure/.made, never in git). MADE-UP DATA ONLY.
copy (select person_id, visit_id, encounter_id, encounter_datetime, encounter_type, location_id,
    replace(replace(replace(obs, chr(92), chr(92) || chr(92)), chr(9), chr(92) || 't'), chr(10), chr(92) || 'n') as obs,
    obs_datetimes, max_date_created from flat_obs order by encounter_id)
  to '../../.made/e4/flat.tsv' (format csv, header false, delimiter '\t', quote '', escape '', nullstr '\N');
copy (select * from visit_state order by encounter_id)
  to '../../.made/e4/wide.tsv' (format csv, header false, delimiter '\t', quote '', escape '', nullstr '\N');
