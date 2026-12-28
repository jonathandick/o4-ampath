# A reset and the chart's alerts

Made-up data only. Seen on 28 Dec 2026, on the commit `a6916ba`.

## What happens

The chart's alerts are not worked out from the record the chart shows. They are worked out from a
**copy** of it, in a database of its own (the service `replica`), by AMPATH's own programs, which
`reports/chart.sh` runs unchanged. The time of the copy is one row in `etl.o4_copy`, and the
stand-in for AMPATH's report server answers only when that row and the summary table are there.

`./start-over` removes every volume of the test backend (`docker compose ... down --volumes`):
the record, the files of the server, and `replica-data`, which holds the copy. Then it runs
`./start`, which starts the replica empty and loads the five patients. `./start` never takes a
copy, so after a reset there is none until `reports/chart.sh` is run by hand. `./check` begins
with `./start-over`, so it leaves the same state.

`reports/chart.sh` also makes fifteen more made-up patients (family name "Reportline"), on whom the
alerts' rules are tried. A reset throws them away too.

## What a person trying the site sees then

On the chart of any patient, for example Wanjiru Sample:

- no alert line and no pop-up;
- AMPATH's module's own error notice: "Error Getting Reminders", "An error occurred while fetching
  patient reminders";
- the site's grey line: "Demonstration on a stand-in server, made-up data. No copy of the record
  has been taken on this computer, so no reminder can be worked out: run reports/chart.sh."

Nothing reads as "no reminder". `./check chart-alerts`, run in that state, ended with 3 of 48
checks green.
