#!/bin/bash
# The browser suite, unchanged, against the test backend with the application server and the
# database both on Africa/Nairobi, and the browser's own zone on Africa/Nairobi too
# (npm run check:forms-browser:nairobi). What fails there is in
# docs/forms/backend-on-nairobi-time.md, at the top of the repository.
#
# IT RESETS THE BACKEND: what was saved there is thrown away. It leaves the backend on
# Africa/Nairobi; harness/reset.sh brings it back to UTC.
#
# The tests of e2e/forms-browser/pending.json are left out, as in check:forms-browser, and so are
# those of e2e/forms-browser/known-on-nairobi.json for the browser's zone, which only this command
# reads. While either holds anything for the run, it never exits 0 (it exits 2 when everything it
# ran passed).
#
# Settings:
#   FORMS_BROWSER_TIMEZONE             the browser's zone (default Africa/Nairobi); the server
#                                      stays on Africa/Nairobi
#   CHECK_FORMS_BROWSER_ONLY=pending   run exactly the tests known to fail with that browser (exit 1
#                                      while any is red)
#   CHECK_FORMS_BROWSER_NO_BUILD=1, FORMS_BROWSER_PORT    as in check:forms-browser
set -uo pipefail
cd "$(dirname "$0")/.."

name=check:forms-browser:nairobi
known=e2e/forms-browser/known-on-nairobi.json
export OPENMRS_COMPOSE_FILE="$PWD/openmrs/docker-compose.nairobi.yml"
export FORMS_BROWSER_TIMEZONE="${FORMS_BROWSER_TIMEZONE:-Africa/Nairobi}"
url="${OPENMRS_URL:-http://localhost:8080/openmrs}"
results=e2e/forms/.results
mkdir -p "$results"
started_at=$(date +%s)

# The reset's own lines go to a file, so that the first line said here is the server's zone.
harness/reset.sh >"$results/nairobi-reset.log" 2>&1 ||
  { tail -20 "$results/nairobi-reset.log"; echo "$name: the backend could not be reset and started (engine/$results/nairobi-reset.log)"; exit 1; }

# Asked of the servers themselves, not taken from the compose file.
app=$(curl -s -m 60 -u admin:Admin123 "$url/ws/rest/v1/systeminformation" |
  grep -o '"SystemInfo.JavaRuntimeEnv.systemTimezone":"[^"]*"' | cut -d'"' -f4)
db=$(docker compose -f "$OPENMRS_COMPOSE_FILE" exec -T db mysql -uopenmrs -popenmrs -N \
  -e "select concat(@@system_time_zone, ' ', timediff(now(), utc_timestamp()))" 2>/dev/null)
echo "$name: the application server reports the zone ${app:-unknown}; the database reports ${db:-unknown} (name, hours from UTC)."
if [ "$app" != Africa/Nairobi ] || [ "$db" != "EAT 03:00:00" ]; then
  echo "$name: the backend is not on Africa/Nairobi: nothing was run. FAILED"
  exit 1
fi
npx playwright test -c e2e/forms-browser/playwright.zone.config.ts --trace off ||
  { echo "$name: the browser is not on $FORMS_BROWSER_TIMEZONE: nothing was run. FAILED"; exit 1; }
echo "$name: run at $(date -u +'%Y-%m-%d %H:%M') UTC. What fails can depend on the hour (two zones, two days)."

node harness/add-concepts.mjs | tail -1 || { echo "$name: the test concepts could not be loaded"; exit 1; }
node harness/forms-fixtures.mjs >/dev/null || { echo "$name: the fixtures could not be loaded"; exit 1; }
if [ -z "${CHECK_FORMS_BROWSER_NO_BUILD:-}" ]; then
  [ -d sites/forms-checks/node_modules ] || npm run forms-checks:install || exit 1
  npm run --silent forms-checks:build >/dev/null || { echo "$name: the checks' site did not build"; exit 1; }
fi

# The entries of the list for this browser's zone. Each test's name starts with its id and a colon.
ids=$(node -p 'JSON.parse(require("node:fs").readFileSync(process.argv[1], "utf8")).pending.filter((e) => e.in.includes(process.env.FORMS_BROWSER_TIMEZONE)).map((e) => e.id).join("|")' "$known") ||
  { echo "$name: $known cannot be read"; exit 1; }
pw=(npx playwright test -c e2e/forms-browser/playwright.nairobi.config.ts --trace off)

if [ "${CHECK_FORMS_BROWSER_ONLY:-}" = pending ]; then
  [ -n "$ids" ] || { echo "$name: no test is known to fail with a browser on $FORMS_BROWSER_TIMEZONE."; exit 0; }
  "${pw[@]}" --grep "(^| )($ids): "
  status=$?
  echo "$name: the tests known to fail only, $(($(date +%s) - started_at)) s."
  exit "$status"
fi

out='@forms-browser-pending'
[ -n "$ids" ] && out="$out|(^| )($ids): "
last="$PWD/$results/browser-nairobi-last-run.json"
rm -f "$last"
FORMS_RESULTS_FILE="$last" "${pw[@]}" --grep-invert "$out"
status=$?
echo "$name: took $(($(date +%s) - started_at)) s, the reset included. The backend is left on Africa/Nairobi (harness/reset.sh: back to UTC)."

# What was left out, and that each entry of the list names one test.
listed=$("${pw[@]}" --list) || status=1
left=0
report() { # what, file, the zone filter
  local lines
  lines=$(node -e 'const [file, zone] = process.argv.slice(1); for (const e of JSON.parse(require("node:fs").readFileSync(file, "utf8")).pending) if (!zone || e.in.includes(zone)) console.log(`${e.id}: ${e.needs}`)' "$2" "$3") || { status=1; return; }
  [ -n "$lines" ] || return 0
  echo "$name: $(printf '%s\n' "$lines" | wc -l) test(s) $1, not run ($2):"
  while IFS= read -r line; do
    echo "  $line"
    left=$((left + 1))
    [ "$(printf '%s\n' "$listed" | grep -c " ${line%%:*}: ")" = 1 ] ||
      { echo "$name: ${line%%:*} does not name exactly one test."; status=1; }
  done <<<"$lines"
}
report "known with a browser on $FORMS_BROWSER_TIMEZONE" "$known" "$FORMS_BROWSER_TIMEZONE"
report pending e2e/forms-browser/pending.json ''
if [ "$status" -ne 0 ]; then
  echo "$name: FAILED"
  exit 1
fi
if [ "$left" != 0 ]; then
  echo "$name: everything that ran passed; not a full pass while $left test(s) are left out (exit 2)."
  exit 2
fi
echo "$name: passed"
