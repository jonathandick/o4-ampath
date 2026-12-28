# o4-ampath

**Demonstration. Made-up data. Not run by AMPATH. Not for patient care.**

This is a demonstration of an OpenMRS distribution built with O4, modelled on AMPATH's public
distribution. It is built from AMPATH's public module list and public form files. AMPATH does
not run it and has not reviewed it. Every patient, clinic and clinician in it is made up.

**For now it builds only for people who may read the private repository it pins.** The
`foundation/` folder is a pinned copy of `jonathandick/o4`, which is private until the forms
engine has moved into this repository. A stranger who clones this repository can read it but
cannot build it yet.

## What is in it

- OpenMRS's home and chart pages, from 37 of the modules of AMPATH's module list (33 of
  OpenMRS's, four of AMPATH's own), with OpenMRS's standard login in the place of AMPATH's (38
  modules in all). `site/LEFT-OUT.md` lists what is left out and why.
- O4's forms engine in the place of AMPATH's form app, drawing AMPATH's own form files
  (`forms/`, unchanged; `forms/SOURCE.md` says where each came from).
- A test backend with made-up data (`test-backend/`).
- The line "Demonstration. Made-up data. Not run by AMPATH. Not for patient care." on the login
  and home pages, a "What this is" page (all of AMPATH's modules and forms, one by one), its link
  in the app menu, and words for when the server does not answer.

## Run it

You need Docker Desktop, and git signed in to a GitHub account that may read the foundation.

```sh
./start          # fetch the foundation, build, start, load the made-up data, print the address
./start status   # what is running and from which commit
./stop           # stop; what you entered is kept
./start-over     # throw away what you entered and start from the made-up data again
./check quick    # for whoever changes something: the quick checks. ./check runs all of them,
                 # and begins with ./start-over
```

The site answers at <http://localhost:8050/openmrs/spa>. Log in as `nurse` / `Nurse123` or
`admin` / `Admin123` (well-known test passwords; every port answers on your computer only) and
choose the clinic "Mto Clinic (made up)".

## On a Mac

For a physician who does not program. Do the steps in order. This has **not been tried on a Mac
at all**, neither an Intel one nor an Apple-chip one: it was written from the scripts, and the
times below were measured on a Linux computer in the cloud.

You type the commands in the app called **Terminal** (in Applications, then Utilities). Copy one
box at a time, paste it, and press Return.

**Before you start**

- Docker Desktop: download it from <https://www.docker.com/products/docker-desktop/>, choosing
  the download for your Mac's chip (Apple menu, "About This Mac"). Install it, open it, and leave
  it running until it says it is running.
- A GitHub account that has been given access to the private repository `jonathandick/o4`.
  Accept the invitation on GitHub first.
- About 10 GB of free disk.

**1. git.** Ask for Apple's command line tools. If a window appears, choose Install and wait. If
it says they are already installed, go on.

```sh
xcode-select --install
```

**2. GitHub's command line tool.** Download the macOS installer from <https://cli.github.com>
and open it. Then quit Terminal and open it again.

**3. Sign Terminal in to GitHub, before you clone.** Answer the questions: GitHub.com, HTTPS,
sign in with a web browser. Being signed in to the GitHub website or to GitHub Desktop is not
enough.

```sh
gh auth login
```

Then let git use that sign-in:

```sh
gh auth setup-git
```

This should name the account that was given access:

```sh
gh auth status
```

This should show the private repository. An error here means the next step will fail:

```sh
gh repo view jonathandick/o4
```

**4. Get the demonstration.** Use exactly this. "Download ZIP" on GitHub will not work.

```sh
git clone --recurse-submodules https://github.com/jonathandick/o4-ampath
```

Go into the folder that made. Every command after this is typed there.

```sh
cd o4-ampath
```

If Terminal is not signed in, the first part works and the second does not. You will see it ask
for `Username for 'https://github.com':` or say `Authentication failed`; if the account you signed
in with has not been given access, `Repository not found`. It ends by saying it could not clone
into the `foundation` folder. Do step 3 again, then, inside the folder:

```sh
git submodule update --init foundation
```

**5. Check that port 8050 is free.** This should print nothing. If it prints lines, another
program is using the port: close it.

```sh
lsof -nP -iTCP:8050 -sTCP:LISTEN
```

**6. Start.**

```sh
./start
```

The first start downloads about 3 GB and builds the site. On the cloud computer it took about
7 minutes from nothing, on a fast connection; a Mac may well take longer. Allow half an hour on a
slow connection; later starts are much shorter. It is ready when it prints "Ready." and an
address. If it stops with an error, the last lines say why.

**7. Open the site** in a browser, on the same Mac:

```text
http://localhost:8050/openmrs/spa
```

Log in as `nurse` with the password `Nurse123`, or as `admin` with `Admin123`, and choose
"Mto Clinic (made up)". These are made-up test logins.

**When you are done**, stop it (what you entered is kept):

```sh
./stop
```

To throw away what you entered and begin again from the made-up patients:

```sh
./start-over
```

The chart's alerts are worked out from a copy of the record, which goes too. With Node 22.18 or
later on the computer, `./start-over` makes it again, and adds fifteen more made-up patients
(family name "Reportline") that the alerts are tried on. Without it, the last line says that the
alerts have nothing to read ([why](docs/reset-and-chart.md)).

## The made-up patients

Search for "Sample". The days are counted back from the day the data was loaded.

| Patient               | Why they are there       | Earlier visits                                                              |
| --------------------- | ------------------------ | --------------------------------------------------------------------------- |
| Wanjiru Sample, F, 34 | Stable on treatment      | Three: 270, 180 and 90 days ago; viral load 120, then 40; CD4 488, then 612 |
| Otieno Sample, M, 41  | A man, treatment failing | Two: 150 and 60 days ago; viral load 760, then 18,400; CD4 352, then 271    |
| Achieng Sample, F, 27 | Pregnant                 | One: 28 days ago, fourteen weeks pregnant that day                          |
| Kiprop Sample, M, 52  | Hypertension with HIV    | Two: 120 and 30 days ago; blood pressure 158/98, then 138/86                |
| Njeri Sample, F, 19   | An empty chart           | None                                                                        |

The earlier visits' forms were filled and saved by the forms engine itself. No clinician has
checked the answers. `test-backend/patients.json` holds every one of them.

The test concepts are made up. Where the test server already holds a concept of the same name,
the made-up one has a small "·" after its name. Only the two made-up clinics are offered at login.

## What does not work yet

- The chart's forms list offers 25 forms. Twelve open and can be saved here: the adult initial
  form v1.8, the adult return form v2.1, the age-friendly tool v1.1, the lab order form v1.3, the
  medication refill form v1.6, the newborn and infant review form v1.0, the paediatric initial and
  return forms, the post-exposure prophylaxis form v1.0, the triage form v1.2, the youth return
  form v2.2 and the youth AHD visit form v1.3. Two more open and could not be saved by the count
  (the paediatric AHD visit and youth initial forms). The other 11 say "This form cannot be opened
  yet" and why: the forms engine refuses them, or the test server lacks concepts they use.
- Four HIV forms are not on that list, because each has a question in AMPATH's own file whose
  answer the server refuses: cancer screening v1.1, mental health screening v1.5, PrEP initial v1.4
  and PrEP follow-up v1.4 (`forms/SOURCE.md`).
- The triage form's "MUAC (cm)" box refuses anything under 60. AMPATH's form file asks for
  centimetres (0 to 80), and AMPATH's published dictionary (the 2020 export the test concepts are
  copied from) holds that measurement in millimetres (60 to 450). The two disagree at the source.
- That reason comes from `site/forms-here.json`, counted on this test backend
  (`test-backend/count.mjs --write`). Count again when the engine in `engine/` or the test
  concepts change, or a form that now opens will still say that it cannot.
- If the "Clinical forms" list is open in the side panel and "Edit this encounter" is pressed on a
  saved form, the edit panel opens hidden. Reloading the page cures it. The cause is in O3's own
  workspace code (`docs/edit-panel-behind.md`).
- Seven of the nineteen kinds of visit that the adult return form names have made-up names, marked
  so; no public name was found for them.
- The adult return form does not ask for a viral load or CD4 result. The made-up results are saved
  beside it, as laboratory results.
- "Prescribe drug" in the adult return form is greyed out here and does nothing.
- AMPATH's pharmacy, laboratory and procedures screens are in, and cannot open a prescription or
  an order (`docs/site/three-modules.md`).
- Most of AMPATH's own modules (registry, queues, one-time-code login, HIV testing, billing and
  others) are not in it.
- The clinical content has not been checked by a clinician.
- Open questions and known faults are listed in this repository's issues.
- By the last count, 41 of the forms in use that open were filled, saved and read back. The count
  has not been run again since 27 Dec 2026, when five forms with a group inside a repeating group
  were shut until that shape is saved (`docs/forms/nested-groups-finding.md`, `docs/figures.md`).

## The layout

| Folder                                 | What is in it                                                                                                                                                                                                                             |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `start`, `stop`, `start-over`, `check` | The four commands                                                                                                                                                                                                                         |
| `foundation/`                          | The pinned copy of the foundation (a git submodule). Never edited here                                                                                                                                                                    |
| `site/`                                | The module list at exact versions, the settings, the image recipe, what is left out. `site/pages/`: the line and the "What this is" page, plain files of the site, because a module can draw neither on the login screen nor before login |
| `forms/`                               | AMPATH's form files, unchanged; the map from a form record to its file; `SOURCE.md`                                                                                                                                                       |
| `forms/extensions/`                    | A distribution's own additions to the engine. Empty                                                                                                                                                                                       |
| `test-backend/`                        | The test backend's pin, the made-up data, and the scripts that load it and count which forms can be saved                                                                                                                                 |
| `modules/`                             | O4 modules written for this distribution: `form/`, `what-this-is/` (the app menu's link)                                                                                                                                                  |
| `engine/`                              | The forms engine. The site's forms, the made-up data, the count and the "What this is" page are made with it (`docs/site-from-engine.md`)                                                                                                                                         |
| `checks/`                              | The guard, and the distribution's checks (`checks/README.md`)                                                                                                                                                                             |
| `docs/`                                | Notes on the backend, and what production would need                                                                                                                                                                                      |

## Rules of this repository

Synthetic data only. Nothing here names a person. The foundation and the modules taken from
npm are never edited here. `./check guard` enforces what a machine can enforce and is run on
every commit before it is pushed. No workflow runs on GitHub; checks are run by the session
that makes a change, and written in its pull request.

To report a fault, ask an open question or ask for a feature, see [`docs/issues.md`](docs/issues.md).

## Licence

MPL 2.0 with the OpenMRS disclaimer (`LICENSE`), copyright The O4 contributors. AMPATH's form
files and logo are AMPATH's; no licence file was found with them (`forms/SOURCE.md`).
