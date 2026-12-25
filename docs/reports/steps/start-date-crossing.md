# The start date that crosses to another patient: the cause

> **Note added 25 Dec 2026, from [the replica on MySQL](replica-on-mysql.md). The page below is as first written.** Four things in it are no longer so:
>
> - "No value" can be run early too, in a rule that mixes text and dates: `hiv_start_date` crosses by it on MariaDB.
> - So "no value is safe" is no reason to call line 3.2's columns safe. For the fourteen made-up patients the answers did not change on MySQL; for other patients on MariaDB it is not shown.
> - The care status does not cross when both the record and the client are latin1.
> - `hiv_start_date`, listed as not tried one by one, did cross. Other rules worded like `arv_start_date`'s have since been counted by reading: that page names five more columns.

25 Dec 2026. A diagnosis only, for the finding in [patients I to N](patients-i-to-n.md). Nothing in AMPATH's programs, the layer, the forms, the engine or the definition pages was changed. Made-up patients only. No AMPATH server was contacted and AMPATH's report server repository was not opened. Fragments of AMPATH's public summary program (commit `f2c02d9` of the ETL repository) were **copied** into throwaway databases for the demonstrations; the files themselves were not edited.

## In short

- **The cause is found and shown.** On this database server (MariaDB 10.11.20) a rule of the form `THEN @variable := <a constant>` is, under one condition, **worked out once before the first row and never again.** Each row still _shows_ the constant, but the variable is not set, so it keeps what the patient before left in it. The next row of the same patient then takes the branch `WHEN @prev_id = @cur_id THEN @arv_first_regimen_start_date` and shows the earlier patient's date.
- **The condition:** the constant has to be converted to fit the type of the whole `CASE`. For a text constant that happens when the text read from the records (`obs`) is in a wider character set than the one the program was loaded under. In the replica `obs` is utf8mb4 and the programs were loaded under utf8mb3. For a **number** constant among text branches it happens under every character set.
- **Which kind it is: a fault in AMPATH's program that shows or not according to the database server.** It relies on an assignment inside a `CASE` being run for every row. MariaDB 10.11.20 and **MySQL 5.6.51 cross; MySQL 5.7.44 and 8.0.46 do not,** with the same rows, the same statement and the same character sets. So it is neither only our replica's product nor our layer: **whether AMPATH's own server does it depends on its version and character sets, which are not public. Not determined for AMPATH's server.**
- It is not the order of rows, not the order in which variables are read and set within a row, and not a missing reset in the wording of the rules.
- **A second, separate crossing was found in `arv_start_date`,** in the wording of the rule itself, and it shows on MySQL 5.7 and 8.0 as well as MariaDB. See its section.
- **A remedy for the replica was tried twice and did not work; none is proven.** See the end.

## The demonstration

Three rows, one statement. Patient 8 has a typed start date; patient 9 has two visits with a current regimen only. The branches are AMPATH's wording, cut down to the three that matter and the tail. The third branch is never taken; its presence is what makes the result of the `CASE` utf8mb4 text.

```sql
create database scratch character set utf8mb4;   -- obs will be utf8mb4, as in the replica
-- AMPATH's GetValues, copied unchanged, then:
create table t (n int primary key, person_id int, encounter_datetime datetime, obs varchar(10000));
insert into t values
 (1, 8, '2026-03-02 09:00:00', '!!1499=2025-06-02 00:00:00!! ## !!1088=6964!!'),
 (2, 9, '2026-01-08 09:00:00', '!!1088=6964!!'),
 (3, 9, '2026-03-10 09:00:00', '!!1088=6964!!');

set @p=-1, @c=-1, @v=null;
select n, @p := @c as p, @c := person_id as c,
  CASE WHEN @p != @c AND obs REGEXP "!!1499=" THEN @v:=GetValues(obs,1499)
       WHEN @p != @c AND obs regexp "!!1088=" THEN @v:= "1900-01-01"
       WHEN @v = "1900-01-01" AND obs regexp "!!1499=" then @v := replace(obs,"!!","")
       WHEN @p = @c THEN @v
       ELSE @v:=NULL END AS v,
  @v as after
from t order by n;
```

MariaDB 10.11.20, the client's character set latin1 (utf8mb3 does the same):

| n   | p   | c   | v                       | after               |
| --- | --- | --- | ----------------------- | ------------------- |
| 1   | -1  | 8   | 2025-06-02 00:00:00     | 2025-06-02 00:00:00 |
| 2   | 8   | 9   | 1900-01-01              | 2025-06-02 00:00:00 |
| 3   | 9   | 9   | **2025-06-02 00:00:00** | 2025-06-02 00:00:00 |

**The one thing changed:** the same statement with the client's character set utf8mb4 (the same as `obs`). Row 2's `after` is 1900-01-01 and row 3 shows 1900-01-01. It does not cross. Taking out the third branch, with nothing else changed, also stops it.

**Smaller still, the mechanism alone.** A statement over no rows at all sets the variable:

```sql
set @w=null;
select CASE WHEN 0 THEN @w:="1900-01-01" ELSE obs END as x from t where 1=0;
select @w;   -- MariaDB 10.11.20, client latin1: 1900-01-01.  Client utf8mb4: NULL
```

The branch can never be taken and no row is read, yet `@w` is set: the assignment was run while the statement was prepared.

**The whole rule, unchanged.** Lines 876 to 924 of `build_flat_hiv_summary.sql`, copied whole over the same three rows with the two variables of the lines above it, cross on MariaDB 10.11.20 and do not on MySQL 5.7.44. Here the branch that widens the `CASE` is line 919, the replacement of 1900 by a typed date (`replace(replace((substring_index(substring(obs,...`).

**The replica itself,** after `reports/1a.sh` and `reports/2b.sh` on this machine:

| What                                                   | Read from the replica                          |
| ------------------------------------------------------ | ---------------------------------------------- |
| Server                                                 | MariaDB 10.11.20, server character set utf8mb4 |
| `etl.flat_obs.obs`                                     | utf8mb4                                        |
| `build_flat_hiv_summary` and `GetValues`, loaded under | utf8mb3 (the database client's own choice)     |
| H's row, I's first, I's second                         | 2 Jun 2025, 1 Jan 1900, **2 Jun 2025**         |

That is a crossing cell of the table below.

## Which servers, which character sets

The three-row statement, the results written to a table, for each pair. "Set over no rows" is the second statement.

| `obs` column | Client  | MariaDB 10.11.20 | MySQL 5.6.51 | MySQL 5.7.44 | MySQL 8.0.46 |
| ------------ | ------- | ---------------- | ------------ | ------------ | ------------ |
| latin1       | any     | no               | no           | no           | no           |
| utf8         | latin1  | **crosses**      | **crosses**  | no           | no           |
| utf8         | utf8    | no               | no           | no           | no           |
| utf8         | utf8mb4 | no               | no           | no           | no           |
| utf8mb4      | latin1  | **crosses**      | **crosses**  | no           | no           |
| utf8mb4      | utf8    | **crosses**      | **crosses**  | no           | no           |
| utf8mb4      | utf8mb4 | no               | no           | no           | no           |

- In every crossing cell the variable is also set over no rows. **MySQL 5.7 and 8.0 also set it over no rows in those three cells,** and then set it again for each row, so nothing crosses. The early assignment is there in all four; the two newer MySQLs do not lose the later ones.
- **How the MySQL version was chosen.** The ETL repository names MySQL and no version (its instructions say `mysql etl < file`; its scheduler uses a MySQL operator). The programs expect a time-stamp column given "no value" to take the present time, which was the default through 5.7 and stopped being so in 8.0, and they use nothing that 8.0 added. So 5.7 was tried first, then 5.6 and 8.0 because the images could be pulled. All three were pulled and run.
- **So for AMPATH's server:** on MySQL 5.7 or 8.0 this does not happen. On MySQL 5.6, or on MariaDB, it happens when the records' text is utf8 or utf8mb4 and the program was loaded by a client in a narrower set. Which it is: not known here.

## The four hypotheses

| Hypothesis                                            | Result                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. A variable not reset when the patient changes      | **Tried: false as worded, true in effect.** The wording resets it: I's first visit takes line 885 to 891, `@arv_first_regimen_start_date:= "1900-01-01"`. That assignment is the one not run. The branch that then lets H's date through is line 921, `WHEN @prev_id = @cur_id THEN @arv_first_regimen_start_date`. The recorded facts needed: a patient with a typed start date (1499), followed by a patient whose first visit earns 1900 and who has a second visit. |
| 2. Order of evaluation of variables within one select | **Tried: false.** `@prev_id` and `@cur_id` hold the right values in every row on all four servers (columns `p` and `c` above). What differs is whether a constant assignment is run per row. **Documentation not read: `dev.mysql.com` and `mariadb.com` could not be reached from here** (refused by this machine's network settings, twice, by two means). Nothing is said here from memory of them.                                                                  |
| 3. Row order                                          | **Tried: false.** The demonstration orders by its key and crosses; in the replica the rows of H and I are in the right order and each row shows the right constant.                                                                                                                                                                                                                                                                                                     |
| 4. The replica's layer                                | **Tried: false for the views and the copied table,** which play no part in the demonstration. What is ours is the pair of character sets: the run scripts (`reports/1b.sh`, `2.sh`, `2b.sh`) make the database `etl` in the server's utf8mb4 and load AMPATH's programs with the client's own utf8mb3. AMPATH's instructions give neither.                                                                                                                              |

## A second crossing, of another kind: `arv_start_date`, on every server

Followed up from [step 2](2.md), which saw that the date ART began differs between A and B, who differ only in their return date. **It is not the cause above. It is hypothesis 1 as worded, true, in another column, and MySQL does it too.**

Lines 1186 to 1194 of `build_flat_hiv_summary.sql`. The first branch gives the visit's date when the plan is to continue (1255=1257) `and @arv_start_date is null`. That test is made **before** the branch that empties the variable for a new patient (`when @prev_id != @cur_id then @arv_start_date := null`, the fourth). So a patient who follows one with a date fails the first branch, falls to the fourth and gets none; the next patient finds the variable empty and gets a date.

Three patients with the same single visit (`!!1255=1257!! ## !!1088=6964!!`, 10 February 2026), the rule copied whole:

| Patient | MariaDB 10.11.20 | MySQL 5.7.44 | MySQL 8.0.46 |
| ------- | ---------------- | ------------ | ------------ |
| 1       | 2026-02-10       | 2026-02-10   | 2026-02-10   |
| 2       | **none**         | **none**     | **none**     |
| 3       | 2026-02-10       | 2026-02-10   | 2026-02-10   |

**The one thing changed:** patient 2 alone, or first, gets 2026-02-10. In the replica it shows as A with a date and B with none, and again down the fourteen. **This one is a fault in AMPATH's program that their server would also show,** whatever its version: a patient's `arv_start_date` depends on who was worked before them. How many other rules test a variable for "no value" ahead of the new-patient branch was not counted; `arv_first_regimen_start_date` does not, because each such test there is joined to `|| @prev_id != @cur_id`.

## Other columns that could cross the same way

Counted by reading, with a short program over the two files: a column whose rule tests "same patient?" and so carries a value from row to row, and in which some branch assigns a constant.

| Program                          | Carried from row to row | Of them, with a constant assigned in a branch | Of them, a text constant |
| -------------------------------- | ----------------------- | --------------------------------------------- | ------------------------ |
| `build_flat_hiv_summary` (newer) | 126                     | 35                                            | 5                        |
| `generate_hiv_summary_v15_12`    | 92                      | 17                                            | 5                        |

The 35 are an upper bound: a number constant in a rule whose branches are all numbers is not converted and is safe (`visit_num` is one such). **Ten of the 35:** `arv_first_regimen_start_date`, `arv_first_regimen`, `arv_first_regimen_location_id`, `patient_care_status`, `hiv_start_date`, `enrollment_date`, `cur_arv_line`, `cur_arv_line_reported`, `cur_arv_adherence`, `cur_who_stage`. Each was not tried one by one.

**One more was tried, and it is worse.** `patient_care_status` (lines 755 to 765, copied whole) assigns the numbers 159, 9036 and 6101 among branches that give text. On MariaDB 10.11.20 it crosses **under every character set, utf8mb4 with utf8mb4 included.** MySQL 5.7.44 does not cross.

| Row                                               | MariaDB 10.11.20 | MySQL 5.7.44 |
| ------------------------------------------------- | ---------------- | ------------ |
| Patient 8, a visit recording transfer (1285=1287) | 1287             | 1287         |
| Patient 9, an ordinary visit                      | 6101             | 6101         |
| Patient 9, a laboratory record (kind 99999)       | **1287**         | 6101         |

**A pair for a column line 3.2 reads: none could be named.** Line 3.2's answer comes from the death date, the transfer-out date, the return date, the visit's date and the current regimen. By reading, none of their rules assigns a constant other than "no value", and "no value" was tried and is not run early. The fourteen patients' answers agree with that. The nearest pair is the one just above, a patient with a transfer recorded followed by a patient with a visit and then a laboratory record; the monthly program v1_4 does not read `patient_care_status`, so it would show in the summary and not on line 3.2. **For line 3.1 the pair is H then I as they stand,** and any patient with a typed start date followed by one with two visits and none.

## What the replica should do: proposed, not done

1. **Tell the owner and AMPATH's reports team, as a question:** which server and version runs these programs, and in which character sets are `flat_obs.obs` and the session that loads them. With MySQL 5.7 or later the answer is "it does not happen there". The demonstration above is three rows and can be run on their own test server by them.
2. **Run the replica on the product AMPATH runs, once known.** This is the only remedy that covers the number constants. MySQL 5.7 and 8.0 both ran every demonstration without crossing. It is a change to the design (the replica shares the test backend's MariaDB), so it is the owner's decision. Until then, **line 3.1's replica column is not to be trusted where a patient with a typed start date comes before another,** and step 4 should say so beside every answer it prints.
3. **Aligning the character sets is not enough and was not made to work.** Loading the programs with the client in utf8mb4 was tried in a throwaway copy of `reports/2b.sh` (deleted afterwards, never committed), with and without the server's collation named: both times AMPATH's `flat_obs_v1.3.sql` stopped at its line 56 with "illegal mix of collations". The other direction, making the database `etl` in utf8mb3 so that `obs` is no wider than the client, **was not tried.** Either would at best cure the five text constants and leave `patient_care_status` and its like.
4. **A cheap guard, whatever is decided:** a check after each run that no patient's `arv_first_regimen_start_date` equals a date typed only for another patient. It would have caught this.

## Not done, and not sure of

- The documentation of both products on this point: not reachable from here.
- The 35 columns one by one; the older program's rule was read and counted, and only the newer's wording was copied into a demonstration. The replica shows the crossing under both.
- Why the server runs the assignment early. What is shown is that it does, when, and on which versions; the reason inside the server was not looked for.
- Whether any MariaDB version does not cross. Only 10.11.20 was tried.
- **Time and cost:** this machine's clock stood still between commands (it showed ten minutes at a point where far more had passed), so the time taken cannot be measured from here, and no figure of cost is shown to this sitting.
- The replica was put back by a plain run of `reports/2b.sh` at the end; the records list that a run rewrites was restored and is not committed.
