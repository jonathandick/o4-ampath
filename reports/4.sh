#!/bin/bash
# Step 4 of docs/design/reports-and-etl.md, in one command: MOH 731 line 3.1, "Starting ART",
# through both tracks: its ten made-up patients as records on the Docker test backend, AMPATH's
# programs unchanged over them (the replica), and the calculator written from the definition page.
# docs/reports/steps/4.md says what came of it.
#
#   reports/4.sh --records     after reports/1a.sh: makes the ten beside line 3.2's fourteen, which
#                              it does not touch, and reads them back. It resets nothing, and
#                              refuses if they are there already (reports/1a.sh resets).
#   reports/4.sh --read        reads them back and compares again; changes nothing.
#   reports/4.sh               prints, for March 2026, the patients who met the line and those who
#                              did not, each with the reason, the facts read and the chart's
#                              address; then the table: the page's answer, the calculator's, agree
#                              or differ. Reads; changes nothing.
#   reports/4.sh --replica     the same, after reports/2b.sh as well: what AMPATH's programs gave,
#                              under the newer summary and the older, is laid beside them. It reads
#                              what reports/2b.sh kept, which holds every patient's rows. As in
#                              reports/3.sh, --mysql80, --mysql56 or --mariadb after it (or
#                              after --months) reads that replica instead of the one on 5.7.44.
#   reports/4.sh --months      both lines' calculators beside the replica for all twenty-four patients in
#                              every month of 2026, which the pages say nothing of. Changes nothing.
#   reports/4.sh --check       no backend: the unit tests (the page's own patients, in the page's
#                              own March 2030), and the compiler in strict mode.
#   reports/4.sh --month 2026-04   another month.
#
# The whole, from nothing: reports/1a.sh && reports/4.sh --records && reports/2b.sh &&
# reports/4.sh --replica
#
# Needs Node 22.18 or later and the engine's packages (cd engine && npm ci --ignore-scripts);
# for all but --check, Docker and the test backend up with step 1a's records.
# MADE-UP PATIENTS ONLY.
# Exit: 0 the calculator agrees with the page on every patient (and, with --replica, the replica
# does too under both summaries, by the page's word for each); 1 otherwise.
set -uo pipefail
cd "$(dirname "$0")/.."

case "${1:-} ${2:-}" in
  "--replica --mariadb" | "--replica --mysql80" | "--replica --mysql56" | \
    "--months --mariadb" | "--months --mysql80" | "--months --mysql56")
    export O4_REPLICA=${2#--}
    set -- "$1" "${@:3}"
    ;;
esac
case "${1:-}" in
  --records)
    node reports/step-1a/make-records.mjs reports/step-4/patients.mjs &&
      node reports/step-4/read-back.mjs
    ;;
  --read) exec node reports/step-4/read-back.mjs ;;
  --months) exec node reports/step-4/months.ts ;;
  --check)
    engine/node_modules/.bin/tsc -p reports/step-4/tsconfig.json || exit 1
    exec node --test reports/step-4/*.test.ts
    ;;
  "" | --replica | --month | --json) exec node reports/step-4/run.ts "$@" ;;
  *) echo "Usage: reports/4.sh [--records | --read | --months [server] | --check | [--replica [server]] [--month YYYY-MM] [--json file]]; server is --mariadb, --mysql80 or --mysql56"; exit 64 ;;
esac
