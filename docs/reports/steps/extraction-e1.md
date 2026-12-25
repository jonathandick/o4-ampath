# Sitting E1: AMPATH's chain timed on made-up data, at the small size

25 Dec 2026. The first of the four sittings of the measurement plan in [the extraction design](../../design/extraction.md) (part 5). AMPATH's public programs at commit `f2c02d9` of the ETL repository, **unchanged**, on MySQL 5.7.44, over records multiplied from the invented patients. **Made-up data only.** No AMPATH server was contacted, AMPATH's report server repository was not opened, and nothing was written to the test backend's own database or software except as said under "How the record strikes out". The programs are not shown to be what AMPATH runs.

## In short

- **The size asked for was made:** 10,000 patients, 202,016 visit records, 8,518,337 answers. The machine held it with room to spare.
- **A full build took 18 minutes** with one worker, the server held to 2 processors and 4 GB: flat tables 1.7, **summary 8.3,** monthly 8.2. The flat tables and the summary were both **faster than the design guessed,** by three to seven times and by two to four; the monthly dataset was as guessed.
- **The summary's time is not in its sorting. It is in its searching of text.** One pass of the ten, the main one, takes **79%.** The nine sorts, their tables and their column changes take about 10% together. **A quarter of the whole summary (26%) is one small stored function,** `normalize_arvs`, which looks for some twenty regimen drugs by pattern, one after another. The design put the nine orderings at the centre; at this size that is not where the time goes.
- **One changed answer reaches the summary in 6.6 seconds, and 5.3 of them are one search:** the one for struck-out answers, which reads all 8.5 million to find one or none. The patient's own rebuild takes about a tenth of a second. The design predicted this search and its cost, and it held.
- **⚠ An answer struck out alone is still shown by the summary, as predicted,** 3 times of 3, and the monthly dataset then counts the patient by it. The flat table is right.
- **⚠ Not predicted: a patient's row depends on which patients are done with it, in more columns than was known.** In the first batch of every call, `visit_num` and `prev_clinical_datetime_hiv` are empty after a patient's first visit. A round of twenty patients or fewer is one batch, so **every patient such a round touches loses both.** And `prev_arv_end_date` carries **another patient's day,** on MySQL too: in 22,420 of 201,609 rows at the least.
- **A round with nothing changed costs as much as any other:** 7 seconds here, 5.8 of them the one search. An index on the date of striking out brought that search from 3 seconds to a hundredth.

## Run it

```sh
(cd engine && npm ci --ignore-scripts)     # once
reports/1a.sh                              # the fourteen invented patients on the test backend
reports/measure/e1.sh seed                 # reads them, through the replica's own MySQL and layer
reports/measure/e1.sh make 10000           # the generator: 14 seconds, 1.8 GB of files
reports/measure/e1.sh load held            # into the timing server: 80 to 90 seconds
reports/measure/e1.sh full held            # the full build, each stage timed
reports/measure/e1.sh rounds held          # nineteen rounds: see "The rounds"
reports/measure/e1.sh compare held         # a build from nothing beside the tables as kept
reports/measure/e1.sh flats held           # the flat tables from nothing, twice more
node reports/measure/table.mjs             # the times
docker exec -i o4-measure-unheld-1 mysql -uroot -pmade-up -vvv < reports/measure/probes.sql   # two questions beside
node reports/measure/passes.mjs reports/measure/.out/passes/held-full-summary.tsv
reports/measure/e1.sh remove               # both timing servers and their data
```

The same with `unheld` for the server that is not held back. Stop the test backend and the replica's server before timing. Generated files, times and logs lie in `reports/measure/.made/` and `.out/` and are not kept in git.

## The data

**What was made** (`reports/measure/generate.mjs`; every rule and rate is written at its head):

|                                            |                                                                                   Made |
| ------------------------------------------ | -------------------------------------------------------------------------------------: |
| Patients                                   |                                                                                 10,000 |
| Visit records                              |                                                   202,016 (4 to 60 a patient, mean 20) |
| Answers                                    |                                                          8,518,337 (42 a visit record) |
| Visits typed in late (1 in 50)             |                                                                                  4,022 |
| Answers struck out and replaced (1 in 200) |                                                                                 39,216 |
| Answers struck out alone (1 in 1,000)      |                                                                                  7,763 |
| Visit records struck out whole (1 in 500)  |                                                               405, with 16,937 answers |
| Rows it became                             | `flat_obs` 201,609; summary 201,609; monthly 1,110,295; laboratory and orders **none** |

- **It repeats.** The same seed gives the same files byte for byte, and so do two separate runs of `reports/1a.sh`. The backend saves one form's answers in no fixed order, so the generator puts them in one.
- **No name is in it.** A patient is `A-000127`: the letter of the one it is copied from, and a number. AMPATH's programs read no name.
- **The tables have the backend's own columns** and the indexes the programs could use, with the one AMPATH added (`date_created`, [step 1b](1b.md)). Ten of the backend's indexes on the answers (who entered it, its long identifier and the like) were left out: no program here asks by them, and loading is quicker.

**What it is unlike, which bounds what the times mean:**

- **Every patient is one of fourteen, varied.** The visits before the last are drawn from the eleven records the forms saved (adult return 8, paediatric return 2, antenatal 1), so a regimen, plan or return date does change from visit to visit, but in no way a clinic's would. The texts searched are of eleven lengths.
- **No laboratory answers and no orders,** since the fourteen have none. The laboratory table is empty, so the viral load and CD4 rules run and find nothing. A real summary has more rows a patient and does more in them.
- **Many answers are "no".** 694 letters of packed text a visit; a fuller visit costs more to search.
- **One place, one kind of whole visit, no free text to speak of, no patient with hundreds of visits.** Visits are spread evenly over ten years to March 2026; a real clinic grows, and has many patients seen once.
- **The rates are invented** by the plan. How late a late visit is (1 to 60 days) is this sitting's own guess.

**How the record strikes out** was tried first on the test backend's made-up records, by its ordinary interface, and the changes imitate it. It settles a thing the design was unsure of:

| Done                                         | The visit record's date of change | The answers                                                   |
| -------------------------------------------- | --------------------------------- | ------------------------------------------------------------- |
| An answer corrected through its visit record | **does not move**                 | the old struck out, a new one the same second, naming the old |
| One answer struck out alone                  | **does not move**                 | struck out                                                    |
| A visit record struck out                    | moves                             | all struck out, the same second                               |

(The backend was reset and the fourteen made again after that trial.)

## The machine and the server

- 4 processors (Intel Xeon, 2.10 GHz), 15.7 GB of memory, Linux 6.18, a cloud machine; Docker 29.10.2.
- **`held`:** 2 processors and 4 GB, of which 2 GB for the server's own store. **`unheld`:** the whole machine, 8 GB for the store.
- MySQL 5.7.44 by the same fixed image as [the replica's](replica-on-mysql.md), and its character sets. The branch that holds the replica's server appeared while this sitting ran and was merged; its server keeps everything in memory and is not held to a size, so the timing server is a second one, `reports/measure/docker-compose.yml`, where each setting is explained. Not strict, so that the summary runs ([step 2b](2b.md)). Writes are durable, as the image comes.
- Each time is by the clock round the database's own client, which itself takes **0.11 seconds;** it is not taken off. Beside it the server's own history of statements was kept, which names each statement inside a stored program. That is how the passes are told apart with no program edited.

## The full build

From an empty `etl`, one worker, the summary in batches of twenty patients and the monthly dataset in batches of a hundred, as the scheduler calls them. Seconds.

| Stage                          | Held, alone on the machine | Held, second build |    Unheld | The design's guess for ten times the size, a tenth of it | Held true?                  |
| ------------------------------ | -------------------------: | -----------------: | --------: | -------------------------------------------------------- | --------------------------- |
| `flat_obs`                     |                       96.7 |              121.9 |      79.2 |                                                          |                             |
| `flat_lab_obs` (finds nothing) |                        7.6 |                8.8 |       7.5 |                                                          |                             |
| `flat_orders` (finds nothing)  |                        0.1 |                0.1 |       0.1 |                                                          |                             |
| **Flat tables together**       |                  **104.3** |          **130.8** |  **86.8** | 6 to 12 minutes                                          | **No: 3 to 7 times faster** |
| Listing the patients           |                        1.0 |                1.1 |       1.2 | none made                                                |                             |
| **The summary**                |                  **495.3** |          **524.7** | **522.0** | 18 to 36 minutes                                         | **No: 2 to 4 times faster** |
| **The monthly dataset**        |                **493.7** ⚠ |            652.2 ⚠ |   674.0 ⚠ | 6 to 12 minutes                                          | Yes, but see below          |
| **In all**                     |                  **1,094** |              1,309 |     1,284 | 30 to 60 minutes                                         | **No: faster**              |

- **The second held build and the unheld build ran side by side,** to fit the budget, each busy on one processor of four. So the "alone" column is the one to use; the others are slower by up to a quarter for that reason and are given as a check on it. The flat tables were built twice more on each server at the end, again side by side: held 146 and 137, unheld 102 and 106 seconds for the three files together.
- **Holding the server back made no difference that can be seen.** AMPATH's chain is one session and one session uses one processor; every build sat at 100% of one. At this size the answers (2 GB with their indexes) fit in either server's memory, or nearly.
- **If it all grew in proportion,** ten times the size would be three hours. The design's test, "under an hour in all and the full build is not the problem", would not be met, but it is a night and not a weekend.

**⚠ The monthly program's time turns on an accident.** Each batch of a hundred patients took about 12 seconds in its first step, then all at once 2.4. In the slow state the server reads the whole summary table for every batch; in the fast one it goes to the hundred patients by the index. What changes it was found by trying: **another session opening the summary table.** While both servers were in the slow state the table was looked at once, from a second session, on the unheld one only: its next batches took 2.4 seconds and the held one's still 12. Then the held one was looked at, and it too went fast. In the first build the look had been ours as well, by chance, at about the sixteenth batch. So none of the three monthly times is AMPATH's program left alone. By the batch, it would be about **5 minutes** fast throughout and about **22** slow throughout. The reading we make of it: a running call goes on using the figures it had of a table when that table was still empty, until some session opens it anew. That is a judgement. The remedy needs no change to the program, and **matters far more at the large size,** where reading the whole summary for each batch costs ten times as much and there are ten times the batches.

## Where the summary's time goes

By the server's own history of statements, gathered under the design's ten passes. The history holds 80,000 statements, which is the last 95 of the 500 batches; a batch takes about a second from the first to the last.

| Pass of the design's table                            | Seconds for 95 batches |     Share |
| ----------------------------------------------------- | ---------------------: | --------: |
| **5, the main pass**                                  |               **77.6** | **79.3%** |
| of it, inside `normalize_arvs`                        |                   25.7 |     26.3% |
| Rows written, and the other small prepared statements |                    9.7 |      9.9% |
| 9, previous visit                                     |                    1.5 |      1.5% |
| 10, transfers                                         |                    1.4 |      1.4% |
| 7, next visit                                         |                    1.4 |      1.4% |
| 8, previous clinical visit                            |                    1.4 |      1.4% |
| 6, next clinical visit                                |                    1.2 |      1.2% |
| 2, return date carried                                |                    1.0 |      1.0% |
| 0, gathering the batch                                |                    0.9 |      0.9% |
| 1, enrolment                                          |                    0.9 |      0.9% |
| 3, return date chosen                                 |                    0.5 |      0.6% |
| 4, the copy in order                                  |                    0.4 |      0.4% |
| The drug looked up in the record; all else            |                    0.2 |      0.2% |
| **All**                                               |               **97.9** |           |

The second held build and the unheld one give the same shares to within half a point. Each pass counts its sort, the table it makes and the columns it takes out again.

- **The nine sorts are not what is slow.** Passes 1 to 4 and 6 to 10, with their tables and column changes, are **about 10%.** Bringing nine orderings down to two in AMPATH's own program would save less than a tenth of the time. This is **against the design's "fixed cost for each batch" (its item 2) and for its item 3, "searching text".** It is also not quite the owner's memory, that the ordering several times over was the slow part; the made-up visits are light and all in memory, and in 2018's server a sort may have cost otherwise. What agrees with that memory is that the summary was the slow part and the packing was not.
- **The main pass is searching.** Asked beside the program (`reports/measure/probes.sql`), one search of all 201,609 packed texts costs 0.2 to 0.9 seconds beyond reading them, that is **1 to 5 millionths of a second a text,** the more the later in the text it is found. The main pass asks up to 395 a row: 0.4 to 2 thousandths of a second. It was measured at 1.3 a row outside the regimen function, so the searches account for it. Finding fixed words (`locate`) cost nothing that could be told from reading the text.
- **`normalize_arvs`** is called where a visit names a regimen (about 0.8 times a visit record here) and each time tries twenty-one drug patterns, each **put together afresh for the row.** That is what makes it dear: asked beside the program, such a search costs **54 millionths of a second a text, ten to fifty times a search whose pattern is fixed.** A function that had the four question numbers written into its patterns, or one table of drug numbers, would take most of a quarter off the whole build. Not tried.
- **For the recommended fold** this is good news of another kind than expected: what it saves is not the sorting but the searching, and it saves that only if it reads the narrow, typed table and not the packed text.

## The rounds

Nineteen rounds one after another on the build above: the three flat files, the program that lists the patients (the one that moves the log on), the summary, and the nightly monthly program. Each change was made to a patient of its own with thirty visits, before the round, in the record's own way. Held server, alone on the machine; seconds; the client's 0.11 a stage is in them.

|                                                    | `flat_obs`       | Laboratory, orders | Listing | **Summary**      | **All, to a corrected summary row** | Monthly       |
| -------------------------------------------------- | ---------------- | ------------------ | ------- | ---------------- | ----------------------------------- | ------------- |
| **Nothing changed**                                | 6.15, 6.11, 6.43 | 0.3                | 0.3     | 0.33, 0.44, 0.34 | **7.1, 7.2, 7.4**                   | 0.9           |
| **One changed answer**                             | 5.70, 5.61, 5.25 | 0.3                | 0.3     | 0.45, 0.42, 0.43 | **6.8, 6.6, 6.3**                   | 1.0, 0.2, 0.2 |
| **One struck-out visit record**                    | 5.12, 4.83, 4.85 | 0.3                | 0.3     | 0.41, 0.46, 0.56 | **6.1, 5.9, 6.0**                   | 0.2           |
| **One late entry**                                 | 4.79, 4.84, 4.87 | 0.3                | 0.3     | 0.65, 0.58, 0.44 | **6.0, 6.0, 6.0**                   | 0.3, 0.4, 0.2 |
| **One answer struck out alone**                    | 4.90, 5.24, 4.92 | 0.3                | 0.3     | 0.33, 0.32, 0.44 | 5.9, 6.2, 5.9: **never corrected**  | 0.1           |
| Nothing changed, once more at the end              | 4.75             | 0.3                | 0.3     | 0.33             | 5.7                                 | 0.1           |
| The control: a patient done again, nothing changed | 4.80, 4.91, 5.29 | 0.3                | 0.3     | 0.44, 0.49, 0.68 | 5.8, 6.0, 6.6                       | 0.2           |

Unheld (while the other server was building): all, to a corrected summary row, 6.7 to 9.5 seconds, the same for every kind of round including nothing changed; it was slower than the held server alone only because the two shared the machine. The rounds' tables were compared on the held server only.

- **The rounds differ in nothing but noise.** What a round costs is the looking, not the change. Of `flat_obs`, **the search for struck-out answers is 5.8 seconds of 6.1** with nothing changed and 5.3 of 5.6 with one answer changed; it reads all 8.5 million answers. **An index on the date of striking out cures it:** tried on the unheld server's copy, the same search went from 3.0 seconds (asked as a count) to 0.01; the index took 8 seconds to make. The design's guess, "under 2 seconds if I am wrong about the index", is then what a round would cost AMPATH if it has one.
- **The summary's 0.33 with nobody to do** is mostly 0.22 for reading every visit record's date of change, which has no index either; the listing program does the same search again. One patient's thirty rows add **0.1 second,** 0.06 to 0.11 of it the main pass.
- **A struck-out visit's patient is done again every round** until some newer answer is saved anywhere, since the log moves only by the newest creation date: the list held 1, 2, 3 and then 4 patients as the changes followed each other. Harmless in a busy clinic; on a quiet night the same patients go round and round.
- **Not in these times:** the scheduler's five-second wait, the seven other summaries of a round, and the copy following the clinic's server. So the design's "2 to 10 minutes a round" was not tried.

### The predictions for a round

| The design's guess, a tenth of the large size's                                     | Measured                                                 | Held?           |
| ----------------------------------------------------------------------------------- | -------------------------------------------------------- | --------------- |
| Nothing changed: 3 to 9 seconds, nearly all of it the search for struck-out answers | 7.1 to 7.4; the search 5.8                               | **Yes, both**   |
| One changed answer to the flat row: the round above and under a second              | No more than the round with nothing changed              | **Yes**         |
| To the summary row: 1 to 3 seconds more (one batch, thirty rows; not scaled)        | 0.1 more for the patient, 0.4 to 0.5 for the whole stage | **No: quicker** |
| One struck-out visit record: as a changed answer; correct                           | The same time; the visit is gone from every table        | **Yes**         |
| One late entry: as a changed answer; correct                                        | The same; the later visits put right                     | **Yes**         |
| One answer struck out alone: flat row right, **the summary still shows it**         | So, 3 times of 3                                         | **Yes**         |

"Correct" here means but for the columns of the next part, which go wrong whatever was changed.

## An incremental round beside a build from nothing

**One build from nothing was compared for all the rounds,** and not one after each: a build is a quarter of an hour, and each change had a patient of its own. So a difference made by one round and put right by a later one would not be seen, except that the patients were not touched again but for the struck-out visits. Every row and column but the time of writing.

| Table                         | Rows, both | Only in one | Rows that differ |
| ----------------------------- | ---------: | ----------- | ---------------: |
| `flat_obs`                    |    201,609 | none        |         **none** |
| `flat_lab_obs`, `flat_orders` |          0 | none        |             none |
| Summary                       |    201,609 | none        |          **380** |
| Monthly                       |  1,110,295 | none        |        **3,083** |

**1. ⚠ The lone struck-out answer (predicted).** For all three patients the summary goes on showing the struck-out return date where a build from nothing shows the one carried from the clinical visit before (4 March 2021 for 17 January 2021, say): four columns, in the visit's row and its two neighbours. In the monthly dataset **five patient-months are counted "active" and on ART that a build from nothing does not count** (the one printed is "defaulter" there). Why: the record moves no date on the visit record (tried, above), and the rebuilt flat row carries the newest creation date of the answers left, which is old. So nothing lists the patient. It lasts until something else touches the patient.

**2. ⚠ What a round does to any patient it touches (not predicted).** The control settles that these are not the changes' doing: three patients put back on the list with nothing about their visits changed differ in the same columns.

| Summary column                                                   | Rows here | Why, as read in the program and seen                                                                                                                                                                                                                                                                                                                                        | Whose value                |
| ---------------------------------------------------------------- | --------: | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| `visit_num`, `prev_clinical_datetime_hiv`                        |  348 each | **New.** Empty after the patient's first visit, for every patient in the first batch of a call. The program never gives their variables a first value; where a variable does not exist yet when a statement begins, the server takes it as empty for the whole of that statement. Shown on five rows (below). A build from nothing has it too, in its first twenty patients | Lost                       |
| `prev_arv_end_date`                                              |       170 | **New.** Lines 1197 to 1200 have no branch for a new patient, so the day a patient's regimen ended goes on into the next patient's rows. In the full build 22,420 rows of 2,236 patients hold a day from before that patient's own first visit; those are only the certain ones                                                                                             | **Another patient's**      |
| `hiv_start_date`                                                 |       211 | Known from [the replica on MySQL](replica-on-mysql.md): the test for "empty" comes before the emptying                                                                                                                                                                                                                                                                      | The patient's own, or lost |
| `arv_start_date`, `prev_arv_start_date`, `arv_start_location_id` | 33, 33, 6 | The first and third known; the second copies the first                                                                                                                                                                                                                                                                                                                      | The same                   |
| `expected_vl_date`                                               |         3 | Follows the ART start                                                                                                                                                                                                                                                                                                                                                       | The same                   |

In the monthly dataset the ART start goes on into the days since starting and the viral load rules, and **`prev_month_arvs_names` is lost for every patient of a call's first batch of a hundred** by the same fault as `visit_num` (its variable is the one that is not set first): 3,070 of the 3,083 rows, 2,037 of them of patients nobody changed, whom the program does again because it takes every summary row written "at or after" its last time.

- **What it means for a clinic:** a round that touches twenty patients or fewer is one batch, so all of them lose their visit numbers. A patient's row says one thing after a full build and another after any later round. **The design's test, "any difference is a fault", fails for AMPATH's own programs whatever is changed,** so E3's equality must be against a build from nothing, and must say which columns it leaves out.
- **`prev_arv_end_date` corrects the replica's page,** which found no other patient's value let in on MySQL. Its test compared fourteen patients done together and alone. The monthly program does not read this column; lines 3.1 and 3.2 read none of the columns above.
- **Eleven rows of patients nobody touched** differ too, all in `prev_arv_end_date`: the patient before them in the batch was one of ours.
- Nothing was cured. The programs are as they came.

The first of these, whole, as it can be run anywhere (MySQL 5.7.44, a new session, five rows, two patients):

```sql
create table t (n int primary key, p int);
insert into t values (1,7),(2,7),(3,7),(4,8),(5,8);
delimiter //
create procedure twice() begin
  set @a=-1, @b=-1;
  select n, @a:=@b a, @b:=p b, case when @a=@b then @v:=@v+1 when @a!=@b then @v:=1 end v from t order by n;
  set @a=-1, @b=-1;
  select n, @a:=@b a, @b:=p b, case when @a=@b then @v:=@v+1 when @a!=@b then @v:=1 end v from t order by n;
end//
delimiter ;
call twice();   -- the first time v is 1, none, none, 1, none; the second time 1, 2, 3, 1, 2
```

## What the large size (E2) should change

1. **Load once, copy the files.** Loading ran at about 100,000 answers a second; ten times the size is about a quarter of an hour, and 20 GB. The generator holds every visit in memory: tried only to 200,000 visits. It writes one file of answers, which would be 17 GB.
2. **Expect a round of about a minute, not seven seconds,** nearly all the one search, and more if the answers no longer fit in memory: at ten times the size they are 20 GB beside the held server's 2. That is the thing E2 can show that this sitting could not. **Here held and unheld were the same; there they should part.**
3. **Look at the summary table once from a second session as the monthly program starts,** and time ten batches without. Left alone it could take more than a day. Better: time the monthly program on a fixed number of batches in each state, and multiply.
4. **Do not time the whole summary twice.** The time a batch is steady (one second for twenty patients). A thousand batches tell it.
5. **Compare for the changed patients and the control only,** not the whole table; and count the columns of the last part apart from new differences.
6. **Run nothing side by side.** It cost up to a quarter here.
7. **Add laboratory answers and orders to the seed first,** if a sitting can be found for it. A summary with neither is lighter than any real one, and the viral load rules are untried by this.
8. **Time five workers** as the public scheduler files do a rebuild: each is one processor, so on a machine of four the full build should shorten by nearly that much. Not tried.
9. **A question worth more than any timing:** has AMPATH an index on the date of striking out? With the owner's memory that packing was fast, probably. It decides whether a round is a minute or a second.

## Not done, and not sure of

- **A build from nothing after each change.** One at the end, as said.
- **The passes over the whole build.** The last fifth of it; the server's history could not hold more in the memory it was given.
- **The monthly program undisturbed.** Never seen whole; the 5 and 22 minutes are batch times multiplied.
- **Why the design's guesses for the flat tables and summary were too high.** They were guesses. A real record's fuller texts, laboratory rows and orders would bring the times nearer to them.
- **That time grows in proportion with size.** Assumed wherever ten times is spoken of.
- **AMPATH's server.** Its version, its indexes and its settings are not known; none of this is a time AMPATH would see.
- **Other columns that depend on the company.** Those listed are what fifteen patients showed.

**Start and end by this machine's clock, UTC, 25 Dec 2026:** 04:25:48 to 05:34:52. The clock stands still, or nearly, between commands, so it is less than the time that passed. The first eleven minutes went on a trial under other character sets, thrown away when the replica's branch appeared. Reported cost is not visible to this sitting.
