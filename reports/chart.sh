#!/bin/bash
# The copy of the record that the chart's reminders are worked out from, in one command, for the
# SITE (docs/design/chart-from-the-replica.md, parts 2 and 4; step 3 of part 7). Run it after
# ./start. The stand-in for AMPATH's report server (etl-stand-in/) then answers from what this made.
#
#   reports/chart.sh    1. makes the fourteen made-up patients of MOH 731 line 3.2 and patient T
#                          on the site's test backend, if they are not there: every date counted
#                          back from today. They can be made once only; on a later run they are
#                          left as they are.
#                       2. copies the site's tables that AMPATH's programs read into the site's
#                          own replica (the service `replica`, MySQL 8.0.46) and notes the time.
#                       3. runs AMPATH's flat tables and its newer HIV summary program, UNCHANGED,
#                          over the copy: one chain, the antenatal kind of visit shown as 265.
#                       4. the guard on the date ART began (reports/replica/guard.mjs).
#                       5. makes, EMPTY, the seven tables AMPATH's reminders query names and the
#                          replica lacks; writes when the copy was taken and the build ended
#                          (etl.o4_copy); makes the login that can only read (chart_reader).
#                       6. prints each made-up patient's row.
#
# A LATER RUN takes a new copy of the same records and builds again. For a moment in each run
# there is no table; the stand-in then says that it failed, and answers again afterwards.
# What ./start-over throws away, this makes again, and ./start-over runs it itself.
#
# The site's replica is for the chart ONLY. Its patients' dates are shifted by days, so its months
# are not the definition pages' months: never check a report's line against it. The referee for
# every report stays the reports' own replica on MySQL 5.7.44 (reports/2b.sh).
#
# Needs Docker, Node 22.18 or later, git, the site up (./start), and the engine's packages
# (cd engine && npm ci --ignore-scripts; done here if they are missing).
# MADE-UP PATIENTS ONLY. The site's own database is read and never written by the copy; the
# patients are made through the backend's own interface, as reports/1a.sh makes them. No AMPATH
# server is contacted: github.com is, for AMPATH's public ETL repository, and nothing else.
#
# Exit 0: the copy was taken, the programs ran unchanged to their end, the guard passed, and the
# time of the copy is written. 1 otherwise, with the reason.
set -uo pipefail
cd "$(dirname "$0")/.."

export O4_REPLICA=site
export OPENMRS_URL="http://localhost:${O4_AMPATH_PORT:-8050}/openmrs"
compose="docker compose -f test-backend/docker-compose.yml"
say() { echo "chart: $*"; }
. reports/replica/server.sh

REPOSITORY=https://github.com/AMPATH/etl.git
COMMIT=f2c02d9669978faa1ad926c99184a51b267ac2b7
S=etl-scripts
# file, then its SHA-256 as reports/2b.sh records it for that commit.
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
  "$S/stored-procedures/build_flat_hiv_summary.sql 8f2b5760679976038b0ab04c9b5e9658171f590d921e321969bd18309c528386"
)
OUT=reports/chart/.out
FETCHED=reports/step-1b/.fetched/etl
NOT_STRICT=", session sql_mode=''"
CALL_NEWER='call build_flat_hiv_summary("sync",1,15000,20);'
mkdir -p $OUT reports/chart/.made

# 0. The site is up, and its replica.
curl -s -m 20 -u admin:Admin123 "$OPENMRS_URL/ws/rest/v1/session" | grep -q '"authenticated":true' ||
  { say "STOPPED: the site's test backend does not answer at $OPENMRS_URL. Run ./start first."; exit 1; }
[ -d engine/node_modules ] || {
  say "installing the engine's packages, which the record-maker fills AMPATH's forms with..."
  (cd engine && npm ci --ignore-scripts --no-audit --no-fund > /dev/null) ||
    { say "STOPPED: the engine's packages could not be installed"; exit 1; }
}
$compose up -d --no-build replica > $OUT/up.log 2>&1 ||
  { say "STOPPED: the site's replica could not be started:"; tail -3 $OUT/up.log; exit 1; }
waited=0
until $compose exec -T replica sh -c '[ "$(cat /proc/1/comm)" = mysqld ]' 2> /dev/null &&
  db -e 'select 1' > /dev/null 2>&1; do
  waited=$((waited + 1))
  [ $waited -gt 120 ] && { say "STOPPED: the site's replica does not answer"; exit 1; }
  sleep 1
done
# A check that was cut off may have left a table set aside under another name.
db -e "drop table if exists etl.check_aside_flat_hiv_summary_v15b, etl.check_aside_o4_copy;" 2> /dev/null

# 1. The made-up patients, once.
node reports/step-1a/make-records.mjs reports/chart/patients.mjs ||
  { say "STOPPED: the made-up patients could not be made"; exit 1; }

# 2. AMPATH's programs, fetched at the fixed commit and shown byte-equal.
if [ ! -d "$FETCHED/.git" ]; then
  mkdir -p "$FETCHED" && git clone --quiet --no-checkout "$REPOSITORY" "$FETCHED" ||
    { say "STOPPED: AMPATH's public ETL repository could not be fetched"; exit 1; }
fi
git -C "$FETCHED" checkout --quiet --force --detach "$COMMIT" ||
  { say "STOPPED: commit $COMMIT is not in what was fetched"; exit 1; }
for entry in "${BROUGHT[@]}"; do
  read -r file sum <<< "$entry"
  [ "$(git -C "$FETCHED" hash-object "$file")" = "$(git -C "$FETCHED" rev-parse "$COMMIT:$file")" ] &&
    [ "$(sha256sum "$FETCHED/$file" | cut -d' ' -f1)" = "$sum" ] ||
    { say "STOPPED: $file is not byte-equal to the commit's, or not the file read on 25 Dec 2026"; exit 1; }
done
say "AMPATH/etl at $(git -C "$FETCHED" rev-parse --short HEAD): ${#BROUGHT[@]} files, each byte-equal to the commit's"

# 3. The copy. Its time is taken from the replica's own clock, before the first table is read.
COPY_TAKEN=$(db --batch --skip-column-names -e 'select utc_timestamp()')
node reports/replica/copy.mjs > $OUT/copy.sql 2> $OUT/copy.log && db < $OUT/copy.sql ||
  { say "STOPPED: the tables could not be copied from the site's test backend"; tail -2 $OUT/copy.log; exit 1; }
say "$(cat $OUT/copy.log)"
say "the copy was taken at $COPY_TAKEN UTC; server $(db --batch --skip-column-names -e 'select version()')"

run_file() { # file, then the client's options
  local file=$1; shift
  db "$@" etl < "$FETCHED/$S/$file" > $OUT/run.log 2> $OUT/run.err && return 0
  say "  STOPPED: $(basename "$file"): $(grep -m1 '^ERROR' $OUT/run.err)"
  return 1
}
call() {
  db --init-command="$STAMP" etl -e "$1" > $OUT/call.log 2> $OUT/call.err && return 0
  say "  did not run: $1: $(grep -m1 '^ERROR' $OUT/call.err)"
  return 1
}

# 4. One chain, as reports/2b.sh runs it (its comments say why each thing is supplied): the layer,
#    an empty `etl`, the three flat tables, the five functions, the newer summary.
build() {
  node reports/step-1b/layer.mjs copy > $OUT/layer-1b.sql 2> /dev/null && db < $OUT/layer-1b.sql &&
    node reports/step-2/layer.mjs 265 > $OUT/layer-2.sql && db < $OUT/layer-2.sql ||
    { say "STOPPED: the layer could not be made"; return 1; }
  db -e 'drop database if exists etl; create database etl;' || return 1
  run_file flat_tables/flat_log_v1.0.sql --init-command="$STAMP" &&
    run_file flat_tables/flat_obs_v1.3.sql --init-command="$STAMP" &&
    run_file flat_tables/flat_lab_obs_v1.8.sql --init-command="$STAMP" &&
    run_file flat_tables/flat_orders_v1.1.sql --init-command="$STAMP$NOT_STRICT" || return 1
  for routine in get_custom_values get_values normalize_arvs normalize_arv_drug_formulation get_arv_names; do
    run_file functions/$routine.sql || return 1
  done
  run_file stored-procedures/build_flat_hiv_summary.sql || return 1
  db etl -e "insert into flat_log values (now(), '1900-01-01', 'flat_hiv_summary_v2.25', 0);" || return 1
  # Refused at its first call by a strict server and run at the second: reports/2b.sh says why.
  call "$CALL_NEWER" || {
    say "  second try, as in reports/2b.sh: the same file given to a session that is not strict, and called again"
    db etl -e 'drop procedure build_flat_hiv_summary;' &&
      run_file stored-procedures/build_flat_hiv_summary.sql --init-command="set session sql_mode=''" &&
      call "$CALL_NEWER" || return 1
  }
}
build || { say "STOPPED: AMPATH's programs did not run to their end. The replica holds no summary table now."; exit 1; }
say "AMPATH's flat tables and build_flat_hiv_summary ran unchanged to their end: $(db --batch --skip-column-names -e 'select count(*) from etl.flat_hiv_summary_v15b') rows"
guard || exit 1

# 5. What the reminders need beside the summary; the time of the copy, written after the build
#    because the build empties `etl`; the login that can only read.
db -e "create table etl.o4_copy (
         copy_taken_at datetime not null, built_at datetime not null, copied_from varchar(80) not null
       ) comment 'One row: when reports/chart.sh took the copy of the record and ended the build. UTC.';
       insert into etl.o4_copy values ('$COPY_TAKEN', utc_timestamp(), 'the site''s test backend');" ||
  { say "STOPPED: the time of the copy could not be written"; exit 1; }
db < reports/chart/beside-the-summary.sql ||
  { say "STOPPED: the empty tables or the login could not be made"; exit 1; }

# 6. The made-up patients' rows.
node reports/chart/rows.mjs || exit 1
say "done. The copy was taken at $COPY_TAKEN UTC. Open a chart at http://localhost:${O4_AMPATH_PORT:-8050}/openmrs/spa"
