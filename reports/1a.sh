#!/bin/bash
# Step 1a of docs/design/reports-and-etl.md, in one command: the fourteen invented patients of MOH 731
# line 3.2, "Currently on ART", become records on the Docker test backend, are read back from it,
# and are compared with what the patients file says. docs/reports/steps/1a.md says what came of it.
#
#   reports/1a.sh            RESETS THE TEST BACKEND (what was saved there is thrown away), makes
#                            the records, reads them back, prints the table. About two minutes.
#   reports/1a.sh --read     reads back and compares again; changes nothing
#   reports/1a.sh --future   first asks the backend whether it refuses a date in the future, then
#                            does the whole as above
#
# Needs Docker, Node 22 or later, and the engine's packages (cd engine && npm ci --ignore-scripts).
# The records stay on the backend for the next steps. Before the engine's checks are run, put the
# backend back with engine/harness/reset.sh.
#
# Exit: 0 every patient's records are as the patients file says; 1 otherwise.
set -uo pipefail
cd "$(dirname "$0")/.."

languages_whole() {
  local held
  held=$(curl -s -u admin:Admin123 "${OPENMRS_URL:-http://localhost:8080/openmrs}/ws/rest/v1/session")
  printf '%s' "$held" | node -e '
    const s = JSON.parse(require("node:fs").readFileSync(0, "utf8"));
    process.exit(Array.isArray(s.allowedLocales) && s.allowedLocales.length > 0 && !s.allowedLocales.includes(null) ? 0 : 1);'
}

case "${1:-}" in
  --read) exec node reports/step-1a/read-back.mjs ;;
  --future) node reports/step-1a/future-trial.mjs || exit 1 ;;
  "") ;;
  *) echo "Usage: reports/1a.sh [--read | --future]"; exit 64 ;;
esac

# About one reset in seven comes up with a broken list of languages (engine/README.md).
for try in 1 2 3; do
  echo "step 1a: resetting the test backend ($try)..."
  engine/harness/reset.sh > reports/step-1a/.reset.log 2>&1
  status=$?
  if languages_whole; then
    [ "$status" -eq 0 ] && break
    echo "step 1a: the reset failed; its last lines:"; tail -5 reports/step-1a/.reset.log; exit 1
  fi
  echo "step 1a: the backend came up with a broken list of languages (reset $try): once more"
  [ "$try" -eq 3 ] && { echo "step 1a: STOPPED: three resets, each broken"; exit 1; }
done
tail -1 reports/step-1a/.reset.log
node reports/step-1a/make-records.mjs && node reports/step-1a/read-back.mjs
