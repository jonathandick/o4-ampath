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

## The mend

`./start-over` makes the copy again: after `./start` it runs `reports/chart.sh`, as it is, so
AMPATH's programs run unchanged.

Remaking was chosen over only saying so: a reset that leaves every chart with an error notice is
not the starting state a person asked for, and the command that mends it can be run without a
question to anybody.

What it costs, and where it does not apply:

- The reset takes longer: `reports/chart.sh` took a little over two minutes here.
- It brings back the fifteen "Reportline" patients, also for someone who never ran
  `reports/chart.sh`. The five "Sample" patients are as before.
- `./start` and `./start-over` otherwise need only Docker and git; `reports/chart.sh` needs Node
  22.18 or later, and the first time the engine's packages and AMPATH's public ETL repository.
  Without a new enough Node the reset ends well, and its last line says that the chart's alerts
  have nothing to read and what to do. If `reports/chart.sh` stops, the last line says so and the
  command ends with exit code 1.
- `./start` on a new computer is not changed: there `reports/chart.sh` is still run by hand.

## The form that came with the made-up patients

While `reports/chart.sh` makes its patients, this repository's record-maker
(`reports/step-1a/make-records.mjs`) publishes a test form, "POC ANC Encounter Form v1.1 (AMPATH
test data)", to save one antenatal visit in it. It stayed published, so the chart's forms list
offered a form that the distribution does not. This is older than the mend above: on `a6916ba`,
`reports/chart.sh` run by hand turned check 6a ("every one and no other") red. The mend made
`./check` meet it.

The record-maker now unpublishes and retires that form once the chart's records are made, and on a
later run if it finds them made already. The visit saved in it stays. The reports' own runs, on
their own throwaway backend, are as before.
