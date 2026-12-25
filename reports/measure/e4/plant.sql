-- Sitting E4: one small fault in each table, inside a transaction that store.ts takes back, to see
-- that the comparisons would say so: a number moved by a millionth, an answer's group
-- forgotten, a row lost, a space put in one packed text, a date moved by a day.
begin;
update answer set value_numeric = value_numeric + 0.000001 where obs_id = (select min(obs_id) from answer where value_kind = 'numeric');
update answer set obs_group_id = null where obs_id = (select max(obs_id) from answer where obs_group_id is not null);
delete from answer where obs_id = (select max(obs_id) from answer);
update flat_obs set obs = replace(obs, '=', ' =') where encounter_id = (select min(encounter_id) from flat_obs);
update visit_state set return_date = return_date + 1 where encounter_id = (select min(encounter_id) from visit_state where return_date is not null);
