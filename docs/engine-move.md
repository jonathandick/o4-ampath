# The forms engine's move into this repository

The forms engine was written in a private repository. It is being moved here, under `engine/`,
in slices, each copied without history from one commit of the old home (`e73a357`) and each
passed through `engine/scripts/scrub-for-publication.mjs` before it was committed. This page
says what moved, what the checks print in the old home and in the new, what the scrub found,
and what is still to come. **The site does not use `engine/` yet:** it builds from the pinned
foundation.

## What moved

**First slice** (one commit, `3a72842`):

- `packages/forms`, `packages/forms-ui`, `packages/clinical`, and the data layer's calls
  (`packages/core/src/data`).
- The five suites: `e2e/forms`, `-backend`, `-screen`, `-browser`, `-count`, with their lists
  of pending checks and of forms known to fail.
- From `harness/`: the suites' commands, the script that plants faults and its ten folders of
  patches, the loaders of test concepts and fixtures, the test concepts, the cases, the
  dictionary copy.
- `sites/forms-checks` without its lockfile; four documents that a check reads.
- AMPATH's 125 form files were not copied again: `engine/harness/forms/ampath` holds links to
  `forms/files/`.

**Second slice** (this one):

- `packages/assemble`, the tool that builds a site, with its own tests (37 files).
- What that tool needs to build the checks' site, found by building it and bringing what was
  missing, nothing more: `packages/shell` (39 files), `packages/seam` (10), `packages/backend`
  (4).
- The lockfile of `sites/forms-checks`.
- The Docker backend the suites run against: `openmrs/docker-compose.yml` (two images, each
  named by its digest, which is the pin), `harness/add-forms.sh` and the one made-up form
  record it loads (`harness/data/forms`). The reset (`harness/reset.sh`) and the loaders came
  with the first slice and now find every file they name.
- New here: `./check engine` and `engine/harness/check-engine.sh`, which run the five suites
  in order; `engine/README.md`, written fresh; two exceptions in the guard (below).

94 files were added. No file of the first slice was changed but the README, the scrub
script and the script that plants faults (see "Planted faults"). No check, pending list or list of failing forms was changed.

## The figures, old home and new

The old home's figures are those recorded there for commit `e73a357`; they were not run again.
The new home's were run in one coding session on the scrubbed files, against the Docker
backend of `engine/openmrs/docker-compose.yml`, reset before the backend suite and again before
the browser suite, the count last.

| Suite   | Old home, `e73a357`                         | `engine/` here, first slice     | `engine/` here, second slice |
| ------- | ------------------------------------------- | ------------------------------- | ---------------------------- |
| Core    | 692 passed, 1 failed, 5 skipped             | 692 passed, 1 failed, 5 skipped | 692 passed, 1 failed, 5 skipped |
| Backend | 146 passed, 2 pending                       | 146 passed, 2 pending           | 146 passed, 2 pending          |
| Screen  | 371 passed                                  | 371 passed, 8 pending           | 371 passed, 8 pending          |
| Browser | 129 passed                                  | not run                         | **128 passed, 1 failed**, 8 pending |
| Count   | 41 of 61, exit code 2                       | not run                         | 41 of 61, exit code 2          |

The one red check of the core suite is `s5-4f-date-rules-of-open-forms`, red on purpose in both
homes. Exit codes here: core 1, backend 2, screen 2, browser 1, count 2.

**The browser suite differs by one, and it is reported as it is.** `browser-24b-24c-reference`
is red here. It asks git which files changed since a commit of the old home's history
(`cf2dc94`), to hold that no file of an OpenMRS package was edited since then. The history did
not move, so git knows no such commit and the check fails before it compares anything. The
check was not changed, skipped or put on a pending list. The other 128 passed, on a site that
`packages/assemble` built here from `engine/`. What to do with this check is a decision for the
next slice: it can only pass here if it is given another way to know that those files are
unchanged.

## The guard's two exceptions

`./check guard` refuses any email address and any line that says a tool or a person made a
file in the words a generator's header uses. Two exceptions were
allowed by the project's owner on 24 Dec 2026 and are written into `checks/guard.mjs` by name;
there is no other:

1. **Lockfiles.** In a file named `package-lock.json`, `npm-shrinkwrap.json`, `yarn.lock` or
   `pnpm-lock.yaml`, an email address is not refused: the text holds the addresses of the
   public packages' maintainers. Every other rule still applies there.
2. **The build tool's header.** In a file, the generator's words naming `o4-assemble` are not
   refused. They are still refused in a commit's message and in a text given with `--text`.

The trial, with four files added for it and taken out again:

| What was tried                                                          | The guard |
| ----------------------------------------------------------------------- | --------- |
| An email address in an ordinary file                                    | refused   |
| An email address in a file named `package-lock.json`                    | let by    |
| The build tool's own header in a source file                            | let by    |
| The same two opening words, then "hand", in the same file               | refused   |
| The same two words, then the tool's name with a letter added            | refused   |
| The first word in small letters, then "with care"                       | refused   |
| The same two words, then another tool's name, in a `package-lock.json`  | refused   |
| The build tool's own header as a text given with `--text`               | refused   |

## What the scrub found, by kind

Lines found in what was copied, before anything was rewritten or left behind.

| Kind                                         | First slice | Second slice | What was done in the second slice                    |
| -------------------------------------------- | ----------- | ------------ | ---------------------------------------------------- |
| A personal name                              | 1           | 0            |                                                      |
| The name of a model or its maker             | 1           | 1            | In a second compose file, which was left behind      |
| A link to a working session, or its id       | 0           | 0            |                                                      |
| An email address outside a lockfile          | 0           | 0            |                                                      |
| An email address in a lockfile               | 6           | 6            | Kept: the same 6 lines, now allowed by name          |
| A co-author line                             | 0           | 0            |                                                      |
| A generator's header                         | 5           | 3            | Kept: each is the build tool's own header            |
| The name of a private working document       | 190         | 0            |                                                      |
| A quoted answer                              | 5           | 0            |                                                      |
| A working tier beside who did the work       | 4           | 0            |                                                      |
| Either secret-looking setting; patient data  | 0           | 0            |                                                      |

Counted and left for a reader to judge, over the whole of `engine/`: 40 lines that name a role
beside a date (none new), with no name and no quotation. The script now also counts the two
things the guard lets through by name, so that they stay in sight.

Left behind in this slice instead of scrubbed: the second compose file (a backend started from
an empty database); the record of what the two images hold, which names one of the demo
patients that OpenMRS's own reference data makes up; the recipe that built the images.

## Planted faults

`engine/harness/plant-o4-forms-fault.sh` puts one known fault into the engine, runs the suites
aimed at it, takes it out and says whether a check went red.

**As it was moved, the script planted nothing here.** The patches' paths begin at the engine's
own top, the engine is now a folder of a larger repository, and git skips such a patch without
an error. The first three runs each said "slipped" with no fault in the code. The script now
tells git the folder, and stops with "nothing was planted" if a patch changes no file. No check
and no patch was changed.

Five of sprint 10's faults were then planted, against the core suite:

| Fault | What it breaks                                                | Old home                 | Here                                  |
| ----- | ------------------------------------------------------------- | ------------------------ | ------------------------------------- |
| 5b    | Another day than today is taken at a locked date              | caught, `s10-Ea-typed`   | caught, `s10-Ea-typed`                |
| R1    | A question hidden with its plain group is forgotten           | caught, three checks     | caught, the same three checks         |
| 6b    | An answer in a row is left out of what is named               | caught, `s10-Ga-several` | caught, `s10-Ga-several`              |
| R1a   | In a group inside a group only the outer one is looked at     | slipped                  | slipped                               |
| R1b   | A hidden question's answer stays in the form's state          | slipped                  | slipped                               |

Three caught, each by the checks that caught it in the old home; the two that slip here are
two of the six the old home records as slipping. R1 and 6b were run against the core suite
alone, where the old home also ran the screen suite. No fault was planted against the screen,
backend or browser suite or the count in this slice.

## What still leans on the old home

- **The site** in this repository builds from `foundation/`, a pinned copy of the old home.
- **The backend's two images** are published under the old home's name in the container
  registry, and the recipe that built them has not moved.
- **One browser check** reads the old home's history (above).
- **Documents that comments name and that are not here:** the engine's specification and its
  mockups, the design note, the suites' READMEs, the lists of planted faults, the
  specifications of the shell, the seam and the module contract.
- **The rest of the old home's checks** of `packages/assemble`, `shell` and `seam` (their own
  suites in a browser) did not move; here those packages are only what builds the checks'
  site. `packages/assemble`'s unit tests came with it and are not among the five suites.

## The next slices

1. What becomes of the one browser check that reads the old home's history; then the
   remaining planted faults, the browser's among them, by a session that did not do the move.
2. The forms specification and its mockups, written fresh for a public reader.
3. The site here switched from the foundation to `engine/`.
4. The old home's copy of the engine frozen, with a note of where it went.

## Not sure of

- **The size of the second exception's reach.** The header is let through in any file, not
  only in `packages/assemble` and what it builds. It was written that way because built files
  land in more than one place; it could be narrowed to named folders.
- **Three more packages came than the slice named** (`shell`, `seam`, `backend`, 53 files),
  because the checks' site does not build without them. They were scrubbed by pattern and
  searched for roles, dates and quotations; they were not read through line by line.
- **The plant script was edited** so that it works in this layout. It is a tool, not a check,
  but it is the tool that says whether checks look at the engine.
- **`./check engine` exits 1 today,** because it exits 0 only when every suite does, as the
  other commands of `./check` do. It was not run whole as one command in this slice: each
  suite was run by its own command, in the same order.
- **`./check quick` was not run** after the changes to `./check` and the READMEs; it needs the
  foundation fetched.
- **Comments in copied files** still name documents and commands of the old home that are not
  here (the compose file's opening lines among them). They were left as copied.
- **The count's loader left its data** on this session's backend, as it does; nothing else
  was run after it but the core suite under planted faults.

