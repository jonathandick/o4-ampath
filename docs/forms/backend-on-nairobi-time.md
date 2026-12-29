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

- **The screen suite was not run on Nairobi time.** It uses no backend. The browser suite was; see
  "The browser suite" below.
- **The command leaves the computer that runs the tests on its own zone** (UTC here). A clinic's
  computer is on Nairobi time. The first run was also made once with `TZ=Africa/Nairobi` set for the
  tests: 154 passed, the same six left out. That was not repeated after the mending.
- **The data already in the test backend's images was written on UTC.** Started on Nairobi time, the
  server reads those times as Nairobi's, so three hours earlier than they were written. A real
  server's data was written on its own clock.
- `s10-Mb-clock` is pending on UTC too, so it was not run here.
- A passing test is not proof that nothing depends on the zone: a test sees only what it looks at,
  at the hours its made-up data uses.

## The browser suite

Run on 28 Dec 2026 between 22:27 and 23:15 UTC (from 01:27 on 29 Dec in Nairobi), with made-up data
only. From `engine/`:

```sh
npm run check:forms-browser:nairobi
FORMS_BROWSER_TIMEZONE=America/New_York npm run check:forms-browser:nairobi
```

It resets the backend, starts it on Africa/Nairobi as above, and runs the browser suite's checks as
they are, with the browser on Africa/Nairobi, or on the zone named. It first prints the zone the
application server, the database and the browser each report. A check that names its own zone for
the browser keeps it. The computer running the tests stayed on UTC. **It throws away what was saved,
and leaves the backend on Nairobi time.**

### What came out

| Server  | Browser          | Passed | Failed | Pending, not run |
| ------- | ---------------- | ------ | ------ | ---------------- |
| UTC     | UTC              | 129    | 0      | 8                |
| Nairobi | Africa/Nairobi   | 121    | 8      | 8                |
| Nairobi | America/New_York | 121    | 8      | 8                |

Ten tests in all failed on Nairobi time and passed on UTC. No check and no product code was changed.
The ten are on `engine/e2e/forms-browser/known-on-nairobi.json`, each with the browser zones it failed
with; the Nairobi command leaves those out, names them, and exits 2.

**How they were sorted.** A test stops at its first failed line. So a throwaway copy of each of the
ten was run with only the expected day, hour or instant corrected for the zone, with each of the two
browser zones. All ten passed whole, and the copies were deleted.

### 1. The product is wrong

**None found** by these runs.

### 2. The check assumes UTC, or that the browser is on the server's zone; the product is right

With the browser on Nairobi and with it on New York:

| Test                     | Its message (expected, then what was got)                                                           | What the check assumes                                                                                  |
| ------------------------ | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `s8-browser-Hd`          | `toEqual`: `["2026-12-26"]`, got `["2026-12-25"]`                                                   | reads a result date's day in UTC; 00:00 in Nairobi is the evening before                                |
| `s8-browser-Zd-UTC`      | `toEqual`: `1797292800000` (15 Dec 00:00 UTC), got `1797282000000` (3 h earlier)                    | the day is held at 00:00 UTC; it is held at 00:00 by the server's clock, as the backend suite now holds |
| `s8-browser-Zd-Nairobi`  | the same                                                                                            | the same                                                                                                |
| `s8-browser-Zd-New-York` | the same                                                                                            | the same                                                                                                |
| `s9-browser-Ka`          | `toContainText`: "this visit was ended at 22:49", got "… at 01:49" (New York run: 23:04, got 18:04) | the screen says the hour in UTC; it says it by the browser's clock                                      |
| `s9-browser-Kc`          | `toContainText`: "This visit was ended at 22:49", got "… at 01:49" (New York run: 23:04, got 18:04) | the same                                                                                                |

With the browser on Nairobi only:

| Test            | Its message                                                                                                      | What the check assumes                                               |
| --------------- | ---------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| `s9-browser-Ea` | `toContainText`: "Last value: 64, from Adult return visit (AMPATH test data), 29 Sep 2026", got "…, 30 Sep 2026" | an earlier value's day is its UTC day; the screen says the browser's |
| `s9-browser-Eb` | `toContainText`: "Last value: 64, 29 Sep 2026", got "Last value: 64, 30 Sep 2026"                                | the same                                                             |

With the browser on New York only:

| Test             | Its message                                                   | What the check assumes                                           |
| ---------------- | ------------------------------------------------------------- | ---------------------------------------------------------------- |
| `s10-browser-Aa` | `toBe`: `"2026-12-28"`, got `"2026-12-29"`                    | the day as the server writes the saved time is the browser's day |
| `s6-browser-Wa`  | `toEqual`: the pulse dated `"2026-12-28"`, got `"2026-12-29"` | the same                                                         |

### 3. Cannot tell

**None.**

### Since: the ten corrected (29 Dec 2026)

Each of the ten now works out the day, hour or instant it expects from the zone the server says it
is on and the zone the browser says it is on; nothing else they assert changed, and no product code.
The earlier values of `s9-browser-Ea` and `-Eb` are made at 22:30 UTC whenever they are run, so
they do not turn with the hour. `engine/e2e/forms-browser/known-on-nairobi.json` is empty. The
tables and lists above are what the runs of 28 December found.

Run on 29 Dec 2026 between 05:45 and 06:35 UTC, with made-up data only:

| Server  | Browser          | Passed | Failed | Pending, not run |
| ------- | ---------------- | ------ | ------ | ---------------- |
| UTC     | UTC              | 129    | 0      | 8                |
| Nairobi | Africa/Nairobi   | 129    | 0      | 8                |
| Nairobi | America/New_York | 129    | 0      | 8                |

One more run, with the browser on Pacific/Honolulu (ten hours behind UTC, still the 28th there):
125 passed, 4 failed. The ten passed. The four are `s10-browser-Ab`, `s5-browser-19-filled-saved`,
`s5-browser-19a-list` and `s5-browser-19d-too-old`: each makes a record at 09:00 or 09:10 UTC and
expects the screen to say that day, and a browser more than nine hours behind UTC says the day
before. They were not changed, and they are on no list.

### A laptop set to the wrong zone

No failure, and what the checks ask for, but worth knowing. With the server on Nairobi and the
browser on New York, the screen speaks by the laptop's clock. In the New York run a visit ended at
02:04 on the clinic's clock was said to have ended "at 18:04". `s10-browser-Aa`'s form said it would
be dated 28 December, and the server then held the saved time as 29 December, Nairobi's day. The
instant saved was right. Whether the screen should warn of such a laptop, or speak by the server's
clock, is a design question that nothing here decides.

### What these two runs do not show

- **Only one hour of the day.** What fails depends on whether it is the same day in the two zones.
  `s9-browser-Ea` and `-Eb` passed the New York run, made while New York and UTC had the same day;
  from 00:00 to 05:00 UTC they do not, and these two may then be red there. They are listed only for
  the browser they were seen to fail with. No run was made in Nairobi's working hours.
- The eight pending tests were not run. `s10-browser-Kb` and `-Kc`, two of them, still expect the
  hour a visit ended in UTC.
- A browser on UTC against the Nairobi server was not run as a whole (three tests name their own
  zone, UTC among them).
- A passing test is not proof that nothing depends on the zone.
