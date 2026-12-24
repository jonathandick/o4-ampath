#!/bin/bash
# The forms engine's checks that use the Docker backend (npm run check:forms-backend). README:
# e2e/forms/README.md. Amendment: specs/o4-forms-s3-amendment.md. Kept apart from check:forms,
# which still runs with no network. Against the Docker backend in harness/ (OPENMRS_URL, default
# http://localhost:8080/openmrs), never the public dev3 server. The backend is not changed: what is
# added is test data through its API (triage's concepts, encounter type, form record, the test
# range on pulse) and made-up patients, each removed by the check that made it.
#
# Tests of what is not built yet (e2e/forms/pending.json) are left out and named at the end; while
# any is pending, a run never exits 0 (it exits 2 when everything it ran passed).
#
# Settings:
#   CHECK_FORMS_ONLY=pending   run exactly the pending tests (exit 1 while any is red)
set -uo pipefail
cd "$(dirname "$0")/.."

started_at=$(date +%s)
scripts/openmrs-wait.sh 900 || { echo "check:forms-backend: the Docker backend is not answering"; exit 1; }
node harness/add-concepts.mjs | tail -1 || { echo "check:forms-backend: the test concepts could not be loaded"; exit 1; }
node harness/forms-fixtures.mjs || { echo "check:forms-backend: the fixtures could not be loaded"; exit 1; }

vitest=(npx vitest run --config e2e/forms-backend/vitest.config.ts)

if [ "${CHECK_FORMS_ONLY:-}" = pending ]; then
  "${vitest[@]}" --tagsFilter='forms-pending'
  status=$?
  echo "check:forms-backend: the pending tests only, $(( $(date +%s) - started_at )) s."
  exit "$status"
fi

# The run's results are written for `npm run forms:features` (e2e/forms/.results/, not committed),
# beside check:forms's; what is run and how it exits are not changed.
mkdir -p e2e/forms/.results
"${vitest[@]}" --tagsFilter='!forms-pending' --reporter=default --reporter=json \
  --outputFile.json="$PWD/e2e/forms/.results/backend-last-run.json"
status=$?
echo "check:forms-backend: took $(( $(date +%s) - started_at )) s."

# The pending entries marked "backend": true are this command's (e2e/forms/pending.json).
pending=$(node -e 'for (const e of JSON.parse(require("node:fs").readFileSync("e2e/forms/pending.json", "utf8")).pending) if (e.backend === true) console.log(`  ${e.id}: ${e.needs}`)')
if [ -n "$pending" ]; then
  echo "check:forms-backend: $(printf '%s\n' "$pending" | wc -l) test(s) pending, not run (e2e/forms/pending.json):"
  printf '%s\n' "$pending"
fi
if [ "$status" -ne 0 ]; then
  echo "check:forms-backend: FAILED"
  exit 1
fi
if [ -n "$pending" ]; then
  echo "check:forms-backend: everything that ran passed; not a full pass while tests are pending (exit 2)."
  exit 2
fi
echo "check:forms-backend: passed"
