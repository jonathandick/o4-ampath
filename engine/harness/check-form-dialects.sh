#!/bin/bash
# The checks of the experiment "one engine, two dialects" (npm run check:form-dialects). The design:
# docs/design/one-engine-many-schemas.md, part 5, at the top of the repository; what each check holds:
# docs/one-engine/experiment-checks.md. No Docker, no browser, no network. Under half a minute.
#
# Tests of what is not built yet (e2e/form-dialects/pending.json) are left out and named at the end;
# while any is pending, a run never exits 0 (it exits 2 when everything it ran passed).
#
# Settings:
#   CHECK_FORM_DIALECTS_ONLY=pending   run exactly the pending tests (exit 1 while any is red)
set -uo pipefail
cd "$(dirname "$0")/.."

list=e2e/form-dialects/pending.json
vitest=(npx vitest run --config e2e/form-dialects/vitest.config.ts)
started_at=$(date +%s)
pending=$(node -e 'for (const e of JSON.parse(require("node:fs").readFileSync(process.argv[1], "utf8")).pending) console.log(`  ${e.id}: ${e.needs}`)' "$list") || exit 1

if [ "${CHECK_FORM_DIALECTS_ONLY:-}" = pending ]; then
  "${vitest[@]}" --tagsFilter='form-dialects-pending'
  status=$?
  echo "check:form-dialects: the pending tests only, $(( $(date +%s) - started_at )) s."
  exit "$status"
fi

"${vitest[@]}" --tagsFilter='!form-dialects-pending'
status=$?
echo "check:form-dialects: took $(( $(date +%s) - started_at )) s."

if [ -n "$pending" ]; then
  echo "check:form-dialects: $(printf '%s\n' "$pending" | wc -l) test(s) pending, not run ($list):"
  printf '%s\n' "$pending"
fi
if [ "$status" -ne 0 ]; then
  echo "check:form-dialects: FAILED"
  exit 1
fi
if [ -n "$pending" ]; then
  echo "check:form-dialects: everything that ran passed; not a full pass while tests are pending (exit 2)."
  exit 2
fi
echo "check:form-dialects: passed"
