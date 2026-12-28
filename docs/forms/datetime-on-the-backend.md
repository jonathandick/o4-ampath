# A date with a time, on the Docker backend

What `datetime-build-progress.md` left untried: a save on a real server. **The digits came back
as entered in every case tried.** The engine was not changed. All data was made up.

## What was tried

- The form: pre-operation checklist v1.0. Its three date-and-time questions are `timeGiven`,
  `regularMedicationTimeGiven` and `timeArrivedReception`. The server holds all three concepts
  as "Datetime".
- The backend: the pair in `engine/openmrs/docker-compose.yml`, started fresh.
- The calls: the engine's own `planSave`, `planEdit`, `readAnswers` and `compareSaved`, and the
  data layer's `createEncounter`, `editEncounter` and `readEncounter`, from a short script that
  is not kept. The values as stored were read with the script's own REST requests. The screen
  was not used.
- Test data the fresh backend lacked: `harness/forms-count-concepts.mjs` was run. It leaves out
  two concepts this form names, so the script made them: `2717eead-…` as Coded with the form's
  answers, and `943dd63b-…` as Text. Neither is one of the three.

## The zones

| Run | Backend (`date` in its container) | Session (the script's process) |
| --- | --------------------------------- | ------------------------------ |
| 1   | UTC                               | UTC                            |
| 2   | Africa/Nairobi (+03:00)           | Africa/Nairobi                 |
| 3   | Africa/Nairobi (+03:00)           | America/New_York (−05:00)      |

The database's own zone was `SYSTEM`, which was UTC, in all runs. The REST session
(`GET /session`) states no time zone. For runs 2 and 3 the backend was restarted with `TZ` set
by a second compose file kept outside the repository.

## What the server stores

The engine sends `YYYY-MM-DDTHH:MM:00` with no zone. The REST API returns the same digits with
the backend's own offset added.

| Entered            | Sent                  | Returned, backend UTC          | Returned, backend Nairobi      | Read back by the engine |
| ------------------ | --------------------- | ------------------------------ | ------------------------------ | ----------------------- |
| `2026-12-20T08:15` | `2026-12-20T08:15:00` | `2026-12-20T08:15:00.000+0000` | `2026-12-20T08:15:00.000+0300` | `2026-12-20T08:15`      |
| `2026-12-20T13:47` | `2026-12-20T13:47:00` | `2026-12-20T13:47:00.000+0000` | `2026-12-20T13:47:00.000+0300` | `2026-12-20T13:47`      |
| `2026-12-20T07:05` | `2026-12-20T07:05:00` | `2026-12-20T07:05:00.000+0000` | `2026-12-20T07:05:00.000+0300` | `2026-12-20T07:05`      |
| `2026-12-20T00:05` | `2026-12-20T00:05:00` | `2026-12-20T00:05:00.000+0000` | `2026-12-20T00:05:00.000+0300` | `2026-12-20T00:05`      |
| `2026-12-19T23:55` | `2026-12-19T23:55:00` | `2026-12-19T23:55:00.000+0000` | `2026-12-19T23:55:00.000+0300` | `2026-12-19T23:55`      |
| `2026-12-20T00:00` | `2026-12-20T00:00:00` | `2026-12-20T00:00:00.000+0000` | `2026-12-20T00:00:00.000+0300` | `2026-12-20T00:00`      |

In each run:

- Each save compared the same (`compareSaved`).
- Each saved encounter, opened again with nothing changed, planned nothing.
- One time edited (`08:15` to `16:32`): the edit replaced that one value, the server took it,
  and the other two stayed.
- Edits across midnight (`00:05` on the 20th to `23:59` on the 19th, and `23:55` on the 19th to
  `00:01` on the 20th): taken, and the day and the digits came back as entered.

In the database `value_datetime` holds the digits as entered (seen for the values saved in runs
2 and 3).

## One thing to know

The values saved in run 1, read again with the backend on Nairobi time, gave the **same digits
with `+0300`** in place of `+0000`. The server keeps the clock digits, not a moment. So the
engine, which reads the digits, is unaffected by the backend's zone. Another reader that takes
the returned text as a moment would read a value as a different moment after the server's zone
changed.

## Not tried

- The screen in a browser, with this form on this backend.
- Maternity admission v1.2 and CWC follow up v1.1.
- A browser session in another zone. The session zones above are the zone of the process that
  ran the engine.
