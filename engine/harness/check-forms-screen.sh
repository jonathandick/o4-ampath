#!/bin/bash
# The screen's checks with no backend (npm run check:forms-screen). README: e2e/forms-screen/README.md.
# Amendment: specs/o4-forms-s4-amendment.md; interface: the design note,
# section 16. No Docker, no network: O4's form drawn in a page served by Vite, with made-up calls,
# in the pre-installed Chromium.
#
# Tests of what is not built yet (e2e/forms-screen/pending.json) are left out and named at the end;
# while any is pending, a run never exits 0 (it exits 2 when everything it ran passed).
#
# Settings:
#   CHECK_FORMS_SCREEN_ONLY=pending   run exactly the pending tests (exit 1 while any is red)
#   FORMS_SCREEN_PORT                 the page's port (default 4310)
set -uo pipefail
cd "$(dirname "$0")/.."
npx tsc -p e2e/forms-screen/page/tsconfig.json || { echo "check:forms-screen: the type check of the made-up page failed"; exit 1; }

pw=(npx playwright test -c e2e/forms-screen/playwright.config.ts --trace off)
started_at=$(date +%s)

if [ "${CHECK_FORMS_SCREEN_ONLY:-}" = pending ]; then
  "${pw[@]}" --grep @forms-screen-pending
  status=$?
  echo "check:forms-screen: the pending tests only, $(( $(date +%s) - started_at )) s."
  exit "$status"
fi

# The run's results are written for `npm run forms:features` (e2e/forms/.results/, not committed),
# beside check:forms's; what is run and how it exits are not changed.
results="$PWD/e2e/forms/.results/screen-last-run.json"
rm -f "$results"
FORMS_RESULTS_FILE="$results" "${pw[@]}" --grep-invert @forms-screen-pending
status=$?
echo "check:forms-screen: took $(( $(date +%s) - started_at )) s."

pending=$(node -e 'for (const e of JSON.parse(require("node:fs").readFileSync("e2e/forms-screen/pending.json", "utf8")).pending) console.log(`  ${e.id}: ${e.needs}`)')
if [ -n "$pending" ]; then
  echo "check:forms-screen: $(printf '%s\n' "$pending" | wc -l) test(s) pending, not run (e2e/forms-screen/pending.json):"
  printf '%s\n' "$pending"
fi
if [ "$status" -ne 0 ]; then
  echo "check:forms-screen: FAILED"
  exit 1
fi
if [ -n "$pending" ]; then
  echo "check:forms-screen: everything that ran passed; not a full pass while tests are pending (exit 2)."
  exit 2
fi
echo "check:forms-screen: passed"
