#!/bin/bash
# Step 3 of docs/design/reports-and-etl.md, in one command: the calculator for MOH 731 line 3.2,
# "Currently on ART", written from its definition page alone, asked about the fourteen made-up
# patients on the Docker test backend. docs/reports/steps/3.md says what came of it.
#
#   reports/3.sh               after reports/1a.sh. Prints, for March 2026, the patients who met
#                              the line and those who did not, each with the reason, the facts
#                              read and the chart's address; then the table of patients: the page's
#                              answer, the calculator's, agree or differ. Reads; changes nothing.
#   reports/3.sh --replica     the same, after reports/2b.sh as well: the replica's answers under
#                              both readings of the antenatal number are laid beside them. It
#                              runs `reports/2b.sh --table` as it stands and reads its printout.
#                              The replica is the one on MySQL; `--replica --mariadb` reads the
#                              one kept for comparison instead, --mysql80 the one on 8.0.46.
#   reports/3.sh --check       no backend: the rule's unit tests (the page's own patients, in
#                              the page's own March 2030), and the compiler in strict mode.
#   reports/3.sh --month 2026-04   another month.
#
# Needs Node 22.18 or later and the engine's packages (cd engine && npm ci --ignore-scripts);
# for all but --check, Docker and the records of reports/1a.sh.
# Exit: 0 the calculator agrees with the page on every patient; 1 otherwise.
set -uo pipefail
cd "$(dirname "$0")/.."

case "${1:-}" in
  --check)
    engine/node_modules/.bin/tsc -p reports/step-3/tsconfig.json || exit 1
    exec node --test reports/step-3/*.test.ts
    ;;
  --replica)
    shift
    case "${1:-}" in --mariadb | --mysql80 | --mysql56) export O4_REPLICA=${1#--}; shift ;; esac
    mkdir -p reports/step-3/.out
    reports/2b.sh --table > reports/step-3/.out/replica.txt 2>&1 ||
      { echo "step 3: reports/2b.sh --table failed; its last lines:"; tail -5 reports/step-3/.out/replica.txt; exit 1; }
    exec node reports/step-3/run.ts --replica reports/step-3/.out/replica.txt "$@"
    ;;
  "" | --month | --json) exec node reports/step-3/run.ts "$@" ;;
  *) echo "Usage: reports/3.sh [--check | --replica [--mariadb | --mysql80 | --mysql56]] [--month YYYY-MM] [--json file]"; exit 64 ;;
esac
