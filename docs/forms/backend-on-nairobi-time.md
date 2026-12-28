# The backend suite on Nairobi time

Run on 28 Dec 2026, on one computer, with made-up data only. AMPATH's servers are on Africa/Nairobi
(UTC+3). Every test server of ours ran on UTC, and two real faults went unseen because of it.
No clinician has checked anything here.

## The command

From `engine/`:

```sh
npm run check:forms-backend:nairobi
```

It resets the test backend, starts it with the application server and the database both on
Africa/Nairobi (`engine/openmrs/docker-compose.nairobi.yml`, which changes the zone and nothing
else), asks both which zone they are on, and runs the backend suite as it is. **It throws away what
was saved, and leaves the backend on Nairobi time.** `harness/reset.sh` brings it back to UTC.

## What came out

| Run                                         | Passed | Failed | Left out                   |
| ------------------------------------------- | ------ | ------ | -------------------------- |
| UTC (`check:forms-backend`)                 | 160    | none   | 1 pending                  |
| Nairobi, every test that is not pending     | 154    | 6      | 1 pending                  |
| Nairobi (the command, with its list of six) | 154    | none   | 1 pending, 6 known to fail |

The six are listed in `engine/e2e/forms-backend/known-on-nairobi.json`, which only the Nairobi
command reads. `CHECK_FORMS_ONLY=pending npm run check:forms-backend:nairobi` runs exactly those
six; all six were red.

A failed test stops at its first wrong line. To see what was behind that line, a throwaway copy of
the six was run with that one expectation changed to allow Nairobi's answer. All six then passed.
No check in the repository was changed.

## 1. The product is wrong on such a server: one

**`s7-date-on-time`**: a day answered on a concept the server holds with a time is sent as that day
at 00:00:00, on one held as a day as that day alone; read back as the day, sent again by no edit
that leaves it, and changed alone.

```
expected [ '2026-12-02T03:00:00.000+0300' ] to deeply equal [ StringMatching{…} ]
```

The question asks for a day, and the server's concept holds a date with a time. The engine sends
the day as 00:00 **UTC** (`daySent`, in `engine/packages/forms/src/save/plan.ts`), so a server on
Nairobi time holds **03:00** on that day.

What a user would see: in our form, the right day. It reads back as the day, an edit that leaves it
alone sends nothing, and it can be changed. But the record holds 03:00, so anything that shows that
answer with its time (another screen of the record, a report) would show 03:00, a time nobody
entered. An answer saved this way and one saved as midnight by another program would not be equal
when compared to the minute. No other screen or report was looked at.

## 2. The check assumes UTC, the product is right: five

Each expects a day with no time to be held at 00:00 UTC. The server holds it at 00:00 by its own
clock, which is the day the user entered. The engine's own comparison says the save is the same.

| Test                  | What it does                                                |
| --------------------- | ----------------------------------------------------------- |
| `s3-1-saved`          | case 1 saved new: the one encounter, dated as entered       |
| `s3-2-saved`          | case 1b saved new, the same                                 |
| `s3-3-saved`          | case 2 saved new, the same                                  |
| `s3-16-date`          | case 2, the date alone changed: every answer is saved again |
| `s5-P2-provider-date` | the provider changed with the date, in one request          |

The messages (the two numbers are instants in milliseconds, three hours apart):

- `s3-1-saved`, `s3-2-saved`, `s3-3-saved`: `expected 1797800400000 to be 1797811200000`
- `s3-16-date`, `s5-P2-provider-date`: `expected 1797714000000 to be 1797724800000`

## 3. Cannot tell: none

## What this does not show

- **Only the backend suite was run.** No screen and no browser was tried on such a server.
- **The command leaves the computer that runs the tests on its own zone** (UTC here). A clinic's
  computer is on Nairobi time. The command was also run once with `TZ=Africa/Nairobi` set for the
  tests: 154 passed, the same six left out. The six were not run that way.
- **The data already in the test backend's images was written on UTC.** Started on Nairobi time, the
  server reads those times as Nairobi's, so three hours earlier than they were written. A real
  server's data was written on its own clock.
- `s10-Mb-clock` is pending on UTC too, so it was not run here.
- A passing test is not proof that nothing depends on the zone: a test sees only what it looks at,
  at the hours its made-up data uses.
