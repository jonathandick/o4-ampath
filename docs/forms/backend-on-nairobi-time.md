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

## What came out, and what was mended

The first run, on the code as it was: **154 passed, 6 failed, 1 pending** (on UTC: 160 passed, 1
pending). One failure was the product's and five were checks that assumed UTC. Both are mended, and
on 28 Dec 2026 both runs gave **161 passed, 1 pending** (one test is new). The list of tests known
to fail on Nairobi time, `engine/e2e/forms-backend/known-on-nairobi.json`, is empty. Only the
Nairobi command reads it; `CHECK_FORMS_ONLY=pending npm run check:forms-backend:nairobi` runs what
is on it.

### The product's fault: a day on a date-and-time concept

A question asks for a day, and the server's concept holds a date with a time. The engine sent the
day as 00:00 **UTC**, so a server on Nairobi time held **03:00** on that day (`s7-date-on-time`:
`expected [ '2026-12-02T03:00:00.000+0300' ] to deeply equal [ StringMatching{…} ]`). The form read
back the right day, but the record held a time nobody entered. On a server behind UTC it would have
held the evening before.

Now the day is sent as 00:00 with no zone, so the server holds 00:00 by its own clock (`daySent`,
in `engine/packages/forms/src/save/plan.ts`). Reading back changed with it (`dayOf`, in
`compare.ts`): a value at exactly 00:00:00 is the day as written, in any zone; any other instant is
its UTC day, as before. So a record saved the old way, held as 03:00, still opens as its day
(`older-day-instant`, new). **Records already saved keep their 03:00; nothing rewrites them.**

### Checks that assumed midnight UTC

| Test                                      | What it expects now                           |
| ----------------------------------------- | --------------------------------------------- |
| `s3-1-saved`, `s3-2-saved`, `s3-3-saved`  | the past day at 00:00 in the server's zone    |
| `s3-16-date`, `s5-P2-provider-date`       | the changed day at 00:00 in the server's zone |
| `s8-Zd-core`, `s8-Zd`, S8-Zd in a browser | the day sent as 00:00:00 with no zone         |

The last three passed the first Nairobi run: they asked for what the product then did.

## What this does not show

- **Only the backend suite was run on Nairobi time.** No screen and no browser was tried on such a
  server.
- **The command leaves the computer that runs the tests on its own zone** (UTC here). A clinic's
  computer is on Nairobi time. The first run was also made once with `TZ=Africa/Nairobi` set for the
  tests: 154 passed, the same six left out. That was not repeated after the mending.
- **The data already in the test backend's images was written on UTC.** Started on Nairobi time, the
  server reads those times as Nairobi's, so three hours earlier than they were written. A real
  server's data was written on its own clock.
- `s10-Mb-clock` is pending on UTC too, so it was not run here.
- A passing test is not proof that nothing depends on the zone: a test sees only what it looks at,
  at the hours its made-up data uses.
