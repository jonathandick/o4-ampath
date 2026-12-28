# The site's forms code, taken from `engine/`

28 December 2026. What the site's forms code is built from, what that lacks beside `engine/` on main
(`c19874e`), the ways to close the gap, and which one is recommended. Everything here was read in the
files or run, unless it says otherwise.

**In short.** The site's forms code is bundled from the private foundation at `e73a357`, the same commit that
`engine/` was copied from on 24 December. Every cure since then was made in `engine/` only, so none is
in the site. Moving the pin would not bring them: the private repository has changed no engine code
since. The smallest change is to point the site's one bundling step at `engine/`. **That was done first
(way 2), and then the other readers were moved too (way 3)**: the last two sections.

## What the site was built from, before this branch

| What                       | Where it is written                                                         | Today                                              |
| -------------------------- | --------------------------------------------------------------------------- | -------------------------------------------------- |
| The pin                    | the submodule entry `foundation` in git's own tree; the address in `.gitmodules` | `e73a3574fba3e823d577b991554e2865cfa60483`, since 24 Dec 2026 (`67ff5d4`); the same in `v0.1.0` |
| The fetch                  | `start`, `need_foundation`                                                   | Brings the submodule to the pin before every build |
| The bundle                 | `site/Dockerfile`, step 3: `node foundation/packages/forms-ui/scripts/bundle.mjs modules/form/src` | Writes the module's two files, below |
| The build tool             | `site/Dockerfile`, step 3: `foundation/packages/assemble`                    | Compiles the module `@o4-ampath/form` (`modules/form`) with the others |

The bundle is made of source files, not of published packages. No version number or lockfile names them:
all are `0.0.0`. `site/package-lock.json` holds O3's modules and none of these.

- `src/dist/forms-ui.js`: the screen and the form core, from `packages/forms-ui`, `packages/forms` and
  `packages/clinical`.
- `src/data/dist/form-calls.js`: the calls to the backend, from `packages/core/src/data`.

Four other things read the foundation's copy of the engine, beside the bundle:

| Who                                              | What for                                                                     |
| ------------------------------------------------ | ---------------------------------------------------------------------------- |
| `site/why.mjs`                                   | Why a form is refused: the panel's words, and the "What this is" page          |
| `test-backend/lib/engine.mjs`, used by `load.mjs` | Saves the made-up patients' earlier forms                                     |
| `test-backend/count.mjs`                         | Counts which forms open and save here, into `site/forms-here.json`             |
| `checks/lib/repo.ts`                             | The checks' count of forms that open, compared with the "What this is" page     |

**What was decided about the pin.** The decisions record has no entry on it. The README says that the foundation is private
until the engine has moved here; `docs/engine-move.md` lists "the site here switched from the
foundation to `engine/`" as the third of its next slices. Nothing found says that the site should stay behind.
The notes of `v0.1.0` say only that the pin is private, so that `./start` needs read access to it.

## What differs

Found by comparing the two folders, file by file. **The same in both, byte for byte:** `packages/assemble`,
`backend`, `seam`, `shell`, `site-demo`, the bundling script, and the 2020 dictionary export. No version of any
outside package differs between the two lockfiles. The two bundles import the same things and export
the same names, so one takes the other's place with no change in `modules/form`.

**Differs in words only** (comments that named private documents): `packages/clinical` (seven files), and in
`packages/forms` the key table, its script, `corrections.ts` and `drop-hidden.ts`.

**Differs in what it does.** In `engine/` and not in the site:

- After a refused change to a saved form, the form is read, and the screen says what was and was not kept
  (`forms-ui`: `panel.ts`, `words.ts`, the new `sorting.ts`).
- The stop for a change of provider with a diagnosis removed or replaced (`forms`: `save/edit.ts`).
- The date and place sent last and alone (`panel.ts`), and a date or place changed alone naming no
  observation (`save/edit.ts`, `panel.ts`).
- A list answer (ticks, diagnoses, tests) compared whatever its order (`panel.ts`, `sorting.ts`).
- A holder read as a heading over its questions (`reader/read.ts`, `model/model.ts`, `questions.ts`).
- A group inside a group, and a group inside a repeating group, saved, read back and edited; three deep is held
  (`save/plan.ts`, `save/edit.ts`, `save/compare.ts`, `state/work-out.ts`, `store.ts`, `questions.ts`, and
  `encounters.ts` in the calls).
- A date with a time, entered and kept with its time (`model/time.ts`, `questions.ts` and the save files).
- A question that the saved form cannot keep refuses the save, with no way round (issues 8 and 9: `panel.ts`, `words.ts`).
- The second way of writing a form, used only where the caller asks for it (`o3-key-table.ts`, `rules/`). The
  site does not ask.
- The form checker (`forms/src/check`, two commands). It is not in the bundle.

**Which forms open.** Each of the 125 files was read by both copies against the 2020 export:

| Form                                             | The pinned copy         | `engine/`      | On the chart's list |
| ------------------------------------------------ | ----------------------- | -------------- | ------------------- |
| Ebola screening v1.0                             | refused (H2, H8)        | opens          | no                  |
| Post-exposure prophylaxis follow-up v1.0         | refused (H2)            | opens          | no                  |
| Telecare v1.4                                    | refused (H9, H2, H8)    | refused (H9)   | yes                 |

The other 122 read the same.

## The ways

### 1. Move the pin

Nothing to move to. Of the five commits after the pin in the private repository, none touches `packages/`: they are checks and
documents. The cures would first have to be copied back there, against the move's direction, and
the engine would have two homes. **Ruled out.**

### 2. Bundle the forms code from `engine/`; leave the rest

- **What changes:** `site/Dockerfile` (copy `engine/`'s packages, install them, bundle from there). The build tool still comes from the foundation, where it is the same.
- **What could break:** a form that opened and now does not (none on the list, above); a form saved by
  the old copy and corrected by the new one (the made-up history is such a case).
- **What stays behind, and is then not quite true:** the "What this is" page and the telecare form's
  panel, whose reasons still come from the pinned copy. The page says that the first two forms of the
  table are refused, and telecare's words give two reasons more than there are. None of the three can be opened
  from the chart, before or after.
- **How it is shown to work:** the build; a saved form corrected on the running site; `./check`, with no check
  changed.
- **Undone by** reverting one commit. No data changes shape.

### 3. As 2, and the four other readers from `engine/` too

- **What changes:** also `site/why.mjs`, `test-backend/lib/engine.mjs`, `load.mjs` and `count.mjs`;
  `site/forms-here.json` counted again on the test backend; and `checks/lib/repo.ts`, with the words "at the
  pinned commit" in two checks.
- **What could break:** pointing `why.mjs` alone at `engine/` stops the build. That was tried: `site/forms-here.json and
  the forms engine disagree about "poc ebola screening form v1.0.json"`. With the count made again, checks 12c
  and 12d would compare the page with the pinned copy until `checks/lib/repo.ts` is moved too. So the page,
  the count and the checks' helper must move together.
- **How it is shown to work:** `./check`, and the count's difference explained in one line.

### 4. As 3, and the build tool from `engine/`; the foundation goes

- **What changes:** also the submodule, `.gitmodules`, `start` and its sign-in steps, the README's Mac
  steps, the "Foundation" lines of `./start status`, `/o4-version` and the "What this is" page, and the guard's exception for the pin.
- **What it gives:** a stranger can build the site. The tool's code is the same, so the build should not change; not tried.
- **What could break:** little in the site, more in the words and steps around it. It changes what a person must
  do to start it.

## Recommended

**Way 2 now**, because it alone puts the cures before the person who fills the form, in one small commit that touches no
check. It takes nothing away from ways 3 and 4, which build on it. **Way 3 next**, soon, because of the page's three lines; it
needs a yes, since it changes a file of the checks. Way 4 after that, as a piece of work of its own.

## Done: way 2, on the branch `site-from-engine`

One file of the build changed, `site/Dockerfile`: it copies `engine/`'s packages, installs them from
`engine/package-lock.json`, and bundles from there. No engine code and no check changed.
`README.md`, `engine/README.md`, `docs/engine-move.md` and `docs/misses.md` had lines that this made untrue; they are put right.

**The two sites, compared file by file.** They differ in the piece that holds the forms module, the
start script and page that name it, and the build's report. Nothing else in the site changed.

**A saved form corrected on the running site,** by `docs/site-from-engine.mjs`, on the Docker backend with
a made-up patient. A triage form dated 24 December, with one complaint (a group: the complaint and its
onset), was opened again; its date was changed to the 25th and the onset to "Sudden", in one press of Save.

| What was looked at                    | The site of `c19874e`                                  | The site of this branch                       |
| ------------------------------------- | ------------------------------------------------------ | --------------------------------------------- |
| Requests sent                         | one: the date and the answers together, answered 200   | two: the answers, then the date alone, both 200 |
| Readings held (`GET /obs`)            | 12, where 10 were entered                              | 10                                            |
| Held twice, live under a struck group | the complaint, and the onset with its old answer       | none                                          |

**So the site as it was did the damage of entry 3 of `docs/misses.md`,** in an ordinary correction, and
the screen gave no sign. A server that such a site was used on can hold records damaged this way;
`docs/forms/damaged-records-look.md` says how to look.

**A form saved by the old copy, corrected by the new:** the second visit of the made-up patient Kiprop
Sample. Every answer read back as saved. A dose in a group was changed: one request, 74 readings before and
74 after, and only that one differed.

**The checks:** on the site built from `589d67e`, no check changed. `./check`: 53 of 53. `./check chart-alerts`: 48 of 48, after
`reports/chart.sh`; run once before it, 3 of 48, because the reset of `./check` had thrown away the copy of the
record that those checks need. The checks of the "What this is" page are green although the page is not quite true (way 2,
above): they ask the pinned copy, as the page does.

**Not tried:** the other three cures on the running site (the read after a refusal, the provider stop, a
date changed alone); a Mac; `./check clean-start`; `./check engine`, since nothing in the engine's code changed.

**Seen on the way, on the old site, and not looked into:** a form opened for editing straight after a new one was saved, with
no reload between, was filled in while its panel stood hidden behind the page, so that Save could not be pressed. The script loads the
chart again first, as scenario 9 does.

## Done after it: way 3, on the branch `site-pages-from-engine`

The owner said yes on 28 December 2026. `site/why.mjs`, `test-backend/lib/engine.mjs`, `load.mjs`, `count.mjs`
and `checks/lib/repo.ts` read `engine/`. Checks 12c and 12d ask `engine/`; what they check is as it was. The
site's build takes the made-up concepts and fixtures from `engine/` too. From the foundation it still takes
the build tool (way 4).

`site/forms-here.json` was counted again on the test backend. What moved:

- Forms the engine opens: 91 to 93. No other total moved.
- Ebola screening v1.0: from refused to opening, with 31 concepts that this server lacks.
- Post-exposure prophylaxis follow-up v1.0: from refused to opening, with 12 that it lacks.
- Telecare v1.4: still refused, now for one reason (a list the form does not give) where three were given.

The page and the count read each file without the corrections of `forms/corrections.json`, as before.

