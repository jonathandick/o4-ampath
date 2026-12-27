#!/bin/bash
# Step 3 of the plan in docs/design/extraction.md ("Revision after the measurements"): made-up
# patients for the branches of the walk and of the summary that the 10,000 never met, and what the
# definition pages say must be true of each. docs/reports/steps/extraction-step-3.md says what came
# of it. MADE-UP DATA ONLY.
#
#   reports/measure/branches.sh          the checks: the calculators and the walk, unchanged, beside
#                                        the pages; the compiler in strict mode. No backend, no
#                                        database. A red check is marked `todo` with its reason.
#   reports/measure/branches.sh ampath   the same patients through AMPATH's own programs, UNCHANGED:
#                                        flat tables, newer summary, monthly dataset, on a throwaway
#                                        MySQL 5.7.44 of this command's own (no network, its data in
#                                        memory); then the late visits, and AMPATH's next round
#   reports/measure/branches.sh remove   that server, with all it holds
#
# Needs Node 22.18 or later and the engine's packages (cd engine && npm ci --ignore-scripts); for
# `ampath`, Docker, and git to fetch AMPATH's public ETL repository at the fixed commit.
# Exit: 0 no check is red but those marked, and each of those is red still; 1 otherwise. `ampath`
# exits 0 when every program ran to its end: a difference it prints is a finding, not a failure.
set -uo pipefail
WHAT=${1:-check}
set --
. "$(dirname "${BASH_SOURCE[0]}")/e1.sh" # its functions: programs, flats, full, round
SERVER=branches
MINE=$HERE/branches
COMPOSE="docker compose -p o4-branches -f reports/replica/docker-compose.yml"
say() { echo "branches: $*"; }
db() { $COMPOSE exec -T -e MYSQL_PWD=openmrs db mysql -uroot --default-character-set=utf8 "$@"; }

case "$WHAT" in
  check)
    engine/node_modules/.bin/tsc -p $MINE/tsconfig.json || exit 1
    exec node --test $MINE/*.test.ts
    ;;
  ampath)
    $COMPOSE up -d > $OUT/up-$SERVER.log 2>&1 || stopped "the server did not start"
    for _ in $(seq 60); do
      # The image starts a first server to set its password; the real one is process 1.
      $COMPOSE exec -T db sh -c '[ "$(cat /proc/1/comm)" = mysqld ]' 2> /dev/null && db -e 'select 1' > /dev/null 2>&1 && break
      sleep 1
    done
    db -e "set global sql_mode=''" || stopped "the server does not answer" # as the timing servers have it
    programs
    node $MINE/ampath.ts tables | db || stopped "the made-up record"
    full first
    node $MINE/ampath.ts read before || stopped "reading"
    sleep 2 # so that the late visits are later than all before them
    node $MINE/ampath.ts late | db || stopped "the late visits"
    round late
    node $MINE/ampath.ts read
    ;;
  remove) $COMPOSE down --volumes ;;
  *) echo "Usage: reports/measure/branches.sh [check | ampath | remove]"; exit 64 ;;
esac
