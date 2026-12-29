# The forms engine's home

The forms engine and its checks, being moved here in slices. **The site's forms are made from this
copy** (since 28 Dec 2026). The loader of the made-up data and the reasons for a refused form still
read the pinned foundation's (`docs/site-from-engine.md`, at the top of the repository). Nothing in this
folder may read from `site/`, `modules/` or `test-backend/`; `./check guard` refuses it.

The folder keeps the layout the engine was written in, so that its checks run unchanged.
`docs/engine-move.md`, at the top of the repository, says what moved in each slice.

## What is here

| Folder                                 | What it holds                                                                 |
| -------------------------------------- | ----------------------------------------------------------------------------- |
| `packages/forms`                       | The form core: reads a form file, its rules, its state, what a save sends     |
| `packages/forms-ui`                    | The screen: one component for each kind of question, the panel, the words     |
| `packages/clinical`                    | Pure clinical calculations the forms use                                      |
| `packages/core/src/data`               | The data layer's calls the forms need                                         |
| `packages/assemble`                    | The tool that builds a site; here it builds the site the browser suite uses   |
| `packages/shell`, `seam`, `backend`    | What that tool needs to build a site: the page's start, the join to O3        |
| `packages/site-demo`                   | An empty package; one browser check holds that it stays unchanged             |
| `e2e/forms`, `-backend`, `-screen`     | The core, backend and screen suites, with their pending lists                 |
| `e2e/forms-browser`, `e2e/forms-count` | The browser suite and the count of forms filled, saved and read back          |
| `e2e/form-checker`                     | The form checker's checks (`specs/form-checker.md`), with their pending list  |
| `e2e/form-dialects`                    | The checks of one experiment: the O3 dialect (`docs/one-engine/`, at the top) |
| `harness/`                             | The suites' commands, the reset, the loaders, the test data, planted faults   |
| `harness/forms/ampath`                 | Links to AMPATH's form files in `forms/files/`, which are kept once           |
| `harness/forms/site-corrections.json`  | A link to the site's corrections, `forms/corrections.json`, kept once         |
| `openmrs/docker-compose.yml`           | The test backend the suites run against: two images, each named by digest     |
| `sites/forms-checks`                   | The made-up forms and settings of the site the browser suite runs on          |
| `specs/`, `docs/proposals/`            | The four documents that a check reads, and the amendment for issues 8 and 9   |
| `scripts/scrub-for-publication.mjs`    | The search every copied file went through before it was published             |

## Running the checks

Node 22 or later, Docker, and a browser for Playwright. They are run in a coding session,
never on GitHub Actions. All of them, from the top of the repository:

```sh
./check engine
```

It takes about half an hour, and **it resets the backend: what was saved there is thrown
away.** It exits 0 only when every suite does, which none does yet (the table below says why),
and prints each suite's exit code beside the one to expect. One at a time, from this folder:

```sh
npm ci --ignore-scripts
docker compose -f openmrs/docker-compose.yml up -d   # the backend, on localhost:8080 only
harness/reset.sh               # the backend back to its starting state, test data loaded
npm run check:forms            # the core suite: no browser, no backend
npm run check:forms-backend    # after a reset
npm run check:forms-backend:nairobi  # the same, server and database on Africa/Nairobi; resets itself
npm run check:forms-screen     # a browser, no backend
npm run check:forms-browser    # after a reset; installs and builds the checks' site first
npm run check:forms-count      # last: its loader leaves data on the backend
npm run check:form-checker     # the form checker's checks: no browser, no backend; not in ./check engine
npm run check:form-dialects    # the O3 dialect experiment's checks: the same; not in ./check engine
npm run figures -- --diff      # what has changed in the figures no check judges
```

The backend's logins are well-known test passwords and its data is made up. The suites
contact no server but that one.

## What to expect

| Suite        | Failed            | Exit code | Passed, when last run                             |
| ------------ | ----------------- | --------- | ------------------------------------------------- |
| Core         | `s5-4f-…`, below  | 1         | 914, 6 pending                                    |
| Backend      | none              | 2         | 161, 1 pending                                    |
| On Nairobi   | none              | 2         | 161, 1 pending                                    |
| Screen       | none              | 2         | 375, 7 pending                                    |
| Browser      | none              | 2         | 129, 8 pending                                    |
| On Nairobi   | none              | 2         | 129, 8 pending                                    |
| Count        | none off its list | 2         | 50 of 63 forms in use filled, saved and read back |
| Form checker | none              | 2         | 113, 1 pending                                    |
| O3 dialect   | none              | 0         | 27                                                |

An exit code of 2 means that everything that ran passed and a list of pending checks, or of forms
known to fail, is not empty. A red check that is not named here is a finding, not a thing to adjust a
check for. How many passed moves whenever a check is added or retired, and judges nothing. The
pending figures are the lists' of 28 December 2026. The core suite, the backend suite and the count were run
that day; the screen and browser suites' figures of what passed are from before.

**`s2-20-speed` of the core suite has wavered once under load** (28 December 2026): 143 ms against its
100 on a busy computer, and green 3 of 3 alone.

**How many forms open, and which, is no check.** Neither is how many faults a tool lists. By the project
owner's decision of 27 Dec 2026 such figures are printed and kept, and a changed one is explained in a
line:

```sh
npm run figures             # prints them, tells what differs from the kept ones, and keeps them
npm run figures -- --diff   # tells only what differs, and writes nothing
```

They are kept in `figures.json` and, for reading, in `docs/figures.md` at the top of the repository.
`docs/checks-retired-as-figures.md`, beside it, says which checks were retired or trimmed for this. What
is still checked: no form is held for a cause it was not held for already, but for those on the closed
list (`s8-Na-open`, `fc25-forms-open`).

**A shape this engine has not built is a note of the form checker's, not a fault in the form** (the project
owner, 27 Dec 2026): a group inside a group that is held is told as one note that names each place, and
`fc18-none-lost` holds that none of the places is missing.

**`s5-4f-date-rules-of-open-forms` is expected red** since ANC return v1.0 reopened (slice B). The
check looks only at forms that open, and that form's two date rules are **not mended**. An AMPATH
rule of the form works out differences in weeks while one of its dates is empty:

- `!isEmpty(medDate) && (new moment(myValue)).diff(new moment(medDate),'weeks') < 2`
- `!isEmpty(medDate) && (new moment(myValue)).diff(new moment(medDate),'weeks') > 24`

That is not a regression (`docs/forms/slice-b-progress.md`, at the top of the repository).

**The hold for a group inside a group** (H12, 27 Dec 2026; `docs/forms/nested-groups-finding.md`)
now holds only a group inside a repeating group, or three deep: a plain or repeating group inside a
plain group is saved (`docs/forms/slice-a-progress.md`). The forms in use that it shut left
`e2e/forms-count/failing.json` as forms that do not open.

**Since slice B** (a group inside a repeating group is saved), H12 holds only a group three deep.
ANC initial and return and PNC initial and return open again, and ANC
encounter opens too. None of these is on the site's list. Paediatric return v2.1 opens again too, is
on the site's list (`forms/forms.json`) and was found fit (`docs/forms/reopened-forms-look.md`, at the
top of the repository). The screen draws an inner group for each outer row. The backend suite and the
count have been run since; the browser suite has not. The forms that failed the count and had left its
list are on it again; `e2e/forms-count/failing.json` says why each fails.

The core suite's pending checks (`e2e/forms/pending.json`) are sprint 11 rows and one check of a
date with a time (`docs/forms/pending-audit.md`). `docs/forms/datetime-build-progress.md` says what of a
date with a time is built. The core suite also prints what it did not go through: the questions that no
answers tried show (`e2e/forms/not-shown.json` for `in-plan-…`, `e2e/forms/sweep.json` for `sweep-…`),
and the two limits of the sweep.

The form checker's checks (`npm run check:form-checker`) take about 75 seconds. The one pending,
`checks/form-checker/the-builds-line.test.ts` at the top of the repository, waits for the distribution's
build. The O3 dialect experiment's checks (`npm run check:form-dialects`) take about ten seconds
(`docs/one-engine/experiment-checks.md`).

Run the screen suite with nothing beside it: `s7-screen-Zb` holds the screen to 200 milliseconds
and goes red on a busy computer (`docs/engine-move.md`).
If the browser suite and the count are red with `"locale" is null`, the backend came up with a broken
list of languages: `allowedLocales` of `/ws/rest/v1/session` holds `null`. `docs/engine-move.md` says
what is known of it.

## Planted faults

`harness/plant-o4-forms-fault.sh` puts one known fault into the engine, runs the suites that
should catch it, takes it out again and says whether it was caught. The patches are in
`harness/fixtures/`. A check that still passes with its fault planted is not looking at the
engine.

**A question spelled `Time`** on a concept that holds a time of day is asked as a time. **This departs
from the old Angular engine,** which matched the spellings of a kind of question by their letters
exactly and showed a plain text box for this one. A text typed there cannot be kept on a concept that
holds a time. No other spelling is read without regard to its letters' case, and on a number `Time`
still holds its form.

## What has not moved

- The engine's specification, its mockups, the design note and the suites' own READMEs. Some
  comments still name them; they will be written fresh for this home.
- The lists of planted faults that the plant script's opening lines name.
- The record of what the backend's two images hold, and the recipe that built them. The
  compose file names each image by its digest, which is the pin.

`harness/forms-dictionary/ampath-dictionary.json` holds dictionary definitions taken from public
sources, AMPATH's 2020 export among them (`harness/forms-dictionary/README.md`): concept
definitions only, no person.
