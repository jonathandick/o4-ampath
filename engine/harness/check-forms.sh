#!/bin/bash
# The forms engine's checks for sprint 1 (npm run check:forms). README: e2e/forms/README.md.
# Amendment: specs/o4-forms-s1-amendment.md. No Docker, no network, no browser.
#
# Tests of what is not built yet (e2e/forms/pending.json) are left out and named at the end; while
# any is pending, a run never exits 0 (it exits 2 when everything it ran passed).
#
# Settings:
#   CHECK_FORMS_ONLY=pending   run exactly the pending tests (exit 1 while any is red)
set -uo pipefail
cd "$(dirname "$0")/.."

vitest=(npx vitest run --config e2e/forms/vitest.config.ts)
started_at=$(date +%s)

if [ "${CHECK_FORMS_ONLY:-}" = pending ]; then
  "${vitest[@]}" --tagsFilter='forms-pending'
  status=$?
  echo "check:forms: the pending tests only, $(( $(date +%s) - started_at )) s."
  exit "$status"
fi

# The run's results are written for `npm run forms:features` (e2e/forms/.results/, not committed).
mkdir -p e2e/forms/.results
"${vitest[@]}" --tagsFilter='!forms-pending' --reporter=default --reporter=json \
  --outputFile.json="$PWD/e2e/forms/.results/last-run.json"
status=$?
echo "check:forms: took $(( $(date +%s) - started_at )) s."

# Entries marked "backend": true are check:forms-backend's (harness/check-forms-backend.sh), not run here.
pending=$(node -e 'for (const e of JSON.parse(require("node:fs").readFileSync("e2e/forms/pending.json", "utf8")).pending) if (e.backend !== true) console.log(`  ${e.id}: ${e.needs}`)')
if [ -n "$pending" ]; then
  echo "check:forms: $(printf '%s\n' "$pending" | wc -l) test(s) pending, not run (e2e/forms/pending.json):"
  printf '%s\n' "$pending"
fi
if [ "$status" -ne 0 ]; then
  echo "check:forms: FAILED"
  exit 1
fi
if [ -n "$pending" ]; then
  echo "check:forms: everything that ran passed; not a full pass while tests are pending (exit 2)."
  exit 2
fi
echo "check:forms: passed"
