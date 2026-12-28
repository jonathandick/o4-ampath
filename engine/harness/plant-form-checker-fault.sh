#!/bin/bash
# Plants one of the form checker's planted faults (docs/form-checker/planted-faults-batch-2.md and,
# for E3a to E5c, docs/forms/form-checker-planted-faults.md, at the top of the repository), runs
# `npm run check:form-checker` as it is, takes the plant out again, and says whether it was caught
# and by which checks.
#
#   harness/plant-form-checker-fault.sh 1..37|<n><letter>|E3a..E5c   one fault (about 75 seconds)
#   harness/plant-form-checker-fault.sh all                 every fault, one after another
#   PLANT_FILES=batch-2 harness/plant-form-checker-fault.sh 8
#                                    only the files of checks whose name holds these words (seconds)
#
# The plants are the patches in harness/fixtures/form-checker-batch-2-faults/, each a thin change to
# the checker's own code (packages/forms/src/check or packages/forms/bin); they are
# never merged. This script writes no check and changes none. The patch is applied to this checkout
# for the run and reversed on exit, whatever happens. It refuses to start where packages/forms has
# changes of its own. Made in the manner of harness/plant-o4-forms-fault.sh, which is the entry
# engine's. Needs: npm ci. No Docker, no network.
#
# Exit 0: caught (a check named went red); 1: slipped (every check that ran is green); 2: could not run.
set -uo pipefail
cd "$(dirname "$0")/.."
dir=harness/fixtures/form-checker-batch-2-faults
watched=packages/forms

if [ "${1:-}" = all ]; then
  worst=0
  for patch in $(ls "$dir"/*.patch | sort -t/ -k4 -V); do
    "$0" "$(basename "$patch" | cut -d- -f1)"
    status=$?
    [ "$status" -gt "$worst" ] && worst=$status
  done
  exit "$worst"
fi

fault="${1:-}"
patch=$(ls "$dir"/"$fault"-*.patch 2>/dev/null | head -1)
if [ -z "$fault" ] || [ -z "$patch" ]; then
  echo "usage: $0 1..37|<n><letter>|E3a..E5c|all" >&2
  exit 2
fi
if [ -n "$(git status --porcelain -- "$watched")" ]; then
  echo "plant: $watched has changes of its own; not planting." >&2
  exit 2
fi
here=()
[ -z "$(git rev-parse --show-prefix)" ] || here=(--directory="$(git rev-parse --show-prefix)")
if ! git apply "${here[@]}" --check "$patch"; then
  echo "plant: $patch no longer applies; not run." >&2
  exit 2
fi
git apply "${here[@]}" "$patch"
log=$(mktemp)
trap 'git apply "${here[@]}" -R "$patch"; rm -f "$log"' EXIT
if [ -z "$(git status --porcelain -- "$watched")" ]; then
  echo "plant: $patch changed no file; nothing was planted." >&2
  trap 'rm -f "$log"' EXIT
  exit 2
fi

if [ -n "${PLANT_FILES:-}" ]; then
  npx vitest run --config e2e/form-checker/vitest.config.ts --tagsFilter='!form-checker-pending' \
    "$PLANT_FILES" >"$log" 2>&1
else
  npm run --silent check:form-checker >"$log" 2>&1
fi
status=$?
red=$(grep -E '^ +(×|FAIL)' "$log" | grep -oE '\bfc[0-9]*-[A-Za-z0-9-]*[A-Za-z0-9]' | sort -u | tr '\n' ' ')
ran=$(sed 's/\x1b\[[0-9;]*m//g' "$log" | grep -E '^ +Tests ' | tr -s ' ')
name=$(basename "$patch" .patch)
if [ -n "$red" ]; then
  echo "fault $name: CAUGHT by $red($ran)"
  exit 0
fi
# Exit 2 of the whole run is "everything that ran passed", with some pending.
if [ "$status" -eq 0 ] || { [ "$status" -eq 2 ] && [ -z "${PLANT_FILES:-}" ]; }; then
  echo "fault $name: SLIPPED ($ran)"
  exit 1
fi
echo "fault $name: NOT READ, the run failed and named no red check" >&2
tail -15 "$log" >&2
exit 2
