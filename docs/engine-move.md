# The forms engine's move into this repository

The forms engine was written in a private repository. It is being moved here, under `engine/`,
in slices, each copied without history from one commit of the old home (`e73a357`) and each
passed through `engine/scripts/scrub-for-publication.mjs` before it was committed. This page
says what moved, what the checks print in the old home and in the new, what the scrub found,
and what is still to come. The site's forms are made from `engine/` since 28 Dec 2026; the rest of
its build still comes from the pinned foundation (`docs/site-from-engine.md`).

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

**Second slice** (two commits, before the step below):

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

**Made ready to become main** (after the second slice, on top of main's head `177c394`):

- One browser check changed, as the project's owner allowed on 24 Dec 2026, and the three files
  it guards brought: `packages/site-demo` ("The one check that changed", below).
- `package-lock.json` put right. It did not link `shell`, `seam` and `backend`, so `npm ci`
  stopped on a fresh copy; the second slice had not seen it, because its packages were already
  installed. The four links are the only change; no version of any package moved.
- The guard's second exception narrowed (below).
- The three packages the second slice had only searched by pattern, read line by line (below).

## The figures, old home and new

The old home's figures are those recorded there for commit `e73a357`; they were not run again.
The new home's were run in coding sessions on the scrubbed files, against the Docker backend of
`engine/openmrs/docker-compose.yml`, reset before the backend suite and again before the browser
suite, the count last.

| Suite   | Old home, `e73a357`             | First slice                     | Second slice                        | Made ready, on main's head      |
| ------- | ------------------------------- | ------------------------------- | ----------------------------------- | ------------------------------- |
| Core    | 692 passed, 1 failed, 5 skipped | 692 passed, 1 failed, 5 skipped | 692 passed, 1 failed, 5 skipped     | 692 passed, 1 failed, 5 skipped |
| Backend | 146 passed, 2 pending           | 146 passed, 2 pending           | 146 passed, 2 pending               | 146 passed, 2 pending           |
| Screen  | 371 passed                      | 371 passed, 8 pending           | 371 passed, 8 pending               | 371 passed, 8 pending           |
| Browser | 129 passed                      | not run                         | 128 passed, 1 failed, 8 pending     | 129 passed, 8 pending           |
| Count   | 41 of 61, exit code 2           | not run                         | 41 of 61, exit code 2               | 41 of 61, exit code 2           |

The one red check of the core suite is `s5-4f-date-rules-of-open-forms`, red on purpose in both
homes. Exit codes in the last column: core 1, backend 2, screen 2, browser 2, count 2.

**Three runs, and one of them differs.** The table holds the first: each suite by its own
command. The other two were `./check engine`, all five as one command, exit code 1 both times (the
core suite's one red check is enough for that). The second of them was run once, after the cause
of the first one's failures was found, and with nothing changed but this page and
`engine/README.md`:

| Suite   | Each by its own command          | `./check engine`, first time          | `./check engine`, second time   |
| ------- | -------------------------------- | ------------------------------------- | ------------------------------- |
| Core    | 692 passed, 1 failed, 5 skipped  | 692 passed, 1 failed, 5 skipped       | 692 passed, 1 failed, 5 skipped |
| Backend | 146 passed                       | 146 passed                            | 146 passed                      |
| Screen  | 371 passed                       | 371 passed                            | 371 passed                      |
| Browser | 129 passed                       | **120 passed, 9 failed**, exit code 1 | 129 passed                      |
| Count   | 41 of 61                         | **no count, failed**, exit code 1     | 41 of 61                        |

What was found: after the second reset of the first of them the test backend answered every search for a
concept with an error of its own (500, "locale" is null). The nine browser checks that failed are
those that search "cou"; the count stopped at the same error. The backend's own list of languages,
which it reads once at its start and keeps in memory, held "en" twice and seven empty places, while
the setting it is read from was whole; the same images, started before and beside it, held the list
right, and so it was held after both resets of the second `./check engine`. It looks like two requests filling the list at once as OpenMRS starts; that was not proven.
It is neither the engine's fault nor a check's, but it can happen at any start. To see it, ask
`/ws/rest/v1/session` and look for `null` in `allowedLocales`. `harness/reset.sh` does not look;
whether it should is for the next slice. Nothing was changed for it.

`./check` whole exits 0: the guard, the 9 checks of `quick`, and 53 of 53 scenario checks on a site
`./start` built from that commit. `./check clean-start` was not run.

**One more red run.** The screen suite was first started beside the backend suite, to save time,
and gave 370 passed, 1 failed: `s7-screen-Zb`, which wants every answer on the screen within 200
milliseconds, measured 251 at its slowest. With nothing beside it the slowest was 88. The figure in
the table is the run alone; the check was not changed.

The count's report also says that one form on its list of failing forms, the first postnatal visit
(`poc pnc initial visit form v1.0`), now fails for another cause than the list gives: the server
refuses it, where the list says it is held at Save. The list was not changed.

The figures were taken on commit `4e9c30f`. The commits after it change this page and
`engine/README.md` and nothing else.

## The one check that changed

`browser-24b-24c-reference` holds that no file of an OpenMRS package, and no file of
`packages/site-demo`, was changed since the old home's sprint 4 began. It asked git which files
changed since `cf2dc94`, a commit of the old home's history. That history did not move, so here
the check failed before it compared anything. The project's owner allowed, on 24 Dec 2026, that it
compare recorded fingerprints of those same files in place of asking git, and no other change in
any check. No other was made.

- **What was shown first, in the old home, with its whole history:** between `cf2dc94` and
  `e73a357` git names 1,024 changed files, and none of them is one the check guards. The guarded
  files at both commits are the three of `packages/site-demo`; no tracked file of an OpenMRS
  package existed at either.
- **The three files had not moved.** They were brought now, unchanged by the scrub, and have the
  same fingerprints (SHA-256) here as at `e73a357`. They are a placeholder package of the old
  home; nothing uses them but this check.
- **What the check does now:** it asks git for every file it would see in `engine/`, keeps those
  the old check looked at, and compares name and fingerprint of each with the recorded three. Its
  title, and what it reads of `sites/reference-48/modules.json`, are as they were.
- **One difference:** it reads the files as they lie, so a change not yet committed turns it red
  too; the old check saw committed changes only. It does not see a change of a file's mode.

| What was tried, and taken out again                          | The check |
| ------------------------------------------------------------ | --------- |
| Nothing                                                      | green     |
| One byte of `packages/site-demo/src/index.ts` altered        | red       |
| `packages/site-demo/tsconfig.json` taken away                | red       |
| A new file in `packages/site-demo/`                          | red       |
| A new file under `patches/@openmrs/`                         | red       |
| Nothing, again                                               | green     |

## Lines reworded

The owner allowed comments and check titles to be reworded where names or quoted words had to
go. The guard asked for none in any check: **no check's title or comment was reworded.** The
narrowed guard refused the tool's header where it was only quoted, so these lines describe it now:

| File                                         | It said                        | It says                                          |
| -------------------------------------------- | ------------------------------ | ------------------------------------------------ |
| `engine/scripts/scrub-for-publication.mjs`, line 18, a comment | header, then the quoted header | "header, which names o4-assemble"                |
| `checks/guard.mjs`, the comment on exception b | the quoted header              | the header described, and the two places it may be in |
| this page, three lines of "The guard's two exceptions" | the quoted header              | the header described                             |

## The guard's two exceptions

`./check guard` refuses any email address and any line that says a tool or a person made a
file in the words a generator's header uses. Two exceptions were
allowed by the project's owner on 24 Dec 2026 and are written into `checks/guard.mjs`; there is no
other:

1. **Lockfiles.** In a file named `package-lock.json`, `npm-shrinkwrap.json`, `yarn.lock` or
   `pnpm-lock.yaml`, an email address is not refused: the text holds the addresses of the
   public packages' maintainers. Every other rule still applies there.
2. **The build tool's header.** The generator's words naming `o4-assemble` are not refused in
   the files of the tool's own folder, `engine/packages/assemble/`, and in the files it writes,
   which all lie in `node_modules/.cache/o4-assemble/` of the site it builds (git keeps none of
   them). In any other file they are refused, and so they are in a commit's message and in a text
   given with `--text`. The second slice let them through in any file.

The trial, in a copy that was thrown away, one file at a time:

| What was tried                                                                    | The guard |
| --------------------------------------------------------------------------------- | --------- |
| An email address in an ordinary file                                              | refused   |
| An email address in a file named `package-lock.json`                              | let by    |
| The tool's header in a file of `engine/packages/assemble/`                        | let by    |
| The tool's header in a file of `node_modules/.cache/o4-assemble/`                 | let by    |
| The tool's header in `engine/packages/forms/`, in `docs/`, in `modules/`          | refused, all three |
| The tool's header in a folder named `engine/packages/assemble-more/`              | refused   |
| The same two opening words, then "hand", in the tool's folder                     | refused   |
| The same two words, then the tool's name with a letter added, in the tool's folder | refused  |
| The first word in small letters, then "with care", in the tool's folder           | refused   |
| The same two words, then another tool's name, in a `package-lock.json`            | refused   |
| The tool's header as a text given with `--text`                                   | refused   |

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

## Three packages read line by line

`packages/shell` (39 files), `packages/seam` (10) and `packages/backend` (4), read whole. **Nothing
was found that should not be public:** no person's name, email address, quotation, session link,
model's name, price, password, server's address or patient data. Nothing was taken out. Left as
they are, for a reader to know of:

- `shell/src/seam/pages.tsx`, line 2, names a dated trial report of the old home, and all three
  packages name four specifications (`o4-seam`, `o4-shell-stage-2`, `o4-modules`, `o4-routes`).
  None of the five documents is here.
- `seam/src/door.ts` says a test, `door.test.ts`, holds two lists together. There is no such
  file here, nor in the old home at `e73a357`.
- `seam/src/single-spa-react.tsx` still calls the seam a trial, in a comment and in a message.
- **Other people's work, unnamed as such:** `seam/src/parcel.ts` follows single-spa-react's
  `parcel` closely, error text included; `seam/src/render.tsx` and `shell/src/pages/error-page.ts`
  follow O3's files, words and page structure included. The files do not say under which licence
  the originals are. Whether a notice is owed was not settled here.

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

## The checks for issues 8 and 9, brought after the move

After `e73a357` the old home made one more change to the engine's checks, in one commit of 24 Dec
2026 (its pull request 409), and nothing of the engine's code changed in it. It holds the rule the
project owner set for a defective form: it saves nothing, shows the error, and offers no way round.
The owner allowed the eleven changed checks by name (issues 8 and 9 of this repository). Those
files are here now, **unchanged in what they require**. The engine does not do it yet: the eleven
are pending.

### What came over

- Nine files under `engine/e2e/`, at the same paths, in the table below.
- `engine/specs/o4-forms-issues-8-9-amendment.md`, the page the checks were written from. The
  pages it amends (sprints 9 and 10) and the design note it cites are not here.
- Eleven checks changed, each now on its suite's pending list: `s9-screen-Ma`;
  `s10-screen-Ga-text`, `-Ga-date`, `-Ga-number`, `-Gb-medicine`, `-Ca`, `-Ca-required`, `-Cb`,
  `-Cb-saved`; `s10-browser-Ga`, `s10-browser-Cb`.
- Two checks that were never green went, and are off the pending lists: `s10-screen-Gb-answer` and
  `s10-Gb-medicines`. The lists keep the reason under "dropped".
- **Not brought:** that commit's lines in the old home's own status page and work record.

### The figures

Each suite by its own command on this branch, the backend reset before the backend suite and
again before the browser suite, the count last.

| Suite   | Before, on `a394b64`            | With these checks               | Exit code |
| ------- | ------------------------------- | ------------------------------- | --------- |
| Core    | 692 passed, 1 failed, 5 skipped | 692 passed, 1 failed, 5 skipped | 1         |
| Backend | 146 passed, 2 pending           | 146 passed, 1 pending           | 2         |
| Screen  | 371 passed, 8 pending           | 362 passed, 16 pending          | 2         |
| Browser | 129 passed, 8 pending           | 127 passed, 10 pending          | 2         |
| Count   | 41 of 61                        | 41 of 61                        | 2         |

They are the figures the old home printed with the same checks in. The core suite's one red check
is `s5-4f-date-rules-of-open-forms`, red on purpose. The left column was not run again; it is from
"The figures, old home and new" above. Each suite was run once. The backend's list of languages was
whole after both resets, and no suite met `"locale" is null`.

The screen suite's pending checks were then run alone: all 16 are red. Eight of the nine changed ones
are red because the old advice or the old line is still on the screen, and `s10-screen-Cb-saved`
because the form is saved without the answer. The two of the browser suite were not run alone here.

### Each file's change, there and here

For each file, the change that commit made there was laid beside the change made here (`a394b64` to this
branch), line by line. The hunks fall on the same lines in all nine, and a line differs only where the scrub put a
plain phrase in place of a private document's name.

| File, under `engine/e2e/`               | Lines added, taken out | Lines that differ from there         |
| --------------------------------------- | ---------------------- | ------------------------------------ |
| `forms-backend/checks/s10-rows.check.ts`  | 0, 32                  | none                                 |
| `forms-browser/checks/s10.scenario.ts`    | 22, 12                 | none                                 |
| `forms-browser/pending.json`              | 8, 0                   | 2, in the reason beside a check's id |
| `forms-screen/checks/s10-lost.scenario.ts` | 114, 55               | 1, in the opening comment            |
| `forms-screen/checks/s10-words.scenario.ts` | 41, 45               | none                                 |
| `forms-screen/checks/s9-day.scenario.ts`  | 7, 6                   | none                                 |
| `forms-screen/pending.json`               | 42, 4                  | 10, in the reason beside a check's id |
| `forms-screen/support/s10.ts`             | 42, 4                  | none                                 |
| `forms/pending.json`                      | 6, 5                   | 1, in the reason beside a check's id |

The ids on the three pending lists are the same as there, in the same order. **No check's title
was reworded, and no line that a check runs.** The lines reworded:

| Where                                                  | It named                      | It says                                 |
| ------------------------------------------------------ | ----------------------------- | --------------------------------------- |
| `s10-lost.scenario.ts`, line 3                         | the file of the owner's decisions | the decisions record                |
| the reasons of the eleven pending checks               | the same file                 | the decisions record                    |
| the reasons of the two dropped checks                  | the design note's file        | the design note                         |
| the amendment, "The rule"                              | both files                    | the decisions record, the design note   |
| the amendment, "The rule", the sentence on the entries that name the checks | a quoted word of the owner's | "Two entries of that day there name the eleven checks that change." |
| the amendment, "An answer that is taken away"          | a ruling, quoted              | "which keeps it as no way round"        |

### For the builder

What the screen must say, whole, from the amendment, and the checks that hold it. The label is as the form writes
it; its own last colon may stay.

| #   | Where it stands                                     | The words                                                                                                                                     | Held by                                                               |
| --- | --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| 1   | Above the buttons, when the server refuses an answer | Not saved. Nothing was recorded. The server refused “Hepatitis B prophylaxis”. Your answers are still here. _(as today)_                       | `s9-screen-Ma`; the three `s10-screen-Ga`; `s10-screen-Gb-medicine`; `s10-browser-Ga` |
| 2   | At that question                                    | The server does not take an answer here. Tell your administrator.                                                                             | the same six                                                          |
| 3   | Above the buttons, when the form has a second question of the place or the provider and it is answered | Not saved. Nothing was recorded. This form cannot keep an answer to “Name of facility”. Your answers are still here. Tell your administrator. | `s10-screen-Ca`, `-Ca-required`, `-Cb`, `-Cb-saved`; `s10-browser-Cb` |
| 4   | At that question, a place                           | This form can keep one place only, so this answer cannot be kept. Tell your administrator.                                                    | `s10-screen-Ca`, `-Ca-required`                                       |
| 5   | At that question, a provider                        | This form can keep one provider only, so this answer cannot be kept. Tell your administrator.                                                 | `s10-screen-Cb`, `-Cb-saved`; `s10-browser-Cb`                        |

- **Issue 9 is words alone.** The advice to clear the answer and write the medicine in the notes
  goes from the line at a refused answer (`takesNoAnswer` in `packages/forms-ui/src/words.ts`).
- **Issue 8 is also what Save does.** Today the second question carries a line from the start
  (`notKept` in the same file) and the rest is saved without its answer. The line goes, nothing is
  said there before Save, and Save sends nothing while that question is answered, even with the
  same place or person as at the top. Not answered, the form is as before.
- **Hooks, none of them new:** words 1 and 3 are `[data-o4-outcome="notSaved"]`; words 2, 4 and 5 are the
  one `[data-o4-refusal]` at the question, read out with its box. `[data-o4-not-kept]` is drawn nowhere.
- **No way round anywhere on the panel,** before Save or after. The checks read this by a list of
  the usual phrases (`noWayRound` in `e2e/forms-screen/support/s10.ts`); advice in other words, in
  a third place, would pass.
- **When a check goes green,** its entry comes off the pending list, and nothing else changes in
  the list. To run only the pending ones: `CHECK_FORMS_SCREEN_ONLY=pending npm run check:forms-screen`
  and `CHECK_FORMS_BROWSER_ONLY=pending npm run check:forms-browser`.
- **Some planted faults of sprint 10 aim at the line that goes** (`3`, `3a` and `3b` in
  `harness/fixtures/o4-forms-s10-faults/`). `3b` changes how
  it is drawn and will not fit once it is gone; the other two change the mark behind it. Whoever
  builds this should look at the three again. They were not touched here.

## What still leans on the old home

- **The site** in this repository takes its build tool, the loader's copy of the engine and the reasons
  for a refused form from `foundation/`, a pinned copy of the old home. Its forms are made from
  `engine/` (`docs/site-from-engine.md`).
- **The backend's two images** are published under the old home's name in the container
  registry, and the recipe that built them has not moved.
- **Documents that comments name and that are not here:** the engine's specification and its
  mockups, the design note, the suites' READMEs, the lists of planted faults, the
  specifications of the shell, the seam and the module contract.
- **The rest of the old home's checks** of `packages/assemble`, `shell` and `seam` (their own
  suites in a browser) did not move; here those packages are only what builds the checks'
  site. `packages/assemble`'s unit tests came with it and are not among the five suites.

## The next slices

1. The remaining planted faults, the browser's among them, by a session that did not do the move.
2. The forms specification and its mockups, written fresh for a public reader.
3. The rest of the site's build switched from the foundation to `engine/` (its forms are).
4. The old home's copy of the engine frozen, with a note of where it went.

## Not sure of

- **Whether single-spa-react and O3 are owed a licence notice** in the files named above.
- **The plant script was edited** so that it works in this layout. It is a tool, not a check,
  but it is the tool that says whether checks look at the engine.
- **The backend's list of languages** can come up broken at a start (above), and then the browser
  suite and the count are red. How often is not known: once in the seven resets of this step.
- **`s7-screen-Zb` measures time,** so it can go red on a slow or busy computer.
- **Comments in copied files** still name documents and commands of the old home that are not
  here (the compose file's opening lines among them). They were left as copied.
- **The scrub script** still counts the tool's header in any file of `engine/` as allowed; only
  the guard was narrowed. The guard is the one that refuses.
