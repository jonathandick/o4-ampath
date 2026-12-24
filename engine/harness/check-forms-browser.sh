#!/bin/bash
# The forms engine's browser scenarios on the Docker backend (npm run check:forms-browser). README:
# e2e/forms-browser/README.md. Amendment: specs/o4-forms-s4-amendment.md; interface:
# the design note, section 16. O4's form in O3's chart, in the checks' site
# (sites/forms-checks), driven by the pre-installed Chromium. Against the Docker backend in harness/
# (OPENMRS_URL, default http://localhost:8080/openmrs), never the public dev3 server. What is added
# is test data through the API (triage's concepts, fixtures, form records) and made-up patients,
# each removed by the check that made it.
#
# Tests of what is not built yet (e2e/forms-browser/pending.json) are left out and named at the end;
# while any is pending, a run never exits 0 (it exits 2 when everything it ran passed).
#
# Settings:
#   CHECK_FORMS_BROWSER_ONLY=pending   run exactly the pending tests (exit 1 while any is red)
#   CHECK_FORMS_BROWSER_NO_BUILD=1     use the site already built in sites/forms-checks/dist; the run
#                                      stops if it is older than the engine or the site's own files
#                                      (e2e/forms-browser/support/bundle-is-fresh.ts)
#   FORMS_BROWSER_PORT                 the site's port (default 4300)
set -uo pipefail
cd "$(dirname "$0")/.."

started_at=$(date +%s)
scripts/openmrs-wait.sh 900 || { echo "check:forms-browser: the Docker backend is not answering"; exit 1; }
node harness/add-concepts.mjs | tail -1 || { echo "check:forms-browser: the test concepts could not be loaded"; exit 1; }
node harness/forms-fixtures.mjs > /dev/null || { echo "check:forms-browser: the fixtures could not be loaded"; exit 1; }
if [ -z "${CHECK_FORMS_BROWSER_NO_BUILD:-}" ]; then
  [ -d sites/forms-checks/node_modules ] || npm run forms-checks:install || exit 1
  npm run --silent forms-checks:build > /dev/null || { echo "check:forms-browser: the checks' site did not build"; exit 1; }
fi

pw=(npx playwright test -c e2e/forms-browser/playwright.config.ts --trace off)

if [ "${CHECK_FORMS_BROWSER_ONLY:-}" = pending ]; then
  "${pw[@]}" --grep @forms-browser-pending
  status=$?
  echo "check:forms-browser: the pending tests only, $(( $(date +%s) - started_at )) s."
  exit "$status"
fi

# The run's results are written for `npm run forms:features` (e2e/forms/.results/, not committed),
# beside check:forms's; what is run and how it exits are not changed.
results="$PWD/e2e/forms/.results/browser-last-run.json"
rm -f "$results"
FORMS_RESULTS_FILE="$results" "${pw[@]}" --grep-invert @forms-browser-pending
status=$?
echo "check:forms-browser: took $(( $(date +%s) - started_at )) s. Pictures: test-results/forms-browser-pictures/."

pending=$(node -e 'for (const e of JSON.parse(require("node:fs").readFileSync("e2e/forms-browser/pending.json", "utf8")).pending) console.log(`  ${e.id}: ${e.needs}`)')
if [ -n "$pending" ]; then
  echo "check:forms-browser: $(printf '%s\n' "$pending" | wc -l) test(s) pending, not run (e2e/forms-browser/pending.json):"
  printf '%s\n' "$pending"
fi
if [ "$status" -ne 0 ]; then
  echo "check:forms-browser: FAILED"
  exit 1
fi
if [ -n "$pending" ]; then
  echo "check:forms-browser: everything that ran passed; not a full pass while tests are pending (exit 2)."
  exit 2
fi
echo "check:forms-browser: passed"
