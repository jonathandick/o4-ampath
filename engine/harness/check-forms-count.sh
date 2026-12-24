#!/bin/bash
# The new count, "filled, saved and read back" (npm run check:forms-count). README:
# e2e/forms-count/README.md. Interface: the design note, section 22i, item 3.
# Every form in use that opens is filled by a machine, by one fixed rule, saved on the Docker backend
# in harness/ (OPENMRS_URL, default http://localhost:8080/openmrs; never the public dev3 server),
# read back and opened to edit. Not part of check:quick, check:forms-backend or harness/reset.sh.
#
# It loads what the forms name and the backend lacks (harness/forms-count-concepts.mjs) and leaves it
# there. The page is printed and written to e2e/forms-count/.results/count.md.
#
# Exit: 0 when every form passes and the list of failing forms (e2e/forms-count/failing.json) is
# empty; 2 when everything is as the list says and the list is not empty, or only some forms were
# asked for; 1 otherwise, and when the whole takes over fifteen minutes.
#
# Settings:
#   FORMS_COUNT_ONLY=<file names, with commas between>   run those forms alone: no figure is printed
set -uo pipefail
cd "$(dirname "$0")/.."

started_at=$(date +%s)
limit=900
# The clock is Nairobi's, and stands for the browser's.
export TZ=Africa/Nairobi
page=e2e/forms-count/.results/count.md
scripts/openmrs-wait.sh 900 || { echo "check:forms-count: the Docker backend is not answering"; exit 1; }
node harness/forms-count-concepts.mjs || { echo "check:forms-count: what the forms need could not be loaded"; exit 1; }

rm -f "$page"
npx vitest run --config e2e/forms-count/vitest.config.ts
status=$?
took=$(( $(date +%s) - started_at ))
echo
if [ -f "$page" ]; then cat "$page"; else echo "check:forms-count: no page was written"; status=1; fi
echo "check:forms-count: took $took s, the loading included."
if [ "$took" -gt "$limit" ]; then
  echo "check:forms-count: FAILED: over fifteen minutes"
  exit 1
fi
if [ "$status" -ne 0 ]; then
  echo "check:forms-count: FAILED"
  exit 1
fi
if [ -n "${FORMS_COUNT_ONLY:-}" ]; then
  echo "check:forms-count: the forms asked for are as the list says; not the whole count (exit 2)."
  exit 2
fi
failing=$(node -e 'console.log(JSON.parse(require("node:fs").readFileSync("e2e/forms-count/failing.json", "utf8")).failing.length)')
if [ "$failing" -gt 0 ]; then
  echo "check:forms-count: everything is as the list says; $failing form(s) on it fail (exit 2)."
  exit 2
fi
echo "check:forms-count: passed"
