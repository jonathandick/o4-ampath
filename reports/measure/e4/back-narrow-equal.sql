-- Sitting E4: the narrow table that came back beside sitting E3's own, by MySQL itself, value by
-- value as the server holds them (not as text). MADE-UP DATA ONLY.
select 'narrow: E3''s rows', (select count(*) from o4.answer), 'loaded back', (select count(*) from e4.answer),
  'the same in every column', (select count(*) from o4.answer a join e4.answer b using (person_id, encounter_datetime, encounter_id, obs_id)
    where a.encounter_type <=> b.encounter_type and a.form_id <=> b.form_id and a.location_id <=> b.location_id and a.visit_id <=> b.visit_id
      and a.concept_id = b.concept_id and a.value_kind = b.value_kind and a.value_coded <=> b.value_coded and a.value_numeric <=> b.value_numeric
      and a.value_datetime <=> b.value_datetime and binary a.value_text <=> binary b.value_text and a.value_drug <=> b.value_drug
      and binary a.value_modifier <=> binary b.value_modifier and a.obs_datetime = b.obs_datetime and a.obs_group_id <=> b.obs_group_id
      and a.group_concept_id <=> b.group_concept_id and a.date_created = b.date_created) as same_rows;
