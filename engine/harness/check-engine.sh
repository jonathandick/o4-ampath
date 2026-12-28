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
# today (each carries a pending list, and a suite with one exits 2). It exits 0 only when every
# suite exited 0, so today it exits 1: the line "as README.md says" is there to be read, and
# marks nothing as allowed to fail.
#
# HOW MANY FORMS OPEN, AND WHICH, IS JUDGED BY NOTHING HERE. The last lines tell what differs from
# the kept figures (npm run figures -- --diff); they do not touch the exit code. Explain each.
#
# NO CHECK IS EXPECTED RED, and one is green for the wrong reason: s5-4f-date-rules-of-open-forms
# looks only at forms that open, and ANC return v1.0 is shut (a group inside a group, H12). Its
# two date rules are NOT mended:
#   !isEmpty(medDate) && (new moment(myValue)).diff(new moment(medDate),'weeks') < 2
#   !isEmpty(medDate) && (new moment(myValue)).diff(new moment(medDate),'weeks') > 24
# When that form reopens the check is red again, this script and README.md go back to expecting
# it, and that is not a regression (docs/forms/nested-groups-finding.md, section 10).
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

run core 2 npm run check:forms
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
echo
echo "== The figures no check judges"
npm run --silent figures -- --diff || echo "  could not be taken"
exit "$red"
