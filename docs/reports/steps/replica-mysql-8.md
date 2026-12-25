# The replica on MySQL 8.0.46

25 Dec 2026. Step B of [the chart's design](../../design/chart-from-the-replica.md) (its part 2, "Which MySQL the site's replica uses"). Made-up patients only: line 3.2's fourteen and line 3.1's ten. No AMPATH server was contacted and AMPATH's report server repository was not opened. AMPATH's programs ran **unchanged** at the same commit as before (`f2c02d9`), **not shown equal to what AMPATH runs.** The referee, MySQL 5.7.44, is not changed and stays the default.

## The verdict

**May the site's replica be 8.0.46 on every computer? No, not as a replica of AMPATH's programs whole: 8.0.46 refuses the monthly program, and no setting of the server makes it run.**

**For the HIV summary alone, the evidence says it may.** That table came out the same on both servers in every one of 24,985 cells, over six builds. It is the only table of AMPATH's programs that the chart's first slice reads. Whether that narrower yes is enough for the site is a decision and is not taken here.

| What                                                                  | On 8.0.46                                                                   |
| --------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| The flat tables, and both HIV summary programs                        | run to their end, with the same things supplied as on 5.7.44                |
| `flat_hiv_summary_v15b`, against 5.7.44                               | **0 of 24,985 cells differ**                                                |
| The monthly dataset (lines 3.1 and 3.2, and the design's later pages) | **refused, on every build. No row of it was made, so no cell was compared** |
| Shown on an Apple-chip computer                                       | **not tried.** The image was run on an Intel-type (amd64) machine only      |

## The prediction, written first

This part was committed before anything was run on 8.0.46.

- **The step's own:** AMPATH's programs run to their end on 8.0.46 with the same things supplied as on 5.7.44, and no cell differs. **False for the monthly program; true for the summary.**
- **After reading the programs and before running them:** the function `get_arv_names` marks the edge of a word in a way 8.0 was expected not to know, so the summary was expected to run with no cell differing, and the monthly dataset to be refused. **So it was.**

## Run it

```sh
(cd engine && npm ci --ignore-scripts)   # once
reports/1a.sh && reports/4.sh --records  # the twenty-four on the test backend
reports/2b.sh                            # the referee, 5.7.44
reports/2b.sh --mysql80                  # the same on 8.0.46
reports/2b.sh --servers mysql80          # the two side by side, cell by cell
reports/2b.sh --mysql80 --alone
reports/replica/crossing.sh mysql80
reports/2b.sh --mysql80 --remove         # removes the 8.0.46 server and all it held
```

| Command                                                                              | Exit                                             |
| ------------------------------------------------------------------------------------ | ------------------------------------------------ |
| `reports/1a.sh`, `reports/4.sh --records`                                            | 0, 0                                             |
| `reports/2b.sh`                                                                      | 0                                                |
| `reports/2b.sh --mysql80`                                                            | **1**: the monthly program is refused            |
| `reports/2b.sh --servers mysql80`                                                    | **1**: the monthly dataset could not be compared |
| `reports/2b.sh --mysql80 --alone`                                                    | 0                                                |
| `reports/replica/crossing.sh mysql80`                                                | 0                                                |
| `reports/3.sh --replica --mysql80`                                                   | **1**: no monthly dataset to read                |
| `reports/4.sh --replica --mysql80`                                                   | **1**: the same                                  |
| `reports/4.sh --months --mysql80`                                                    | **1**: the same                                  |
| `reports/1b.sh --mysql80`                                                            | 0                                                |
| `reports/2.sh --mysql80`                                                             | **1**: the monthly program is refused            |
| `reports/3.sh --replica`, `reports/4.sh --replica`, `reports/4.sh --months` (5.7.44) | 0, 0, 0                                          |
| `reports/3.sh --check`, `reports/4.sh --check`, the guard's own tests                | 0, 0, 0                                          |
| `reports/2b.sh --mariadb`, `reports/2b.sh --servers`, `reports/replica/crossing.sh`  | 0, 0, 0                                          |

One run of `reports/2b.sh`, on either server, took under a minute.

## The image

`mysql:8.0.46@sha256:7dcddc01f13bab2f15cde676d44d01f61fc9f99fe7785e86196dfc07d358ae2b`, in `reports/replica/docker-compose.mysql80.yml`. Read from the registry's own list on 25 Dec 2026:

| Image  | Published for  | Digest of that kind                                                       |
| ------ | -------------- | ------------------------------------------------------------------------- |
| 8.0.46 | linux/amd64    | `sha256:62fb722c78b24245ddff1796a0fcee4a49cc5b87e0aaaf20c92d1da9e0a2497b` |
| 8.0.46 | linux/arm64/v8 | `sha256:213bbfaf699693a40a20a12bb4342d2589a15a3dc7153db698eaed252a92458e` |
| 5.7.44 | linux/amd64    | `sha256:dab0a802b44617303694fb17d166501de279c3031ddeb28c56ecf7fcab5ef0da` |

The digest pinned is that of the list, so Docker takes the kind that fits the computer.

## The settings

The same as the 5.7.44 replica's but for one word.

| What            | On 8.0.46                                                                                   | On 5.7.44                        |
| --------------- | ------------------------------------------------------------------------------------------- | -------------------------------- |
| `etl`           | latin1, `latin1_swedish_ci` (8.0's own default is utf8mb4)                                  | the same                         |
| The record      | utf8, `utf8_general_ci`; 8.0 calls the same set utf8mb3                                     | the same                         |
| The client      | utf8                                                                                        | the same                         |
| Strictness      | `STRICT_TRANS_TABLES`, `ERROR_FOR_DIVISION_BY_ZERO`, `NO_ENGINE_SUBSTITUTION`               | these, and `NO_AUTO_CREATE_USER` |
| Time stamps     | `explicit_defaults_for_timestamp=OFF`, on the server and in each session                    | the same                         |
| Left as it came | the way a login is checked (`caching_sha2_password`), the binary log (on), temporary tables | 5.7's own                        |

Both servers were fed the same copy: the file `copy.mjs` wrote for one and for the other was the same, byte for byte.

## What 8.0.46 refuses or changes

| What                                     | Where                                                                                                                                                                                                                                                                 | What made it run                                                                                                                                                                              |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **The edge of a word**                   | `functions/get_arv_names.sql`, twenty patterns from line 11 to line 128, written `[[:<:]]` and `[[:>:]]`. Called by `generate_hiv_monthly_report_dataset_v1_4.sql`, lines 358 and 412. `ERROR 3685: Illegal argument to a regular expression`                         | **Nothing.** 8.0 has another library for patterns; the server's only two settings for it are a limit of time and one of memory. It is refused whatever the function is handed, "no value" too |
| A strictness word                        | `NO_AUTO_CREATE_USER`, ours and not AMPATH's: the server does not start with it                                                                                                                                                                                       | Left out. No program here makes a login in the way it forbade                                                                                                                                 |
| Group-by rules                           | `flat_obs_v1.3.sql`, the statement at line 108: `ERROR 1055`, by 8.0's default `ONLY_FULL_GROUP_BY`. Tried on purpose                                                                                                                                                 | The server's `--sql-mode` above, which has not that word, as on 5.7.44                                                                                                                        |
| **Time stamps, silently**                | The summaries write "no value" into `date_created` (`build_flat_hiv_summary.sql`, line 2408) and expect the present time. By 8.0's default it stays empty, in 29 rows of 29. The monthly program then finds nobody to do, makes no row, and **ends without an error** | `explicit_defaults_for_timestamp=OFF`. With it no `date_created` is empty. Tried on purpose without it                                                                                        |
| Strict mode                              | `build_flat_hiv_summary.sql`: a 0 into `modern_contraceptive_reporting_date`, `ERROR 1292`. **The same on 5.7.44**                                                                                                                                                    | What is done on 5.7.44: the same file given to a session that is not strict                                                                                                                   |
| User variables in a `select`             | Everywhere in both summaries and the monthly program. 8.0 gives warning 1287: "deprecated and will be removed in a future release"                                                                                                                                    | Nothing needed: a warning. No cell of the summary shows another order of evaluation. **A later MySQL than 8.0 may refuse all of them**                                                        |
| Login check                              | Nothing refused. The client here is 8.0's own, inside the container                                                                                                                                                                                                   | Not needed. A client from another container, as the site's would be, was not tried                                                                                                            |
| Reserved words, zero dates, days in 1900 | None met in the flat tables and the summaries. The monthly program is accepted when it is made, but **what it would meet after `get_arv_names` is not known**                                                                                                         |                                                                                                                                                                                               |

On 5.7.44 both marks for the edge of a word are taken, asked alone.

**What it would take to have the monthly dataset on 8.0,** none of it done, since each is an edit of AMPATH's programs or a replica of another kind: AMPATH writes the twenty patterns another way (`(^|[^0-9])628([^0-9]|$)` was tried alone and is taken by both servers); or the monthly dataset is made on 5.7.44 only.

## The two servers, cell by cell

`flat_hiv_summary_v15b`, every row and every column but the time of writing. "Again" is the chain a second time over its own output.

| Build                | Rows | Columns | Cells compared | Cells that differ | Monthly rows on 5.7.44 | On 8.0.46 |
| -------------------- | ---- | ------- | -------------- | ----------------- | ---------------------- | --------- |
| Older, as 10         | 29   | 129     | 3,741          | **0**             | 804                    | none      |
| Newer, as 10         | 29   | 152     | 4,408          | **0**             | 804                    | none      |
| Newer, as 10, again  | 29   | 152     | 4,408          | **0**             | 804                    | none      |
| Older, as 265        | 28   | 129     | 3,612          | **0**             | 771                    | none      |
| Newer, as 265        | 29   | 152     | 4,408          | **0**             | 804                    | none      |
| Newer, as 265, again | 29   | 152     | 4,408          | **0**             | 804                    | none      |
| **In all**           |      |         | **24,985**     | **0**             |                        |           |

- **By column:** no column of the summary differs. Of the monthly dataset no column was compared, for the one reason above.
- **The comparison can find a difference.** One cell of the 8.0.46 snapshot altered by hand (F's return date) was reported by name, and gone when put back. On the MariaDB replica, over the same records, it finds 49 of 16,169.
- **The guard on the start date** passes all six builds on 8.0.46: 28 dates in 29 rows (27 in 28 where H has none), each in the patient's own records.
- **`--alone`:** 31 cells depend on the patient done before, on 8.0.46 and on 5.7.44, the same cells with the same values: `hiv_start_date` 16, `arv_start_date` 7, `arv_start_location_id` 7, `prev_arv_start_date` 1. That is AMPATH's wording; 8.0 neither cures it nor makes it worse.
- **The crossing demonstration:** nothing crosses on 8.0.46 in any of the nine pairs of character sets, as on 5.7.44.

## Lines 3.2 and 3.1 on the 8.0.46 replica

Both commands can now be told which replica to read (`--mysql80` after `--replica`; `reports/3.sh` could already for the others). Both read the **monthly** dataset, and on 8.0.46 there is none, so neither line has an answer there: "no row" for all twenty-four. On 5.7.44 nothing has changed: 14 of 14 and 10 of 10 for the newer summary.

## Changed in the commands

- `--mysql80` in `reports/1b.sh`, `2.sh`, `2b.sh`, `3.sh` and `4.sh`; `--servers mysql80`, which also compares the two second runs; `crossing.sh mysql80`. With no word added, all read 5.7.44 as before.
- On 8.0.46 `reports/2b.sh` goes on after the monthly program is refused, so that the summary can be compared, and ends with exit 1.
- **A run with an empty monthly dataset no longer passes, on any server.** `reports/step-2b/compare.mjs` used to exit 0 and say the monthly program ran; so did `reports/3.sh --replica` after it, with the replica agreeing on 0 of 14. This was met here, by the silent fault above.
- The comparison names line 3.1's patients by letter instead of by number.

## Not sure of

- **That 8.0.46 behaves the same on an Apple chip.** The arm64 image is published; nothing here ran it.
- **The monthly program beyond its first refusal** (above).
- **The site's own data.** These are the reports' twenty-four, on the forms engine's backend; the site's five patients were not part of this.
- **Twenty-four patients are few.** "No cell differs" is said of what their records can show.
- **On the MariaDB replica a fourth kind of difference appeared** with line 3.1's ten: `contraceptive_method`, lost for I of line 3.1 in the two builds of the newer summary. It is not on [the replica's page](replica-on-mysql.md) and was not looked into.
- **Time by the clock:** this machine's clock agreed with an outside one to the second at the end of the sitting; the runs and the page took about eleven minutes by it.
