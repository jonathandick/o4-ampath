#!/bin/bash
# Sitting E3 of docs/design/extraction.md, part 5: the first thin slice of the recommended way, as
# an EXPERIMENT. docs/reports/steps/extraction-e3.md says what came of it. MADE-UP DATA ONLY.
#
#   first, as in sitting E1: reports/1a.sh; reports/measure/e1.sh seed; e1.sh make 10000;
#   e1.sh load held
#   reports/measure/e3.sh narrow    the narrow table of standing answers (database `o4`), timed
#   reports/measure/e3.sh ampath    AMPATH's own flat tables and summary, UNCHANGED, into `etl`: the
#                                   referee. As e1.sh's full build, without the monthly program
#   reports/measure/e3.sh flat      AMPATH's packed table made from the narrow table, timed, and
#                                   compared with AMPATH's own
#   reports/measure/e3.sh check     the walk's unit tests and the compiler in strict mode
#   reports/measure/e3.sh pages     the walk beside the calculators and the replica's newer
#                                   summary, for the 24 definition-page patients (after
#                                   reports/4.sh --records and reports/2b.sh)
#   reports/measure/e3.sh walk      the wide table filled by the walk (o4.visit_state), timed
#   reports/measure/e3.sh compare   it beside AMPATH's newer summary, column by column
#   reports/measure/e3.sh changes   one changed answer, one struck-out visit record, one late
#                                   entry, one answer struck out alone: three of each
#   reports/measure/e3.sh demand    the walk for one patient straight from the database, 100 patients
#   reports/measure/e3.sh round     AMPATH's own next round over the changed record, unchanged
#   reports/measure/e3.sh nothing   keeps the two tables as the changes left them, builds both
#                                   again from nothing, and counts what is the same
#
# The server is E1's `held` (2 processors, 4 GB; reports/measure/docker-compose.yml). No AMPATH
# server is contacted; AMPATH's public files are those fetched at the fixed commit and are not
# edited. Times go to .out/e3-times.tsv.
set -uo pipefail
cd "$(dirname "$0")/../.."
HERE=reports/measure
OUT=$HERE/.out
FETCHED=reports/step-1b/.fetched/etl
COMMIT=f2c02d9669978faa1ad926c99184a51b267ac2b7
S=$FETCHED/etl-scripts
mkdir -p $OUT
say() { echo "E3: $*"; }
stopped() { say "STOPPED: $*"; exit 1; }
db() { docker exec -i o4-measure-held-1 mysql -uroot -pmade-up --default-character-set=utf8 "$@" 2> >(grep -v 'Using a password' >&2); }
ask() { db --batch --skip-column-names -e "$1"; }

timed() { # label, then a command
  local label=$1 from to seconds
  shift
  from=$(date +%s%N)
  "$@" || stopped "$label"
  to=$(date +%s%N)
  seconds=$(awk "BEGIN{printf \"%.2f\", ($to-$from)/1e9}")
  printf '%s\t%s\t%s\n' "$label" "$seconds" "$(date -u +%FT%TZ)" >> $OUT/e3-times.tsv
  say "$label  $seconds s"
}
file() { db < "$1" > $OUT/e3-last.log; }
statement() { db -e "$1" > $OUT/e3-last.log; }

programs() { # AMPATH's repository at the fixed commit, and nothing changed in it
  if [ ! -d "$FETCHED/.git" ]; then
    mkdir -p "$FETCHED" && git clone --quiet --no-checkout https://github.com/AMPATH/etl.git "$FETCHED" ||
      stopped "AMPATH's public repository could not be fetched"
  fi
  git -C "$FETCHED" checkout --quiet --force --detach "$COMMIT" &&
    [ -z "$(git -C "$FETCHED" status --porcelain)" ] || stopped "AMPATH's files are not the commit's"
}

ampath() { # as e1.sh's full build, without the monthly program and its supplies
  programs
  db -e "drop database if exists etl; create database etl;
         create user if not exists 'replication'@'%' identified by 'made-up' account lock;
         grant all on etl.* to 'replication'@'%'; grant select on amrs.* to 'replication'@'%';" || stopped etl
  db etl < $S/flat_tables/flat_log_v1.0.sql > $OUT/e3-last.log || stopped "the log"
  local f
  for f in functions/get_custom_values functions/get_values functions/normalize_arvs \
    functions/normalize_arv_drug_formulation functions/get_arv_names calculated_tables/cohort_dates \
    stored-procedures/generate_flat_hiv_summary_sync_queue stored-procedures/build_flat_hiv_summary; do
    db etl < $S/$f.sql > $OUT/e3-last.log || stopped "$f"
  done
  db etl -e "insert into flat_log values (now(), '1900-01-01', 'flat_hiv_summary_v2.25', 0);" || stopped "what is supplied"
  for f in flat_obs_v1.3 flat_lab_obs_v1.8 flat_orders_v1.1; do
    timed "ampath $f" eval "db etl < $S/flat_tables/$f.sql > $OUT/e3-last.log"
  done
  timed "ampath queue" eval "db etl -e 'call generate_flat_hiv_summary_sync_queue();' > $OUT/e3-last.log"
  timed "ampath summary" eval "db etl -e 'call build_flat_hiv_summary(\"build\",1,1000000,20);' > $OUT/e3-last.log"
}

case "${1:-}" in
  narrow) timed "narrow table" file $HERE/e3/narrow.sql && ask "select 'answers', count(*) from o4.answer union all select 'visit records', count(*) from o4.visit_record" ;;
  ampath) ampath ;;
  flat) timed "packed from narrow" file $HERE/e3/flat-from-narrow.sql && node $HERE/e3/compare-flat.mjs ;;
  check)
    engine/node_modules/.bin/tsc -p $HERE/e3/tsconfig.json || exit 1
    exec node --test $HERE/e3/*.test.ts
    ;;
  pages) exec node $HERE/e3/pages.ts ;;
  walk) exec node $HERE/e3/fill.ts full ;;
  compare) exec node $HERE/e3/compare-summary.mjs ;;
  changes) exec node $HERE/e3/changes.ts ;;
  demand) exec node $HERE/e3/fill.ts demand 100 ;;
  round)
    # AMPATH's own next round over the changed record, UNCHANGED, as e1.sh's: the referee for the changes.
    programs
    for f in flat_obs_v1.3 flat_lab_obs_v1.8 flat_orders_v1.1; do
      timed "ampath round $f" eval "db etl < $S/flat_tables/$f.sql > $OUT/e3-last.log"
    done
    timed "ampath round queue" eval "db etl -e 'call generate_flat_hiv_summary_sync_queue();' > $OUT/e3-last.log"
    say "patients queued: $(ask 'select count(*) from etl.flat_hiv_summary_sync_queue')"
    timed "ampath round summary" eval "db etl -e 'call build_flat_hiv_summary(\"sync\",1,15000,20);' > $OUT/e3-last.log"
    ;;
  nothing)
    # The tables as the changes left them are kept; both are built again from nothing; any
    # difference is a fault.
    db -e "drop database if exists o4kept; create database o4kept;
      create table o4kept.visit_state as select * from o4.visit_state;
      create table o4kept.answer as select obs_id, person_id, encounter_id, encounter_datetime, concept_id, value_kind,
        value_coded, value_numeric, value_datetime, obs_group_id, group_concept_id, date_created from o4.answer;
      alter table o4kept.answer add primary key (obs_id); alter table o4kept.visit_state add primary key (encounter_id);" || stopped "keeping"
    timed "narrow table, again" file $HERE/e3/narrow.sql
    node $HERE/e3/fill.ts full || stopped "the walk"
    ask "select 'answers: kept', (select count(*) from o4kept.answer), 'from nothing', (select count(*) from o4.answer), 'the same in every kept column',
      (select count(*) from o4kept.answer k join o4.answer a using (obs_id) where k.person_id = a.person_id and k.encounter_id = a.encounter_id
        and k.encounter_datetime = a.encounter_datetime and k.concept_id = a.concept_id and k.value_kind = a.value_kind and k.value_coded <=> a.value_coded
        and k.value_numeric <=> a.value_numeric and k.value_datetime <=> a.value_datetime and k.obs_group_id <=> a.obs_group_id
        and k.group_concept_id <=> a.group_concept_id and k.date_created = a.date_created);
      select 'wide rows: kept', (select count(*) from o4kept.visit_state), 'from nothing', (select count(*) from o4.visit_state), 'the same in every column',
      (select count(*) from o4kept.visit_state k join o4.visit_state w using (encounter_id) where k.person_id = w.person_id
        and k.encounter_datetime = w.encounter_datetime and k.encounter_type <=> w.encounter_type and k.location_id <=> w.location_id
        and k.is_clinical = w.is_clinical and k.not_read = w.not_read and k.return_date <=> w.return_date and k.return_date_obs <=> w.return_date_obs
        and k.death_date <=> w.death_date and k.regimen_on_record = w.regimen_on_record and k.art_start_date <=> w.art_start_date
        and k.art_start_rule <=> w.art_start_rule and k.art_start_location_id <=> w.art_start_location_id)"
    ;;
  *) sed -n '2,30p' "$0"; exit 64 ;;
esac
