#!/bin/bash
# Step 1b of docs/design/reports-and-etl.md, in one command: AMPATH's flattening program, UNCHANGED,
# run over the visit records of step 1a, through a thin layer named `amrs`, into a second
# database named `etl`. docs/reports/steps/1b.md says what came of it.
#
#   reports/1a.sh            first: it puts the visit records on the test backend (two minutes)
#   reports/1b.sh            then this. Fetches AMPATH's public ETL repository at the fixed commit,
#                            checks the two files brought are byte-equal to that commit's, makes the
#                            layer, runs the program twice (first with the layer all views, as the
#                            design has it; then with one table copied), prints the table of them.
#   reports/1b.sh --table    prints the table again; changes nothing
#   reports/1b.sh --remove   removes the replica's MySQL with all it holds; with --mariadb, the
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
# Exit: 0 a flat row for each, those with a return date holding it, every fact as step 1a's list says; 1 otherwise.
set -uo pipefail
cd "$(dirname "$0")/.."

# The replica's server: MySQL 5.7.44, or one of the three others.
case "${1:-}" in --mariadb | --mysql80 | --mysql56) O4_REPLICA=${1#--}; shift ;; esac

REPOSITORY=https://github.com/AMPATH/etl.git
COMMIT=f2c02d9669978faa1ad926c99184a51b267ac2b7
# file, then its SHA-256 as read at that commit on 25 Dec 2026
BROUGHT=(
  "etl-scripts/flat_tables/flat_log_v1.0.sql cabecf674e78bbf9ba42c8e0a247c15599397d6209b2701d5ccb07f724b84198"
  "etl-scripts/flat_tables/flat_obs_v1.3.sql 656a7d4242cafeb7237e851279d8ab52a18c04448a05b2e1bf5f7322604a4a5b"
)
HERE=reports/step-1b
FETCHED=$HERE/.fetched/etl
. reports/replica/server.sh
say() { echo "step 1b: $*"; }

case "${1:-}" in
  --table) exec node $HERE/table.mjs ;;
  --remove) replica_remove; exit ;;
  "") ;;
  *) echo "Usage: reports/1b.sh [--mariadb | --mysql80 | --mysql56] [--table | --remove]"; exit 64 ;;
esac

# 1. AMPATH's programs, fetched at the fixed commit and shown byte-equal.
if [ ! -d "$FETCHED/.git" ]; then
  mkdir -p "$FETCHED" && git clone --quiet --no-checkout "$REPOSITORY" "$FETCHED" ||
    { echo "step 1b: STOPPED: AMPATH's public repository could not be fetched"; exit 1; }
fi
git -C "$FETCHED" checkout --quiet --force --detach "$COMMIT" ||
  { echo "step 1b: STOPPED: commit $COMMIT is not in what was fetched"; exit 1; }
echo "step 1b: AMPATH/etl at $(git -C "$FETCHED" rev-parse HEAD)"
for entry in "${BROUGHT[@]}"; do
  read -r file sum <<< "$entry"
  [ "$(git -C "$FETCHED" hash-object "$file")" = "$(git -C "$FETCHED" rev-parse "$COMMIT:$file")" ] &&
    [ "$(sha256sum "$FETCHED/$file" | cut -d' ' -f1)" = "$sum" ] ||
    { echo "step 1b: STOPPED: $file is not byte-equal to the commit's, or not the file read on 25 Dec 2026"; exit 1; }
  echo "step 1b:   $file  sha256 $sum  byte-equal to the commit's"
done

replica_ready || exit 1

# One run of AMPATH's programs, as AMPATH's instructions give it: mysql etl < file.
run_programs() {
  db -e 'drop database if exists etl; create database etl;' || return 1
  for entry in "${BROUGHT[@]}"; do
    read -r file _ <<< "$entry"
    if ! db etl < "$FETCHED/$file" > "$HERE/.run.log" 2> "$HERE/.run.err"; then
      echo "step 1b:   $(basename "$file") STOPPED. The database said:"
      grep '^ERROR' "$HERE/.run.err" | sed 's/^/step 1b:     /'
      echo "step 1b:     (the statement it stopped at is in $HERE/.run.err)"
      return 1
    fi
    echo "step 1b:   $(basename "$file") ran to its end: $(tail -1 "$HERE/.run.log")"
  done
}

# 2. First try: the layer as the design has it, every table an ordinary view.
echo "step 1b: FIRST TRY: the layer all views"
node $HERE/layer.mjs views > $HERE/.layer-views.sql && db < $HERE/.layer-views.sql ||
  { echo "step 1b: STOPPED: the layer could not be made"; exit 1; }
if run_programs; then
  echo "step 1b: the program ran over the layer of views alone"
else
  echo "step 1b: rows in the flat table when it stopped: $(db --batch --skip-column-names -e 'select count(*) from etl.flat_obs' 2>&1); rows in its log: $(db --batch --skip-column-names -e 'select count(*) from etl.flat_log' 2>&1)"
  # 3. Second try: the same layer, the observations a copied table carrying the index the program names.
  echo "step 1b: SECOND TRY: the same layer, but amrs.obs a copy with the index named date_created"
  node $HERE/layer.mjs copy > $HERE/.layer-copy.sql && db < $HERE/.layer-copy.sql ||
    { echo "step 1b: STOPPED: the layer could not be made"; exit 1; }
  run_programs || { echo "step 1b: STOPPED: AMPATH's program does not run unchanged"; exit 1; }
fi

# 4. The table.
node $HERE/table.mjs
