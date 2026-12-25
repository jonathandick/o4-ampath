-- Sitting E4: what came back beside AMPATH's own packed table and sitting E3's own, by MySQL itself.
select 'packed: AMPATH''s rows', (select count(*) from etl.flat_obs), 'loaded back', (select count(*) from e4.flat_obs),
  'the same in every column, letter for letter', (select count(*) from etl.flat_obs a join e4.flat_obs b using (encounter_id)
    where a.person_id <=> b.person_id and a.visit_id <=> b.visit_id and a.encounter_datetime <=> b.encounter_datetime
      and a.encounter_type <=> b.encounter_type and a.location_id <=> b.location_id and a.max_date_created <=> b.max_date_created
      and binary a.obs <=> binary b.obs and binary a.obs_datetimes <=> binary b.obs_datetimes) as same_rows;
