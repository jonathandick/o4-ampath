#!/bin/bash
# Plants one of the forms engine's planted faults (the lists are in harness/planted-bugs.md:
# "Forms sprint 1", session 1F; "Forms sprint 2", session 2F), runs `npm run check:forms` as it is,
# takes the plant out again, and says whether it was caught.
#
#   harness/plant-o4-forms-fault.sh 1..27          sprint 1's faults
#   harness/plant-o4-forms-fault.sh all            every sprint 1 fault, one after another
#   harness/plant-o4-forms-fault.sh s2 1..23|19a   sprint 2's faults (19a, 19b, 19c: sprint 1's 5, 9, 11 again;
#                                                  23: session 3C's, weight-for-length under 24 months)
#   harness/plant-o4-forms-fault.sh s2 all         every sprint 2 fault
#   harness/plant-o4-forms-fault.sh s3 1..27|25a|25b   sprint 3's faults (session 3G; the amendment for
#                                                  sprint 3, part 6); run against check:forms and then
#                                                  check:forms-backend (the Docker backend)
#   harness/plant-o4-forms-fault.sh s3 all         every sprint 3 fault
#   harness/plant-o4-forms-fault.sh s4 1..24|all   sprint 4's faults (session 4H; the amendment for
#                                                  sprint 4, part 5). Each patch names, in a line
#                                                  "# suites: forms screen backend browser" before its
#                                                  diff, the suites it needs, run in that order, and
#                                                  may name "# browser-grep: <regex>" to run only the
#                                                  browser scenarios it is aimed at (3 minutes a run
#                                                  for the whole browser suite). The site is built
#                                                  again with the plant in it when browser is named.
#   harness/plant-o4-forms-fault.sh s5 1..37|F<nnn>|all   sprint 5's faults (session 5H; the amendment
#                                                  for sprint 5, part 7; 33 is S5-4d's words; 34 to
#                                                  37 are session 6A's, design note, section 19). The
#                                                  F<nnn> are the naming pass's own, one for a feature
#                                                  of e2e/forms/features.json. Suites named as sprint 4's.
#                                                  FORMS_SCREEN_PORT and FORMS_BROWSER_PORT let two
#                                                  working copies plant side by side.
#   harness/plant-o4-forms-fault.sh s6 1..37|R<n>|F<nnn>|all   sprint 6's faults (session 6H; the
#                                                  amendment for sprint 6, part 7; 3, 24, 25 and 26
#                                                  went with the file question). R1 to R29 are sprint
#                                                  3's saving faults, written afresh from the table's
#                                                  words against the code as sprint 6 left it; the
#                                                  F<nnn> are the naming pass's; J1 to J3
#                                                  things of section 20b (items J and F). Suites as sprint 4's; a
#                                                  patch may also name "# screen-grep: <regex>", the
#                                                  same for the screen's scenarios.
#   harness/plant-o4-forms-fault.sh s7 1..35|<n><letter>|F<nnn>|all   sprint 7's faults (session 7H; the
#                                                  amendment for sprint 7, part 7). A number with a
#                                                  letter is another half, or another way in, of the
#                                                  same line of the list. Suites as sprint 4's, each
#                                                  run whole: none of these patches has a grep line.
#   harness/plant-o4-forms-fault.sh s8 1..47|<n><letter>|all   sprint 8's faults (session 8H; the
#                                                  amendment for sprint 8, part 7; the numbers not there
#                                                  are listed in harness/planted-bugs.md with the reason).
#                                                  Suites as sprint 7's, each run whole. s7 30b and 31b
#                                                  are the two halves sprint 7 left, planted here.
#   harness/plant-o4-forms-fault.sh s9 1..45|<n><letter>|O<n>|O<n><letter>|all   sprint 9's faults (the
#                                                  amendment for sprint 9, part 7; an O is one that sprint
#                                                  8 owed, by its number there; the numbers not there are
#                                                  listed in harness/planted-bugs.md with the reason).
#                                                  Suites, "# screen-grep:" and "# browser-grep:" as sprint
#                                                  6's: most of these patches name the checks aimed at them.
#   harness/plant-o4-forms-fault.sh s10 1..21|<n><letter>|R<n>|L<n>|all   sprint 10's faults (session 10H; the
#                                                  amendment for sprint 10, part 7, the rows built; an R is one
#                                                  for row S10-Ra, an L one of that part's second list; the numbers not there are listed in
#                                                  docs/proposals/forms-sprint-10-faults.md with the reason).
#                                                  Suites as sprint 9's, and "count": the count, over the
#                                                  forms a line "# count-only: <file names>" names, or whole
#                                                  where there is none (about eight minutes).
#   PLANT_SUITES="forms screen backend browser" harness/plant-o4-forms-fault.sh s3 13
#                                                  any set's fault, run against the suites named
#                                                  (the naming pass over every suite, session 4H)
#
# The plants are the patches in harness/fixtures/o4-forms-s1-faults/ and o4-forms-s2-faults/, each a
# thin change to one file of packages/forms (src or bin) or packages/clinical/src (sprint 3's also
# packages/core/src/data/encounters.ts, the data layer); they are never merged. This script writes no check and changes none.
# The patch is applied to this checkout for the run and reversed on exit, whatever happens. The
# script refuses to start if packages/forms or packages/clinical/src has changes of its own, so that reversing the patch
# cannot touch anyone's work.
#
# Needs: npm ci. Sprints 1 and 2: no Docker, no network; about 15 seconds a fault. Sprint 3: the Docker
# backend in harness/ as well (never dev3), about a minute a fault; each check removes the made-up
# patients it makes.
# A check that is red on main with no fault planted (KNOWN_RED, below) never counts as a catch: it is
# left out of the red checks named, and a suite in which only such checks are red has caught nothing.
#
# Exit 0: caught (check:forms failed, exit 1); 1: slipped (check:forms did not fail); 2: could not run
# (for faults with a "# suites:" line, also when a suite failed and named no red check).
set -uo pipefail
cd "$(dirname "$0")/.."

# One: red on main with the owner's yes while it waits (design note, section 21a, item C). Three more
# were here during sprint 8 (s3-H8, s6-Ra-both, s6-Rb-doubled-id); they are green on main since, so a
# fault that turns one red is caught again. A name goes here only while a check is red on main by a
# ruling.
KNOWN_RED="s5-4f-date-rules-of-open-forms"
# Reads check names, one to a line; gives those that are not known red, on one line.
not_known_red() {
  grep . | grep -vxF -e "${KNOWN_RED// /$'\n'}" | sort -u | tr '\n' ' '
}

dir=harness/fixtures/o4-forms-s1-faults
sprint=()
if [ "${1:-}" = s2 ]; then
  dir=harness/fixtures/o4-forms-s2-faults
  sprint=(s2)
  shift
fi
backend=no
if [ "${1:-}" = s3 ]; then
  dir=harness/fixtures/o4-forms-s3-faults
  sprint=(s3)
  backend=yes
  shift
fi
if [ "${1:-}" = s4 ]; then
  dir=harness/fixtures/o4-forms-s4-faults
  sprint=(s4)
  backend=suites
  shift
fi
if [ "${1:-}" = s5 ]; then
  dir=harness/fixtures/o4-forms-s5-faults
  sprint=(s5)
  backend=suites
  shift
fi
if [ "${1:-}" = s6 ]; then
  dir=harness/fixtures/o4-forms-s6-faults
  sprint=(s6)
  backend=suites
  shift
fi
if [ "${1:-}" = s7 ]; then
  dir=harness/fixtures/o4-forms-s7-faults
  sprint=(s7)
  backend=suites
  shift
fi
if [ "${1:-}" = s8 ]; then
  dir=harness/fixtures/o4-forms-s8-faults
  sprint=(s8)
  backend=suites
  shift
fi
if [ "${1:-}" = s9 ]; then
  dir=harness/fixtures/o4-forms-s9-faults
  sprint=(s9)
  backend=suites
  shift
fi
if [ "${1:-}" = s10 ]; then
  dir=harness/fixtures/o4-forms-s10-faults
  sprint=(s10)
  backend=suites
  shift
fi
watched=(packages/forms packages/clinical/src packages/core/src/data packages/forms-ui sites packages/site-demo)
# Sprint 10 also plants in the count's own support files and in its list.
[ "${sprint[*]:-}" = s10 ] && watched+=(e2e/forms-count)

if [ "${1:-}" = all ]; then
  worst=0
  for patch in $(ls "$dir"/*.patch | sort -t/ -k4 -V); do
    n=$(basename "$patch" | cut -d- -f1)
    "$0" "${sprint[@]}" "$n"
    status=$?
    [ "$status" -gt "$worst" ] && worst=$status
  done
  exit "$worst"
fi

fault="${1:-}"
patch=$(ls "$dir"/"$fault"-*.patch 2>/dev/null | head -1)
if [ -z "$fault" ] || [ -z "$patch" ]; then
  echo "usage: $0 1..27|all, or $0 s2 1..23|19a|19b|19c|all, or $0 s3 1..27|25a|25b|all, or $0 s4 1..24|all, or $0 s5 1..37|F<nnn>|all, or $0 s6 1..37|R<n>|F<nnn>|J1|J2|J3|all, or $0 s7 1..35|<n><letter>|F<nnn>|all, or $0 s8 1..47|<n><letter>|all, or $0 s9 1..45|<n><letter>|O<n>|all, or $0 s10 1..21|<n><letter>|R<n>|L<n>|all" >&2
  exit 2
fi

if [ -n "$(git status --porcelain -- "${watched[@]}")" ]; then
  echo "plant: packages/forms or packages/clinical/src has changes of its own; not planting." >&2
  exit 2
fi
# In this home the engine is a folder of a larger repository and the patches' paths begin at the
# engine's own top: git is told the folder, or it would skip every patch without a word and the
# fault would be called slipped with nothing planted. After planting, the change must be there.
here=()
[ -z "$(git rev-parse --show-prefix)" ] || here=(--directory="$(git rev-parse --show-prefix)")
if ! git apply "${here[@]}" --check "$patch"; then
  echo "plant: $patch no longer applies; not run." >&2
  exit 2
fi
git apply "${here[@]}" "$patch"
if [ -z "$(git status --porcelain -- "${watched[@]}")" ]; then
  echo "plant: $patch changed no file; nothing was planted." >&2
  exit 2
fi
trap 'git apply "${here[@]}" -R "$patch"' EXIT

suites="${PLANT_SUITES:-}"
if [ -z "$suites" ] && [ "$backend" = suites ]; then
  suites=$(sed -n 's/^# suites: //p' "$patch" | head -1)
fi
if [ -n "$suites" ]; then
  # Sprint 4's way: each suite named, in turn, whatever the one before said; a suite's red checks
  # are the lines its runner marks failed. Exit 0 when any suite failed (exit 1), as before.
  grep_browser=$(sed -n 's/^# browser-grep: //p' "$patch" | head -1)
  [ -n "${PLANT_SUITES:-}" ] && grep_browser="${PLANT_BROWSER_GREP:-}"
  grep_screen=$(sed -n 's/^# screen-grep: //p' "$patch" | head -1)
  [ -n "${PLANT_SUITES:-}" ] && grep_screen="${PLANT_SCREEN_GREP:-}"
  only_count=$(sed -n 's/^# count-only: //p' "$patch" | head -1)
  [ -n "${PLANT_SUITES:-}" ] && only_count="${PLANT_COUNT_ONLY:-}"
  caught=no
  unread=no
  report=""
  for suite in $suites; do
    slog=$(mktemp)
    case "$suite" in
      forms) npm run --silent check:forms >"$slog" 2>&1 ;;
      backend) npm run --silent check:forms-backend >"$slog" 2>&1 ;;
      count) FORMS_COUNT_ONLY="$only_count" npm run --silent check:forms-count >"$slog" 2>&1 ;;
      screen)
        if [ -n "$grep_screen" ]; then
          npx playwright test -c e2e/forms-screen/playwright.config.ts --trace off --grep "$grep_screen" \
            --grep-invert @forms-screen-pending >"$slog" 2>&1
        else
          npm run --silent check:forms-screen >"$slog" 2>&1
        fi ;;
      browser)
        if [ -n "$grep_browser" ]; then
          { npm run --silent forms-checks:build >/dev/null 2>&1 &&
            node harness/forms-fixtures.mjs >/dev/null 2>&1 &&
            npx playwright test -c e2e/forms-browser/playwright.config.ts --trace off --grep "$grep_browser"; } >"$slog" 2>&1
        else
          npm run --silent check:forms-browser >"$slog" 2>&1
        fi ;;
      *) echo "plant: no suite $suite" >&2; rm -f "$slog"; exit 2 ;;
    esac
    sstatus=$?
    sall=$(grep -E '^ +(×|FAIL|✘)' "$slog" | grep -oE '(s[0-9]+|screen|browser)-[A-Za-z0-9.-]*[A-Za-z0-9]' | grep -v 'check\.ts$' | grep -v 'scenario\.ts$')
    # The count's checks are named by their form or their sentence, not by an id.
    [ "$suite" = count ] && sall=$(grep -E '^ FAIL ' "$slog" | sed -E 's/^ FAIL +[^>]*> //; s/ /_/g' | cut -c1-110)
    sred=$(printf '%s\n' "$sall" | not_known_red)
    # A suite that failed and names no red check did not run (its page's server was still held by the
    # run before, say), and a suite that did not run has caught nothing (session 6A).
    if [ "$sstatus" -eq 1 ] && [ -n "$sred" ]; then caught=yes; elif [ "$sstatus" -eq 1 ] && [ -n "$sall" ]; then
      sred="none red but the known"
    elif [ "$sstatus" -ne 0 ] && [ "$sstatus" -ne 2 ]; then
      unread=yes
      tail -5 "$slog" >&2
    fi
    label="check:forms-$suite"; [ "$suite" = forms ] && label=check:forms
    report="$report $label (exit $sstatus): ${sred:-none red};"
    rm -f "$slog"
  done
  git apply "${here[@]}" -R "$patch"
  trap - EXIT
  if [ -n "$(git status --porcelain -- "${watched[@]}")" ]; then
    echo "plant: the tree is not clean after reversing $patch" >&2
    exit 2
  fi
  name=$(basename "$patch" .patch)
  [ "$suites" != "$(sed -n 's/^# suites: //p' "$patch" | head -1)" ] && name="$name (suites: $suites)"
  if [ "$caught" = yes ]; then
    echo "fault ${sprint[*]:-s1} $name: CAUGHT;$report"
    exit 0
  fi
  if [ "$unread" = yes ]; then
    echo "fault ${sprint[*]:-s1} $name: NOT READ, a suite failed with no red check named; run it again;$report" >&2
    exit 2
  fi
  echo "fault ${sprint[*]:-s1} $name: SLIPPED;$report"
  exit 1
fi

log=$(mktemp)
npm run --silent check:forms >"$log" 2>&1
status=$?
if [ "$backend" = yes ]; then
  # Sprint 3: the backend's checks too, whatever check:forms said, so the record names every red one.
  blog=$(mktemp)
  npm run --silent check:forms-backend >"$blog" 2>&1
  bstatus=$?
  bred=$(grep -E '^ +(×|FAIL)' "$blog" | grep -oE 's[0-9]+-[A-Za-z0-9.-]*[A-Za-z0-9]' | grep -v 'check\.ts$' | not_known_red)
  rm -f "$blog"
fi
red=$(grep -E '^ +(×|FAIL)' "$log" | grep -oE 's[0-9]+-[A-Za-z0-9.-]*[A-Za-z0-9]' | grep -v 'check\.ts$' | not_known_red)
rm -f "$log"

git apply "${here[@]}" -R "$patch"
trap - EXIT
if [ -n "$(git status --porcelain -- "${watched[@]}")" ]; then
  echo "plant: the tree is not clean after reversing $patch" >&2
  exit 2
fi

name=$(basename "$patch" .patch)
if [ "$backend" = yes ]; then
  if { [ "$status" -eq 1 ] && [ -n "$red" ]; } || { [ "$bstatus" -eq 1 ] && [ -n "$bred" ]; }; then
    echo "fault s3 $name: CAUGHT; check:forms (exit $status): ${red:-none red}; check:forms-backend (exit $bstatus): ${bred:-none red}"
    exit 0
  fi
  echo "fault s3 $name: SLIPPED (check:forms exit $status, check:forms-backend exit $bstatus)"
  exit 1
fi
if [ "$status" -eq 1 ] && [ -n "$red" ]; then
  echo "fault $name: CAUGHT by $red"
  exit 0
fi
echo "fault $name: SLIPPED (check:forms exit $status)"
exit 1
