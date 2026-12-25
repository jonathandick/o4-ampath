#!/bin/bash
# Sitting E2 of docs/design/extraction.md, part 5: AMPATH's own chain, UNCHANGED, timed at the large
# size by batches at the start, the middle and the end of the patient list.
# docs/reports/steps/extraction-e2.md says what came of it.
#
#   reports/1a.sh && node reports/measure/labs.mjs && reports/measure/e1.sh seed    first
#   reports/measure/e2.sh make PATIENTS     the generator, with laboratory answers and orders
#   reports/measure/e2.sh load              the files into the server's data, each thrown away once read
#   reports/measure/e2.sh flats LABEL       an empty `etl`; the flat tables; the list of patients
#   reports/measure/e2.sh batches LABEL     the summary, 90 batches at three places of the list
#   reports/measure/e2.sh summary LABEL     the summary whole
#   reports/measure/e2.sh monthly-alone LABEL   the monthly program as the scheduler starts it, no other
#                                           session looking: 3 batches at three places of the list
#   reports/measure/e2.sh monthly-stale LABEL empty|useless    E1's slow state PROVOKED: the server
#                                           told that the summary table is empty, or that its indexes
#                                           tell nobody apart; 3 batches in the middle of the list
#   reports/measure/e2.sh monthly LABEL     the same program whole, the summary table opened once from
#                                           a second session before it
#   reports/measure/e2.sh rounds            five kinds of round, three of each
#   reports/measure/e2.sh rounds-index      an index on the date of striking out added to OUR COPY,
#                                           then the same again, on other patients
#   reports/measure/e2.sh probe-second      a second index, on the visit record's date of change: three
#                                           rounds with nothing changed
#   reports/measure/e2.sh compare           the changed patients and their company, from nothing, on a
#                                           second server, beside the tables as kept
#                                           (`compare again` without the monthly program before it)
#
# Everything on `held` (2 processors, 4 GB; docker-compose.yml) and nothing else running but for
# `make`, `load` and `compare`. MADE-UP DATA ONLY; AMPATH's programs at the fixed commit, not edited.
. "$(dirname "${BASH_SOURCE[0]}")/e1.sh"
SERVER=held
say() { echo "E2 $(date -u +%T): $*"; }
BATCHES=90 # as many of the summary's as the server's history of 80,000 statements holds whole
SUMMARY=flat_hiv_summary_v15b
mark() { while IFS= read -r line; do printf '%s\t%s\n' "$EPOCHREALTIME" "$line"; done; }

keep_list() { # the list as the program made it, kept under a name of ours
  ask "drop table if exists etl.o4_list; create table etl.o4_list (n int auto_increment primary key, person_id int unique)
       select person_id from etl.flat_hiv_summary_sync_queue order by person_id"
}
places() { # patients: where three slices of so many begin
  local all; all=$(ask 'select count(*) from etl.o4_list')
  echo "start 0 middle $(((all - $1) / 2)) end $((all - $1))"
}

# Like `timed`, but keeps what the program prints, each line with its moment.
watched() { # label, stage, statement
  local log="$OUT/passes/$1-$2" from status
  ask "$WATCH truncate performance_schema.events_statements_history_long"
  from=$EPOCHREALTIME
  db etl --unbuffered --batch --skip-column-names -e "$3" 2> $OUT/last-$SERVER.err | mark > "$log.lines"
  status=${PIPESTATUS[0]}
  awk "BEGIN{printf \"%s\t%s\t%s\t%.2f\t%s\n\", \"$SERVER\", \"$1\", \"$2\", $EPOCHREALTIME-$from, \"$(date -u +%FT%TZ)\"}" | tee -a $OUT/times.tsv
  ask "$HISTORY" > "$log.tsv"
  [ "$status" = 0 ] || say "ended early: $(grep -m1 ERROR $OUT/last-$SERVER.err)"
}

one_round() { # label: the scheduler's round to a corrected summary row, without the nightly program
  flats "$1"
  timed "$1" queue -e 'call generate_flat_hiv_summary_sync_queue();'
  say "$1  patients queued: $(ask 'select count(*) from etl.flat_hiv_summary_sync_queue')"
  timed "$1" summary -e 'call build_flat_hiv_summary("sync",1,15000,20);'
}
all_rounds() { # first run, last run, word before the label
  local n what
  for n in $(seq "$1" "$2"); do one_round "$3nothing-$n"; done
  for what in changed struck-visit late struck-alone requeued; do
    for n in $(seq "$1" "$2"); do
      sleep 2
      node $HERE/change.mjs $what "$n" | db --batch --skip-column-names amrs | tee -a $OUT/changes-$SERVER.tsv
      one_round "$3$what-$n"
    done
  done
}

case "${1:-}" in
  make) time node --max-old-space-size=11000 $HERE/generate.mjs "$2" 731 labs; du -sh $HERE/.made ;;
  load)
    $COMPOSE rm -sf held > /dev/null 2>&1
    SERVER=loader; up; : > $OUT/words.sql
    # Each file of answers is thrown away once read: the generator makes it again, byte for byte.
    while IFS= read -r line <&3; do
      case "$line" in "drop database"*) db -e "$line" || stopped "the database"; continue ;; esac
      printf '%s\n' "$line" >> $OUT/words.sql
      case "$line" in *\;)
        db amrs < <(echo "set unique_checks=0, foreign_key_checks=0;"; cat $OUT/words.sql) || stopped "$(head -c 200 $OUT/words.sql)"
        file=$(grep -o '/made/obs-[0-9]*.tsv' $OUT/words.sql) && rm -f "$HERE/.made/$(basename "$file")"
        case "$line" in load*|alter*|analyze*) say "${line:0:60}" ;; esac
        : > $OUT/words.sql ;;
      esac
    done 3< $HERE/.made/load.sql
    db -e "set global innodb_fast_shutdown=0"
    docker stop -t 600 o4-measure-loader-1 > /dev/null; $COMPOSE rm -sf loader > /dev/null 2>&1
    SERVER=held; up; say "loaded"
    ask "select table_name, table_rows, round(data_length/1e9,2), round(index_length/1e9,2) from information_schema.tables where table_schema='amrs'"
    ;;
  flats)
    up; programs; prepare; flats "$2"
    timed "$2" queue -e 'call generate_flat_hiv_summary_sync_queue();'
    keep_list
    ask "select 'flat_obs', count(*), sum(encounter_type=99999), round(avg(length(obs))) from etl.flat_obs;
         select 'flat_lab_obs', count(*) from etl.flat_lab_obs; select 'flat_orders', count(*) from etl.flat_orders;
         select 'list', count(*) from etl.o4_list"
    ;;
  batches)
    up; set -- "$2" $(places $((BATCHES * 20)))
    label=$1; shift
    while [ $# -gt 0 ]; do
      ask "truncate etl.flat_hiv_summary_sync_queue; insert into etl.flat_hiv_summary_sync_queue
           select person_id from etl.o4_list where n > $2 order by n limit $((BATCHES * 20))"
      watched "$label-$1" summary 'call build_flat_hiv_summary("build",1,1000000,20);'
      shift 2
    done
    ;;
  summary)
    up
    ask "drop table if exists etl.$SUMMARY; truncate etl.flat_hiv_summary_sync_queue;
         insert into etl.flat_hiv_summary_sync_queue select person_id from etl.o4_list"
    watched "$2" summary 'call build_flat_hiv_summary("build",1,1000000,20);'
    ;;
  monthly-alone)
    # As the scheduler starts it, right after the summary, no other session having opened the summary
    # table: ended after three batches. Then three at the middle and three at the end, still alone.
    up; label=$2; T=hiv_monthly_report_dataset
    all=$(ask 'select count(*) from etl.o4_list')
    (
      while sleep 1; do
        left=$(ask "select count(*) from etl.${T}_sync_queue" 2> /dev/null)
        [ "${left:-0}" -gt 0 ] && [ "$left" -le $((all - 300)) ] && break
      done
      ask "select concat('kill query ', id, ';') from information_schema.processlist where user='root' and info is not null and id != connection_id()" | db
    ) &
    watched "$label-alone-start" monthly "call generate_${T}_v1_4('sync',1,100000,100,'2013-01-01');"
    wait
    set -- $(places 300)
    shift 2
    while [ $# -gt 0 ]; do
      ask "drop table if exists etl.${T}_build_queue; create table etl.${T}_build_queue (person_id int primary key);
           insert into etl.${T}_build_queue select person_id from etl.o4_list where n > $2 order by n limit 300"
      watched "$label-alone-$1" monthly "call generate_${T}_v1_4('build',1,1000000,100,'2013-01-01');"
      shift 2
    done
    ;;
  monthly-stale)
    # The server's stored count of the summary table made wrong and read anew: what a session would go
    # on by that had learned of the table before it was filled. Counted again after.
    up; T=hiv_monthly_report_dataset
    set -- "$2" $(places 300) "$3"
    ask "drop table if exists etl.${T}_build_queue; create table etl.${T}_build_queue (person_id int primary key);
         insert into etl.${T}_build_queue select person_id from etl.o4_list where n > $5 order by n limit 300;
         update mysql.innodb_table_stats set n_rows=0, clustered_index_size=1, sum_of_other_index_sizes=1 where database_name='etl' and table_name='$SUMMARY' and '$8'='empty';
         update mysql.innodb_index_stats set stat_value='$8'='useless' where stat_name like 'n_diff%' and database_name='etl' and table_name='$SUMMARY';
         flush table etl.$SUMMARY"
    watched "$1-stale-$8-middle" monthly "call generate_${T}_v1_4('build',1,1000000,100,'2013-01-01');"
    ask "analyze table etl.$SUMMARY"
    ;;
  monthly)
    # The whole, from an empty table, the summary table opened once from a second session before it.
    up; T=hiv_monthly_report_dataset
    ask "drop table if exists etl.${T}_v1_2, etl.${T}_sync_queue;
         delete from etl.flat_log where table_name='${T}_v1.0' and date_updated > '1900-01-02'"
    ask "select person_id from etl.$SUMMARY limit 1" > /dev/null
    watched "$2" monthly "call generate_${T}_v1_4('sync',1,100000,100,'2013-01-01');"
    ;;
  rounds) up; rm -f $OUT/changes-$SERVER.tsv; all_rounds 1 3 "" ;;
  rounds-index)
    up; time db amrs -e "alter table obs add key o4_probe (date_voided)" || stopped "the index"
    all_rounds 4 6 index-
    ;;
  probe-second)
    # Beside the plan: with the first index there, one more on the visit record's date of change.
    up; time db amrs -e "alter table encounter add key o4_probe (date_changed)" || stopped "the index"
    for n in 7 8 9; do one_round "index-two-nothing-$n"; done
    ;;
  compare)
    # The hundred patients of the list round each changed one, whole, and the first hundred: so that
    # each patient has the company (of 20 for the summary, of 100 for the monthly program) it has in
    # a build of everybody.
    up; T=hiv_monthly_report_dataset
    [ "$2" = again ] || timed after-rounds monthly -e "call generate_${T}_v1_4('sync',1,100000,100,'2013-01-01');"
    where=$(cut -f3 $OUT/changes-held.tsv | while read -r p; do ask "select ceil(n/100) from etl.o4_list where person_id=$p" < /dev/null; done |
      cat - <(echo 1) | sort -nu | while read -r h; do ask "select concat('between ', min(person_id), ' and ', max(person_id)) from etl.o4_list where n > ($h-1)*100 and n <= $h*100" < /dev/null; done)
    # Kept as a table: the dumping program falls over on a long condition.
    ask "drop table if exists etl.o4_company; create table etl.o4_company (person_id int primary key)
         select person_id from etl.o4_list where $(echo "$where" | sed 's/^/person_id /' | paste -sd'|' | sed 's/|/ or /g')"
    those="in (select person_id from etl.o4_company)"
    echo "$where" > $OUT/company.txt
    say "hundreds of patients to compare: $(wc -l < $OUT/company.txt)"
    dump() { docker exec o4-measure-held-1 mysqldump -uroot -pmade-up --default-character-set=utf8 --single-transaction --skip-lock-tables --no-tablespaces "$@" 2> /dev/null; }
    rm -f $HERE/.made/company.sql
    { echo "drop database if exists amrs; create database amrs character set utf8; use amrs;"
      dump amrs person person_attribute person_address obs --where="person_id $those"
      dump amrs encounter visit orders --where="patient_id $those"
      dump amrs location o4_made_patients
      echo "drop database if exists kept; create database kept; use kept;"
      dump etl flat_obs flat_lab_obs flat_orders $SUMMARY ${T}_v1_2 --where="person_id $those"
    } > $HERE/.made/company.sql
    cp $OUT/changes-held.tsv $OUT/changes-unheld.tsv
    SERVER=unheld; up; programs; db < $HERE/.made/company.sql || stopped "the company"
    full company-from-nothing && node $HERE/compare.mjs unheld | tee $OUT/compare.txt
    ;;
  *) sed -n '2,25p' "$0"; exit 64 ;;
esac
exit
