#!/bin/bash
# Sitting E1 of docs/design/extraction.md, part 5: AMPATH's own chain, UNCHANGED, timed on made-up
# records multiplied from the seed. docs/reports/steps/extraction-e1.md says what came of it.
#
#   reports/1a.sh                          first: the invented patients on the test backend
#   reports/measure/e1.sh seed             reads them into .made/seed.json, through the replica's own
#                                          MySQL and layer (reports/replica/)
#   reports/measure/e1.sh make [patients]  the generator: files in .made/ (10000 if not given)
#   reports/measure/e1.sh load SERVER      the files into SERVER's database `amrs`
#   reports/measure/e1.sh full SERVER      an empty `etl`, then the full build, each stage timed
#   reports/measure/e1.sh flats SERVER     only the flat tables from an empty `etl`, twice more
#   reports/measure/e1.sh rounds SERVER    a round with nothing changed; one changed answer; one
#                                          struck-out visit record; one late entry; one answer
#                                          struck out alone; a patient done again though nothing
#                                          changed: three of each, each of its own patient
#   reports/measure/e1.sh compare SERVER   keeps `etl` as `kept`, builds from nothing, compares
#   reports/measure/e1.sh remove           both servers and their data
#
# SERVER is `held` (2 processors, 4 GB) or `unheld` (docker-compose.yml beside this). MADE-UP DATA
# ONLY. No AMPATH server is contacted; AMPATH's public files are those reports/2b.sh fetched and
# checked, at the fixed commit, and are not edited. Nothing is written to the test backend's own
# database. Times go to .out/times.tsv, the server's own time for each statement to .out/passes/.
set -uo pipefail
cd "$(dirname "$0")/../.."
HERE=reports/measure
OUT=$HERE/.out
FETCHED=reports/step-1b/.fetched/etl
COMMIT=f2c02d9669978faa1ad926c99184a51b267ac2b7
S=$FETCHED/etl-scripts
COMPOSE="docker compose -f $HERE/docker-compose.yml"
SERVER=${2:-held}
mkdir -p $OUT/passes $HERE/.made
say() { echo "E1 ($SERVER): $*"; }
stopped() { say "STOPPED: $*"; exit 1; }
db() { docker exec -i "o4-measure-$SERVER-1" mysql -uroot -pmade-up --default-character-set=utf8 "$@" 2> >(grep -v 'Using a password' >&2); }
ask() { db --batch --skip-column-names -e "$1"; }

up() {
  $COMPOSE up -d "$SERVER" > $OUT/up-$SERVER.log 2>&1 || stopped "the server did not start"
  # The image starts a first time without a network to set itself up; only the second start answers
  # on the network.
  for _ in $(seq 60); do
    docker exec "o4-measure-$SERVER-1" mysql -h127.0.0.1 -uroot -pmade-up -e 'select 1' > /dev/null 2>&1 && return
    sleep 1
  done
  stopped "the server does not answer"
}

WATCH="update performance_schema.setup_consumers set enabled='YES' where name='events_statements_history_long';
  update performance_schema.setup_instruments set enabled=if(name='statement/sp/stmt','YES','NO') where name like 'statement/sp/%';
  update performance_schema.setup_objects set enabled='NO', timed='NO' where object_type='FUNCTION';"
HISTORY="select event_id, nesting_event_level, round(timer_wait/1e9,3), rows_examined, rows_affected, sort_rows,
    words from (select event_id, nesting_event_level, timer_wait, rows_examined, rows_affected, sort_rows,
    replace(replace(replace(left(sql_text,160),'\n',' '),'\t',' '),'\r',' ') as words, thread_id
    from performance_schema.events_statements_history_long) x order by thread_id, event_id"

programs() { # AMPATH's repository at the fixed commit, and nothing changed in it
  if [ ! -d "$FETCHED/.git" ]; then
    mkdir -p "$FETCHED" && git clone --quiet --no-checkout https://github.com/AMPATH/etl.git "$FETCHED" ||
      stopped "AMPATH's public repository could not be fetched"
  fi
  git -C "$FETCHED" checkout --quiet --force --detach "$COMMIT" &&
    [ -z "$(git -C "$FETCHED" status --porcelain)" ] || stopped "AMPATH's files are not the commit's"
}

# One stage, timed by the clock round the database's own client, and statement by statement by the
# server itself: its own history of statements (performance_schema), which names each statement
# inside a stored program too. The program is not edited. The small steps of the stored routines
# (a `set`, a test) and what the stored functions do inside
# are left out of the history; they are thousands a batch.
timed() { # label, stage, then a file to give or -e and a statement
  local label=$1 stage=$2 file=$3 log="$OUT/passes/$SERVER-$1-$2.tsv" from to status
  ask "$WATCH truncate performance_schema.events_statements_history_long"
  from=$(date +%s%N)
  if [ "$file" = -e ]; then db etl -e "$4" > $OUT/last-$SERVER.log 2> $OUT/last-$SERVER.err
  else db etl < "$file" > $OUT/last-$SERVER.log 2> $OUT/last-$SERVER.err; fi
  status=$?
  to=$(date +%s%N)
  ask "$HISTORY" > "$log"
  [ $status -eq 0 ] || stopped "$stage ($label): $(grep -m1 ERROR $OUT/last-$SERVER.err)"
  local seconds
  seconds=$(awk "BEGIN{printf \"%.2f\", ($to-$from)/1e9}")
  printf '%s\t%s\t%s\t%s\t%s\n' "$SERVER" "$label" "$stage" "$seconds" "$(date -u +%FT%TZ)" >> $OUT/times.tsv
  say "$label  $stage  $seconds s"
}

flats() { # label
  timed "$1" flat_obs $S/flat_tables/flat_obs_v1.3.sql
  timed "$1" flat_lab_obs $S/flat_tables/flat_lab_obs_v1.8.sql
  timed "$1" flat_orders $S/flat_tables/flat_orders_v1.1.sql
}

empty() { # an empty `etl`, with AMPATH's log in it
  db -e "drop database if exists etl; create database etl;
         create user if not exists 'replication'@'%' identified by 'made-up' account lock;
         grant all on etl.* to 'replication'@'%'; grant select on amrs.* to 'replication'@'%';" || stopped "etl"
  db etl < $S/flat_tables/flat_log_v1.0.sql > $OUT/last-$SERVER.log 2> $OUT/last-$SERVER.err || stopped "the log"
}

prepare() { # an empty `etl` with AMPATH's programs and what is supplied
  empty
  local file
  for file in functions/get_custom_values functions/get_values functions/normalize_arvs \
    functions/normalize_arv_drug_formulation functions/get_arv_names calculated_tables/cohort_dates \
    stored-procedures/generate_flat_hiv_summary_sync_queue stored-procedures/build_flat_hiv_summary; do
    db etl < $S/$file.sql > $OUT/last-$SERVER.log 2> $OUT/last-$SERVER.err || stopped "$file: $(grep -m1 ERROR $OUT/last-$SERVER.err)"
  done
  db --delimiter='$$' etl < $S/stored-procedures/generate_hiv_monthly_report_dataset_v1_4.sql > $OUT/last-$SERVER.log 2> $OUT/last-$SERVER.err ||
    stopped "the monthly program: $(grep -m1 ERROR $OUT/last-$SERVER.err)"
  # SUPPLIED, as in steps 2 and 2b: seventy-two more month ends, an empty table of monthly
  # enrolments, and a first row in the log for the summary and for the monthly program.
  local months
  months=$(seq 0 71 | sed "s/.*/(last_day(date_add('2023-01-01', interval & month)))/" | paste -sd,)
  db etl -e "insert into dates (endDate) values $months;
    create table patient_monthly_enrollment (person_id int not null, endDate datetime, in_ovc_this_month int,
      key person_id_2 (person_id, endDate));
    insert into flat_log values (now(), '1900-01-01', 'flat_hiv_summary_v2.25', 0),
      (now(), '1900-01-01', 'hiv_monthly_report_dataset_v1.0', 0);" || stopped "what is supplied"
}

full() { # label: the whole chain from an empty `etl`
  prepare
  flats "$1"
  timed "$1" queue -e 'call generate_flat_hiv_summary_sync_queue();'
  # One worker, every patient, twenty at a time as in the scheduler's call.
  timed "$1" summary -e 'call build_flat_hiv_summary("build",1,1000000,20);'
  timed "$1" monthly -e 'call generate_hiv_monthly_report_dataset_v1_4("sync",1,100000,100,"2013-01-01");'
}

round() { # label: the scheduler's next round, then the nightly program
  flats "$1"
  timed "$1" queue -e 'call generate_flat_hiv_summary_sync_queue();'
  say "$1  patients queued: $(ask 'select count(*) from etl.flat_hiv_summary_sync_queue')"
  timed "$1" summary -e 'call build_flat_hiv_summary("sync",1,15000,20);'
  timed "$1" monthly -e 'call generate_hiv_monthly_report_dataset_v1_4("sync",1,100000,100,"2013-01-01");'
}

# In one piece, so that a shell that has begun does not read a script edited under it.
main() {
case "${1:-}" in
  seed)
    # Through the replica's own server and layer, as steps 1b and 2 make them.
    . reports/replica/server.sh
    replica_ready && node reports/step-1b/layer.mjs copy | db && node reports/step-2/layer.mjs 265 | db &&
      node $HERE/seed.mjs > $HERE/.made/seed.json || exit 1
    ;;
  make) node $HERE/generate.mjs "${2:-10000}" ;;
  load) up && time db < $HERE/.made/load.sql ;;
  full) up && programs && full full ;;
  flats)
    up && programs
    for n in 2 3; do empty && flats "again-$n"; done
    ;;
  rounds)
    up && programs
    for n in 1 2 3; do round "nothing-$n"; done
    rm -f $OUT/changes-$SERVER.tsv
    for what in changed struck-visit late struck-alone requeued; do
      for n in 1 2 3; do
        sleep 2 # so that the change is later than all before it
        node $HERE/change.mjs $what $n | db --batch --skip-column-names amrs | tee -a $OUT/changes-$SERVER.tsv || stopped "the change"
        round "$what-$n"
      done
      # The last is the control (change.mjs says what for); before it, once more with nothing changed.
      [ $what = struck-alone ] && round nothing-after
    done
    ;;
  compare)
    up && programs
    db -e "drop database if exists kept; create database kept;" &&
      ask "select concat('rename table etl.', table_name, ' to kept.', table_name, ';') from information_schema.tables
           where table_schema='etl' and table_type='BASE TABLE'" | db || stopped "keeping the tables"
    full from-nothing
    node $HERE/compare.mjs "$SERVER"
    ;;
  remove) $COMPOSE down -v ;;
  *) echo "Usage: reports/measure/e1.sh seed | make [patients] | load|full|flats|rounds|compare held|unheld | remove"; exit 64 ;;
esac
}
if [ "${BASH_SOURCE[0]}" = "$0" ]; then main "$@"; exit; fi # e2.sh reads this file for its functions
