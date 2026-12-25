#!/bin/bash
# The form checker's checks (npm run check:form-checker). The spec: specs/form-checker.md, part 5,
# at the top of the repository; the interface: specs/form-checker-how.md, parts 2 and 3. No Docker,
# no browser, no network but a stand-in server on this computer. About half a minute.
#
# Tests of what is not built yet (e2e/form-checker/pending.json) are left out and named at the end;
# while any is pending, a run never exits 0 (it exits 2 when everything it ran passed).
#
# Settings:
#   CHECK_FORM_CHECKER_ONLY=pending   run exactly the pending tests (exit 1 while any is red)
set -uo pipefail
cd "$(dirname "$0")/.."

list=e2e/form-checker/pending.json
vitest=(npx vitest run --config e2e/form-checker/vitest.config.ts)
# The one check that reads the distribution's own build, so it is not kept in engine/.
builds_line=(node --test ../checks/form-checker/the-builds-line.test.ts)
started_at=$(date +%s)
pending=$(node -e 'for (const e of JSON.parse(require("node:fs").readFileSync(process.argv[1], "utf8")).pending) console.log(`  ${e.id}: ${e.needs}`)' "$list") || exit 1
line_pending=false
case "$pending" in *"  fc-builds-line: "*) line_pending=true ;; esac

if [ "${CHECK_FORM_CHECKER_ONLY:-}" = pending ]; then
  status=0
  "${vitest[@]}" --tagsFilter='form-checker-pending' || status=1
  if $line_pending; then "${builds_line[@]}" || status=1; fi
  echo "check:form-checker: the pending tests only, $(( $(date +%s) - started_at )) s."
  exit "$status"
fi

status=0
"${vitest[@]}" --tagsFilter='!form-checker-pending' || status=1
if ! $line_pending; then "${builds_line[@]}" || status=1; fi
echo "check:form-checker: took $(( $(date +%s) - started_at )) s."

if [ -n "$pending" ]; then
  echo "check:form-checker: $(printf '%s\n' "$pending" | wc -l) test(s) pending, not run ($list):"
  printf '%s\n' "$pending"
fi
if [ "$status" -ne 0 ]; then
  echo "check:form-checker: FAILED"
  exit 1
fi
if [ -n "$pending" ]; then
  echo "check:form-checker: everything that ran passed; not a full pass while tests are pending (exit 2)."
  exit 2
fi
echo "check:form-checker: passed"
