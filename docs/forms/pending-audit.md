# The pending lists, entry by entry

28 December 2026, on main at `8e056ed`. Every check on every pending list was run **alone**, by its
own name, on made-up data; those that need a server ran on the engine's Docker test backend, reset
just before. Nothing was taken off a list, put on one or changed.

**28 entries: 5 are leftovers, 22 are red because the thing is not built, 1 is red for another
reason.**

- **Leftovers, to come off:** `time-hold`, `time-plan-never-silent`, `time-edit-never-silent`,
  `sweep-pre-operation-checklist-clinical-form-v1-0`, `sweep-maternity-admission-form-v1-2`.
- **Red for another reason:** `in-plan-pre-operation-checklist-clinical-form-v1-0`. The time is
  kept; the check wants the text exactly as given and the plan adds the seconds.
- **No `holder-…` entry is on any list.** The holder's six checks (five in the core suite, and
  `holder-screen-heading`) were run and are green.

## The table

"Green" is a leftover. "Not built" is red for what the check is there to hold. The lists are
`engine/e2e/<list>/pending.json`; `forms (backend)` is an entry of the `forms` list marked for the
backend suite.

| Entry                                                | List            | Verdict      | Why                                                                                                                                                  |
| ---------------------------------------------------- | --------------- | ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `time-hold`                                          | forms           | **green**    | A date with a time is built, so the made-up form opens and its time is planned, which the check allows                                               |
| `time-plan-never-silent`                             | forms           | **green**    | The plan has the time                                                                                                                                |
| `time-edit-never-silent`                             | forms           | **green**    | The edit carries the new time                                                                                                                        |
| `sweep-pre-operation-checklist-clinical-form-v1-0`   | forms           | **green**    | Its three dates with a time are planned whole                                                                                                        |
| `sweep-maternity-admission-form-v1-2`                | forms           | **green**    | Its two dates with a time are planned whole (at the core, which does not know that one of the two concepts holds a date only)                        |
| `in-plan-pre-operation-checklist-clinical-form-v1-0` | forms           | other reason | Given `2026-12-21T10:30`, planned `2026-12-21T10:30:00`, for all three questions: nothing is lost, and the check compares the text letter for letter |
| `s9-Za-visit-words`                                  | forms           | not built    | S10-Ma: the hour a visit began is said by the server's clock (01:00) and not by the browser's (04:00 in Nairobi)                                     |
| `s10-Fd-report`                                      | forms           | not built    | S10-Fd: the report has no line for the place, provider or date that O4 fills by itself                                                               |
| `s10-Cc-report`                                      | forms           | not built    | S10-Cc: the report has no line for a second question of the encounter's place, provider or date                                                      |
| `s10-Pa-sgbv`                                        | forms           | not built    | S10-Pa: one missing concept is said on 84 lines and not on one                                                                                       |
| `s10-Pa-five`                                        | forms           | not built    | S10-Pa: six of one kind stay six lines                                                                                                               |
| `s10-Mb-clock`                                       | forms (backend) | not built    | S10-Mb: an answer recorded at 01:00 UTC is read in New York as that day and not as the day before                                                    |
| `s9-screen-Za-visit-words`                           | forms-screen    | not built    | S10-Ma, on the screen, New York                                                                                                                      |
| `s10-screen-Ma-Nairobi`                              | forms-screen    | not built    | S10-Ma, on the screen, Nairobi                                                                                                                       |
| `s10-screen-Ac`                                      | forms-screen    | not built    | S10-Ac: the saved line does not end with the day a form was dated ("Dated 21 Dec 2026.")                                                             |
| `s10-screen-Jc`                                      | forms-screen    | not built    | S10-Jc: what the server holds otherwise is said with ids and not with the question's label                                                           |
| `s10-screen-Kb`                                      | forms-screen    | not built    | S10-Kb: after a visit was ended, the sentence on asking for it to be opened again is missing                                                         |
| `s10-screen-Kc`                                      | forms-screen    | not built    | S10-Kc: after a save refused because the visit was ended, the buttons that open a panel stay open to press                                           |
| `s10-screen-Kc-press`                                | forms-screen    | not built    | S10-Kc: one button pressed, the other stays open to press                                                                                            |
| `s9-browser-Ea-two-kinds`                            | forms-browser   | not built    | An earlier value is looked for in encounters of the form's own kind only, so a height from triage is not shown on the adult return form              |
| `s10-browser-Ac`                                     | forms-browser   | not built    | S10-Ac, in the site                                                                                                                                  |
| `s10-browser-Jc`                                     | forms-browser   | not built    | S10-Jc, in the site                                                                                                                                  |
| `s10-browser-Kb`                                     | forms-browser   | not built    | S10-Kb, in the site                                                                                                                                  |
| `s10-browser-Kc`                                     | forms-browser   | not built    | S10-Kc, in the site                                                                                                                                  |
| `s10-browser-Ma-New-York`                            | forms-browser   | not built    | S10-Ma, in the site: 01:00 and not 20:00 of the day before                                                                                           |
| `s10-browser-Ma-Nairobi`                             | forms-browser   | not built    | S10-Ma, in the site: 01:00 and not 04:00                                                                                                             |
| `s10-browser-Mb-New-York`                            | forms-browser   | not built    | S10-Mb, in the site: the box shows the server's day                                                                                                  |
| `fc-builds-line`                                     | form-checker    | not built    | No line outside `engine/` runs the form checker over every form file                                                                                 |

The lists of `form-dialects` and of the chart's alerts (`checks/chart-alerts/pending.json`) are empty.

## Where each thing not built is ruled

- **The rows S10-Ac, Cc, Fd, Jc, Kb, Kc, Ma, Mb and Pa** (20 entries): the design note, section 22j,
  gives them to sprint 11; the rows themselves are in sprint 10's amendment. **Neither page is in this
  repository**, so this was read from the lists' own words and the checks' opening lines, not from the
  ruling. What each row asks is in its check.
- **`fc-builds-line`:** `specs/form-checker-rulings.md`, B4: the line goes in `./start`, after the
  planted faults.
- **`s9-browser-Ea-two-kinds`: not ruled.** Its entry says that no build is planned and that it is for
  an architect. It will stay until somebody decides whether an earlier value may come from another
  kind of encounter.

## The leftovers and the one odd entry

The hold for a date with a time (`nested-groups-finding.md`, section 7) was overtaken by its build.
`datetime-build-progress.md` says that these five turned green and were left on the list as the hold's.
They hold after the build too, by their own words, so they are worth having in the ordinary run, where
today a fault they catch would be seen by nobody.

`in-plan-pre-operation-checklist-…` cannot turn green by more building. Either the check compares a
moment as `sweep-pre-operation-checklist-…` does, which is green on the same form, or it is dropped as
held by that one. That is a checks sitting's to decide.

## Seen beside the lists

`engine/README.md`, "What to expect", still says 16 pending for the core suite and 8 for the screen
suite. The lists hold 11 and 7 (and 1 for the backend suite, 8 for the browser suite and 1 for the
form checker, as it says). It was not changed here.

## How it was run

- Core and backend: `npx vitest run --config e2e/<suite>/vitest.config.ts -t '<id>: '`.
- Screen and browser: `npx playwright test -c e2e/<suite>/playwright.config.ts --grep '<id>: '`, one
  after another: two at once fight over the page's server, and a run that failed for that was run
  again.
- `fc-builds-line`: `node --test checks/form-checker/the-builds-line.test.ts`.

Each red was read, not only counted: the verdict is from what the check wanted and what it got. A red
check stops at its first failure, so what comes after it in the same check was not seen.
