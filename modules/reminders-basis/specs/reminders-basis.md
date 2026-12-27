# The grey line above AMPATH's reminders

A small module of this distribution. It draws one plain grey line on every page of the patient chart, above the lines of AMPATH's own reminders module. It is not a reminder.

**Its acceptance scenarios are scenarios 3, 4, 6 and 7 of `docs/design/chart-from-the-replica.md`, part 8,** approved by the project owner on 27 December 2026 with the place chosen (way A: this line). The checks that hold it are `ca3-said`, `ca3-not-a-reminder`, `ca6-said`, `ca7-no-table-said` and `ca7-no-visit-said` (`docs/chart-alerts/checks.md`).

## What it says

| When                                                    | The line                                                                                                                                                         |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A copy less than a day old                              | Demonstration on a stand-in server, made-up data. Reminders from a copy of the record taken today at 09:10; 2 of AMPATH’s 25 are worked out here.                |
| A copy a day old or more                                | **Copy of the record 3 days old** (taken on 24 Dec at 09:10): anything saved since is not counted. Demonstration on a stand-in server, made-up data. 2 of AMPATH’s 25 are worked out here. |
| The copy has no HIV visit for this patient              | The same, and: The copy has no HIV visit for this patient.                                                                                                       |
| No copy was ever taken                                  | Demonstration on a stand-in server, made-up data. No copy of the record has been taken on this computer, so no reminder can be worked out: run reports/chart.sh. |
| The stand-in says it could not read the copy            | Demonstration on a stand-in server, made-up data. The copy of the record could not be read just now.                                                             |
| The stand-in is not answering                           | Demonstration on a stand-in server, made-up data. The stand-in is not answering: nothing is known here of the copy of the record.                                |

- The first line is the mockup's with the words "on a stand-in server" added, because scenarios 3 and 4 say that the place chosen says the server is a stand-in. That difference from the mockup is the owner's to judge (the checks' page, question 1).
- The last line is **decided in the owner's place** (the design, "Settled at the first slice", question 4).
- The times are in the reader's own time zone.

## How it knows

It asks the stand-in the one address it answers, the same that AMPATH's module asks, through the foundation's one function for calling the backend, from `src/data/` only. It reads the stand-in's own `o4` block and nothing of the reminders. It holds no clinical logic.
