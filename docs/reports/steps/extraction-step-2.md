# Step 2: the two indexes and the statistics statement change no cell

27 Dec 2026. Step 2 of the plan in "Revision after the measurements" in [the extraction design](../../design/extraction.md) (part 4). **Made-up data only.** No AMPATH server was contacted and AMPATH's report server repository was not opened.

## In plain words

AMPATH's public programs were run on 10,000 made-up patients twice from nothing: once as AMPATH's files give them, and once with three additions: two indexes on **our copy** of the record's tables, and one statement that renews the server's figures about the HIV summary, run between the summary and the monthly program. **Every cell of the five tables the programs write is the same both ways:** flat tables, laboratory, orders, summary and monthly dataset, but for the time each row was written. No column differs, known or new. With the additions, a round that brings the summary up to date takes **about 1 second in place of 8 to 18.** The monthly program's slow state **did not appear either way,** so this sitting does not show that the statement prevents it. The additions edit no line of AMPATH's programs: an index on our copy of a table is not an edit to a program. Whether the replica may carry them is still the project owner's question; nothing of the replica was changed.

"The same" does not mean "right": the known faults are in both builds alike, and an answer struck out alone still stays in the summary both ways.

## What was run

- AMPATH's programs at commit `f2c02d9`, **unchanged**, MySQL 5.7.44 (the same fixed image as before).
- Data: seed 731, 10,000 patients, 202,016 visit records, 8,586,397 answers, **with laboratory answers and orders** (68,060 and 50,614), as in [E2](extraction-e2.md)'s small size. The visits are [E1](extraction-e1.md)'s own; the laboratory rows are added so that no written table is compared empty.
- Two servers, `plain` and `added`, each as E1's `held`: 2 processors, 4 GB (`reports/measure/step2.yml`). 4 processors in the machine. The test backend and the replica's server were stopped first.
- The additions, on `added` only:

```sql
alter table obs add key o4_voided (date_voided);          -- after loading, before the build
alter table encounter add key o4_changed (date_changed);
analyze table etl.flat_hiv_summary_v15b;                  -- after the summary, before the monthly program
```

```sh
(cd engine && npm ci --ignore-scripts)
reports/1a.sh && node reports/measure/labs.mjs && reports/measure/e1.sh seed
node reports/measure/generate.mjs 10000 731 labs      # not `e1.sh make`, which drops the word labs
git checkout reports/step-1a/records.json             # 1a.sh rewrites it
# stop the test backend and the replica's server
reports/measure/step2.sh build plain                  # these two ran side by side
reports/measure/step2.sh build added
reports/measure/step2.sh compare from-nothing
reports/measure/step2.sh rounds plain                 # these two one after the other
reports/measure/step2.sh rounds added
reports/measure/step2.sh compare after-rounds
reports/measure/step2.sh remove
```

## Cells that differ

`reports/measure/compare.mjs`, every row and column but `date_created` of the summary and of the monthly dataset.

| Table                             | Rows, both | From nothing: cells that differ | After the rounds: cells that differ |
| --------------------------------- | ---------: | ------------------------------: | ----------------------------------: |
| `flat_obs`                        |    246,949 |                               0 |                                   0 |
| `flat_lab_obs`                    |     45,340 |                               0 |                                   0 |
| `flat_orders`                     |     50,614 |                               0 |                                   0 |
| `flat_hiv_summary_v15b`           |    246,941 |                               0 |                                   0 |
| `hiv_monthly_report_dataset_v1_2` |  1,110,295 |                               0 |                                   0 |

So there is no column to lay to a fault. The other tables of `etl`: `dates`, the two queues and the empty enrolment table have equal checksums; `flat_log`, the programs' log of when they ran, has as many rows both ways and another checksum, as a log of times would. The summary's and monthly dataset's whole-table checksums differ too, which by the comparison above is the time of writing alone.

The second comparison was not asked for by the design. It is after nine rounds on each server with **the same six changes, stamped with the same moments,** and is where an index would more likely matter, since the rounds search by date.

The known faults that depend on a patient's company (`visit_num`, `prev_clinical_datetime_hiv`, `prev_arv_end_date`, the start dates) did not show as differences: both builds gathered the patients alike. This comparison does not say those columns are correct.

## The rounds

A round here is the three flat files, the listing and the summary; the statistics statement and the monthly program are timed apart. One server timed at a time, the other running and idle. Seconds, three runs each, each with 0.11 s of the database's client in each stage.

|                                             | As the files come | With the additions |
| ------------------------------------------- | ----------------- | ------------------ |
| Nothing changed                             | 17.7, 11.0, 9.1   | 1.2, 0.9, 1.0      |
| One changed answer                          | 9.7, 9.8, 9.0     | 1.1, 1.2, 1.2      |
| One answer struck out alone ⚠ not corrected | 9.2, 8.5, 7.7     | 0.9, 0.9, 1.0      |
| of which `flat_obs`, all nine rounds        | 6.2 to 15.8       | 0.21 to 0.46       |
| of which the summary                        | 0.45 to 0.79      | 0.12 to 0.35       |
| The statistics statement, in each round     | not run           | 0.29 to 0.71       |
| The monthly program, after the round        | 0.17 to 1.38      | 0.15 to 1.21       |

The first runs of "nothing changed" as the files come (17.7, 11.0) are slower than the rest; why was not looked into, a cold store by the look of it. The struck-out answer queues no patient either way.

## The full build and the monthly program's batches

Seconds. **The two builds ran side by side,** each on two processors of its own, so compare them with each other and not with E1's.

| Stage                            | As the files come | With the additions |
| -------------------------------- | ----------------: | -----------------: |
| `flat_obs`                       |             150.5 |              155.9 |
| `flat_lab_obs`, `flat_orders`    |              14.0 |               13.6 |
| Listing the patients             |               2.0 |                1.6 |
| The summary                      |             750.9 |              748.5 |
| The statistics statement         |           not run |                0.2 |
| The monthly program, 100 batches |             480.8 |              474.3 |
| **In all**                       |         **1,398** |          **1,394** |

The monthly program's own report of seconds a batch (whole seconds), from an empty table, no other session looking at that server:

|                | First ten batches   | All 100: least, most, mean of the whole call |
| -------------- | ------------------- | -------------------------------------------- |
| As they come   | 5 4 4 5 4 4 5 5 5 5 | 3, 6, 4.8                                    |
| With the three | 5 4 4 4 5 4 5 5 5 5 | 3, 6, 4.7                                    |

**The slow state (about 12 s a batch at this size in E1) did not appear, with the statement or without.** E1 met it once; E2 did not meet it in six starts and made it on purpose. It was not made on purpose here, so the statement's worth rests on E2.

## Measured beside predicted

| Predicted (part 5 of the revision)                                                     | Measured                                         | Held?                                                                      |
| -------------------------------------------------------------------------------------- | ------------------------------------------------ | -------------------------------------------------------------------------- |
| No cell differs, about four chances in five                                            | None, from nothing and after rounds              | **Yes**                                                                    |
| If any does, in the columns known to depend on company                                 | None did                                         | Not put to the test                                                        |
| The monthly batches take about 2.4 s each, at every start, once the statement is there | 4.7 s, one start; the same without the statement | **No** on the figure. Fast on the one start seen. Why 4.7: not looked into |

The design's condition to change course, a cell changed outside the known columns, **was not met.**

## Not done, and not sure of

- **The 24 definition-page patients.** The design's table names them beside the small size. This sitting was given the small size only; they are not built.
- **One build each way.** One order of rows, one machine. An index could change the order on a server with other figures, and no run here would show it.
- **The monthly time.** 4.7 s a batch beside E1's 2.4 and about 3 in E2's small size with laboratory rows. Two builds side by side and another processor are likely parts of it; not shown.
- **The first batches' own server timings** were lost: the server's history of 80,000 statements held only the end of the monthly call. The batch times are the program's own.
- **The large size** was not tried, and no time here is one AMPATH would see.

**Clock, UTC, 27 Dec 2026:** begun 18:16, the servers removed about 19:04, most of it waiting for builds. Reported cost is not visible to this sitting.
