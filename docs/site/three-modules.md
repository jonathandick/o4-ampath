# AMPATH's pharmacy, laboratory and procedures modules, tried in the site

Tried on 28 Dec 2026 on this repository's test backend, with made-up data, in a browser. Nothing
was mocked. AMPATH's and OpenMRS's packages are compiled as published; none was changed. No
clinician has checked anything here.

## In five lines

1. **All three build** and their first pages draw, for the administrator.
2. **A prescription or lab order written in the chart does reach the module's list** (the lab one
   only after a setting that was tried in the browser and not kept).
3. **None can be acted on.** Opening a row makes the list vanish, with no error shown. Nothing can
   be dispensed, picked up, resulted or approved.
4. **The cause is another AMPATH module**, the health-authority workflow one
   (`@ampath/esm-dha-workflow-app`), which does not build here. All three ask for its settings.
5. **All three are still in on this branch**, because no other screen was seen to break. Whether
   screens that stop half-way belong in the demonstration is a choice still to be made.

## Versions

| Module                       | Version        | Why this one                                                                      |
| ---------------------------- | -------------- | --------------------------------------------------------------------------------- |
| `@ampath/esm-dispensing-app` | 1.11.2-next.50 | Highest published; what AMPATH's tag "next" points to                             |
| `@ampath/esm-laboratory-app` | 1.6.1          | Highest published; AMPATH's "latest". 1.6.1-next.46 came out later and is untried |
| `@ampath/esm-procedures-app` | 4.1.0          | Highest published; AMPATH's "latest". 4.0.1-next.43 came out later and is untried |

Each built with the pinned framework (11.0.0) once the libraries it imports without declaring
were listed in `site/modules.json`. No site setting was added: the values in AMPATH's public
settings file for these modules either equal the module's own default or name things this test
backend does not have. None of the three adds a section to the patient's chart. The chart's
"Procedures" entry is OpenMRS's own, not AMPATH's.

## Pharmacy (dispensing)

| Screen or step                                 | What happens                                                                   |
| ---------------------------------------------- | ------------------------------------------------------------------------------ |
| "Dispensing" in the app menu (top right)       | There, for administrator and nurse                                             |
| The Pharmacy page                              | Draws                                                                          |
| A prescription written and signed in the chart | Listed under "Active prescriptions" (not under "Search" until a name is typed) |
| "Fill prescription", choose a patient          | Opens that patient's order basket                                              |
| Open the prescription                          | **The whole page goes blank.** No error                                        |
| Dispense, pause, close, history                | Cannot be reached                                                              |

[Written in the chart](three-modules/dispensing-prescription-written-in-chart.png),
[in the pharmacy's list](three-modules/dispensing-list-with-prescription.png),
[after opening it](three-modules/dispensing-prescription-open.png),
[the app menu](three-modules/dispensing-app-menu.png),
[the page before](three-modules/dispensing-page-empty.png),
[Fill prescription](three-modules/dispensing-fill-prescription.png).

## Laboratory

| Screen or step                         | What happens                                                                                     |
| -------------------------------------- | ------------------------------------------------------------------------------------------------ |
| "Laboratory" in the left menu          | There for the administrator. **Not for the nurse**                                               |
| The Laboratory page, as built          | Draws, and says **"Error loading lab requests"**: the server has no order type AMPATH's lab uses |
| A lab order written in the chart       | Saved, as the server's ordinary "Test Order"                                                     |
| The same page, pointed at "Test Order" | The order is on the worklist and counted                                                         |
| Open the order                         | **The list vanishes.** No error                                                                  |
| Pick up, enter results, approve        | Cannot be reached                                                                                |
| "Add test order", choose a patient     | Opens that patient's order basket                                                                |

[As built](three-modules/laboratory-page-empty.png),
[the order in the chart](three-modules/laboratory-order-written-in-chart.png),
[the worklist](three-modules/laboratory-worklist-with-order-type-set-in-browser-only.png),
[after opening it](three-modules/laboratory-order-row-open.png),
[the nurse's menu](three-modules/home-menu-nurse.png),
[Add test order](three-modules/laboratory-add-test-order.png).

## Procedures

| Screen or step                    | What happens                                                                                    |
| --------------------------------- | ----------------------------------------------------------------------------------------------- |
| "Procedures" in the left menu     | There for the administrator. **Not for the nurse**                                              |
| The Procedures page, as built     | Draws, with "No procedure requests found" (the server refuses the question: no such order type) |
| Ordering a procedure in the chart | Not possible: there is no procedure order type to order under                                   |
| The page, pointed at "Test Order" | The lab order above shows in the list (only to see the screen; it is no procedure)              |
| Open a row                        | **The list vanishes.** No error                                                                 |

[As built](three-modules/procedures-page-empty.png),
[with a row](three-modules/procedures-list-with-order-type-set-in-browser-only.png),
[after opening it](three-modules/procedures-order-row-open.png).

"Pointed at Test Order" means the site's settings file was altered in the test browser only. It
is not AMPATH's value and it is not in the site.

## What is missing, by name

- **The module `@ampath/esm-dha-workflow-app`.** Each of the three reads billing settings from it.
  A module's settings arrive only when that module has been loaded, so the screen waits for ever.
  This was read in the modules' and the framework's source and fits what was seen; it was not
  proved by putting the module in.
- **Order types** `53eb4768-1359-11df-a1f1-0026b9348838` (AMPATH's laboratory order) and
  `2315ab24-9a4e-4b36-b189-8e74d2c77394` (procedure order).
- **Privileges** "O3 View Labs Dashboard" and "O3 View Procedures Dashboard". They are not on the
  server at all, so only the administrator, who passes every check, sees the two menu links.
- **Concepts**, which would probably matter once rows open (not reached): the reasons for
  substituting a drug (`89d1a103-a154-4f73-b6bf-6a2822f55946`) and the units of a procedure's
  duration (`52e8a934-d57c-4ef0-9fb7-7c15d816b723`).
- Billing, queues and AMPATH's report server were not reached, so nothing is said of them.

## The site's checks

With all three in, `./check` passed: 54 of 54 scenario checks and 9 of 9 quick ones. No check was
changed. Those checks do not open these three modules' screens. The chart's alerts checks and a
start from a clean folder were not run.

## What would be tried next

1. Another published version of the workflow module, or of these three from before they asked for
   it. Neither was tried.
2. The two order types and two privileges as made-up test data. They would not be enough alone:
   rows would still not open.

## What this corrects

`site/LEFT-OUT.md` said these three had "nothing behind them on the test backend", and
[the image trial](../trials/ampath-backend-image.md) said dispensing and laboratory have the
addresses they call already answering here. The addresses do answer. That does not make the
screens work: the trial read addresses and opened no screen.
