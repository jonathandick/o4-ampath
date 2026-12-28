# The forms engine's home

The forms engine and its checks, being moved here in slices. **The site does not use this copy
yet:** it still takes the engine from the pinned foundation (`foundation/`). Nothing in this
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
away.** It exits 0 only when every suite does, which none does yet (the figures below say why),
and prints each suite's exit code beside the one to expect. One at a time, from this folder:

```sh
npm ci --ignore-scripts
docker compose -f openmrs/docker-compose.yml up -d   # the backend, on localhost:8080 only
harness/reset.sh               # the backend back to its starting state, test data loaded
npm run check:forms            # the core suite: no browser, no backend
npm run check:forms-backend    # after a reset
npm run check:forms-screen     # a browser, no backend
npm run check:forms-browser    # after a reset; installs and builds the checks' site first
npm run check:forms-count      # last: its loader leaves data on the backend
npm run check:form-checker     # the form checker's checks: no browser, no backend; not in ./check engine
npm run check:form-dialects    # the O3 dialect experiment's checks: the same; not in ./check engine
```

The backend's logins are well-known test passwords and its data is made up. The suites
contact no server but that one.

## The figures to expect

| Suite   | What it prints                                    | Exit code |
| ------- | ------------------------------------------------- | --------- |
| Core    | 879 passed, 0 failed, 25 skipped                  | 2         |
| Backend | 146 passed, 1 pending                             | 2         |
| Screen  | 372 passed, 8 pending                             | 2         |
| Browser | 129 passed, 8 pending                             | 2         |
| Count   | 41 of 56 forms in use filled, saved and read back | 2         |

An exit code of 2 means that everything that ran passed and a list of pending checks, or of forms
known to fail, is not empty. Any other figure is a finding, not a thing to adjust a check for.

**`s5-4f-date-rules-of-open-forms` is expected red** since ANC return v1.0 reopened (slice B). The
check looks only at forms that open, and that form's two date rules are **not mended**. An AMPATH
rule of the form works out differences in weeks while one of its dates is empty:

- `!isEmpty(medDate) && (new moment(myValue)).diff(new moment(medDate),'weeks') < 2`
- `!isEmpty(medDate) && (new moment(myValue)).diff(new moment(medDate),'weeks') > 24`

That is not a regression. Other checks are red too, until the lists they keep are changed
(`docs/forms/slice-b-progress.md`, at the top of the repository).

**The hold for a group inside a group** (H12, 27 Dec 2026;
`docs/forms/nested-groups-finding.md`) changed these figures. Six forms in use no longer open
for this engine that did (ANC initial and return, PNC initial and return, paediatric return, and
ANC encounter, which the survey does not count in use), so 61 forms in use open became 56.
The five of them in use left `e2e/forms-count/failing.json` as forms that do not open. The
count's 41 of 56 is worked out from the files and was not run on a backend after the hold, nor
were the backend and browser suites. Paediatric return v2.1 left the site's list.

**Since slice A** (a plain or repeating group inside a plain group is saved), H12 holds only a group
inside a repeating group, or three deep. Paediatric return v2.1 opens again, so 57 forms in use
open; it is not back on the site's list. The figures above are the hold's. Checks written for the
hold are red until they are changed (`docs/forms/slice-a-progress.md`, at the top of the
repository).

**Since slice B** (a group inside a repeating group is saved), H12 holds only a group three deep.
ANC initial and return and PNC initial and return open again, so 61 forms in use open; ANC
encounter opens too. None is on the site's list. **The screen does not yet draw an inner group for
each outer row**, so these forms must not be filled through it until it does. The count and the
backend and browser suites were not run.

The core suite's 25 skipped include the pending ones, which wait for slices A and B, the reading
of holders, the hold and the build of a date with a time, and some sprint 11 rows
(`e2e/forms/pending.json`). The core suite also prints what it did not go through: the questions
that no answers tried show (`e2e/forms/not-shown.json` for `in-plan-…`, `e2e/forms/sweep.json`
for `sweep-…`), and the two limits of the sweep.

The form checker's checks (`npm run check:form-checker`, about 75 seconds) print 107 passed, 0
failed and 1 pending, exit code 2. The one pending, `checks/form-checker/the-builds-line.test.ts`
at the top of the repository, waits for the distribution's build.

The O3 dialect experiment's checks (`npm run check:form-dialects`, about ten seconds) print 31
passed and none pending, exit code 0 (`docs/one-engine/experiment-checks.md`).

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

## What has not moved

- The engine's specification, its mockups, the design note and the suites' own READMEs. Some
  comments still name them; they will be written fresh for this home.
- The lists of planted faults that the plant script's opening lines name.
- The record of what the backend's two images hold, and the recipe that built them. The
  compose file names each image by its digest, which is the pin.

`harness/forms-dictionary/ampath-dictionary.json` holds dictionary definitions taken from public
sources, AMPATH's 2020 export among them (`harness/forms-dictionary/README.md`): concept
definitions only, no person.
