# The distribution's checks

Written from the thirteen scenarios this demonstration was approved on and from what its first
slice said of itself, not from its code. They hold what must be true for the person at the
screen. They are run in a coding session, against the test backend; never on GitHub Actions.

| Command                | What it runs                                                                                                        | Time                                  |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| `./check guard`        | The guard of this public repository                                                                                 | 1 s                                   |
| `./check quick`        | The guard; the checks' own types; what needs no browser and no backend (`quick/`)                                   | under a minute                        |
| `./check`              | The guard, `quick`, then the thirteen scenarios on the site `./start` brought up                                    | a few minutes                         |
| `./check only 6 8`     | The guard, then the scenarios of those numbers                                                                      | seconds each                          |
| `./check clean-start`  | The guard, then `./start` from a fresh clone in an empty folder                                                     | as long as a start                    |
| `./check engine`       | The guard, then the forms engine's own suites in `engine/` (`engine/README.md`)                                     | half an hour                          |
| `./check chart-alerts` | The guard, then the checks of the chart's alerts, in `chart-alerts/` ([their page](../docs/chart-alerts/checks.md)) | seconds today; two minutes when built |

**`./check` begins with `./start-over`: what you entered on this computer's test backend is thrown
away.** It has to: the scenarios speak of five patients with a known history. It also stops the
test backend's container for a moment, near the end, and starts it again. It leaves today's
made-up entries behind; `./start-over` removes them.

Each ends with exit code 0 only when everything it ran passed, and says what it did not run. A
check that is red is red: nothing is tried twice, and nothing is marked as expected to fail.

`./check chart-alerts` alone has a third ending. Its checks were written before what they check is
built. Those that wait are on `chart-alerts/pending.json`, are left out and are named at the end;
while any is there it ends with exit code 2, never 0. `./check chart-alerts pending` runs exactly
those. Plain `./check` runs none of them, and says so.

`./check` refuses to judge a site that was built from other files than the ones in this copy (the
checks and the documents aside): run `./start` first. If the site was built with uncommitted
changes it runs, and says that the result is for no commit.

## Their packages

`checks/package.json` and its lockfile pin the checks' own three packages: the browser driver, the
type checker and Node's types. They are kept here, not at the top of the repository, because the
top needs none: `./start` runs on Docker and git alone, and the site has its own list in `site/`.
`./check` installs them when they are missing. The browser itself is the session's own; nothing
here downloads one. The engine's count of the forms is asked of the engine in `engine/`, whose
packages are installed the first time.

## What holds which scenario

| Scenario          | File                   | What it looks at                                                                                                                |
| ----------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| 1 log in          | `scenarios/01-…`       | The login screen, by hand, for `nurse` and for `admin`; the clinic; the home page                                               |
| 2 the line        | `scenarios/02-…`       | The line, in view without scrolling, on the home and login pages; its link; the app menu on five pages                          |
| 3 find a patient  | `scenarios/03-…`       | The five names and no sixth; Wanjiru's chart                                                                                    |
| 4 her history     | `scenarios/04-…`       | Visits, one form opened, Results; and the five histories on the server                                                          |
| 5 start a visit   | `scenarios/05-to-09-…` | Each of the 19 kinds of visit the form file names; the HIV return kind started                                                  |
| 6 open the form   | `scenarios/05-to-09-…` | The forms list; the form beside the chart, with what is filled in                                                               |
| 7 fill it         | `scenarios/05-to-09-…` | Questions that show and hide, for a woman and for a man; "Save" with questions empty                                            |
| 8 save it         | `scenarios/05-to-09-…` | One request; the server against every answer on the form; the page's words; the new line                                        |
| 9 edit it         | `scenarios/05-to-09-…` | The saved answers; one changed; the old one struck out and still readable; the rest untouched                                   |
| 10 a refused form | `scenarios/10-…`       | The sentence, a reason, nothing to type into, no request; and every other form of the chart's list either opens or says why not |
| 11 no server      | `no-server/11-…`       | The backend's container really stopped                                                                                          |
| 12 "What this is" | `scenarios/12-…`       | Every fact against its source: the module lists, the engine's count, the concepts on the server, the built site                 |
| 13 start over     | `start-over/13-…`      | A patient and a visit entered before the command are gone; the five are as they were made; a chart shows its alert with nothing else run                                       |

Three checks came from the fresh run of 23 Dec 2026 and sit beside the scenarios they touch: 1c
(the clinics offered at login), 4e (no mark of test data on an earlier form, opened) and 11c (a
stopped server is not said to be starting).

## The words and shapes the pages must have

Where the scenarios give the words, the checks use those. Where they leave the shape open, this is
what the checks take a page to be. Whoever builds a page may rely on it.

**The line (scenario 2).** Its four sentences in one element, word for word: "Demonstration.
Made-up data. Not run by AMPATH. Not for patient care." Its link, and the one in the app menu, are
a link (or a button) named exactly "What this is". On the login page the link works before anyone
has logged in.

**A form that is refused (scenario 10).** The list calls the form by AMPATH's own name for it,
"POC Adult Initial Encounter Form v1.8". The panel says "cannot be opened", says "yet", and gives a
reason in a sentence of at least six words without an identifier, a rule or a code of a cause. A
machine cannot tell whether the reason is plain, or right; a person has to read it. "The form did
not open. Could not be read: ..." is not a refusal: it blames the connection.

**No server (scenario 11).** Within 30 seconds, words to the effect that the server "cannot be
reached", "could not be reached" or "is not answering", and `./start`.

**The "What this is" page (scenario 12).**

- A heading "What this is", inside the page's `main`. Closed parts are allowed if they are a
  `details` or a button with `aria-expanded`; the check opens them all.
- Each module and each form is a line of a list or a table (`li` or `tr`), by its full name: a
  module's package name; a form's own name, or its file's name, and always the file's name where
  two files share a form name.
- What a line belongs to is said in the line or in the heading over it: "left out" or "replaced"
  for a module that is not in the site; "refused" for a form that does not open; "save here" for
  one that can be saved; "not on this test server" or "cannot be saved" for one that opens and
  cannot.
- The reason is in the line itself for every module left out and every form refused.
- A form is held to be one that saves here only if every question of it has its concept on the
  test server. One that is said not to, although the server has every concept of it, needs its
  reason in the line.
- The count of forms that open is the forms engine's own. In the chart fewer open, because a form
  whose concepts the test server lacks does not; the page is best told to say both.
- The commit is written with at least its first seven characters, the date as `23 Dec 2026` or
  `2026-12-23`.

**The five patients.** Held to the words of the scenarios and, answer by answer, to
`test-backend/patients.json`. The HIV return kind of visit is "Adult HIV Return Visit". A viral load counts as suppressed below 1,000 copies a millilitre; no
clinician has confirmed that line for this purpose. Viral load and CD4 are looked for as numbers
under concepts with those names, anywhere in the three visits: AMPATH's adult return form orders
those tests and has no question for their results, so the made-up data keeps them beside it.

## What they do not check

- Anything on a Mac, and how long anything takes.
- The keyboard and screen readers in the chart around the form.
- Whether the clinical content is right, or whether a reason reads plainly.
- That the "What this is" page fits one screen: it is held to be one page.
- That the forms list holds every HIV form: the scenarios do not give the list. The checks hold
  the ones the scenarios name, some that are plainly not HIV forms, and `forms/forms.json`.
- No fault has been planted against these checks yet.
