#!/bin/bash
# Step 3b of the reports plan, as docs/design/semantic-layer.md proposes it (part 8), in one command:
# the 22 sentences of line 3.2's three terms, each with a pair of made-up patients one recorded fact
# apart, asked of the calculator of step 3 as it stands and, where wanted, of AMPATH's programs.
# docs/reports/steps/3b.md says what came of it.
#
#   reports/3b.sh              prints, for March 2030, each sentence and its pair: what the sentence
#                              says, what the calculator gives and, if --replica has been run, what
#                              AMPATH's newer and older summaries gave; then every disagreement; then
#                              each recorded fact taken away in turn. Needs no backend.
#   reports/3b.sh --check      no backend: the compiler in strict mode, and the tests: every pair
#                              through the calculator, the sheets' cited lines, facts and numbers.
#   reports/3b.sh --pages      writes the three pages of docs/reports/moh-731/terms/ from the sheets.
#   reports/3b.sh --records    after reports/1a.sh: makes the pairs, and each patient again without
#                              one recorded fact in turn, on the test backend, beside the patients of
#                              the earlier steps. Resets nothing; refuses if they are there already.
#   reports/3b.sh --replica    after --records: AMPATH's programs, UNCHANGED, over them on the
#                              replica's MySQL 5.7.44 (reports/replica/), the newer summary and then
#                              the older, each followed by the monthly dataset; then prints as above.
#                              It empties and fills that throwaway server, as reports/2b.sh does.
#
# From nothing: reports/1a.sh && reports/3b.sh --records && reports/3b.sh --replica
#
# The pairs have their own file and their own command because the earlier commands are made for the
# fourteen patients of line 3.2 and the ten of line 3.1, and stop at any other number.
#
# Needs Node 22.18 or later and the engine's packages (cd engine && npm ci --ignore-scripts); for
# --records and --replica, Docker; for --replica, github.com for AMPATH's public ETL repository.
# MADE-UP PATIENTS ONLY. No AMPATH server is contacted, and no file of AMPATH's is edited.
#
# Exit: 0 the calculator does what every sentence says but in the pairs marked as findings (and,
# with --replica, the programs ran to their end); 1 otherwise. A program of AMPATH's that differs from
# a sentence is printed and is not a failure.
set -uo pipefail
cd "$(dirname "$0")/.."
HERE=reports/step-3b
OUT=reports/step-3b/.out

case "${1:-}" in
  --check)
    engine/node_modules/.bin/tsc -p $HERE/tsconfig.json || exit 1
    exec node --test $HERE/*.test.ts
    ;;
  --pages) exec node $HERE/write-pages.ts ;;
  --records) exec node $HERE/make-records.ts ;;
  "") exec node $HERE/run.ts ;;
  --replica) ;;
  *) echo "Usage: reports/3b.sh [--check | --pages | --records | --replica]"; exit 64 ;;
esac

# ---- AMPATH's programs over the pairs. The same files at the same commit, given in the same order
# and with the same things supplied as in reports/2b.sh, which says why for each.
[ "${O4_REPLICA:-mysql}" = mysql ] || { echo "step 3b: only the replica on MySQL 5.7.44"; exit 64; }
FETCHED=reports/step-1b/.fetched/etl
REPOSITORY=https://github.com/AMPATH/etl.git
S=etl-scripts
. reports/replica/server.sh
: "${STAMP:?}" "${LOCKED_LOGIN:?}" "${SEVENTY_TWO:?}" # set in reports/replica/server.sh
say() { echo "step 3b: $*"; }
mkdir -p "$OUT"
rm -f reports/step-3b/.out/newer.json reports/step-3b/.out/older.json

# The commit and the files' SHA-256 are those reports/2b.sh holds: read from it, not written twice.
COMMIT=$(sed -n 's/^COMMIT=//p' reports/2b.sh)
if [ ! -d "$FETCHED/.git" ]; then
  mkdir -p "$FETCHED" && git clone --quiet --no-checkout "$REPOSITORY" "$FETCHED" ||
    { say "STOPPED: AMPATH's public repository could not be fetched"; exit 1; }
fi
git -C "$FETCHED" checkout --quiet --force --detach "$COMMIT" ||
  { say "STOPPED: commit $COMMIT is not in what was fetched"; exit 1; }
sums=$(sed -n 's/^  "$S\/\(.*\) \([0-9a-f]\{64\}\)"$/\2  \1/p' reports/2b.sh)
[ "$(wc -l <<< "$sums")" -eq 13 ] || { say "STOPPED: reports/2b.sh does not list thirteen files"; exit 1; }
(cd "$FETCHED/$S" && sha256sum --quiet -c -) <<< "$sums" ||
  { say "STOPPED: a file of AMPATH's is not the one reports/2b.sh names"; exit 1; }
say "AMPATH/etl at $COMMIT: thirteen files, each byte-equal to the one reports/2b.sh names"
replica_ready || exit 1

run_file() { # file, then the client's options
  local file=$1; shift
  db "$@" etl < "$FETCHED/$S/$file" > $OUT/run.log 2> $OUT/run.err ||
    { say "  STOPPED: $file: $(grep -m1 '^ERROR' $OUT/run.err)"; return 1; }
}
call() { # the words, then the client's options
  local words=$1; shift
  db "$@" --init-command="$STAMP" etl -e "$words" > $OUT/call.log 2> $OUT/call.err ||
    { say "  STOPPED: $words: $(grep -m1 '^ERROR' $OUT/call.err)"; return 1; }
  say "  ran to its end: $words"
}
# From an empty `etl`: one summary, then the monthly dataset. The antenatal kind of visit is shown as
# 10; no pair has such a visit.
chain() { # newer|older
  local f
  say "the $1 summary, unchanged"
  node reports/step-1b/layer.mjs copy > $OUT/layer.sql 2> $OUT/layer.err && db < $OUT/layer.sql &&
    node reports/step-2/layer.mjs 10 > $OUT/layer.sql && db < $OUT/layer.sql &&
    node $HERE/layer.mjs > $OUT/layer.sql && db < $OUT/layer.sql ||
    { say "STOPPED: the layer could not be made"; return 1; }
  db -e 'drop database if exists etl; create database etl;' &&
    run_file flat_tables/flat_log_v1.0.sql --init-command="$STAMP" &&
    run_file flat_tables/flat_obs_v1.3.sql --init-command="$STAMP" &&
    run_file flat_tables/flat_lab_obs_v1.8.sql --init-command="$STAMP" &&
    run_file flat_tables/flat_orders_v1.1.sql --init-command="$STAMP, session sql_mode=''" || return 1
  for f in get_custom_values get_values normalize_arvs normalize_arv_drug_formulation get_arv_names; do
    run_file functions/$f.sql || return 1
  done
  if [ "$1" = newer ]; then
    db etl -e "insert into flat_log values (now(), '1900-01-01', 'flat_hiv_summary_v2.25', 0);" &&
      run_file stored-procedures/build_flat_hiv_summary.sql --init-command="set session sql_mode=''" || return 1
    # NEW HERE, and not met by any earlier patient: with a transfer form (kind 116) on record the
    # newer program stops, in its transfer rule (its line 2383), on two character sets it cannot
    # join. SUPPLIED: the same file, given and called by a client that says latin1, the character
    # set of its own tables. The program is not touched. docs/reports/steps/3b.md says more.
    call 'call build_flat_hiv_summary("sync",1,15000,20);' || {
      say "  second try: the same file given and called by a client that says latin1:"
      db etl -e 'drop procedure build_flat_hiv_summary;' &&
        run_file stored-procedures/build_flat_hiv_summary.sql --default-character-set=latin1 \
          --init-command="set session sql_mode=''" &&
        call 'call build_flat_hiv_summary("sync",1,15000,20);' --default-character-set=latin1 || return 1
    }
  else
    # Fifteen empty columns ADDED BY US to the older summary's table, as in reports/2b.sh, whose
    # statement is read from it and not written twice.
    run_file stored-procedures/generate_hiv_summary_v15_12.sql &&
      db etl -e "insert into flat_log values (now(), '1900-01-01', 'flat_hiv_summary_v2.19', 0);" &&
      call 'call generate_hiv_summary_v15_12("sync",1,15000,20);' &&
      db etl -e "$(sed -n '/^    alter table flat_hiv_summary_v15b$/,/;" || return 1$/p' reports/2b.sh | sed 's/" || return 1$//')" ||
      return 1
  fi
  guard || return 1
  run_file stored-procedures/generate_hiv_monthly_report_dataset_v1_4.sql --delimiter='$$' &&
    db -e "$LOCKED_LOGIN;
           grant all on etl.* to 'replication'@'%'; grant select on amrs.* to 'replication'@'%';" &&
    run_file calculated_tables/cohort_dates.sql &&
    db etl -e "
      insert into dates (endDate)
        select last_day(date_add('2023-01-01', interval n month)) from $SEVENTY_TWO order by n;
      create table patient_monthly_enrollment (
        person_id int not null, endDate datetime, in_ovc_this_month int, key person_id_2 (person_id, endDate));
      insert into flat_log values (now(), '1900-01-01', 'hiv_monthly_report_dataset_v1.0', 0);" &&
    call 'call generate_hiv_monthly_report_dataset_v1_4("sync",1,100000,100,"2013-01-01");' &&
    node $HERE/snapshot.ts > $OUT/$1.json
}
for summary in newer older; do
  chain $summary || { say "STOPPED: the $summary summary did not run to its end"; exit 1; }
done
echo
exec node $HERE/run.ts
