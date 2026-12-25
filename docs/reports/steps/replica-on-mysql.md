# The replica on MySQL, and what the replica on MariaDB had got wrong

25 Dec 2026. Follows [the diagnosis of the crossing start date](start-date-crossing.md) and the decision made on it (the decisions page, "The replica's database moves to MySQL"). Made-up patients only. No AMPATH server was contacted and AMPATH's report server repository was not opened. AMPATH's programs ran **unchanged**, fetched at the same commit as before (`f2c02d9`), **not shown equal to what AMPATH runs.** The test backend's software and data were read and not changed.

## In short

- **The replica now runs on a throwaway MySQL 5.7.44 beside the test backend,** fed by a copy of ten of its tables. AMPATH's programs run on it unchanged, with the same things supplied as before. The old way on the test backend's MariaDB is kept behind `--mariadb`, for comparison.
- **The table of fourteen for line 3.2 is the same, every cell,** as predicted: 13, 14, 12 and 14 of 14.
- **Patient I's second visit no longer carries H's start date.** It has 1 January 1900, as the page's rule gives.
- **27 cells of the HIV summary differ between the two replicas,** over four builds of 8,863 cells, all in two columns. **11 are crossings** (another patient's value): I's `arv_first_regimen_start_date` in three builds, and F's and I's `hiv_start_date` in all four. **16 are not a crossed value but a lost one,** by the same fault: MariaDB shows no `hiv_start_date` where MySQL shows one.
- **⚠ The diagnosis said "no value" is not affected. It is.** On MariaDB `@variable := null` is also run once, before the first row, in a rule whose branches mix text and dates. That is what crosses in `hiv_start_date`.
- **⚠ MySQL does not cure everything. In three columns a patient's row depends on which patient the program did before, on MySQL too:** `hiv_start_date`, `arv_start_date` and `arv_start_location_id`. No other patient's value is let in; the patient's own is lost or taken from a later visit. The cause is the wording of AMPATH's rules, so **it is to be expected on AMPATH's own server, whichever it is.** The monthly program reads `arv_start_date` for the viral load lines. Lines 3.1 and 3.2 read none of the three. See "What MySQL does not cure".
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
reports/replica/crossing.sh        # the demonstrations, on both servers, nine pairs of character sets
node --test reports/replica/guard.test.mjs

reports/2b.sh --remove             # removes the MySQL server and all it held
```

`reports/1b.sh` and `reports/2.sh` run on MySQL too, and take `--mariadb` as their first word in the same way. `reports/3.sh --replica --mariadb` reads the old one.

Run in this order from a reset of the test backend, on 25 Dec 2026, the images already downloaded:

| Command                                             | Exit                                        | By the clock |
| --------------------------------------------------- | ------------------------------------------- | ------------ |
| `reports/1a.sh`                                     | 0                                           | 110 s        |
| `reports/1b.sh` (starts the MySQL server)           | 0                                           | 14 s         |
| `reports/2.sh`                                      | 0                                           | 21 s         |
| `reports/2b.sh`                                     | 0                                           | 35 s         |
| `reports/2b.sh --alone`                             | 0                                           | 2 s          |
| `reports/3.sh --replica`                            | **1**, for patient I, as before             | 1 s          |
| `reports/3.sh --check`                              | **1**, the four red tests, left as they are | 1 s          |
| `reports/2b.sh --mariadb`                           | 0                                           | 30 s         |
| `reports/2b.sh --mariadb --alone`                   | 0                                           | 2 s          |
| `reports/2b.sh --servers`                           | 0                                           | under 1 s    |
| `reports/3.sh --replica --mariadb`                  | **1**, for patient I, as before             | 1 s          |
| `reports/replica/crossing.sh`                       | 0                                           | 8 s          |
| `node --test reports/replica/guard.test.mjs`        | 0                                           | under 1 s    |
| `reports/1b.sh --mariadb`, `reports/2.sh --mariadb` | 0, 0                                        | 5 s, 19 s    |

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
- `patient_care_status`, which the diagnosis showed crossing by itself, **differs in no cell here:** it needs a transfer followed by a laboratory record, and none of the fourteen has them.
- **In the monthly dataset** what crossed in `arv_first_regimen_start_date` goes on into the cohort columns, for I, in all of I's 33 months: that date, `art_cohort_year`, `art_cohort_month` and `art_cohort_total_months` 33 cells each, `art_cohort_num` 5, `net_12_month_cohort_this_month` 1. 138 cells in each of the three builds where H has a row, none in the fourth. The monthly program does not read `hiv_start_date`.

**So how much of the earlier steps rested on a faulty referee:** for line 3.2, nothing that shows on these fourteen. For line 3.1, one patient's start date and what is counted from it. Fourteen patients are few, and the columns that can cross are more than the two that did.

## What MySQL does not cure

Found while asking whether the MySQL values are right. The newer summary does its patients in batches, takes the size of a batch as one of the things it is handed (20 here, as before), and empties its variables between two. `reports/2b.sh --alone` calls it again with batches of one and compares. **If a patient's row depended on that patient only, nothing would differ.**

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

**What reads them.** `hiv_start_date`: not the monthly program. `arv_start_date`: the monthly program, for the days since starting and for who is due a viral load (`eligible_for_vl`, lines 450 to 455, and the rules near 538 to 565). `arv_start_location_id`: not the monthly program. So **the viral load lines, when their turn comes, may leave out patients because of who comes before them,** at AMPATH as here if this program runs there. Only the newer summary was run one at a time; the older has the same wording for all three. The monthly program, which also carries values from row to row, was not tried this way.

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

## What the earlier step pages now say wrongly

Listed, not edited.

| Page                                          | What it says                                                                                                       | What is so                                                                                                                                                                                  |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [start-date-crossing](start-date-crossing.md) | "'no value' was tried and is not run early"                                                                        | It is, in a rule that mixes text and dates: `hiv_start_date` crosses by it. Not in a rule whose branches are all dates                                                                      |
| The same                                      | Line 3.2's columns are safe because "no value" is safe                                                             | That reason falls. The answers did not change on MySQL, so for the fourteen the conclusion stands; for other patients on MariaDB it is not shown                                            |
| The same                                      | The care status crosses "under every character set"                                                                | Not when both `obs` and the client are latin1                                                                                                                                               |
| The same                                      | `hiv_start_date` among ten columns that could cross, "not tried"; MySQL 5.7 as the remedy                          | It did cross, eight times. MySQL stops crossings and leaves three columns that depend on the patient before                                                                                 |
| [patients-i-to-n](patients-i-to-n.md)         | The crossing start date, unsettled; "changes nothing on line 3.2"                                                  | Settled by the diagnosis and gone from the replica. The second is confirmed                                                                                                                 |
| [2](2.md)                                     | The date ART began "differs between A and B", put down to values carried from row to row                           | Right, and the cause is above. It is `arv_start_date`, which line 3.1 does not read; it bears on the viral load lines and not on line 3.1                                                   |
| [2b](2b.md)                                   | The two summaries equal in the date ART began "and the rest", its oddities "the same in both"                      | Still so for the reading 10. As 265 the two now differ in I's `hiv_start_date` (both rows), because H's missing row changes who comes before I. On MariaDB that was hidden                  |
| [1b](1b.md), [2](2.md), [2b](2b.md)           | The server is MariaDB 10.11.20, the backend's own; what is made there; what `--remove` and the reset remove; times | True only with `--mariadb`. The replica is a server of its own; `--remove` removes it; `engine/harness/reset.sh` does not, and the copy is then of records that are gone until the next run |
| [1b](1b.md)                                   | "MariaDB … made no difference to this program"                                                                     | Right for the flattening program, and not to be read as more                                                                                                                                |
| [2](2.md)                                     | A setting is needed for time stamps                                                                                | Only on MariaDB. It is 5.7's default                                                                                                                                                        |

Outside the step pages: the design page (`docs/design/reports-and-etl.md`, "The replica's database sits beside the backend's own, on the same database server") describes the old way.

## Not sure of

- **That these are AMPATH's version and character sets.** Inferred from public files; the question is on the reports team's list. The three columns that depend on the patient before are worth adding to it: that does not turn on the version.
- **Whether other columns depend on the patient before.** Three do on these fourteen patients. Records of other shapes may show more.
- **Whether other columns cross on MariaDB.** The two that did are the two these records can show.
- Why MariaDB runs these assignments early. Not looked for.
- **Speed and size.** The copy is of a few thousand rows.
- **Time by the clock:** this machine's clock stood still between commands, so the times above are of the commands alone and the length of the sitting cannot be read from it.
