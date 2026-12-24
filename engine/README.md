# The forms engine's home

The forms engine and its checks, being moved here in slices. **The site does not use this copy
yet:** it still takes the engine from the pinned foundation (`foundation/`). Nothing in this
folder may read from `site/`, `modules/` or `test-backend/`; `./check guard` refuses it.

This folder keeps the layout the engine was written in, so that its checks run unchanged.

| Folder                                 | What it holds                                                                |
| -------------------------------------- | ---------------------------------------------------------------------------- |
| `packages/forms`                       | The form core: reads a form file, its rules, its state, what a save sends    |
| `packages/forms-ui`                    | The screen: one component for each kind of question, the panel, the words    |
| `packages/clinical`                    | Pure clinical calculations the forms use                                     |
| `packages/core/src/data`               | The data layer's calls the forms need                                        |
| `e2e/forms`, `-backend`, `-screen`     | The core, backend and screen suites, with their pending lists                |
| `e2e/forms-browser`, `e2e/forms-count` | The browser suite and the count of forms filled, saved and read back         |
| `harness/`                             | The suites' commands, the test concepts, the dictionary copy, planted faults |
| `harness/forms/ampath`                 | Links to AMPATH's form files in `forms/files/`, which are kept once          |
| `sites/forms-checks`                   | The made-up forms and settings of the site the browser suite runs on         |
| `specs/`, `docs/proposals/`            | Only the four documents that a check reads                                   |
| `scripts/scrub-for-publication.mjs`    | The search every copied file went through before it was published            |

## Running the checks

Node 22 or later. From this folder:

```sh
npm ci --ignore-scripts
npm run check:forms            # the core suite: no browser, no backend
npm run check:forms-backend    # needs an OpenMRS test backend answering on localhost:8080
npm run check:forms-screen     # needs a browser for Playwright
```

One check of the core suite, `s5-4f-date-rules-of-open-forms`, is red on purpose and is expected
to be the only red one.

## What has not moved yet

- The tool that builds a site, and the lockfile of `sites/forms-checks`: without them
  `npm run check:forms-browser` and `npm run check:forms-count` cannot build their site here.
- The test backend the suites were written against (its compose file, images and reset;
  `harness/reset.sh` names files that are not here).
- The engine's specification, its mockups, the design note and the suites' own READMEs.
- `harness/plant-o4-forms-fault.sh` is here with its patches, but the faults have not been
  planted again in this home.

`harness/forms-dictionary/ampath-dictionary.json` holds dictionary definitions taken from public
sources, AMPATH's 2020 export among them (`harness/forms-dictionary/README.md`): concept
definitions only, no person.
