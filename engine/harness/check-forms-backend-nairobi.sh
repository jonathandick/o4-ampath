#!/bin/bash
# The backend suite, unchanged, against the test backend with the application server and the
# database both on Africa/Nairobi (npm run check:forms-backend:nairobi). AMPATH's servers are on
# that zone; every other run is on UTC. What fails there is in
# docs/forms/backend-on-nairobi-time.md, at the top of the repository.
#
# IT RESETS THE BACKEND: what was saved there is thrown away. It leaves the backend on
# Africa/Nairobi; harness/reset.sh brings it back to UTC.
#
# The tests of e2e/forms/pending.json are left out, as in check:forms-backend, and so are those of
# e2e/forms-backend/known-on-nairobi.json, which only this command reads. While either list holds
# anything, a run never exits 0 (it exits 2 when everything it ran passed).
#
# Settings:
#   CHECK_FORMS_ONLY=pending   run exactly the tests known to fail on this zone (exit 1 while any
#                              is red)
set -uo pipefail
cd "$(dirname "$0")/.."

name=check:forms-backend:nairobi
known=e2e/forms-backend/known-on-nairobi.json
export OPENMRS_COMPOSE_FILE="$PWD/openmrs/docker-compose.nairobi.yml"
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

node harness/add-concepts.mjs | tail -1 || { echo "$name: the test concepts could not be loaded"; exit 1; }
node harness/forms-fixtures.mjs || { echo "$name: the fixtures could not be loaded"; exit 1; }

# Each test's name starts with its id and a colon.
ids=$(node -p 'JSON.parse(require("node:fs").readFileSync(process.argv[1], "utf8")).pending.map((e) => e.id).join("|")' "$known") ||
  { echo "$name: $known cannot be read"; exit 1; }
vitest=(npx vitest run --config e2e/forms-backend/vitest.config.ts)

if [ "${CHECK_FORMS_ONLY:-}" = pending ]; then
  [ -n "$ids" ] || { echo "$name: no test is known to fail on this zone."; exit 0; }
  "${vitest[@]}" --testNamePattern="(^| )($ids): "
  status=$?
  echo "$name: the tests known to fail on this zone only, $(($(date +%s) - started_at)) s."
  exit "$status"
fi

filter=(--tagsFilter='!forms-pending')
[ -n "$ids" ] && filter+=(--testNamePattern="^(?!(.* )?($ids): )")
"${vitest[@]}" "${filter[@]}" --reporter=default --reporter=json \
  --outputFile.json="$PWD/$results/backend-nairobi-last-run.json"
status=$?
echo "$name: took $(($(date +%s) - started_at)) s, the reset included. The backend is left on Africa/Nairobi (harness/reset.sh: back to UTC)."

# What was left out, and that each entry of the list names one test.
node - "$known" <<'JS' || status=1
const { readFileSync } = require('node:fs');
const read = (file) => JSON.parse(readFileSync(file, 'utf8'));
const name = 'check:forms-backend:nairobi';
const run = read('e2e/forms/.results/backend-nairobi-last-run.json');
const titles = run.testResults.flatMap((file) => file.assertionResults.map((a) => a.title));
const lists = [
  ['known on this zone', process.argv[2], read(process.argv[2]).pending],
  ['pending', 'e2e/forms/pending.json', read('e2e/forms/pending.json').pending.filter((e) => e.backend === true)], // prettier-ignore
];
let bad = false;
for (const [what, file, entries] of lists) {
  if (entries.length === 0) continue;
  console.log(`${name}: ${entries.length} test(s) ${what}, not run (${file}):`);
  for (const e of entries) {
    console.log(`  ${e.id}: ${e.needs}`);
    const named = titles.filter((t) => t.startsWith(`${e.id}: `)).length;
    if (named !== 1) {
      console.log(`${name}: ${e.id} names ${named} tests, not one.`);
      bad = true;
    }
  }
}
process.exit(bad ? 1 : 0);
JS
if [ "$status" -ne 0 ]; then
  echo "$name: FAILED"
  exit 1
fi
left=$(node -p '((r) => r.numTotalTests - r.numPassedTests)(require(process.argv[1]))' "$PWD/$results/backend-nairobi-last-run.json")
if [ "$left" != 0 ]; then
  echo "$name: everything that ran passed; not a full pass while $left test(s) are left out (exit 2)."
  exit 2
fi
echo "$name: passed"
