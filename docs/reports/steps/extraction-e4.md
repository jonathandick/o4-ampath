# Sitting E4: the full build in a single-file column store, a boxed trial

25 Dec 2026. The column-store half of the fourth sitting of the measurement plan in [the extraction design](../../design/extraction.md) (part 5), after [E1](extraction-e1.md) and [E3](extraction-e3.md). An **experiment** under `reports/measure/`; nothing in the product reads it. **Made-up data only.** No AMPATH server was contacted, AMPATH's report server repository was not opened, AMPATH's programs (public ETL repository, commit `f2c02d9`) were run unchanged as the referee, and no software of any OpenMRS backend was changed. The other half of E4, the community's flattening tool on the test backend, was **not** tried: it waits for the project's owner.

**For a physician.** Before any report can be made, the clinic's record has to be copied into tables that are quick to count from. When something in those tables must change for everyone, they are all made again from nothing. The last sitting's new way of doing that gave the right answers, but its first step was slower than AMPATH's. This sitting did the same work, on invented patients only, with a small program that keeps its tables in one file and is built for reading very many rows at once. For ten thousand patients the work took half a minute where our earlier way took three minutes, and every row came out the same. For a hundred thousand patients it took five and a half minutes on a modest machine. It is a tool for making everything again and for checking at night that nothing was missed. It does not keep up with the clinic through the day, and it does nothing for the slowest part of AMPATH's own programs. Nothing here has been checked by anyone who knows the report or the clinic.

## In short

- **Yes, worth adding, for one job: the full build and the nightly comparison.** Not as the live table.
- **The first hop, small size: 18 to 20 seconds,** beside 149 for the same table in MySQL on the same machine (139 and 159 in E3) and 110 for AMPATH's packing. **Equal to E3's narrow table in all 8,454,421 rows and all twenty columns.**
- **AMPATH's packed table from it: 7 to 8 seconds, letter for letter AMPATH's own** in all 201,609 rows.
- **The wide table's five columns: 2.8 seconds** by E3's walk with its files unchanged; 0.6 by the store's own SQL. **Both equal to E3's in all 201,609 rows.**
- **All three together: 27 to 30 seconds,** beside 176 for E3's way and 594 for AMPATH's flat tables and summary (which work out 153 columns, not five).
- **The large size was reached:** 100,000 patients, 84.6 million answers, **5 and a half minutes,** 4 GB and 2 processors. Its narrow table is equal, by a fingerprint of every row, to what MySQL reads from the record. Its packed table was checked for one patient in fifty and not against AMPATH's own program.
- **⚠ At that size the narrow table written as one statement ran out of memory** and stopped. Cut into ten thousand patients at a time it went through.
- **The store's add-on for reading MySQL could not be fetched here,** nor its documentation read. The rows went by files.

## Run it

```sh
(cd engine && npm ci --ignore-scripts)                 # once
reports/1a.sh && reports/measure/e1.sh seed && reports/measure/e1.sh make 10000 && reports/measure/e1.sh load held
reports/measure/e3.sh narrow && reports/measure/e3.sh walk && reports/measure/e3.sh ampath && reports/measure/e3.sh flat
reports/measure/e4.sh install                          # the column store, pinned, into reports/measure/e4/ only
reports/measure/e4.sh export                           # the record out of MySQL as files
reports/measure/e4.sh store copy narrow flat walk      # 1, 2 and 3, each timed
reports/measure/e4.sh store wide                       # 3 again, by the store's own SQL
reports/measure/e4.sh theirs                           # E3's and AMPATH's tables, to compare with
reports/measure/e4.sh store equal-narrow equal-visits equal-flat equal-wide equal-widesql
reports/measure/e4.sh store plant                      # small faults put in: do the comparisons see them?
reports/measure/e4.sh store give give-narrow && reports/measure/e4.sh back && reports/measure/e4.sh back-narrow
```

The large size: `e1.sh make 100000`, `e1.sh load held`, then with `O4_E4_SIZE=large` in front: `e4.sh export`, `e4.sh store copy narrow-stretch flat-stretch walk wide`, and for the comparison `e4.sh sums`, `e4.sh sums-packed`, `e4.sh store sums-store sums-packed-store equal-writings`. It needs about 45 GB of free disk, and the small size's tables and files removed first. Times go to `reports/measure/.out/e4-times.tsv`. Generated data and the store's file are not kept in git.

## The column store, and how the rows get there

- **DuckDB 2.0.1,** by its own package for Node, `@duckdb/node-api` at exactly `2.0.1-r.2`, with a lock file, in `reports/measure/e4/package.json` and nowhere else. **Why it is there:** it is what this sitting was asked to measure. MIT licence. It was the newest version on the package registry this day; the registry also marks a long-term line, 1.4.5.
- **Its documentation could not be read from here.** Its site and the site its add-ons come from are both closed to this machine. So everything below is from the package's own bundled help (`duckdb_settings()`, `duckdb_extensions()`) and from what was seen to happen. A web search returned a few lines of its 2.0 pages, which say that a MySQL database can be attached read-only by the add-on `mysql`.
- **That add-on is not in the package** (the package lists it as not installed), so **attaching to MySQL was not tried.** The rows go by **exported files:** three tables of the record, whole, with only the columns needed (14 of the answers' 30, struck-out rows included with their mark), written by the database's own command-line client and read in by the store. Free text goes as hexadecimal digits, so that no tab, line's end or word `NULL` inside a text can be mistaken for the file's own.
- **Settings:** 4 GB of memory (`memory_limit`), 2 threads, and the whole process held to two of the machine's four processors. Work that does not fit in memory may overflow to a folder beside the file. **The limit is on the store's own memory and not on the process,** which here also holds Node; the most the process held is given beside each time.
- Each stage's time ends when its rows are safely in the store's file.

**The machine:** a new cloud machine of the kind E1 and E3 used (4 processors, Intel Xeon 2.10 GHz, 15.7 GB, Linux 6.18, Docker 29.10.2) and E1's own `held` server: MySQL 5.7.44, 2 processors, 4 GB. **Not the same machine as theirs,** so E3's narrow table, packed table and walk and AMPATH's flat tables and summary were timed again here, and those are the figures to set beside. AMPATH's summary (482.6 seconds) had the generator of the larger data and some comparisons running beside it, on processors its server does not have; all the others ran alone. The data was made again from E1's seed number: the same counts to the row.

## 1. The narrow table, at the small size

`copy.sql` reads the files in; `narrow.sql` is E3's own question in this store's words: the same rows, the same twenty columns, the same order. It has **no key and no index:** the store makes none unless told.

Three builds from an empty store, nothing else running. Seconds.

| Stage                                                    |            Three builds | Processor time | Memory at most |
| -------------------------------------------------------- | ----------------------: | -------------: | -------------: |
| The record's three tables out of MySQL as files (883 MB) |        12.6, 12.7, 10.5 |                |                |
| The files into the store                                 |           3.3, 3.9, 3.5 |     6.2 to 7.4 |         0.6 GB |
| The narrow table and its visit records                   |           3.6, 3.5, 3.6 |     6.6 to 7.0 |         1.6 GB |
| **The first hop, record to narrow table**                |    **19.5, 20.0, 17.6** |                |                |
| E3's in MySQL: here; E3's own two                        | **149.1;** 139.1, 158.5 |                |                |

- **About eight times quicker,** and two thirds of what is left is MySQL giving up the rows. Two sessions at once, half the answers each, took 12.3 against 14.4 for one just before: not worth having at this size.
- The very first run, with the server's memory not yet settled, was 14.4 + 3.6 + 3.9 = 21.9.

**Shown equal to E3's own** (`equal-narrow.sql`, `equal-visits.sql`): E3's table was exported from MySQL and laid beside the store's **row for row, by the answer's number, every one of the twenty columns, nothing sampled.** 8,454,421 rows in each, 8,454,421 in both, **0 differences in any column.** The visit records: 201,609, 0 differences.

- **What it cannot see:** both sides came out of MySQL as text by the same client, so a number that client writes badly would be wrong on both sides alike. **So the store's table was also loaded back into MySQL and compared there by the server itself,** values and not text: 8,454,421 of 8,454,421 the same in every column.
- What neither sees: an error the two share because the store's question was written from E3's. The packed table below, beside AMPATH's own program, is the check on that.
- **Would it notice?** Small faults were put in on purpose and taken back (`plant.sql`): a number moved by a millionth, one answer's group forgotten, one row lost, one space in one packed text, one date moved by a day. Each was reported, each once.

## 2. AMPATH's packed table from it, at the small size

`flat.sql`: the grouping of E3's `flat-from-narrow.sql`. Two things MySQL does by itself had to be said: empty codes come first in the order, and a whole number is written `120` and not `120.0`.

| Compared with AMPATH's own `etl.flat_obs`, made here by its program unchanged |                    Result |
| ----------------------------------------------------------------------------- | ------------------------: |
| Rows: AMPATH's, the store's, in both                                          | 201,609, 201,609, 201,609 |
| Each of the six plain columns: rows that differ                               |                         0 |
| The packed answers: rows not the same letter for letter                       |   0 (139,885,259 letters) |
| The packed days: rows not the same letter for letter                          |                         0 |

Every column of every row, compared in the store; and once more in MySQL after loading back: 201,609 of 201,609. **Time: 7.9, 7.2, 6.8 seconds** (memory at most 2.6 GB), beside 19.5 for the same from E3's narrow table in MySQL, and AMPATH's own 102.6 from the record (110.1 with its laboratory and orders tables, which find nothing here).

Not tried by this data, as in E3: numbers that MySQL would write with a power of ten, letters outside AMPATH's older character set, a packed text longer than the server's limit (the longest here is 764 letters).

## 3. The wide table's five columns, at the small size

**First way: E3's walk, its files unchanged, over the store's rows** (`store.ts walk`). The walk's program is handed the same lines of text the MySQL client gave it, ten thousand patients at a time.

| Part                                               | From the store (three) | From MySQL, here (E3's own) |
| -------------------------------------------------- | ---------------------- | --------------------------: |
| Reading the rows                                   | 1.26, 1.26, 1.23       |                         3.5 |
| Making patients of the lines (and MySQL's persons) | 0.74, 0.69, 0.75       |                         0.7 |
| The walk itself, and its rows as text              | 0.63, 0.67, 0.69       |                         0.6 |
| Writing 201,609 rows                               | 0.17, 0.14, 0.13       |                         2.5 |
| **In all**                                         | **2.8, 2.8, 2.8**      |        **7.3** (6.0 to 6.5) |

**Second way: the store's own SQL, no program** (`wide.sql`): window functions carry the return date, the death, the regimen and the start date forward. **0.6 seconds.**

**Both shown equal to E3's wide table on all 201,609 rows, all fourteen columns** (the five, and the answer a date came from, the rule, the place and the visit's own), 0 differences; and E3's wide table was made again here and is equal to AMPATH's summary in all 201,609 rows of the five columns.

- **The second way is quicker by two seconds and is not recommended.** It is a third writing of rules that already have two, a hundred lines with no test on a patient of three visits, and one case is knowingly left out (a start date typed as 1 January 1900 itself). It earns its place here as a check: two writings that share no code agree.
- What E3 said of this equality holds here: every patient is one of fourteen, and several rules are never met.

**A by-way worth more than expected: the narrow table for MySQL, made in the store and loaded back.** Written out in the order of its key (4.7 seconds) and loaded into the same table with the same three keys (59.8), it is E3's table to the last value, and it is there in about **84 seconds from the record beside 149.** The packed and wide tables load back in 6.5 seconds (0.9 to write them out). So AMPATH's own summary could be run, unchanged, on a packed table made in about **34 seconds** in place of its 110.

## 4. Ten times the size: 100,000 patients

Everything above was done after 25 minutes by this machine's clock, so the larger size was tried. **It was reached whole:** 100,000 patients, 2,005,300 visit records, 84,585,997 answers, by E1's generator (about three minutes) and E1's loading (14 minutes 18 seconds). 84.0 million answers stand, in 2,001,353 visit records.

| Stage                                             |                                 Seconds | Ten times the small one's | Memory at most | Overflow at most |
| ------------------------------------------------- | --------------------------------------: | ------------------------: | -------------: | ---------------: |
| The record out of MySQL as files (9.0 GB)         |                                   132.1 |                105 to 127 |                |                  |
| The files into the store                          |                                    40.3 |                  33 to 39 |         1.2 GB |             none |
| The narrow table **as one statement**             | ⚠ **stopped after 12.5: out of memory** |                           |         4.1 GB |           3.0 GB |
| The narrow table, ten thousand patients at a time |                                    51.7 |                  35 to 36 |         3.1 GB |             none |
| AMPATH's packed table, as one statement           |                                    73.9 |                  68 to 79 |         4.1 GB |           0.5 GB |
| The same, ten thousand patients at a time         |                                    79.0 |                           |         3.8 GB |             none |
| The wide table by E3's walk, five columns         |                                    29.5 |                        28 |         2.2 GB |             none |
| The same by the store's own SQL                   |                                     5.9 |                         6 |         1.8 GB |             none |
| **The first hop, record to narrow table**         |                                 **224** |                176 to 200 |                |                  |
| **All: narrow, packed and wide**                  |                                 **333** |                272 to 302 |                |                  |

- **What stopped, and what mended it.** The store is known for working on data larger than its memory. That held for most stages and **not** for the narrow table as one statement: it joins the answers to themselves (for a group's question) and sorts them all, and at 4 GB it wrote 3 GB of overflow and gave up. The second try cut the work by patients, ten thousand at a time, and went through (`narrow-stretch.sql`). **Whoever carries this must cut the work by hand;** the store does not do it for them. The packed table went through either way.
- **Nothing here is a limit reached.** The machine's disk was the nearest: the record in MySQL is 19 GB, the files 9, the store 3.6 with every table in it. A size of 200,000 patients would have needed files deleted as they were read.
- One run of each.

### What was shown equal at this size

- **The narrow table: every row, by fingerprint.** MySQL read the record itself by E3's own question, wrote each row's twenty values as one text, took its fingerprint (md5) and added the fingerprints up, for each tenth of the patients; the store did the same over its table (`sums-record.sql`, `sums-store.sql`). **83,952,374 rows on each side and all ten sums the same.** What it cannot see: which row is wrong, if one were; two faults that cancel to the last of some twenty figures, which chance will not do; and the first 52 bits of each fingerprint are used, not all. It does not go through the exported files on MySQL's side, so it is a check on those too.
- **The packed table: for one patient in fifty only, and not beside AMPATH's own program.** MySQL made the packed text itself from the record, in the words E3 showed to be AMPATH's own, for 2,000 patients: 40,242 visit records, the fingerprints' sums the same in all ten parts (`sums-packed.sql`). AMPATH's program was started for the whole and **stopped after about 17 minutes, still in its first search.** It shared the server with the check above, so that is no measure of it. **So the 74 and 79 seconds rest on a sample here, and on the full equality at the small size.**
- **The wide table: two writings of the rules agree** in all 2,001,353 rows and every column (E3's walk, and the store's own SQL). Not beside AMPATH's summary, which was not built at this size.
- **E3's narrow table was not built in MySQL at this size,** so whether it would have fitted, and in what time, is still a guess. One hint: only to read those rows and add up their fingerprints took MySQL **18 minutes** with four sessions and all four processors lent to it, AMPATH's program running beside.

## 5. What this means

### The two numbers

| A full build from nothing, seconds                                       |                   AMPATH's, here (E1) | E3's way, all in MySQL, here (E3) | With the column store |
| ------------------------------------------------------------------------ | ------------------------------------: | --------------------------------: | --------------------: |
| **Small size.** Record to the first table (AMPATH: packed; ours: narrow) |                             110 (104) |                  149 (139 to 159) |          **18 to 20** |
| The packed table from the narrow one                                     |                                       |                     19 (17 to 18) |                7 to 8 |
| The facts of each visit (AMPATH: 153 columns; ours: five)                |                             484 (496) |                      7 (6 to 6.5) |                   2.8 |
| **All of it**                                                            |                         **594** (600) |              **176** (163 to 183) |          **27 to 30** |
| **Large size,** all of it                                                | not run; about 6,000 if in proportion |                           not run |               **333** |

(The monthly dataset, 494 seconds in E1, is in none of these.)

- **Against E3's way the store is six times quicker; against AMPATH's chain about twenty times,** and the second figure is not a fair one, as said below.
- **It answers E3's worry.** The first hop, which E3 found slower than AMPATH's own packing, becomes five to six times quicker than AMPATH's packing, and stays in proportion at ten times the size on two processors and 4 GB.

### Is it worth adding? Yes, for the full build and the nightly comparison, and for nothing else

- **Yes,** because at a clinic system's size it turns a build from nothing into minutes (333 seconds for 84 million answers) on a modest machine, with a narrow table shown to be the same. The design's judgement of alternative E ("likely the fastest way to do a full build and the nightly check") held, and its guess for the packed table ("under 10 minutes in a single-file column store") held: 74 seconds.
- **It is not the live table.** It follows no changes. The daily upkeep still needs the narrow table in the clinic's own kind of database, mended by visit record, and the list of what changed; the store takes nothing off that work. E3's next steps (the list and the nightly comparison) still come first.
- **It would matter less if a full build is rare.** The design's first question to the owner (how often, and how long did it take?) decides how soon this is worth doing, not whether it works.
- **It does not touch what is slow in AMPATH's chain.** That is the summary's searching of text (E1). The store makes the summary's input quicker and leaves the summary its 483 seconds. What saves those is the walk, and the walk is as quick from MySQL, near enough (7 seconds against 3).

### What it costs to carry

- **A new dependency:** 183 MB on disk as installed from the lock file, which brings the store itself (about 90 MB) in two builds for Linux where one is used; three small packages beside it; MIT and Apache licences, no server to run. Its versions move fast (the version used here was packaged four days before this sitting). Whether a file written by one version opens in the next was not tried and could not be read.
- **A second copy of the record in one file,** with every answer in it: about 0.3 GB at the small size and 3.6 at the large, with every table of this page in it (MySQL holds 2.0 and 19 GB for the record alone). Made-up patients repeated from fourteen patterns pack far smaller than real ones would. **It must be guarded as the database is:** it is a plain file, with no login of its own.
- **During the export the record lies in plain files too,** 9 GB of them, and they must be deleted. The store's own reader of MySQL would do away with them; that was not tried.
- **Two dialects.** The narrow and the packed table are now each written twice, in MySQL's words and the store's, and the two differ in small ways that matter (where empty values sort, how a number is written). Only a comparison holds them together.
- **As old as the last export.** No change-following of any kind.
- **Who can query it:** a program or a person at that machine, with the store's own small program or its packages for the common languages, in SQL much like MySQL's. No one over the network, and none of AMPATH's reports, which ask MySQL. **While one program has the file open to write, no other may open it even to read;** any number may read together (tried, `locks.mjs`). So what people and AMPATH's programs should use is what is **loaded back** into MySQL.

### What makes the comparison unfair

1. **Two processors against one.** MySQL runs a statement on one processor, the store on both. By processor time the store's narrow table is 13 to 14 seconds of work, not 7, and the export is MySQL's own on top.
2. **MySQL's tables are kept ready to be changed:** three keys, each row safe on disk as it is written, one patient mended in a tenth of a second. The store's have no key and are written once. The by-way in part 3 is the fairer race: the same table with the same keys in MySQL, 84 against 149.
3. **The files were still in the machine's memory** when the store read them, over and above its 4 GB, and MySQL had read the record before each export. MySQL itself was given 2 GB of its 4 for its own store, as in E1.
4. **Five columns of 153,** as in E3, with no laboratory answers and no orders. Nothing here says what the whole summary would take.
5. **Fourteen patterns of patient** repeat ten thousand and a hundred thousand times. A column store gains by repetition, in size and in time, more than MySQL does. A real record would be slower to read here, by how much is not known.
6. **The first hop's columns were chosen:** 14 of the answers' 30 left MySQL.
7. **AMPATH's programs were written to be kept up by rounds** and not for this race, and MySQL 5.7 is an old server.

## Not done, and not sure of

- **Attaching to MySQL directly.** The add-on could not be fetched. It would do away with the files; whether it is quicker is not known, since MySQL giving up its rows is already most of the first hop.
- **The store's documentation was not read,** so nothing here is a claim of what it promises, only of what it did.
- **The monthly dataset, and the laboratory and orders tables.**
- **AMPATH's and E3's full builds at the large size,** and so the packed table beside AMPATH's own there. That is sitting E2's.
- **A nightly comparison made with the store.** Its parts were run here (the record read whole, fingerprinted and added up); the job itself was not built.
- **More memory, more processors, other versions.** One setting was tried.

**Start and end by this machine's clock, UTC, 25 Dec 2026:** 06:31:09 to about 07:45, inside the ninety minutes. The two earlier sittings found that this kind of machine's clock moves only while a command runs, so the time that passed may be more, by an amount not known here. The timings of the stages are each within one command and are not touched by that. Reported cost is not visible to this sitting.
