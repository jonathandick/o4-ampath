#!/bin/bash
# Step 2 of the revision of docs/design/extraction.md: AMPATH's chain, its programs UNCHANGED, built
# from nothing with and without two indexes on our copy of the record's tables and one statistics
# statement between the summary and the monthly program; the tables then compared cell for cell.
# docs/reports/steps/extraction-step-2.md says what came of it.
#
#   reports/1a.sh && node reports/measure/labs.mjs && reports/measure/e1.sh seed     first
#   node reports/measure/generate.mjs 10000 731 labs
#   reports/measure/step2.sh build plain|added     load, (the indexes), build from nothing
#   reports/measure/step2.sh compare               the two builds, then whatever etl holds now
#   reports/measure/step2.sh rounds plain|added    nothing changed; one changed answer; one answer
#                                                  struck out alone: three of each
#   reports/measure/step2.sh remove
#
# MADE-UP DATA ONLY. No AMPATH server is contacted.
WHAT=${1:-} WHICH=${2:-plain}
. "$(dirname "${BASH_SOURCE[0]}")/e1.sh"
SERVER=$WHICH
COMPOSE="docker compose -f $HERE/step2.yml"
say() { echo "step 2 ($SERVER) $(date -u +%T): $*"; }

statistics() { # label: only the `added` way has the statement
  [ "$SERVER" != added ] || timed "$1" statistics -e 'analyze table etl.flat_hiv_summary_v15b;'
}

full() { # label
  prepare
  flats "$1"
  timed "$1" queue -e 'call generate_flat_hiv_summary_sync_queue();'
  timed "$1" summary -e 'call build_flat_hiv_summary("build",1,1000000,20);'
  statistics "$1"
  # Nothing else asks this server anything while the monthly program runs.
  timed "$1" monthly -e 'call generate_hiv_monthly_report_dataset_v1_4("sync",1,100000,100,"2013-01-01");'
}
round() { # label
  flats "$1"
  timed "$1" queue -e 'call generate_flat_hiv_summary_sync_queue();'
  say "$1  patients queued: $(ask 'select count(*) from etl.flat_hiv_summary_sync_queue')"
  timed "$1" summary -e 'call build_flat_hiv_summary("sync",1,15000,20);'
  statistics "$1"
  timed "$1" monthly -e 'call generate_hiv_monthly_report_dataset_v1_4("sync",1,100000,100,"2013-01-01");'
}

compare() { # word: `added` is put beside `plain` as the database `kept`, and compared
  : > $OUT/changes-plain.tsv
  docker exec o4-measure-plain-1 mysql -uroot -pmade-up -e 'drop database if exists kept; create database kept character set latin1' 2> /dev/null
  docker exec o4-measure-added-1 mysqldump -uroot -pmade-up --default-character-set=utf8 --single-transaction --skip-lock-tables --no-tablespaces etl 2> /dev/null |
    docker exec -i o4-measure-plain-1 mysql -uroot -pmade-up --default-character-set=utf8 kept 2> /dev/null || stopped "the copy of added's tables"
  node $HERE/compare.mjs plain | tee $OUT/compare-$1.txt
  SERVER=plain
  echo "every table of etl: rows, and the server's checksum of the whole table (plain, added)" | tee -a $OUT/compare-$1.txt
  for t in $(ask "select table_name from information_schema.tables where table_schema='etl' and table_type='BASE TABLE' order by 1"); do
    echo "$t $(ask "select count(*) from etl.$t") $(ask "select count(*) from kept.$t") $(ask "checksum table etl.$t" | cut -f2) $(ask "checksum table kept.$t" | cut -f2)"
  done | tee -a $OUT/compare-$1.txt
}

case "$WHAT" in
  build)
    up && programs
    say "loading"; db < $HERE/.made/load.sql || stopped "the load"
    if [ "$SERVER" = added ]; then
      db amrs -e "alter table obs add key o4_voided (date_voided); alter table encounter add key o4_changed (date_changed)" || stopped "the indexes"
    fi
    say "$(ask "select table_name, index_name, column_name from information_schema.statistics where table_schema='amrs' and index_name like 'o4\\_%'" | tr '\t\n' '  ')"
    full full
    say "built"
    ;;
  compare) SERVER=plain && up && SERVER=added && up && SERVER=plain && compare "$WHICH" ;;
  rounds)
    up && programs
    rm -f $OUT/changes-$SERVER.tsv
    n_change=0
    for what in nothing changed struck-alone; do
      for n in 1 2 3; do
        if [ $what != nothing ]; then
          # The same moment on both servers, so that the two records stay the same.
          n_change=$((n_change + 1))
          node $HERE/change.mjs $what $n | sed "s/@now = now()/@now = '2026-12-27 20:0$n_change:00'/" |
            db --batch --skip-column-names amrs | tee -a $OUT/changes-$SERVER.tsv || stopped "the change"
        fi
        round "$what-$n"
      done
    done
    ;;
  remove) $COMPOSE down -v ;;
  *) echo "Usage: reports/measure/step2.sh build|rounds plain|added | compare WORD | remove"; exit 64 ;;
esac
exit
