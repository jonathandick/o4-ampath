# The replica on MySQL, and what the replica on MariaDB had got wrong

> **Correction added 25 Dec 2026. The page below is as first written.** Where it says that no other patient's value is let into a patient's row on MySQL, that is not so for **`prev_arv_end_date`** of the newer summary (lines 1197 to 1200, which have no branch for a new patient). On MySQL 5.7.44, over 10,000 made-up patients, at least 22,420 of 201,609 rows, of 2,236 patients, held a day from before that patient's own first visit. The test below compared fourteen patients and did not show it. See [sitting E1](extraction-e1.md), "An incremental round beside a build from nothing", which also found `visit_num` and `prev_clinical_datetime_hiv` lost in the first batch of every call.
>
> Also: where this page counts three columns lost by the patient before, [step 4](4.md) found a fourth, `prev_arv_start_date`.

25 Dec 2026. Follows [the diagnosis of the crossing start date](start-date-crossing.md) and the decision made on it (the decisions page, "The replica's database moves to MySQL"). Made-up patients only. No AMPATH server was contacted and AMPATH's report server repository was not opened. AMPATH's programs ran **unchanged**, fetched at the same commit as before (`f2c02d9`), **not shown equal to what AMPATH runs.** The test backend's software and data were read and not changed.

## In short

- **The replica now runs on a throwaway MySQL 5.7.44 beside the test backend,** fed by a copy of ten of its tables. AMPATH's programs run on it unchanged, with the same things supplied as before. The old way on the test backend's MariaDB is kept behind `--mariadb`, for comparison.
- **The table of fourteen for line 3.2 is the same, every cell,** as predicted: 13, 14, 12 and 14 of 14.
- **Patient I's second visit no longer carries H's start date.** It has 1 January 1900, as the page's rule gives.
- **27 cells of the HIV summary differ between the two replicas,** over four builds of 8,863 cells, all in two columns. **11 are crossings** (another patient's value): I's `arv_first_regimen_start_date` in three builds, and F's and I's `hiv_start_date` in all four. **16 are not a crossed value but a lost one,** by the same fault: MariaDB shows no `hiv_start_date` where MySQL shows one.
- **⚠ The diagnosis said "no value" is not affected. It is.** On MariaDB `@variable := null` is also run once, before the first row, in a rule whose branches mix text and dates. That is what crosses in `hiv_start_date`.
- **⚠ A second, separate fault is on both replicas alike, and MySQL does not cure it.** In `arv_start_date`, `hiv_start_date` and `arv_start_location_id` a patient's row depends on which patient the program did before. No other patient's value is let in; the patient's own is lost or taken from a later visit. The cause is the wording of AMPATH's rules, so **it is to be expected on AMPATH's own server, whichever it is.** The diagnosis page found it in the first; this page adds the other two, and **three more by their wording, tried alone on MySQL 5.7: `ipt_start_date`, which line 3.4 reads, `tb_tx_start_date` and `pcp_prophylaxis_start_date`.** It is counted apart from the 27: see "What MySQL does not cure".
- **An old server, MySQL 5.6.51, was tried too. It depends on its character sets.** With the ones AMPATH's files point to, no cell differs from 5.7. With another pair, the same 27 cells go wrong as on MariaDB.
- **A guard now runs after every build** and refuses a date ART began that the patient's own records do not hold. It refuses the MariaDB replica, for patient I, and passes the MySQL one.

## Run it

```sh
(cd engine && npm ci --ignore-scripts)   # once
reports/1a.sh                      # resets the test backend, makes the fourteen
reports/2b.sh                      # the replica on MySQL, whole, with the guard
reports/3.sh --replica             # the table of fourteen; exits 1, for patient I (the calculator's older rule)

reports/2b.sh --mariadb            # the old way, for comparison; the guard speaks, the run goes on
reports/2b.sh --servers            # the two side by side, cell by cell
reports/2b.sh --alone              # which cells depend on the patients done before
reports/2b.sh --mysql56            # an old MySQL, 5.6.51, for comparison
reports/2b.sh --servers mysql56    # the replica beside it
reports/replica/crossing.sh        # the demonstrations, on both servers, nine pairs of character sets
node --test reports/replica/guard.test.mjs

reports/2b.sh --remove             # removes the MySQL server and all it held; the same after --mysql56
```

`reports/1b.sh` and `reports/2.sh` run on MySQL too, and take `--mariadb` or `--mysql56` as their first word in the same way. `reports/3.sh --replica --mariadb` reads the old one.

Run after one reset of the test backend, on 25 Dec 2026, the images already downloaded:

| Command                                             | Exit                                        | By the clock |
| --------------------------------------------------- | ------------------------------------------- | ------------ |
| `reports/1a.sh`                                     | 0                                           | 110 s        |
| `reports/2b.sh` (starts the MySQL server)           | 0                                           | 42 s         |
| `reports/3.sh --replica`                            | **1**, for patient I, as before             | 1 s          |
| `reports/3.sh --check`                              | **1**, the four red tests, left as they are | 1 s          |
| `reports/2b.sh --mariadb`                           | 0                                           | 31 s         |
| `reports/2b.sh --servers`                           | 0                                           | under 1 s    |
| `reports/2b.sh --alone`, and with `--mariadb`       | 0, 0                                        | 2 s each     |
| `reports/replica/crossing.sh`                       | 0                                           | 7 s          |
| `node --test reports/replica/guard.test.mjs`        | 0                                           | under 1 s    |
| `reports/1b.sh`, `reports/2.sh`                     | 0, 0                                        | 8 s, 21 s    |
| `reports/1b.sh --mariadb`, `reports/2.sh --mariadb` | 0, 0                                        | 5 s, 19 s    |
| `reports/2b.sh --mysql56`, either pair              | 0, 0                                        | 45 s each    |
| `reports/1b.sh --mysql56`, `reports/2.sh --mysql56` | 0, 0                                        | 6 s, 30 s    |

## The server

| What         | Chosen                                                                                                                                                                             | Why                                                                                                                                                                                                                        |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Image        | `mysql:5.7.44@sha256:4bc6bc963e6d8443453676cae56536f4b8156d78bae03c0145cbe47c2aad73bb`, in `reports/replica/docker-compose.yml`. It could be pulled here, so 8.0.46 was not needed | The programs expect 5.7's defaults. The image is made for one kind of processor only (amd64); on another, Docker must imitate it. Not tried                                                                                |
| How it lives | A compose project of its own, started by `reports/1b.sh`, `2.sh` and `2b.sh` when they need it, removed by their `--remove`. No network at all, no port, its data in memory        | A throwaway: nothing of it is left when it is removed. The engine's compose does not know it, and `engine/harness/reset.sh` does not touch it                                                                              |
| Strictness   | The test backend's own (`STRICT_TRANS_TABLES`, `ERROR_FOR_DIVISION_BY_ZERO`, `NO_AUTO_CREATE_USER`, `NO_ENGINE_SUBSTITUTION`)                                                      | So that the two replicas differ in the server and not in this. **It is not 5.7's default,** which also has "only full group by" (AMPATH's flattening program does not fit it, by reading: step 1b) and refuses empty dates |
| Time stamps  | 5.7's default: a column given "no value" takes the present time                                                                                                                    | What the programs expect. The setting supplied to each session until now is still given and here changes nothing                                                                                                           |
| `etl`        | **latin1**, collation `latin1_swedish_ci`: the server's default, and so 5.7's own                                                                                                  | See below                                                                                                                                                                                                                  |
| The record   | **utf8** (three bytes), collation `utf8_general_ci`                                                                                                                                | See below                                                                                                                                                                                                                  |
| The client   | **utf8**, named on its command line                                                                                                                                                | See below                                                                                                                                                                                                                  |

**Why these character sets: AMPATH's public files show them.** All of it is evidence and none of it is a statement by AMPATH.

- **`etl` in latin1.** Each of the five routines the two programs call is written `RETURNS varchar(…) CHARSET latin1`. The files give no reason to write it by hand; it is what a server writes back when asked for a routine made in a latin1 database. A copy of a production table (`generate_surge_daily_report_dataset_v1_0_prod.sql`, line 133) ends `DEFAULT CHARSET=latin1`, and the datalake's `GetValues` says `latin1_swedish_ci`, the 5.7 default. AMPATH's own flat tables name no character set and so take the database's.
- **The record in utf8.** In that same production table `gender`, which comes from the record's `person` table, is `CHARACTER SET utf8`, while the columns from `etl` name none and so are latin1.
- **The client in utf8.** The same table's `status` and `cur_status` are `CHARACTER SET utf8`. Their values are fixed words written in the program (`active`, `defaulter`), and such words take the character set of the client that gave the file.
- **Against it:** three of the datalake programs speak of a row limit "on utf8mb4 schemas" (for example `generate_flat_moh_711.sql`, line 61). Some newer database of AMPATH's may be utf8mb4. On MySQL 5.7 it makes no difference to the crossing, as the next table shows.

**The crossing does not occur under it, nor under any other pair on MySQL 5.7.44.** Printed by `reports/replica/crossing.sh`: three made-up rows each for the start date, the care status and a rule that gives "no value".

| `obs`      | Client   | MySQL 5.7.44, all three  | MariaDB: start date | MariaDB: care status | MariaDB: "no value" |
| ---------- | -------- | ------------------------ | ------------------- | -------------------- | ------------------- |
| latin1     | latin1   | no                       | no                  | no                   | no                  |
| **latin1** | **utf8** | **no (the pair chosen)** | no                  | **crosses**          | no                  |
| latin1     | utf8mb4  | no                       | no                  | **crosses**          | no                  |
| utf8       | latin1   | no                       | **crosses**         | **crosses**          | **crosses**         |
| utf8       | utf8     | no                       | no                  | **crosses**          | **crosses**         |
| utf8       | utf8mb4  | no                       | no                  | **crosses**          | **crosses**         |
| utf8mb4    | latin1   | no                       | **crosses**         | **crosses**          | **crosses**         |
| utf8mb4    | utf8     | no                       | **crosses**         | **crosses**          | **crosses**         |
| utf8mb4    | utf8mb4  | no                       | no                  | **crosses**          | **crosses**         |

The replica on MariaDB was the last row but one, where all three cross.

## What is copied

`reports/replica/copy.mjs` asks the test backend's database for a dump of these tables only, on each run of `1b.sh`, `2.sh` or `2b.sh`, and gives it to the MySQL server, where they stand in a database named `openmrs`. The backend's own is read and never written.

| Table              | Columns copied                   | Rows here | Which programs read it                         |
| ------------------ | -------------------------------- | --------- | ---------------------------------------------- |
| `obs`              | all 30                           | 5,824     | flattening, laboratory, newer summary          |
| `encounter`        | all 16                           | 1,412     | flattening, laboratory, orders, both summaries |
| `person`           | all 19                           | 70        | flattening, orders, both summaries, monthly    |
| `person_attribute` | all 13                           | 50        | flattening, both summaries                     |
| `visit`            | all 16                           | 297       | both summaries                                 |
| `orders`           | all 32                           | 281       | orders                                         |
| `location`         | all 36                           | 61        | both summaries, monthly                        |
| `person_address`   | all 36                           | 50        | monthly                                        |
| `concept`          | two: `concept_id`, `uuid`        | every one | none; the layer's pairs of numbers             |
| `encounter_type`   | two: `encounter_type_id`, `uuid` | every one | none; the same                                 |

The first eight are whole tables, not only the columns the programs name, since AMPATH's `amrs` holds the whole table and the layer shows every column.

- **No table that holds a person's name or number is copied** (`person_name`, `patient_identifier`). All of it is made up in any case.
- **Changed on the way:** the character set, utf8mb4 to utf8. No observation or place name in the test backend holds a character outside plain ASCII, so nothing is altered by it; a character of four bytes would stop the copy. The rules that tie one table to another are left out, since most of the others are not there. Every index is kept.
- **The layer `amrs` is made over the copy by the same two scripts as before,** `reports/step-1b/layer.mjs` and `reports/step-2/layer.mjs`, with no word of their SQL changed: `amrs.obs` is a table with the index `date_created` that AMPATH's programs name (and those on the visit record and on the patient and day), the others views. **So this server holds a third database besides `amrs` and `etl`.** The choice was made so that the two replicas differ in the server only. AMPATH's `amrs` is a copy that the database itself keeps fresh; this one is as old as the last run.

**One thing in the commands had to be said another way:** the seventy-two month ends we add to AMPATH's calendar were made with a table only MariaDB has. They are now counted out in plain SQL, the same on both. Nothing of AMPATH's was refused by MySQL that MariaDB had taken. The newer summary stops on the first try on both, at the same value, and runs on the second as before ([step 2b](2b.md)).

## The table of fourteen on MySQL

For the month ending 31 March 2026, from a reset of the test backend. "Older" is `generate_hiv_summary_v15_12` with fifteen empty columns added by us; "newer" is `build_flat_hiv_summary` with nothing added; neither number for the antenatal kind is called the answer.

| Patient  | The page               | Older, as 10 | Newer, as 10 | Older, as 265 | Newer, as 265 | The calculator |
| -------- | ---------------------- | ------------ | ------------ | ------------- | ------------- | -------------- |
| A        | Yes                    | Yes          | Yes          | Yes           | Yes           | Yes            |
| B        | No                     | No           | No           | No            | No            | No             |
| C        | Yes                    | Yes          | Yes          | Yes           | Yes           | Yes            |
| D        | No                     | No           | No           | No            | No            | No             |
| E        | No                     | No           | No           | No            | No            | No             |
| F        | No                     | No           | No           | No            | No            | No             |
| G        | Yes                    | Yes          | Yes          | Yes           | Yes           | Yes            |
| H        | Yes                    | Yes          | Yes          | **no row**    | Yes           | Yes            |
| I        | No (older program Yes) | **Yes**      | No           | **Yes**       | No            | **Yes**        |
| J        | Yes                    | Yes          | Yes          | Yes           | Yes           | Yes            |
| K        | Yes                    | Yes          | Yes          | Yes           | Yes           | Yes            |
| L        | Yes                    | Yes          | Yes          | Yes           | Yes           | Yes            |
| M        | Yes                    | Yes          | Yes          | Yes           | Yes           | Yes            |
| N        | Yes                    | Yes          | Yes          | Yes           | Yes           | Yes            |
| Agreeing |                        | 13 of 14     | 14 of 14     | 12 of 14      | 14 of 14      | 13 of 14       |

**Cells changed from the MariaDB run recorded in [patients I to N](patients-i-to-n.md): none.** The rows behind them (status, days, regimen, sex, age) are the same too.

## The two replicas, cell by cell

`flat_hiv_summary_v15b` as built on each, every row and every column but the time of writing. The table holds only the made-up patients of the list: 16 rows (15 where H has none). The patients' records were the same ones, from one run of `reports/1a.sh`.

| Column                         | The MariaDB value is                            | Older, as 10 | Newer, as 10 | Older, as 265    | Newer, as 265 | In all |
| ------------------------------ | ----------------------------------------------- | ------------ | ------------ | ---------------- | ------------- | ------ |
| `arv_first_regimen_start_date` | **a crossing**: H's, in I's second row          | 1            | 1            | 0 (H has no row) | 1             | 3      |
| `hiv_start_date`               | **a crossing**: A's, in F's and I's second rows | 2            | 2            | 2                | 2             | 8      |
| `hiv_start_date`               | something else: none, where MySQL has a day     | 4            | 4            | 4                | 4             | 16     |
| Every other column             | the same on both                                | 0            | 0            | 0                | 0             | 0      |
| **Cells that differ**          |                                                 | **7**        | **7**        | **6**            | **7**         | **27** |
| Cells compared                 |                                                 | 2,064        | 2,432        | 1,935            | 2,432         | 8,863  |

- **How a crossing is told:** MySQL gives this patient the value in no row, and gives it to a patient before this one in the order the program works. A's day, 10 February, travelled five patients to F and eight to I.
- **The sixteen are the same fault seen from the other side.** The rule's last branch empties the variable when the patient changes. On MariaDB that is not done, A's day stays in it, and the branch that would give the next patient their own day is never reached. The rows shown are C, E, H (or, where H has no row, I's first) and M. No cell was found whose cause is anything else.
- **Not among the 27, because it is wrong on both alike: `arv_start_date`.** Four patients of the fourteen have none and should have one, the same four on both replicas; `arv_start_location_id` with it. That is no crossing and MySQL cures nothing there. Next part.
- `patient_care_status`, which the diagnosis showed crossing by itself, **differs in no cell here:** it needs a transfer followed by a laboratory record, and none of the fourteen has them.
- **In the monthly dataset** what crossed in `arv_first_regimen_start_date` goes on into the cohort columns, for I, in all of I's 33 months: that date, `art_cohort_year`, `art_cohort_month` and `art_cohort_total_months` 33 cells each, `art_cohort_num` 5, `net_12_month_cohort_this_month` 1. 138 cells in each of the three builds where H has a row, none in the fourth. The monthly program does not read `hiv_start_date`.

**So how much of the earlier steps rested on a faulty referee:** for line 3.2, nothing that shows on these fourteen. For line 3.1, one patient's start date and what is counted from it. Fourteen patients are few, and the columns that can cross are more than the two that did.

## What MySQL does not cure

**Counted apart from everything above.** The diagnosis page, in the version that came to `main` while this was being made, shows it for `arv_start_date` with three identical patients (date, none, date) on MariaDB 10.11, MySQL 5.7 and 8.0. Here the same was met by another road, while asking whether the MySQL values are right, and in more columns. The newer summary does its patients in batches, takes the size of a batch as one of the things it is handed (20 here, as before), and empties its variables between two. `reports/2b.sh --alone` calls it again with batches of one and compares. **If a patient's row depended on that patient only, nothing would differ.**

Of 16 rows by 152 columns, on MySQL, **18 cells differ:**

| Column                  | Cells | In the replica, and done one at a time                                                                                                               |
| ----------------------- | ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `hiv_start_date`        | 10    | None, and alone the visit's day: B, D, F's first, G, I's first, J, L, N. The second visit's day, and alone the first visit's: F's second, I's second |
| `arv_start_date`        | 4     | None, and alone the visit's day: B, G, J, M                                                                                                          |
| `arv_start_location_id` | 4     | None, and alone the place: B, G, J, M                                                                                                                |

On MariaDB the same asked gives 23 cells: these, with more lost from `hiv_start_date`, and the crossings.

**Nothing here is another patient's value.** Why it happens, read from the newer program and shown for the first by asking the rule alone:

- **`hiv_start_date`,** lines 768 to 774. "If the variable is empty, take this visit's day" is tried before "if the patient is another, empty it". So a patient who comes after one with a day in the variable gets none and empties it, and the next gets their own day: every other patient has none. A second visit of a patient who got none takes the second visit's day (F has 12 March for 15 January, I has 10 March for 8 January).
- **`arv_start_date` and `arv_start_location_id`,** lines 777 to 782 and 1186 to 1194. "Continue" (and four other plans) gives this visit's day only if the variable is empty, and it still holds the earlier patient's. B, G, J and M lose theirs. This explains what [step 2](2.md) noted without a cause: A has a date and B has none.

- **Three more columns are worded the same way,** found by reading for a test for "empty" tried ahead of the branch for a new patient: `ipt_start_date` (lines 1342 to 1349), `tb_tx_start_date` (1379 to 1388) and `pcp_prophylaxis_start_date` (1408 to 1416). Each rule copied whole and asked of three identical made-up patients whose plan is "Continue", on MySQL 5.7.44: day, **none**, day. None of the fourteen has such answers in a way that shows it, so the replica's cells do not differ. `arv_first_regimen` and its place are worded so too, but there the program has the rule turned into a comment. Rules whose test is joined to "or the patient is another" are safe.

**What reads them.** `ipt_start_date`: **line 3.4, [Starting TPT](../moh-731/starting-tpt.md). Its patient D ("Continue", no earlier start) is answered Yes on the page; by this the program gives Yes or No according to who comes before.** Not run through the whole chain. `hiv_start_date`: not the monthly program. `arv_start_date`: the monthly program, for the days since starting and for who is due a viral load (`eligible_for_vl`, lines 450 to 455, and the rules near 538 to 565). `arv_start_location_id`: not the monthly program. So **the viral load lines, when their turn comes, may leave out patients because of who comes before them,** at AMPATH as here if this program runs there. Only the newer summary was run one at a time; the older has the same wording for the three that differ. The monthly program, which also carries values from row to row, was not tried this way.

## What an old server might have shown

An account from memory, of the time around 2018, has AMPATH's ETL running on MySQL, of a version not remembered and called quite old then. Nothing is known of today. That makes 5.5 or 5.6 as plausible as 5.7 for that time, and the diagnosis showed 5.6.51 crossing. MySQL 5.7.44 stays the referee: on it the programs do what their words say. For comparison, `--mysql56` makes the same build on `mysql:5.6.51@sha256:20575ecebe6216036d25dab5903808211f1e9ba63dc7825ac20cb975e34cfcae` (`reports/replica/docker-compose.mysql56.yml`).

| 5.6.51 with                                                           | Cells that differ from 5.7.44                               | Crossings | Line 3.2 |
| --------------------------------------------------------------------- | ----------------------------------------------------------- | --------- | -------- |
| `etl` latin1, the record utf8, the client utf8: the sets chosen above | **0 of 8,863**, and none in the monthly dataset             | 0         | the same |
| `etl` utf8, the record utf8, the client latin1                        | **27**: the same cells, with the same values, as on MariaDB | 11        | the same |

```sh
O4_MYSQL56_ETL=utf8 O4_MYSQL56_CLIENT=latin1 reports/2b.sh --mysql56     # the second row
```

- **So an old version alone is not enough; the character sets decide.** If AMPATH's were as their files suggest, a 5.6 would have shown none of the crossings these records can show. By `reports/replica/crossing.sh mysql56`, 5.6 crosses in three pairs of nine, for all three rules at once: utf8 with a latin1 client, utf8mb4 with latin1, utf8mb4 with utf8. Unlike MariaDB, the care status is safe there whenever the start date is.
- **The guard** refuses I's row in the second case and none in the first.
- **What had to be different for 5.6:** it runs not strict, its own default. Strict as the others are, it refused the monthly program a day in 1900 in a time-stamp column. The time-stamp setting cannot be given to a session there and is not needed. The login no one can use is made in other words. AMPATH's programs are unchanged.
- MySQL 5.5 was not tried.

## The guard

`reports/replica/guard.mjs`, run by `reports/2.sh` and `reports/2b.sh` after each build of the summary and after the second run over its own output. The rule is in `reports/replica/guard-rule.mjs`:

**Every row of `flat_hiv_summary_v15b` that has an `arv_first_regimen_start_date` must have one that this patient's own records, of that row's day or before, hold in one of three ways:**

1. **typed:** an answer to "date ART began" (1499) giving that day;
2. **started:** a visit record of that very day on which ART was started, that is the plan (1255) is "Start" (1256), or a regimen started (1250) is answered;
3. **unknown:** the day is 1 January 1900, the program's stand-in, and there is any answer about a regimen (1250, 1088, 2154 or 2157).

Answers and visit records struck out do not count. A row with no date is not judged. The answers are read from `amrs.obs`, not from the packed text the program reads.

- **On MySQL** it passes all six builds of `reports/2b.sh`. If it refuses one the run stops with exit 1. Tried by writing H's date into I's second row there by hand: refused, by name; put back: passed.
- **On MariaDB** it refuses I's second row in every build where H has a row: "patient I, the row of 2026-03-10: 2025-06-02, typed for patient H". The run goes on, since that way is kept to be compared with.
- **Made-up patients that turn it on and off,** `reports/replica/guard.test.mjs`, eight tests, no backend needed. Off: H and I as they should be; a start by plan and a start by regimen, kept on later rows; a row with no date. On: H's date in I's row; the day of a visit whose plan was not "Start"; a date typed only later than the row; 1900 with no regimen on record.
- **What it cannot see:** a crossed date that is by chance also the patient's own; a crossed 1900 where the patient has a regimen; a date lost; **and every other column.** It would not have caught `hiv_start_date`.

**What it would take to catch the second fault too, not built:** two ways. For `arv_start_date`, a rule the other way round: a row with **no** date is refused when the patient's own records, of that day or before, hold a visit whose plan is one that gives a date (1255 answered 1256, 1257, 1259, 981, 1258, 1849 or 1850) and no later "stop" (1107 or 1260). It needs one such rule for each column. Or, for all columns at once and with no rule to write, `reports/2b.sh --alone` made part of every run, refusing any cell that differs. Either would refuse **every** build today, on MySQL too, since the fault is AMPATH's and the programs stay as they are; so it would have to warn and not stop.

## What the earlier step pages now say wrongly

Listed, not edited.

| Page                                                                        | What it says                                                                                                       | What is so                                                                                                                                                                                  |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [start-date-crossing](start-date-crossing.md)                               | "'no value' was tried and is not run early"                                                                        | It is, in a rule that mixes text and dates: `hiv_start_date` crosses by it. Not in a rule whose branches are all dates                                                                      |
| The same                                                                    | Line 3.2's columns are safe because "no value" is safe                                                             | That reason falls. The answers did not change on MySQL, so for the fourteen the conclusion stands; for other patients on MariaDB it is not shown                                            |
| The same                                                                    | The care status crosses "under every character set"                                                                | Not when both `obs` and the client are latin1                                                                                                                                               |
| The same                                                                    | `hiv_start_date` among ten columns that could cross, "not tried one by one"                                        | It did cross, in eight cells                                                                                                                                                                |
| The same, and [the reports team's list](../moh-731/for-the-reports-team.md) | How many other rules have the shape of `arv_start_date`'s fault "was not counted"                                  | Counted by reading in the newer summary: five more columns, named above. All five shown                                                                                                     |
| [patients-i-to-n](patients-i-to-n.md)                                       | The crossing start date, unsettled; "changes nothing on line 3.2"                                                  | Settled by the diagnosis and gone from the replica. The second is confirmed                                                                                                                 |
| [2](2.md)                                                                   | The date ART began "differs between A and B", put down to values carried from row to row                           | Right, and the cause is above. It is `arv_start_date`, which line 3.1 does not read; it bears on the viral load lines and not on line 3.1                                                   |
| [2b](2b.md)                                                                 | The two summaries equal in the date ART began "and the rest", its oddities "the same in both"                      | Still so for the reading 10. As 265 the two now differ in I's `hiv_start_date` (both rows), because H's missing row changes who comes before I. On MariaDB that was hidden                  |
| [1b](1b.md), [2](2.md), [2b](2b.md)                                         | The server is MariaDB 10.11.20, the backend's own; what is made there; what `--remove` and the reset remove; times | True only with `--mariadb`. The replica is a server of its own; `--remove` removes it; `engine/harness/reset.sh` does not, and the copy is then of records that are gone until the next run |
| [1b](1b.md)                                                                 | "MariaDB … made no difference to this program"                                                                     | Right for the flattening program, and not to be read as more                                                                                                                                |
| [2](2.md)                                                                   | A setting is needed for time stamps                                                                                | Only on MariaDB. It is 5.7's default                                                                                                                                                        |

Outside the step pages: the design page (`docs/design/reports-and-etl.md`, "The replica's database sits beside the backend's own, on the same database server") describes the old way.

## Not sure of

- **That these are AMPATH's version and character sets.** Inferred from public files; the question is on the reports team's list. The list also has three of the six columns that depend on the patient before; `ipt_start_date`, `tb_tx_start_date` and `pcp_prophylaxis_start_date` are worth adding, and do not turn on the version.
- **Whether other columns depend on the patient before.** Six are named here, three shown by these patients and three by their rule alone. The reading was of one wording only, and of the newer program only.
- **Whether other columns cross on MariaDB.** The two that did are the two these records can show.
- Why MariaDB runs these assignments early. Not looked for.
- **Speed and size.** The copy is of a few thousand rows.
- **Time by the clock:** this machine's clock stood still between commands, so the times above are of the commands alone and the length of the sitting cannot be read from it.
