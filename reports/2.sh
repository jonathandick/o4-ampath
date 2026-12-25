#!/bin/bash
# Step 2 (first sitting) of docs/design/reports-and-etl.md, in one command: AMPATH's HIV summary
# program and its monthly dataset program, UNCHANGED, run over the visit records of step 1a
# after AMPATH's flattening, and the first comparison of a definition page with what AMPATH's
# programs say. docs/reports/steps/2.md says what came of it.
#
#   reports/1a.sh            first: the visit records on the test backend (two minutes)
#   reports/1b.sh            then step 1b (it need not be run again before this; it may be)
#   reports/2.sh             then this. Fetches AMPATH's public ETL repository at the fixed commit,
#                            checks the twelve files brought are byte-equal to that commit's, makes
#                            the layer again, supplies what the programs assume, runs them, and
#                            prints the table of visits and the table of patients. It does all of that
#                            twice: with the antenatal kind of visit shown as AMPATH's 10, then as
#                            265, the likeliest, which is the reading left in the database.
#   reports/2.sh --table     prints the tables again for what is in the database; changes nothing
#   reports/2.sh --remove    removes the replica's MySQL with all it holds; with --mariadb, the
#                            databases `amrs` and `etl` and the login `replication`
#
# WHERE. On the replica's own MySQL 5.7.44, a throwaway server that this command starts and feeds
# with a copy of the test backend's tables (reports/replica/, docs/reports/steps/replica-on-mysql.md).
# With --mariadb first, before any other word, on the test backend's own MariaDB as before 25 Dec
# 2026: kept for comparison only, since one patient's value can cross to the next there. With
# --mysql56 on an old MySQL, 5.6.51, for comparison too. With --mysql80 on MySQL 8.0.46, which runs on
# Apple's kind of processor too (docs/reports/steps/replica-mysql-8.md).
#
# Needs Docker, Node 22 or later, git, and the test backend up with step 1a's records.
# MADE-UP PATIENTS ONLY. The backend's own database (`openmrs`) is read and never written. No AMPATH
# server is contacted: github.com is, for the public repository, and nothing else.
# AMPATH's files are fetched into reports/step-1b/.fetched/ (not kept in git) and are not edited.
#
# Exit 0: both programs ran to their end, and in the likeliest reading the programs agree with the
# page on at least 6 patients, as the design predicted of the first eight. 1 otherwise.
set -uo pipefail
cd "$(dirname "$0")/.."

# The replica's server: MySQL 5.7.44, or one of the three others.
case "${1:-}" in --mariadb | --mysql80 | --mysql56) O4_REPLICA=${1#--}; shift ;; esac

REPOSITORY=https://github.com/AMPATH/etl.git
COMMIT=f2c02d9669978faa1ad926c99184a51b267ac2b7
S=etl-scripts
# file, then its SHA-256 as read at that commit on 25 Dec 2026
BROUGHT=(
  "$S/flat_tables/flat_log_v1.0.sql cabecf674e78bbf9ba42c8e0a247c15599397d6209b2701d5ccb07f724b84198"
  "$S/flat_tables/flat_obs_v1.3.sql 656a7d4242cafeb7237e851279d8ab52a18c04448a05b2e1bf5f7322604a4a5b"
  "$S/flat_tables/flat_lab_obs_v1.8.sql dcb42120da6d4a8139a9e0b62294fd9d22c0a3a853823523d8db52f88cbc0cf9"
  "$S/flat_tables/flat_orders_v1.1.sql eb0f9b8ae2a7a8e13edfdfc5b768b2a3059d1cbc7c17ea33e902b1afde27354e"
  "$S/functions/get_custom_values.sql ff8e10b340e9db73b0f376fe522a1a95229b8f189d4ef5bd28184a41f5727723"
  "$S/functions/get_values.sql 64e8cc9370c50ae17aa7ec950dacf4f2ab73a09f8f04839e05fa03da3b25efc6"
  "$S/functions/normalize_arvs.sql fd1b9d22eb0532d0a8764c385a23958ebadd36d0c251eb383c897efd8ff92f39"
  "$S/functions/normalize_arv_drug_formulation.sql 2c3bb53ce288dbf5d0b31135c9811ecc72561633d2ef84033a1e50bff1099e67"
  "$S/functions/get_arv_names.sql b71bc06fc6c1fc30f3014223b4d9e94ca2f08e2ae3ebfb1431087be4c585459a"
  "$S/stored-procedures/generate_hiv_summary_v15_12.sql 07b83f891e4936b6622e17b2b17a58b14b0812b20d65ba8d1b978162ed3dd55f"
  "$S/calculated_tables/cohort_dates.sql eda6efdd53b285549e3c6238630d9a8b3f8a2eca0cabaaf073458dd104bbb96a"
  "$S/stored-procedures/generate_hiv_monthly_report_dataset_v1_4.sql ba35eeff729e39bf2e7882e7c1ba161019f5a92552d242bc0d8fb3f38388a198"
)
HERE=reports/step-2
OUT=$HERE/.out
FETCHED=reports/step-1b/.fetched/etl
. reports/replica/server.sh
say() { echo "step 2: $*"; }

# SUPPLIED, a setting of the database server, given to each run of AMPATH's programs as a setting of
# its own session; the server's own settings are not touched. AMPATH's programs write "no value"
# into a time-stamp column and expect the present time to be kept (the summary, line 1915, into its
# date_created; the monthly program then picks its patients by that column, line 203). This server
# keeps "no value" unless told otherwise.
: "${STAMP:?}" # set in reports/replica/server.sh

case "${1:-}" in
  --table) exec node $HERE/table.mjs "$(db --batch --skip-column-names -e \
    "select ampath_number from amrs.o4_visit_kind_pairs where made_up = 2")" ;;
  --remove) replica_remove; exit ;;
  "") ;;
  *) echo "Usage: reports/2.sh [--mariadb | --mysql80 | --mysql56] [--table | --remove]"; exit 64 ;;
esac
mkdir -p $OUT

# 1. AMPATH's programs, fetched at the fixed commit and shown byte-equal.
if [ ! -d "$FETCHED/.git" ]; then
  mkdir -p "$FETCHED" && git clone --quiet --no-checkout "$REPOSITORY" "$FETCHED" ||
    { say "STOPPED: AMPATH's public repository could not be fetched"; exit 1; }
fi
git -C "$FETCHED" checkout --quiet --force --detach "$COMMIT" ||
  { say "STOPPED: commit $COMMIT is not in what was fetched"; exit 1; }
say "AMPATH/etl at $(git -C "$FETCHED" rev-parse HEAD)"
for entry in "${BROUGHT[@]}"; do
  read -r file sum <<< "$entry"
  [ "$(git -C "$FETCHED" hash-object "$file")" = "$(git -C "$FETCHED" rev-parse "$COMMIT:$file")" ] &&
    [ "$(sha256sum "$FETCHED/$file" | cut -d' ' -f1)" = "$sum" ] ||
    { say "STOPPED: $file is not byte-equal to the commit's, or not the file read on 25 Dec 2026"; exit 1; }
  say "  byte-equal to the commit's: $file"
done
replica_ready || exit 1

# One of AMPATH's files given to the database's client, as AMPATH's instructions give it, with the
# settings named before it. Says how it ended.
run_file() { # file, then the client's options
  local file=$1; shift
  if db "$@" etl < "$FETCHED/$S/$file" > $OUT/run.log 2> $OUT/run.err; then
    say "  ran to its end: $(basename "$file")"
  else
    say "  STOPPED: $(basename "$file"): $(grep -m1 '^ERROR' $OUT/run.err)"
    return 1
  fi
}
# One call of a stored program of AMPATH's, in the words AMPATH's scheduler uses.
call() {
  if db --init-command="$STAMP" etl -e "$1" > $OUT/call.log 2> $OUT/call.err; then
    say "  ran to its end: $1  ($(tail -1 $OUT/call.log))"
  else
    say "  STOPPED: $1: $(grep -m1 '^ERROR' $OUT/call.err)"
    return 1
  fi
}

# The whole chain, for one reading of the antenatal kind of visit.
chain() {
  say "THE CHAIN, the antenatal kind of visit shown as $1"
  # The layer: step 1b's, made again (the observations a fresh copy with the index AMPATH's
  # programs name), then what step 2 adds.
  node reports/step-1b/layer.mjs copy > $OUT/layer-1b.sql 2> /dev/null && db < $OUT/layer-1b.sql &&
    node $HERE/layer.mjs "$1" > $OUT/layer-2.sql && db < $OUT/layer-2.sql ||
    { say "STOPPED: the layer could not be made"; return 1; }
  db -e 'drop database if exists etl; create database etl;' || return 1

  # The flat tables: the log, the flattening (step 1b's), the laboratory one, the orders one.
  run_file flat_tables/flat_log_v1.0.sql --init-command="$STAMP" || return 1
  run_file flat_tables/flat_obs_v1.3.sql --init-command="$STAMP" || return 1
  run_file flat_tables/flat_lab_obs_v1.8.sql --init-command="$STAMP" || return 1
  # The orders program puts the place's number into a column for a date (its lines 72 and 93). A
  # strict server refuses that; one that is not strict keeps an empty date. So: first as the server
  # is, then, SUPPLIED, with this one session not strict.
  run_file flat_tables/flat_orders_v1.1.sql --init-command="$STAMP" || {
    say "  second try, with the session not strict (sql_mode empty):"
    run_file flat_tables/flat_orders_v1.1.sql --init-command="$STAMP, session sql_mode=''" || return 1
  }

  # The five routines the two programs call.
  for routine in get_custom_values get_values normalize_arvs normalize_arv_drug_formulation get_arv_names; do
    run_file functions/$routine.sql || return 1
  done

  # The HIV summary. SUPPLIED, a set-up row: with an empty log the program finds no patient to do
  # (it asks for what changed "since nothing"), so its log is given a first row dated 1900.
  run_file stored-procedures/generate_hiv_summary_v15_12.sql || return 1
  db etl -e "insert into flat_log values (now(), '1900-01-01', 'flat_hiv_summary_v2.19', 0);" || return 1
  call 'call generate_hiv_summary_v15_12("sync",1,15000,20);' || return 1
  guard || return 1

  # The monthly dataset. SUPPLIED, each listed in docs/reports/steps/2.md:
  #  - the client is told from outside that a statement ends at "$$": the file has no such line of
  #    its own, and without it the client cuts the program at its first semicolon;
  #  - a login named replication, which the file names as the program's owner. Locked: no one can
  #    sign in with it. It may write `etl` and read `amrs`;
  #  - AMPATH's own calendar of month ends, which stops at December 2022, and SEVENTY-TWO MORE
  #    month ends made here, to December 2028;
  #  - fifteen columns the program reads in the summary's table and the summary program does not
  #    make, added EMPTY after the summary has run (types as in AMPATH's newer summary program,
  #    build_flat_hiv_summary.sql);
  #  - an empty table of monthly enrolments, the three columns the program reads;
  #  - a first row in the log, as for the summary.
  run_file stored-procedures/generate_hiv_monthly_report_dataset_v1_4.sql --delimiter='$$' || return 1
  db -e "$LOCKED_LOGIN;
         grant all on etl.* to 'replication'@'%'; grant select on amrs.* to 'replication'@'%';" || return 1
  run_file calculated_tables/cohort_dates.sql || return 1
  db etl -e "
    insert into dates (endDate)
      select last_day(date_add('2023-01-01', interval n month)) from $SEVENTY_TWO order by n;
    alter table flat_hiv_summary_v15b
      add column last_non_transit_location_id int, add column tb_tx_stop_date datetime,
      add column on_modern_contraceptive int, add column is_cross_border_country int,
      add column last_cross_boarder_screening_datetime datetime,
      add column travelled_outside_last_3_months int, add column travelled_outside_last_6_months int,
      add column travelled_outside_last_12_months int, add column country_of_residence int,
      add column ovc_non_enrollment_reason int, add column ovc_exit_date datetime,
      add column ca_cx_screen tinyint, add column ca_cx_screening_datetime datetime,
      add column ca_cx_screening_result int, add column with_pregnancy_intentions int;
    create table patient_monthly_enrollment (
      person_id int not null, endDate datetime, in_ovc_this_month int,
      key person_id_2 (person_id, endDate)
    ) comment 'Step 2. Empty. The three columns the monthly program reads';
    insert into flat_log values (now(), '1900-01-01', 'hiv_monthly_report_dataset_v1.0', 0);" || return 1
  call 'call generate_hiv_monthly_report_dataset_v1_4("sync",1,100000,100,"2013-01-01");' || return 1

  node $HERE/table.mjs "$1" | tee $OUT/table-$1.txt
}

chain 10 || { say "STOPPED: AMPATH's programs did not run to their end"; exit 1; }
chain 265 || { say "STOPPED: AMPATH's programs did not run to their end"; exit 1; }

figure() { sed -n "s/^step 2 FIGURES .* $2=\([0-9]*\).*/\1/p" $OUT/table-$1.txt; }
echo
say "AMPATH's HIV summary and monthly dataset programs both ran unchanged to their end, twice"
for reading in 265 10; do
  say "antenatal as $reading: visit records of a kind on the summary's list: $(figure $reading kinds_on_the_list) of $(figure $reading visits);" \
    "summary rows for them: $(figure $reading summary_rows), all clinical: $(figure $reading clinical);" \
    "monthly rows for March: $(figure $reading monthly_rows) of $(figure $reading patients); agreeing with the page: $(figure $reading agree) of $(figure $reading patients)"
done
say "predicted by the design, of the first eight patients: 8 monthly rows; agreement on at least 6"
[ "$(figure 265 agree)" -ge 6 ]
