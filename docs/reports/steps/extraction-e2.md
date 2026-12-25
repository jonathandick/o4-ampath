# Sitting E2: AMPATH's chain timed on made-up data, at the large size

25 Dec 2026. The second of the four sittings of the measurement plan in [the extraction design](../../design/extraction.md) (part 5), changed as [E1](extraction-e1.md) advised. AMPATH's public programs at commit `f2c02d9` of the ETL repository, **unchanged**, on MySQL 5.7.44. **Made-up data only.** No AMPATH server was contacted and AMPATH's report server repository was not opened. The programs are not shown to be what AMPATH runs.

## In plain words

For **100,000 made-up patients** with two million visits, on a modest machine (two processors, 4 GB of memory), rebuilding everything from nothing takes **about three hours:** 35 minutes to pack the answers into the flat tables, 2 to list the patients, **87 for the HIV summary,** 53 for the monthly dataset. It is a night's work, not a weekend's. After that, one round that brings the tables up to date takes **a minute and a quarter,** the same whether one answer changed or nothing did. **More than an hour of the 87 minutes goes on searching the packed text** for one question after another; 22 minutes of it, **a quarter of the whole summary, is one small function** that works out the regimen. Of the round's 75 seconds, 57 go on one search for struck-out answers, which reads all 85 million to find one or none. **An index on the date of striking out brings the round to 16 seconds,** and a second one, on the visit record's date of change, to 3. Two warnings. The monthly step can fall into a slow state, in which the same work would take **about 22 hours** in place of one. And an answer struck out alone stays in the summary, 6 times of 6.

**What these patients are unlike.** Every one is a varied copy of one of fourteen invented patients. They come evenly over ten years, about twenty visits each, 42 answers a visit, many of them "no", and no free text to speak of. A real clinic's visits are fuller and more varied, some of its patients have hundreds of visits and many have one, and other work shares its server. So the numbers say **how the time grows and where it goes,** and not how long AMPATH waits.

## What was made

|                                                 |    Small, with laboratory (for the bridge to E1) |                                             **Large** |
| ----------------------------------------------- | -----------------------------------------------: | ----------------------------------------------------: |
| Patients                                        |                                           10,000 |                                           **100,000** |
| Visit records                                   |                                          202,016 |                                         **2,005,300** |
| Answers                                         |                                        8,586,397 |                                        **85,263,092** |
| of them laboratory results with no visit record |                                           68,060 |                                               677,095 |
| Orders                                          |                                           50,614 |                                               501,858 |
| Visits typed in late                            |                                                – |                                                40,106 |
| Answers struck out and replaced                 |                                                – |                                               390,683 |
| Answers struck out alone                        |                                                – |                                                78,282 |
| Visit records struck out whole                  |                                                – |                           3,925, with 164,658 answers |
| Rows of `flat_obs`                              | 246,949 (201,609 visits, 45,340 laboratory days) | 2,452,359 (2,001,353 visits, 451,006 laboratory days) |
| Rows of `flat_lab_obs`, `flat_orders`           |                                   45,340, 50,614 |                                      451,006, 501,858 |
| Rows of the summary                             |                                                – |                                             2,452,322 |
| Rows of the monthly dataset                     |                                                – |                                            11,079,773 |

- **The large size asked for was made, and the machine held it.** The generator took 3 minutes 44 seconds and wrote 17 GB; loading took about 12 minutes, 5 of them for the indexes. The answers are 12.5 GB with 6.9 GB of indexes, so **they no longer fit in the server's store of 2 GB,** as at the small size they nearly did. Disk was the near limit: 6 GB of about 60 were left at the end. Each file of answers is thrown away once it is loaded.
- **Laboratory answers and orders were added, from made-up records.** `reports/measure/labs.mjs` gives each of the fourteen patients an order for a viral load and two results, through the test backend's ordinary interface, so their rows have the backend's own shape. The generator varies them: one visit in four orders a viral load, nine in ten come back 2 to 21 days later as an answer with no visit record, half of them with a CD4 count. These rates are invented. **The test backend has no question for the CD4 count** (AMPATH's 5497), so the generator writes that number on a row shaped like the CD4 percentage.
- **The visits are E1's own.** The laboratory part draws its chances separately, so the small size here is E1's data with laboratory rows added.
- The rest of what the data is unlike is in [E1](extraction-e1.md), "The data". Two more things: no laboratory result is ever struck out, and every order is for a viral load.

## Run it

```sh
(cd engine && npm ci --ignore-scripts)     # once
reports/1a.sh                              # the fourteen invented patients on the test backend
node reports/measure/labs.mjs              # laboratory orders and answers for them
reports/measure/e1.sh seed                 # reads them all
reports/measure/e2.sh make 100000
reports/measure/e2.sh load
# stop the test backend and the replica's server here: nothing else may run
reports/measure/e2.sh flats large
reports/measure/e2.sh batches large        # the summary, 90 batches at three places
reports/measure/e2.sh summary large        # the summary whole: an hour and a half
reports/measure/e2.sh monthly-alone large
reports/measure/e2.sh monthly-stale large empty
reports/measure/e2.sh monthly-stale large useless
reports/measure/e2.sh monthly large
reports/measure/e2.sh rounds
reports/measure/e2.sh rounds-index
reports/measure/e2.sh compare
reports/measure/e2.sh probe-second
node reports/measure/batches.mjs reports/measure/.out/passes/large-start-summary 100000   # the arithmetic
node reports/measure/passes.mjs reports/measure/.out/passes/large-start-summary.tsv       # the passes
```

For the small size, `make 10000` and the word `small` in place of `large`. `reports/1a.sh` rewrites `reports/step-1a/records.json` with the new records' numbers; it was put back and is not part of this branch.

## The machine and the server

4 processors (Intel Xeon, 2.30 GHz; E1's were 2.10), 15 GB of memory, a cloud machine, Docker 29.10.2. The timing server is E1's `held`: 2 processors, 4 GB, 2 GB of it for its own store. A `loader` was added that only loads the files, on the whole machine; nothing is timed on it. **Nothing else ran while anything was timed** but a note of the disk's activity every 15 seconds. Times include E1's 0.11 second a stage for the database's client.

## The full build

One worker; the summary twenty patients a batch, the monthly dataset a hundred. Seconds.

| Stage                          | Small, with laboratory |    **Large** | Times as long, for ten times the patients | The design's guess | Held?                                        |
| ------------------------------ | ---------------------: | -----------: | ----------------------------------------: | ------------------ | -------------------------------------------- |
| `flat_obs`                     |                  120.1 |      1,973.3 |                                      16.4 |                    |                                              |
| `flat_lab_obs`                 |                    8.2 |         91.0 |                                      11.1 |                    |                                              |
| `flat_orders`                  |                    0.8 |          6.5 |                                         8 |                    |                                              |
| **Flat tables together**       |              **129.1** |  **2,070.8** |                                  **16.0** | 1 to 2 hours       | **No, quicker:** 35 minutes                  |
| Listing the patients           |                    2.0 |        123.7 |                                        61 | none made          |                                              |
| **The summary**                |              **516.6** |  **5,203.8** |                                  **10.1** | 3 to 6 hours       | **No, quicker:** 1 hour 27                   |
| **The monthly dataset** (fast) |              **308.1** |  **3,158.5** |                                  **10.3** | 1 to 2 hours       | **No, just quicker:** 53 minutes ⚠ see below |
| **In all**                     |              **955.8** | **10,556.7** |                                  **11.0** | 5 to 10 hours      | **No, quicker:** 2 hours 56                  |

All of these are true whole builds. The design's test, "under an hour in all and the full build is not the problem", is **not met.**

**Why the flat tables grew faster than the data.** Two statements make up almost all of `flat_obs`. The packing itself went from 88.6 to 851 seconds, in proportion. The one before it, which only lists the visit records that have answers, went **from 21.5 to 1,033 seconds, 48 times.** It walks the answers in the order of one index and fetches each from the table. While the answers fit in memory that is cheap; once they do not, the server goes to the disk for them, a page at a time. That is a reading from the server's own history and the disk's activity, and no other explanation was tried. The listing grew 61 times, 110 of its 124 seconds on finding the distinct patients of `flat_obs`; the likely reason is the same.

### The summary: samples against the whole

**90 batches (1,800 patients) at each of three places,** the start, the middle and the end of the list. Ninety because the server's history of statements holds 80,000, and 90 batches make about 75,700: so the sample that gives the time also gives the passes, whole. The list is AMPATH's own; the slice is put in its queue table and the program called as ever. After its last batch the program does some work that grows with the patients done.

| Place    | Seconds a batch | 5,000 batches | After the last batch, for 1,800, times 55.56 | **The whole, so reckoned** |
| -------- | --------------: | ------------: | -------------------------------------------: | -------------------------: |
| Start    |            0.96 |         4,814 |                                           79 |                  **4,893** |
| Middle   |            0.97 |               |                                              |                  **4,972** |
| End      |            0.98 |               |                                              |                  **5,016** |
| **True** |        **1.02** |     **5,087** |                                      **116** |                  **5,204** |

**The samples came out 4 to 6% low.** At the small size they gave 495 to 513 against a true 517, 1 to 4% low. In the whole build a batch's time wandered between 0.94 and 1.08 seconds by tenths of the list, with no steady rise: the last tenth took 1.00, the first 1.08. A batch costs the same whether the summary table is empty or holds two million rows.

### ⚠ The monthly dataset, both ways

E1 found the monthly program slow in its first step until another session looked at the summary table, and expected that to matter far more at this size.

| How it was started                                                                                                            |     Seconds a batch |         1,000 batches |
| ----------------------------------------------------------------------------------------------------------------------------- | ------------------: | --------------------: |
| **A. As the scheduler starts it,** straight after the summary, no other session looking: 3 batches at the start               |                2.91 |                 2,913 |
| the same, 3 in the middle                                                                                                     |                2.69 |                 2,689 |
| the same, 3 at the end                                                                                                        |                3.51 |                 3,512 |
| **B. With E1's opening of the table from a second session,** whole                                                            | 3.15 (2.43 to 4.39) |       **3,158, true** |
| **C. The slow state, provoked:** the server's stored figures say the summary table is empty; 3 in the middle                  |                8.61 |     8,615 (2.4 hours) |
| **D. The slow state, provoked:** the row count right, but the figures say its indexes tell no patients apart; 3 in the middle |           **80.14** | **80,136 (22 hours)** |

- **Left alone it was fast here, every time.** A and B are the same state. The slow one did not come of itself once, in three starts at this size and three at the small.
- **So C and D were made, by giving the server wrong figures about the summary table** (`monthly-stale` in the script), and the figures counted afresh afterwards. AMPATH's program was not touched. In C the server reads the whole table for each batch. In D it also seems to set every row against every month end. **D is the likely shape of what E1 saw:** 12 seconds a batch there, on a table a tenth the size, fits 80 here and does not fit 8.6. E1's own state was not kept, so that is a judgement.
- **Which would AMPATH's own server meet? As judgement, the fast one, on most nights.** There the summary table is not made from empty each time; it has been full for years, many sessions open it all day, and its figures are renewed as it changes. **The night after a rebuild from an empty table is when the slow one could come.** The remedy is one statement between the two programs, `analyze table etl.flat_hiv_summary_v15b`; it took under a second here.

## Where the summary's time goes

From the server's own timing of every statement in the three samples, 270 batches.

| Pass of the design's table                   |     Start |    Middle |       End |
| -------------------------------------------- | --------: | --------: | --------: |
| **5, the main pass**                         | **78.9%** | **78.8%** | **78.6%** |
| of it, inside `normalize_arvs`               |     25.2% |     25.3% |     25.3% |
| of it, inside `normalizeArvsDrugFormulation` |      0.5% |      0.5% |      0.5% |
| Rows written, and other prepared statements  |      4.5% |      4.9% |      5.1% |
| 0, gathering the batch                       |      4.3% |      4.4% |      4.2% |
| 9, previous visit                            |      1.9% |      1.9% |      1.9% |
| 7, next visit                                |      1.8% |      1.7% |      1.7% |
| 8, previous clinical visit                   |      1.7% |      1.7% |      1.8% |
| 10, transfers                                |      1.6% |      1.6% |      1.6% |
| 6, next clinical visit                       |      1.5% |      1.5% |      1.5% |
| 2, return date carried                       |      1.2% |      1.1% |      1.2% |
| 1, enrolment                                 |      1.1% |      1.0% |      1.1% |
| 3, return date chosen                        |      0.7% |      0.7% |      0.7% |
| 4, the copy in order                         |      0.5% |      0.5% |      0.5% |

**`normalize_arvs` stays at a quarter:** 25.3%, against 26.3% in E1 and 25.9% at the small size with laboratory rows.

**The five costliest things:**

1. **The main pass's own searches of the text:** 53%.
2. **`normalize_arvs`,** called from it: 25%.
3. **Writing the rows:** 5%.
4. **Gathering the batch:** 4%. It was 1.5% at the small size; it is the one part that reads the big tables.
5. **The previous visit,** the dearest of the sorts: 2%. All nine sorts together are about 12%.

So E1's finding stands at ten times the size: **it is the searching of text, not the sorting.**

## The rounds

Each change is made to a patient of its own with thirty visits, in the record's own way ([E1](extraction-e1.md), "How the record strikes out"). Three runs each, one after another. A round is the three flat files, the listing and the summary. "Listed again" changes nothing about a patient but puts them back on the list: the control. Seconds.

| AMPATH's programs, the answers table as it came | `flat_obs`       | Laboratory, orders | Listing    | **Summary stage** | **All, to a corrected summary row**  |
| ----------------------------------------------- | ---------------- | ------------------ | ---------- | ----------------- | ------------------------------------ |
| **Nothing changed**                             | 58.6, 61.5, 59.5 | 2.5 to 2.9         | 6.3 to 8.8 | 6.9, 5.9, 7.4     | **76.9, 76.7, 76.3**                 |
| **One changed answer**                          | 59.0, 58.9, 57.3 | 2.9 to 3.3         | 4.9 to 6.2 | 5.5, 6.7, 5.6     | **73.2, 75.1, 70.6**                 |
| **One struck-out visit record**                 | 61.5, 61.4, 60.7 | 2.6 to 2.9         | 5.9 to 6.7 | 6.3, 6.1, 6.8     | **77.1, 76.2, 76.7**                 |
| **One late entry**                              | 59.9, 59.5, 59.9 | 2.2 to 2.7         | 5.2 to 8.2 | 7.7, 5.6, 5.8     | **78.5, 73.3, 73.5**                 |
| **One answer struck out alone**                 | 59.7, 56.2, 61.0 | 2.2 to 2.7         | 5.3 to 6.3 | 5.2, 6.5, 5.1     | **72.7, 71.7, 74.2** ⚠ not corrected |
| Listed again                                    | 56.7, 57.5, 61.3 | 2.3 to 2.9         | 5.5 to 7.3 | 5.4, 6.0, 6.2     | 70.6, 71.3, 77.7                     |

**What one index would buy.** `alter table obs add key (date_voided)` on **our copy** of the answers: 85 seconds to make, 1 GB. The programs are unchanged.

| With the index                  | `flat_obs`    | Laboratory, orders | Listing    | **Summary stage** | **All**                              |
| ------------------------------- | ------------- | ------------------ | ---------- | ----------------- | ------------------------------------ |
| **Nothing changed**             | 1.7, 1.5, 1.6 | 1.5 to 1.7         | 5.9 to 7.1 | 6.6, 6.4, 6.3     | **17.1, 16.0, 15.2**                 |
| **One changed answer**          | 1.7, 1.7, 1.6 | 1.4 to 1.7         | 5.7 to 6.5 | 7.0, 6.9, 6.3     | **15.8, 16.8, 15.7**                 |
| **One struck-out visit record** | 1.5, 1.6, 1.7 | 1.4 to 1.5         | 6.1 to 6.6 | 7.0, 6.0, 7.2     | **15.9, 15.3, 17.1**                 |
| **One late entry**              | 1.8, 2.1, 1.5 | 1.4 to 1.5         | 5.5 to 6.4 | 6.4, 5.9, 6.2     | **15.5, 15.9, 14.6**                 |
| **One answer struck out alone** | 1.7, 1.6, 1.5 | 1.5 to 1.8         | 5.4 to 6.0 | 6.7, 5.4, 6.2     | **15.7, 14.5, 14.9** ⚠ not corrected |
| Listed again                    | 1.6, 1.8, 1.5 | 1.3 to 1.6         | 5.5 to 6.1 | 5.5, 7.1, 5.8     | 14.0, 16.6, 14.5                     |

- **The search for struck-out answers** goes from 57 seconds to 0.004. It is asked of all 85 million answers, and without the index every one is read.
- **What is then left is a second search of the same kind.** The listing, and the summary after it, each ask every visit record for its date of change: 5 to 7 seconds each time, for a stage whose work on the patient is **about 0.12 seconds.** That is why the summary stage costs the same with nobody to do.
- **A second index, tried beside the plan:** on the visit record's date of change, made in 2 seconds. Three rounds with nothing changed: **3.2, 2.7 and 2.6 seconds in all,** the summary stage 0.35 to 0.5.
- **These rounds leave out** the scheduler's waits, the seven other summaries of a round, the copy following the clinic's server, and any other work on the server.

## A round beside a build from nothing

Thirty patients, six for each of the four changes and six listed again, compared after all the rounds and one monthly round. They were compared **with everybody in their hundred of the list,** and the first hundred: 2,300 patients, built from nothing on a second server, so that each had the company it has in a build of everyone. Every row and column but the time of writing.

| Table                         |     Rows, both | Only in one |                                     Rows that differ |
| ----------------------------- | -------------: | ----------- | ---------------------------------------------------: |
| `flat_obs`                    |         56,980 | none        | 9,604, all in `visit_id` (below); **otherwise none** |
| `flat_lab_obs`, `flat_orders` | 10,496, 11,671 | none        |                                                 none |
| Summary                       |         56,980 | none        |       945: 892 of the thirty patients', 53 of others |
| Monthly                       |        256,051 | none        |                   2,029, all of the thirty patients' |

| Column                                                                                                                                                                    |       Rows | Known, or new                                                                                                                                                                                                                                                                                                                                                                               |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------: | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Summary**                                                                                                                                                               |            |                                                                                                                                                                                                                                                                                                                                                                                             |
| `visit_num`, `prev_clinical_datetime_hiv`                                                                                                                                 |   849 each | Known (E1): lost in the first batch of every call                                                                                                                                                                                                                                                                                                                                           |
| `hiv_start_date`                                                                                                                                                          |        471 | Known ([the replica on MySQL](replica-on-mysql.md), E1)                                                                                                                                                                                                                                                                                                                                     |
| `prev_arv_end_date`                                                                                                                                                       |        315 | Known (E1): another patient's day. 53 of the rows are of patients nobody changed, who follow a changed one in the list                                                                                                                                                                                                                                                                      |
| `arv_start_date`, `prev_arv_start_date`                                                                                                                                   |    35 each | Known (E1)                                                                                                                                                                                                                                                                                                                                                                                  |
| `arv_start_location_id`, `expected_vl_date`                                                                                                                               |       9, 1 | Known (E1)                                                                                                                                                                                                                                                                                                                                                                                  |
| `rtc_date`, `prev_rtc_date`, `prev_clinical_rtc_date_hiv`, `next_clinical_rtc_date_hiv`                                                                                   | 6, 6, 6, 9 | Known, and predicted: **the answer struck out alone is still shown, 6 patients of 6**                                                                                                                                                                                                                                                                                                       |
| **Monthly**                                                                                                                                                               |            |                                                                                                                                                                                                                                                                                                                                                                                             |
| `prev_month_arvs_names`                                                                                                                                                   |      2,010 | Known (E1): lost in a call's first batch of a hundred                                                                                                                                                                                                                                                                                                                                       |
| `arv_start_date`, `days_since_starting_arvs`                                                                                                                              |    56 each | Known (E1), from the ART start                                                                                                                                                                                                                                                                                                                                                              |
| `eligible_for_vl`, `due_for_vl_this_month`, `reason_for_needing_vl_this_month`, `number_of_months_has_needed_vl`, `needs_follow_up_vl`                                    |    4 to 20 | The same known fault, further on than E1 could show: **a wrong ART start makes a viral load due, or not,** in three patients                                                                                                                                                                                                                                                                |
| `rtc_date`, `days_since_rtc_date`, the three `status` columns, `active_in_care_this_month`, `on_art_this_month`, `on_alt_first_line_this_month`, `art_revisit_this_month` |    5 to 12 | Known (E1), from the lone struck-out answer: seven patient-months "active" that a build from nothing calls "defaulter"                                                                                                                                                                                                                                                                      |
| `has_vl_this_month`, `is_suppressed_this_month`, the two `tb_screened_…` columns                                                                                          |     2 to 7 | The same known fault, further on: these count only patients who are active. Seen now because there are laboratory results                                                                                                                                                                                                                                                                   |
| **`flat_obs`**                                                                                                                                                            |            |                                                                                                                                                                                                                                                                                                                                                                                             |
| `visit_id`, on laboratory rows only                                                                                                                                       |      9,604 | **New, and harmless as far as was seen.** A laboratory row has no visit, so the program gives it a running number, which depends on what else is packed with it. The comparison packed fewer patients. The numbers also start again at every run, so a later round can give out one already used (read in the program, not looked for). The summary's own `visit_id` is empty on these rows |

**No fault was found that has not one of the known causes.** The control patients differ in the same columns as the changed ones, but for the return date and what follows from it.

The first try at this comparison said "equal" for everything. It was void: a slip in our script had compared only patients 1 to 100, none of whom was changed. It was seen because the known faults were missing.

## The design's predictions for the large size

| Predicted                                                          | Measured                                                                                           | Held?                                        |
| ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| Flat tables 1 to 2 hours                                           | 35 minutes                                                                                         | **No: quicker**                              |
| Summary 3 to 6 hours                                               | 1 hour 27                                                                                          | **No: quicker,** by two to four times        |
| Monthly 1 to 2 hours                                               | 53 minutes; 22 hours if the slow state holds                                                       | **No: just quicker,** and far slower if slow |
| A round with nothing changed: 30 to 90 seconds                     | 76 to 77                                                                                           | **Yes**                                      |
| Nearly all of it the search for struck-out answers                 | 57 of 77, three quarters; 12 more on searches of visit records                                     | **Mostly**                                   |
| Under 2 seconds if there is an index                               | 15 to 17 with that index; 2.6 to 3.2 with the second                                               | **No**                                       |
| One changed answer, to the flat row: the round and under a second  | No more than with nothing changed                                                                  | **Yes**                                      |
| To the summary row: 1 to 3 seconds more                            | 0.12 for the patient, not to be told from noise; but the stage is 5 to 8 with or without a patient | **No: quicker for the patient**              |
| A struck-out visit record: as a changed answer; correct            | The same time; gone from every table                                                               | **Yes**                                      |
| A late entry: as a changed answer; correct                         | The same time; later visits put right                                                              | **Yes**                                      |
| An answer struck out alone: flat right, the summary still shows it | So, 6 times of 6                                                                                   | **Yes**                                      |
| A saved visit to a correct row: one round, 2 to 10 minutes         | 73 to 79 seconds for the part timed here                                                           | **Not tried whole**                          |

"Correct" means but for the known columns above.

## Does the time grow in proportion?

Ten times the patients, by the same data with laboratory rows, but for the rounds, whose small size is E1's own, without them and on a slightly slower machine.

|                                          |      Small |      Large |    Times | In proportion?                                                |
| ---------------------------------------- | ---------: | ---------: | -------: | ------------------------------------------------------------- |
| The summary                              |        517 |      5,204 |     10.1 | **Yes**                                                       |
| The monthly dataset, fast                |        308 |      3,158 |     10.3 | **Yes**                                                       |
| The monthly dataset, slow (reckoned)     | 22 minutes |   22 hours |       60 | **No:** six to seven times a batch, and ten times the batches |
| Flat tables                              |        129 |      2,071 |       16 | **No:** the answers left the server's memory                  |
| Listing everyone                         |          2 |        124 |       61 | **No,** likely the same                                       |
| **A full build**                         |    **956** | **10,557** | **11.0** | **Nearly**                                                    |
| A round with nothing changed             |        7.2 |         77 |     10.6 | **Yes**                                                       |
| of it, the search for struck-out answers |        5.8 |         57 |       10 | **Yes**                                                       |
| of it, listing and summary stage         |        0.7 |         14 |       20 | **No**                                                        |
| One patient's own rebuild                |        0.1 |       0.12 |        1 | **It does not grow**                                          |

**So yes, for what the processor does, and no, for what must come from the disk.** The next ten times cannot be read off this table. A server with memory enough for the answers would likely be nearer to proportion everywhere.

## What it says to E3 and the design

1. **A full build costs three hours, not a working day.** One worker, one processor of two. Five workers were not tried.
2. **The round's cost is two searches with no index behind them.** Whether AMPATH's copy has those indexes is worth more than any timing here.
3. **A design that searches a typed, narrow table in place of packed text goes for 78% of the summary.** One that only sorts less goes for about 12%.
4. **Renew the server's figures of the summary table before the monthly program** after any rebuild from empty.
5. **Leave the columns above out of E3's equality,** and `flat_obs.visit_id` on laboratory rows.

## Not done, and not sure of

- **Why E1's monthly program was slow and this one never was, left alone.** The slow state was made here, not met.
- **Why the listing search of the visit records takes 5 to 7 seconds** when reading two million short rows for their newest date takes 0.3. It walks them by patient, by the look of it.
- **How much a fuller visit costs.** The texts have few shapes and average 570 letters (small size).
- **The passes over the whole summary build.** The three samples only, 270 of 5,000 batches.
- **The samples ran 4 to 6% low;** the longest waits for the disk are likelier in a long run. Not looked into.
- **The rounds' order.** Always nothing, changed, struck-out visit, late, struck alone, listed again, and all those without the index first.
- **A patient who is first in their hundred** may differ in `prev_arv_end_date` because the comparison left out the patient before them. All 53 rows seen follow a changed patient.
- **AMPATH's server:** its version, indexes, settings and load are not known. None of this is a time AMPATH would see.

**The clock, UTC, 25 Dec 2026.** Start 05:37. The runs ended at 10:10. **It can be trusted:** it was set beside the clocks of two outside servers several times, last at 10:10, and agreed to the second. (E1's was thought to stand still between commands; this one did not.) About 4 hours of machine time of the eight, and about 50 minutes of the sitting's own ninety, counted from the times in its own log. Reported cost is not visible to this sitting.
