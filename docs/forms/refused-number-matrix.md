# A changed number beside a diagnosis or a test: what the server refuses, and what it keeps

Met while building the stop of section 17 of `nested-groups-finding.md`. Made-up data only, on the
Docker test backend, through the engine's own `planEdit` and `editEncounter`. No provider is changed
in any row. The engine's screen and panel were not run.

The saved encounter holds a pulse of 80, one diagnosis and one test order, dated today. The form is
made up of the slice of sprint 6 with the lab order form's test question beside it. "Number" is the
pulse changed to 90; "diagnosis" is the held one replaced by another; "test" is the held order
struck and another added; "date" is three days earlier. Each row is 5 new encounters.

| Changed in one edit           | Refused | Answer | What was kept of the refused edit       |
| ----------------------------- | ------- | ------ | --------------------------------------- |
| number, diagnosis             | 5 of 5  | 400    | nothing                                 |
| number, diagnosis, test       | 5 of 5  | 400    | the held order is struck                |
| date, number                  | 0 of 5  |        |                                         |
| date, number, diagnosis       | 5 of 5  | 400    | nothing                                 |
| date, number, test            | 5 of 5  | 500    | the date changed, the held order struck |
| date, diagnosis, test         | 0 of 5  |        |                                         |
| date, diagnosis               | 0 of 5  |        |                                         |
| date, number, diagnosis, test | 5 of 5  | 400    | the date changed, the held order struck |

In every refused row the server's words were "Editing the fields [valueNumeric] on Obs is not
allowed". For each 400 the data layer's `send` sets `nothingRecorded`.

## To run it again

`refused-number-matrix.check.ts`, beside this page, borrows the support of the engine's backend
checks, so it runs from among them. With the Docker test backend up (`engine/harness/reset.sh`), from
`engine/`:

```
cp ../docs/forms/refused-number-matrix.check.ts e2e/forms-backend/checks/zz-matrix.check.ts
npx vitest run --config e2e/forms-backend/vitest.config.ts zz-matrix --silent=false --disableConsoleIntercept
rm e2e/forms-backend/checks/zz-matrix.check.ts
```

Each line starting `ROW` is one row of the table. A plan that stops an edit which adds a test and
also strikes one, or changes the date, ends the run at such a row: check out the commit that added
this page to run it as it was run.
