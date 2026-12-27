#!/bin/bash
# Step 1 of "Revision after the measurements" (docs/design/extraction.md): a working list with its
# evidence, both ways side by side. docs/reports/steps/extraction-step-1.md says what came of it.
# MADE-UP DATA ONLY. AMPATH's programs run at the fixed commit, not edited.
#
#   first, as in sitting E3: reports/1a.sh; reports/measure/e1.sh seed; e1.sh make 10000
#   reports/measure/step1.sh build   E1's load, then E3's narrow table, AMPATH's chain, the walk,
#                                    the twelve changes and AMPATH's next round (about 15 minutes)
#   reports/measure/step1.sh list    the two lists as of 31 March 2026; again as of the days of the
#                                    struck-out visits; the walk from the record; the HTML page
set -euo pipefail
cd "$(dirname "$0")/../.."
HERE=reports/measure
case "${1:-}" in
  build)
    $HERE/e1.sh load held
    for part in narrow ampath walk changes round; do $HERE/e3.sh $part; done
    ;;
  list)
    node $HERE/step1/list.mjs 2026-03-31
    node $HERE/step1/list.mjs --struck
    node $HERE/step1/list.mjs --record
    node $HERE/step1/list.mjs --page
    engine/node_modules/.bin/prettier --write docs/reports/steps/extraction-step-1/working-list.html
    ;;
  *) sed -n '2,12p' "$0"; exit 64 ;;
esac
