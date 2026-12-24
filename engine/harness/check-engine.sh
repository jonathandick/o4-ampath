#!/bin/bash
# Every suite of the forms engine, in the order that keeps them honest (./check engine).
# Run in a coding session with Docker, never on GitHub Actions. About half an hour.
#
#   core     no browser, no backend
#   backend  after a reset of the Docker backend (harness/reset.sh)
#   screen   a browser, no backend
#   browser  after a second reset; builds the checks' site first
#   count    last, because its loader leaves data on the backend
#
# THE RESETS THROW AWAY WHAT IS SAVED ON THE BACKEND OF openmrs/docker-compose.yml.
#
# This command changes nothing about what a suite runs or how it judges. It runs them, prints
# each one's last lines, then each one's exit code beside the code README.md says to expect
# today (one core check is red on purpose; the others carry pending lists). It exits 0 only
# when every suite exited 0, so today it exits 1: the line "as README.md says" is there to be
# read, and marks nothing as allowed to fail.
set -uo pipefail
cd "$(dirname "$0")/.."
out=test-results/engine-suites
mkdir -p "$out"
[ -d node_modules ] || npm ci --ignore-scripts --no-audit --no-fund || { echo "check engine: the packages could not be installed"; exit 1; }

names=(); codes=(); wanted=()
run() { # <name> <expected exit code> <command...>
  local name=$1 want=$2
  shift 2
  echo "== $name"
  "$@" > "$out/$name.log" 2>&1
  local code=$?
  tail -n 12 "$out/$name.log"
  names+=("$name"); codes+=("$code"); wanted+=("$want")
}
reset() { echo "== reset of the backend"; harness/reset.sh > "$out/reset.log" 2>&1 || { tail -n 20 "$out/reset.log"; echo "check engine: the backend could not be reset"; exit 1; }; }

run core 1 npm run check:forms
reset
run backend 2 npm run check:forms-backend
run screen 2 npm run check:forms-screen
reset
run browser 2 npm run check:forms-browser
run count 2 npm run check:forms-count

echo
echo "== The engine's suites (logs in engine/$out/)"
red=0
for i in "${!names[@]}"; do
  note="as README.md says"
  [ "${codes[$i]}" = "${wanted[$i]}" ] || note="NOT what README.md says (${wanted[$i]})"
  [ "${codes[$i]}" = 0 ] || red=1
  echo "  ${names[$i]}: exit ${codes[$i]}: $note"
done
if ! grep -q 'Tests  1 failed' "$out/core.log" || ! grep -q 'FAIL .*s5-4f-date-rules-of-open-forms' "$out/core.log"; then
  echo "  core: its red is not only the one check README.md names (s5-4f-date-rules-of-open-forms)"
fi
exit "$red"
