#!/bin/bash
# Step 2, second sitting, of docs/design/reports-and-etl.md, in one command: AMPATH's NEWER HIV
# summary program, build_flat_hiv_summary.sql, UNCHANGED, run in the place of
# generate_hiv_summary_v15_12 over the same visit records, followed by the monthly dataset
# program v1_4 unchanged, with NO column added by us. Its table of patients is printed beside the
# first sitting's, every cell that differs between the two summaries is named, and the whole chain
# is run a second time over its own output. docs/reports/steps/2b.md says what came of it.
#
#   reports/1a.sh            first: the visit records on the test backend (two minutes)
#   reports/2.sh             the first sitting; it need not be run again before this; it may be
#   reports/2b.sh            this step. For each reading of the antenatal kind of visit (AMPATH's
#                            10, then 265; neither is called the answer):
#                              1. the first sitting's pair again (v15_12, FIFTEEN EMPTY COLUMNS
#                                 ADDED BY US, monthly v1_4), kept as a snapshot;
#                              2. the newer summary and monthly v1_4, nothing added;
#                              3. the chain of 2 a second time over its own output.
#                            Then the tables side by side and the cells that differ.
#   reports/2b.sh --table    the comparison again from the last run's snapshots; changes nothing
#   reports/2b.sh --servers  the two replicas' summaries side by side, cell by cell, after
#                            reports/2b.sh and reports/2b.sh --mariadb; changes nothing.
#                            --servers mysql56 after reports/2b.sh --mysql56; --servers mysql80
#                            after reports/2b.sh --mysql80
#   reports/2b.sh --alone    which cells of the summary depend on the patients done before; puts
#                            back what it changes
#   reports/2b.sh --remove   removes the replica's MySQL with all it holds; with --mariadb, the
#                            databases `amrs` and `etl` and the login `replication`
#
# WHERE. On the replica's own MySQL 5.7.44, a throwaway server that this command starts and feeds
# with a copy of the test backend's tables (reports/replica/, docs/reports/steps/replica-on-mysql.md).
# With --mariadb first, before any other word, on the test backend's own MariaDB as before 25 Dec
# 2026: kept for comparison only, since one patient's value can cross to the next there. With
# --mysql56 on an old MySQL, 5.6.51, for comparison too. With --mysql80 on MySQL 8.0.46, which runs on
# Apple's kind of processor too (docs/reports/steps/replica-mysql-8.md).
#
# After each build of the summary a guard looks at every row's date ART began
# (reports/replica/guard-rule.mjs has the rule); on MySQL the run stops if it refuses one.
#
# Needs Docker, Node 22 or later, git, and the test backend up with step 1a's records.
# MADE-UP PATIENTS ONLY. The backend's own database (`openmrs`) is read and never written. No AMPATH
# server is contacted: github.com is, for the public ETL repository, and nothing else.
# AMPATH's files are fetched into reports/step-1b/.fetched/ (not kept in git) and are not edited.
#
# Exit 0: the newer summary and the monthly program ran unchanged to their end with no column added,
# under both readings, and the second run changed no row and no answer. 1 otherwise.
set -uo pipefail
cd "$(dirname "$0")/.."

# The replica's server: MySQL 5.7.44, or one of the three others.
case "${1:-}" in --mariadb | --mysql80 | --mysql56) O4_REPLICA=${1#--}; shift ;; esac

REPOSITORY=https://github.com/AMPATH/etl.git
COMMIT=f2c02d9669978faa1ad926c99184a51b267ac2b7
S=etl-scripts
# file, then its SHA-256 as read at that commit on 25 Dec 2026. The first twelve are the first
# sitting's (reports/2.sh); the last is this sitting's.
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
  "$S/stored-procedures/build_flat_hiv_summary.sql 8f2b5760679976038b0ab04c9b5e9658171f590d921e321969bd18309c528386"
)
HERE=reports/step-2b
OUT=$HERE/.out/${O4_REPLICA:-mysql}
FETCHED=reports/step-1b/.fetched/etl
. reports/replica/server.sh
say() { echo "step 2b: $*"; }

# SUPPLIED, as in the first sitting: a setting given to each run's own session, not to the server.
# AMPATH's programs write "no value" into a time-stamp column and expect the present time.
: "${STAMP:?}" # set in reports/replica/server.sh

NOT_STRICT=", session sql_mode=''"

# The words each summary program is called in. The first are the scheduler's own
# (airflow/dags/all_etl_jobs_realtime.py line 98). No scheduler file calls the newer program; it
# takes the same four things, so it is called with the same four.
CALL_OLDER='call generate_hiv_summary_v15_12("sync",1,15000,20);'
CALL_NEWER='call build_flat_hiv_summary("sync",1,15000,20);'
CALL_MONTHLY='call generate_hiv_monthly_report_dataset_v1_4("sync",1,100000,100,"2013-01-01");'

case "${1:-}" in
  --table) exec node $HERE/compare.mjs ;;
  --servers) exec node reports/replica/compare-servers.mjs "${2:-mariadb}" ;;
  --alone) exec node reports/replica/one-at-a-time.mjs ;;
  --remove) replica_remove; exit ;;
  "") ;;
  *) echo "Usage: reports/2b.sh [--mariadb | --mysql80 | --mysql56] [--table | --servers [mysql80 | mysql56] | --alone | --remove]"; exit 64 ;;
esac
mkdir -p $OUT && rm -f $OUT/*.json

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

run_file() { # file, then the client's options
  local file=$1; shift
  if db "$@" etl < "$FETCHED/$S/$file" > $OUT/run.log 2> $OUT/run.err; then
    say "  ran to its end: $(basename "$file")"
  else
    say "  STOPPED: $(basename "$file"): $(grep -m1 '^ERROR' $OUT/run.err)"
    return 1
  fi
}
call() {
  if db --init-command="$STAMP" etl -e "$1" > $OUT/call.log 2> $OUT/call.err; then
    say "  ran to its end: $1  ($(tail -1 $OUT/call.log))"
  else
    say "  STOPPED: $1: $(grep -m1 '^ERROR' $OUT/call.err)"
    return 1
  fi
}
# The monthly program. MySQL 8.0 refuses it (docs/reports/steps/replica-mysql-8.md): there it is said
# and the run goes on, so that the summary can still be compared; step-2b/compare.mjs, at the end,
# exits 1 for a dataset with no rows.
monthly() {
  call "$CALL_MONTHLY" && return 0
  [ "$O4_REPLICA" = mysql80 ] || return 1
  say "  (mysql80: the run goes on WITHOUT the monthly dataset; it will end with exit 1)"
}
# The three flat tables, as the scheduler's file runs them before the summary. The orders program
# puts a place's number into a column for a date; the first sitting showed that a strict server
# refuses it (reports/2.sh shows it on each run), so here its session is not strict from the start.
flat_tables() {
  run_file flat_tables/flat_obs_v1.3.sql --init-command="$STAMP" &&
    run_file flat_tables/flat_lab_obs_v1.8.sql --init-command="$STAMP" &&
    run_file flat_tables/flat_orders_v1.1.sql --init-command="$STAMP$NOT_STRICT"
}

# The whole chain from an empty `etl`: a reading of the antenatal kind, then which summary.
chain() { # 10|265, older|newer
  say "THE CHAIN, the antenatal kind of visit shown as $1, the $2 summary program"
  node reports/step-1b/layer.mjs copy > $OUT/layer-1b.sql 2> /dev/null && db < $OUT/layer-1b.sql &&
    node reports/step-2/layer.mjs "$1" > $OUT/layer-2.sql && db < $OUT/layer-2.sql ||
    { say "STOPPED: the layer could not be made"; return 1; }
  db -e 'drop database if exists etl; create database etl;' || return 1
  run_file flat_tables/flat_log_v1.0.sql --init-command="$STAMP" || return 1
  flat_tables || return 1
  for routine in get_custom_values get_values normalize_arvs normalize_arv_drug_formulation get_arv_names; do
    run_file functions/$routine.sql || return 1
  done

  # The HIV summary. SUPPLIED for either: a set-up row in the log, dated 1900, under the name the
  # program looks for (with an empty log it finds no patient and says nothing).
  if [ "$2" = older ]; then
    run_file stored-procedures/generate_hiv_summary_v15_12.sql || return 1
    db etl -e "insert into flat_log values (now(), '1900-01-01', 'flat_hiv_summary_v2.19', 0);" || return 1
    call "$CALL_OLDER" || return 1
  else
    run_file stored-procedures/build_flat_hiv_summary.sql || return 1
    db etl -e "insert into flat_log values (now(), '1900-01-01', 'flat_hiv_summary_v2.25', 0);" || return 1
    # The newer program writes its rows by position, and the last nine columns of the table it
    # makes (its lines 166 to 174) are in another order than the nine values it writes (its lines
    # 2552 to 2560): patient_category is made first of the nine and written last. A strict server
    # refuses the first value that does not fit: a 0 into a column for a date. So: first as the
    # server is; then, SUPPLIED, the same file given again to a session that is not strict. (The
    # server keeps, for a stored program, the strictness in force when the program was made; the
    # caller's own is not asked. So the setting goes where the file is given.) The program is not
    # touched, and the nine values then lie under the wrong names (docs/reports/steps/2b.md, "The
    # one thing that stops it").
    call "$CALL_NEWER" || {
      say "  second try: the same file given to a session that is not strict (sql_mode empty), and called again:"
      db etl -e 'drop procedure build_flat_hiv_summary;' &&
        run_file stored-procedures/build_flat_hiv_summary.sql --init-command="set session sql_mode=''" &&
        call "$CALL_NEWER" || return 1
    }
  fi

  guard || return 1

  # The monthly dataset. SUPPLIED, as in the first sitting: the client's own option for where a
  # statement ends; the locked login the file names as owner; AMPATH's calendar and seventy-two
  # more month ends; an empty table of monthly enrolments; a first row in the log.
  run_file stored-procedures/generate_hiv_monthly_report_dataset_v1_4.sql --delimiter='$$' || return 1
  db -e "$LOCKED_LOGIN;
         grant all on etl.* to 'replication'@'%'; grant select on amrs.* to 'replication'@'%';" || return 1
  run_file calculated_tables/cohort_dates.sql || return 1
  db etl -e "
    insert into dates (endDate)
      select last_day(date_add('2023-01-01', interval n month)) from $SEVENTY_TWO order by n;
    create table patient_monthly_enrollment (
      person_id int not null, endDate datetime, in_ovc_this_month int,
      key person_id_2 (person_id, endDate)
    ) comment 'Step 2. Empty. The three columns the monthly program reads';
    insert into flat_log values (now(), '1900-01-01', 'hiv_monthly_report_dataset_v1.0', 0);" || return 1
  if [ "$2" = older ]; then
    # ONLY FOR THE OLDER SUMMARY, as the first sitting did: fifteen columns the monthly program
    # reads and v15_12 does not make, ADDED EMPTY BY US after the summary has run. The newer
    # summary's table is given nothing.
    db etl -e "
    alter table flat_hiv_summary_v15b
      add column last_non_transit_location_id int, add column tb_tx_stop_date datetime,
      add column on_modern_contraceptive int, add column is_cross_border_country int,
      add column last_cross_boarder_screening_datetime datetime,
      add column travelled_outside_last_3_months int, add column travelled_outside_last_6_months int,
      add column travelled_outside_last_12_months int, add column country_of_residence int,
      add column ovc_non_enrollment_reason int, add column ovc_exit_date datetime,
      add column ca_cx_screen tinyint, add column ca_cx_screening_datetime datetime,
      add column ca_cx_screening_result int, add column with_pregnancy_intentions int;" || return 1
    say "  fifteen empty columns ADDED BY US to the older summary's table"
  else
    say "  no column added to the newer summary's table"
  fi
  monthly || return 1
  node $HERE/snapshot.mjs "$1" "$2" > $OUT/$2-$1.json || return 1
}

# The chain again over its own output, as the scheduler's next round would: the three flat tables,
# the summary, the monthly dataset. Nothing is emptied, no set-up row is given, no record changed.
again() { # 10|265
  say "THE SECOND RUN over its own output, the antenatal kind shown as $1, the newer summary program"
  sleep 2 # so that a row written again carries a later time than the first run gave it
  flat_tables && call "$CALL_NEWER" && guard && monthly &&
    node $HERE/snapshot.mjs "$1" newer > $OUT/newer-again-$1.json
}

for reading in 10 265; do
  chain $reading older || { say "STOPPED: the first sitting's pair did not run to its end"; exit 1; }
  chain $reading newer || {
    say "STOPPED: the newer summary or the monthly program did not run to its end, unchanged, with nothing added"
    exit 1
  }
  again $reading || { say "STOPPED: the second run did not run to its end"; exit 1; }
done
echo
node $HERE/compare.mjs
