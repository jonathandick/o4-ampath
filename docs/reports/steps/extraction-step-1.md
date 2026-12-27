# Step 1: a working list with its evidence, both ways side by side

27 Dec 2026. Step 1 of the plan in "Revision after the measurements" of [the extraction design](../../design/extraction.md). An **experiment** under `reports/measure/`; nothing in the product reads it. **Made-up patients only.** AMPATH's programs (public ETL repository, commit `f2c02d9`) were run unchanged, no AMPATH server was contacted, AMPATH's report server repository was not opened, and no OpenMRS backend's software was changed.

**In plain words.** The list is of patients more than 30 days past their return date. It was made twice for 10,000 invented patients: once from AMPATH's own summary table and once from the new way's table. On 31 March 2026 the two lists held the same patients, the same visit and the same return date for each. The new list also says which recorded answer decided each row, so a person can open that visit and check; AMPATH's summary cannot say this. The two differ only where a clerk had struck out one wrong return date: AMPATH's summary went on showing it, and the new way showed the patient's earlier date. Each list took about half a second to make. The list itself is [a page of its first 50 rows](extraction-step-1/working-list.html) (download it and open it in a browser). It is not a clinic's list: the invented visits are spread over ten years, so nearly everyone on it lapsed long ago, and nobody is taken off for a death or a transfer.

## The measure

At the small size (10,000 patients, 202,016 visit records, 8,518,337 answers, as in [E1](extraction-e1.md) and [E3](extraction-e3.md)), after E3's twelve changes and AMPATH's own next round over them. A patient's row is that of their newest clinical visit on or before the day; days past is the day less the return date in force at that visit.

| As of           | On AMPATH's list | On the walk's list | Patients that differ | Why                                  |
| --------------- | ---------------: | -----------------: | -------------------: | ------------------------------------ |
| **31 Mar 2026** |            9,795 |              9,795 |                **0** |                                      |
| 19 Apr 2021     |            3,329 |              3,329 |                    1 | A-001205: the lone struck-out answer |
| 21 Jan 2021     |            3,041 |              3,041 |                    1 | E-001293: the lone struck-out answer |
| 15 Nov 2021     |            4,047 |              4,047 |                    1 | B-001360: the lone struck-out answer |

The last three days are each the last day on which one of the three struck-out visits was still that patient's newest.

| Patient  | As of       | AMPATH's summary: return date, days past | The walk: return date, days past | The struck-out answer AMPATH still shows |
| -------- | ----------- | ---------------------------------------- | -------------------------------- | ---------------------------------------- |
| A-001205 | 19 Apr 2021 | 4 Mar 2021, 46                           | 17 Jan 2021, 92                  | 4106686, visit record 97028              |
| E-001293 | 21 Jan 2021 | 14 Nov 2020, 68                          | 11 Oct 2020, 102                 | 3820154, visit record 90207              |
| B-001360 | 15 Nov 2021 | 1 Oct 2021, 45                           | 26 Jul 2021, 112                 | 4853969, visit record 114806             |

All three are on both lists; the date and the days differ. **No difference is unexplained.** Beyond the lists, every patient's newest visit and return date was compared, listed or not: on 31 March all 10,000 are the same, and on each of the other days only the one patient differs.

**Evidence.** In every row of the walk's list, on all four days, the named answer stands in the record (not struck out, nor its visit), is the patient's own, is the return date question and says the date the row shows. On 31 March, 2,844 of the 9,795 rows take it from an earlier visit than the newest, which recorded none.

**Time,** by the clock round the database's own client, median of five (worst), with the server held to 2 processors and 4 GB. Starting the client alone takes about 0.08 seconds of each.

| As of       | AMPATH's list | The walk's list, evidence included |
| ----------- | ------------: | ---------------------------------: |
| 31 Mar 2026 | 0.52 (0.59) s |                      0.53 (0.59) s |
| 19 Apr 2021 | 0.51 (0.56) s |                      0.43 (0.49) s |
| 21 Jan 2021 | 0.55 (0.57) s |                      0.45 (0.47) s |
| 15 Nov 2021 | 0.52 (0.57) s |                      0.49 (0.55) s |

By the server's own figure for the 31 March statements, three runs: AMPATH's 0.46 to 0.50 s, the walk's 0.37 to 0.39 s. Neither is a fair race: the walk's statement also fetches the evidence, AMPATH's table is far wider, and the walk's table has no index on the return date.

## Beside the design's prediction

| Predicted                                                                               | Measured                                                                                     | Held?                    |
| --------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | ------------------------ |
| The same patients, the same return date in every row, but for at most the three         | On 31 March the same in every row, none excepted                                             | Yes                      |
| For the three, the walk shows the earlier date and AMPATH's summary the struck-out one  | So, 3 of 3                                                                                   | Yes                      |
| Every row with a return date names the answer it came from                              | 9,795 of 9,795, each checked against the record                                              | Yes                      |
| Each list in under a second                                                             | 0.4 to 0.6 seconds                                                                           | Yes                      |
| Likeliest wrong: the three may not differ on 31 March; then they show on an earlier day | They did not differ on 31 March (none of the three visits is the newest); they do on the day | Yes: the doubt came true |

## What was done, and what it printed

```sh
(cd engine && npm ci --ignore-scripts)        # once
reports/1a.sh                                 # the 14 invented patients on the test backend
reports/measure/e1.sh seed                    # 14 patients, 16 visit records, 473 answers
reports/measure/e1.sh make 10000              # 10,000 patients, 202,016 visit records, 8,518,337 answers
docker stop $(docker ps -q)                   # the test backend and the replica's server, before timing
reports/measure/step1.sh build                # load; then e3.sh narrow, ampath, walk, changes, round
reports/measure/step1.sh list                 # the lists, the struck-out days, the record, the page
```

`build` printed: the narrow table 138.7 s; AMPATH's flat tables 110.6, 8.5 and 0.1 s; its list of patients 1.1 s; its summary 454.9 s; the twelve changes, each with one row written or removed; AMPATH's next round with 9 patients queued, its summary 1.0 s. The list of 9 does not hold the three, as E1 and E3 found.

`list` printed the figures of the tables above, and:

```
every patient with a clinical visit by that day, listed or not: 10000; newest visit or return date differs in 0; the walk has no return date for 0
The walk straight from the copy of the record, every patient: 201609 visits, 201609 rows in the table; return date or its answer differs in 0 (32.6 s)
written: 50 rows and 3 differing cases
```

The second line is a check beside the step: the design no longer keeps the narrow table, so the walk was also run for every patient straight from the copy of the record. Its return date and answer are those in the table on every visit.

## Not done, and not sure of

- **The walk's table was filled as E3 filled it,** from the narrow table, and mended by E3's own change script, which is handed the patient. Nothing here notices a change.
- **The list is the return date alone.** On 31 March, 700 of the 9,795 had a death on record by that day, and no transfer out is looked at. Both ways list them alike. A list a clinic used would have to settle this.
- **The chart's addresses open nothing:** these patients are in a measurement database and in no backend. The address is written in the usual form of the chart, on the test backend's port; no address was opened.
- **A patient with a newest visit and no return date ever** is on neither list; at this size the walk had none by these days.
- **Equality here is of one column on newest visits,** on fourteen patterns of patient. E3 compared that column on all 201,609 visits; this adds nothing about the other columns.
- **The times are of one machine,** at the small size. The reported cost is not visible to this sitting.

**Start and end by this machine's clock, UTC, 27 Dec 2026:** 18:16 to about 18:42. The clock cannot be trusted to show all the time that passed.
