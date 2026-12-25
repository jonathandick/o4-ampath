-- Sitting E4, the second variant: the walk's wide table in the store's own words, with window
-- functions and no program. The rules are those of reports/measure/e3/walk.ts, written once more
-- (a THIRD writing: an experiment, held equal by equal-widesql.sql and by nothing else).
-- `not-known.tsv` is the list of coded answers that are no regimen the program knows, written by
-- store.ts from the walk's own list. MADE-UP DATA ONLY.
-- Not copied: a start date typed as 1 January 1900 itself, which the walk takes for "not known".
create or replace table wide_by_sql as
with not_known as (
  select n from read_csv('not-known.tsv', auto_detect = false, header = false, columns = {'n': 'integer'})
),
given as ( -- the fourteen questions; a value is the coded answer, or else the date
  select a.encounter_id, a.obs_id, a.concept_id as q, coalesce(a.value_coded, 0) as c,
    case when a.value_coded is null then cast(a.value_datetime as date) end as d,
    a.value_coded is not distinct from 1107 or k.n is not null as no_regimen
  from answer a left join not_known k on k.n = a.value_coded
  where a.concept_id in (5096, 1570, 1734, 1573, 9082, 6206, 5303, 1255, 1250, 1088, 2154, 2157, 1499, 7015)
    and (a.value_coded is not null or a.value_datetime is not null)
),
said as ( -- one row a visit record: what it says
  select encounter_id,
    min_by(d, obs_id) filter (where q = 5096 and d is not null) as return_date,
    min(obs_id) filter (where q = 5096 and d is not null) as return_date_obs,
    min_by(d, obs_id) filter (where q = 1570 and d is not null) as typed_death,
    bool_or(q in (1734, 1573) or (q in (9082, 6206) and c = 159)) as says_dead,
    bool_or((q = 5303 and c in (822, 664, 1067)) or (q = 9082 and c = 9036)) as left_out,
    bool_or(q = 1255 and c in (1107, 1260)) as plan_none,
    bool_or(q = 1255 and c = 1256) as plan_start,
    bool_or(not no_regimen) filter (where q = 1250) as started,
    bool_or(not no_regimen) filter (where q = 1088) as current_regimen,
    bool_or(not no_regimen) filter (where q = 2154) as reported_current,
    bool_or(not no_regimen) filter (where q = 2157) as reported_past,
    bool_or(q = 2157 and c = 1066) as past_no,
    bool_or(q = 1088 and c = 1107) as current_none,
    bool_or(q = 2154 and c = 1066) as reported_no,
    min_by(d, obs_id) filter (where q = 1499 and d is not null) as typed_start,
    bool_or(q = 7015) as transfer
  from given group by encounter_id
),
visits as (
  select v.*, date_trunc('minute', v.encounter_datetime) as visit_at,
    row_number() over (partition by v.person_id order by date_trunc('minute', v.encounter_datetime), v.encounter_id) as rn,
    v.encounter_type is not null and not coalesce(s.left_out, false) as is_read,
    is_read and v.encounter_type in (1, 2, 3, 4, 10, 14, 15, 17, 19, 26, 32, 33, 34, 47, 105, 106, 112, 113, 114, 117, 120,
      127, 128, 138, 140, 153, 154, 158, 162, 163, 225, 226, 265, 266) as clinical,
    s.* exclude (encounter_id),
    case when not is_read then null when plan_none then false when started is not null then started
      when current_regimen is not null then current_regimen when reported_current is not null then reported_current
      when reported_past is not null and not past_no then reported_past end as regimen_said
  from visit_record v left join said s on s.encounter_id = v.encounter_id
),
carried as (
  select *,
    last_value(case when clinical then return_date end ignore nulls) over so_far as return_now,
    last_value(case when clinical and return_date is not null then return_date_obs end ignore nulls) over so_far as return_obs_now,
    coalesce(last_value(case when is_read then typed_death end ignore nulls) over so_far,
      first_value(case when is_read and says_dead then cast(visit_at as date) end ignore nulls) over so_far) as death_now,
    coalesce(last_value(regimen_said ignore nulls) over so_far, false) as regimen_now
  from visits
  window so_far as (partition by person_id order by rn rows between unbounded preceding and current row)
),
before as (
  select *, last_value(case when clinical then coalesce(cast(return_now as timestamp), visit_at + interval 90 days) end ignore nulls)
    over (partition by person_id order by rn rows between unbounded preceding and 1 preceding) as due_before
  from carried
),
ruled as (
  select *, coalesce(visit_at - due_before < interval 90 days, true) and not coalesce(transfer, false) as soon_enough,
    case when not is_read then null
      when typed_start is not null then 1
      when reported_past is not null and not past_no then 2
      when plan_start or started is not null then 3
      when current_regimen is not null and not current_none and soon_enough then 4
      when reported_current is not null and not reported_no and soon_enough then 5
      when regimen_now then 6 end as rule
  from before
),
first_start as (
  select person_id, min(rn) as start_rn, min_by(rule, rn) as start_rule,
    min_by(case rule when 1 then typed_start when 3 then cast(visit_at as date) else date '1900-01-01' end, rn) as start_date,
    min_by(case when rule = 3 then coalesce(location_id, -1) else -1 end, rn) as start_place
  from ruled where rule is not null group by person_id
),
replaced as (
  select r.person_id, min(r.rn) as new_rn, min_by(r.typed_start, r.rn) as new_date
  from ruled r join first_start f on f.person_id = r.person_id
  where f.start_date = date '1900-01-01' and r.is_read and r.typed_start is not null and r.rn > f.start_rn
  group by r.person_id
)
select r.encounter_id, r.person_id, r.visit_at as encounter_datetime, r.encounter_type, r.location_id,
  cast(r.clinical as tinyint) as is_clinical, cast(not r.is_read as tinyint) as not_read,
  r.return_now as return_date, r.return_obs_now as return_date_obs,
  coalesce(cast(p.death_date as date), case when p.dead = 1 then null else r.death_now end) as death_date,
  cast(r.regimen_now as tinyint) as regimen_on_record,
  case when r.rn >= n.new_rn then n.new_date when r.rn >= f.start_rn then f.start_date end as art_start_date,
  case when r.rn >= n.new_rn then 'replaced' when r.rn >= f.start_rn then cast(f.start_rule as varchar) end as art_start_rule,
  case when r.rn >= n.new_rn then null when r.rn >= f.start_rn then nullif(f.start_place, -1) end as art_start_location_id
from ruled r join record_person p on p.person_id = r.person_id
  left join first_start f on f.person_id = r.person_id
  left join replaced n on n.person_id = r.person_id
order by r.person_id, r.rn;
