# Sitting E3: a first thin slice of the walk, shown equal and then timed

25 Dec 2026. The third of the four sittings of the measurement plan in [the extraction design](../../design/extraction.md) (part 5), after [E1](extraction-e1.md). An **experiment** under `reports/measure/`; nothing in the product reads it. **Made-up data only.** No AMPATH server was contacted, AMPATH's report server repository was not opened, AMPATH's programs (public ETL repository, commit `f2c02d9`) were run unchanged as the referee, and the test backend's software was not changed.

**For a physician.** Today a patient's summary is worked out by a long program that searches text many times over. This sitting tried the other way the design proposes, on ten thousand invented patients: keep each answer once in a plain table, then go through each patient's visits once, oldest first, carrying forward what is still true (the return date, whether a regimen is on record, when treatment started, a death). For the handful of facts tried, the new way gave **the same answer as AMPATH's program on every one of 201,609 visits,** and the same as our two report calculators on every visit. Where a clerk later strikes out a single wrong return date, AMPATH's summary goes on showing it; the new way showed the patient's own earlier date at once. It was also much quicker, but it worked out five facts where AMPATH's summary works out 153, so the speed is a promise and not yet a result for the whole summary. Nothing here has been checked by anyone who knows the report or the clinic.

## In short

- **The narrow table:** 8,454,421 standing answers of 201,609 visit records, made from the copy of the record in **139 and 159 seconds** (two builds). That is **slower than AMPATH's own packing** (97 to 108 seconds).
- **AMPATH's packed table made from it is AMPATH's own:** 201,609 rows of 201,609, every column, **letter for letter** (139,885,259 letters), in **17.5 seconds.** No difference of any kind was found, before the changes or after them.
- **The walk** fills a wide table of one row a visit with five columns. **Equal to AMPATH's newer summary in all 201,609 rows of all five** after a build from nothing; equal to the calculators' own rules, unchanged, asked about each of the 201,609 visits in turn; equal to the calculators on the 24 definition-page patients in all 288 patient-months, and to the replica's newer summary on their 29 rows.
- **The wide table from nothing: 6.0 to 6.5 seconds,** beside AMPATH's summary at 462 here and 495 in E1. Of the six seconds the walk itself is **0.6;** reading is 3.1 and writing 2.3.
- **After one change, a correct row in 0.07 to 0.08 seconds** for each of the four kinds, twelve of twelve, with one row written each time. **How the change is noticed was not built: the walk was handed the patient.** AMPATH's own work on one patient is about 0.1 second; its 6 seconds are the noticing.
- **An answer struck out alone:** right at once here, 3 of 3. AMPATH's own next round left all three wrong, as E1 found: the only 3 cells of 1,008,045 that differ after the changes.
- **On demand for one patient, no table:** median 2.5 ms from the narrow table (worst 7), median 7.7 ms straight from the copy of the record (worst 24), 100 patients.
- **Not a fair race yet:** five columns of 153, no laboratory answers, no looked-ahead column, no noticing of change, and made-up patients that are fourteen patterns repeated. An honest guess for the whole summary by this way is **one to two minutes, five times quicker and not eighty.**

## Run it

```sh
(cd engine && npm ci --ignore-scripts)        # once
reports/1a.sh && reports/measure/e1.sh seed && reports/measure/e1.sh make 10000 && reports/measure/e1.sh load held
reports/measure/e3.sh narrow                  # 1: the narrow table, timed
reports/measure/e3.sh ampath                  # the referee: AMPATH's flat tables and summary, unchanged
reports/measure/e3.sh flat                    # 2: the packed table from the narrow one, compared
reports/measure/e3.sh check                   # the walk's unit tests; the compiler in strict mode
node reports/measure/e3/fill.ts replay        # the walk beside the calculators' rules, every visit
reports/measure/e3.sh walk                    # 3: the wide table by the walk, timed
reports/measure/e3.sh compare                 # beside AMPATH's summary, column by column
reports/measure/e3.sh demand                  # one patient on demand, 100 patients
reports/measure/e3.sh changes                 # twelve changes, each patient done again
reports/measure/e3.sh round                   # AMPATH's own next round over the same changes
reports/measure/e3.sh compare && reports/measure/e3.sh flat
reports/measure/e3.sh nothing                 # both tables again from nothing; what is the same
```

The 24 definition-page patients, on the replica's own server (start the backend first):

```sh
reports/4.sh --records && reports/2b.sh
docker exec -i -e MYSQL_PWD=openmrs o4-reports-replica-db-1 mysql -uroot < reports/measure/e3/narrow.sql
export O4_E3_SERVER=replica
node reports/measure/e3/fill.ts full && node reports/measure/e3/fill.ts replay
node reports/measure/e3/compare-summary.mjs o4-reports-replica-db-1 openmrs
node reports/measure/e3/pages.ts
```

Times go to `reports/measure/.out/e3-times.tsv`. Generated files and tables are not kept in git.

## The machine, the language

- A new cloud machine of the kind E1 used (4 processors, 15.7 GB, Linux 6.18, Docker 29.10.2), and E1's own `held` server: MySQL 5.7.44 by the same fixed image and settings, 2 processors and 4 GB, durable writes. **Not the same machine as E1's:** AMPATH's flat table and summary were therefore timed again here (108 and 462 seconds; E1 had 97 and 495), and both figures are given.
- The data was made again by E1's generator from E1's seed: the same counts to the row (10,000 patients, 202,016 visit records, 201,609 with a standing answer).
- **Language and runtime.** The two tables that are only a reshaping (the narrow table, the packed table) are **SQL**, two files. The walk is **TypeScript run by Node 22 as it stands,** because the calculators are, and the walk takes their numbers, concepts and helpers by import with none of their files changed. **No new dependency:** the repository has no database library, so the walk talks to the database through the database's own command-line client inside the server's container, kept open as one session. That costs something on every statement, and a real client library would be quicker.
- The walk's program ran **outside** the held server, on the machine's other processors. The server was held to two; the whole was not.
- While anything was timed, the held server was the only one running, but for the first narrow build (139 s), when two idle servers stood beside it.

## 1. The narrow table

`reports/measure/e3/narrow.sql`. One row for each row of the record's table of answers that stands: not struck out, in a visit record that is not struck out, of a person who is not struck out.

| Column                                                                                         | What                                                                            |
| ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `person_id`                                                                                    | the patient                                                                     |
| `encounter_datetime`, `encounter_id`                                                           | the visit record's day and time, and the visit record                           |
| `obs_id`                                                                                       | the answer's own number in the record                                           |
| `encounter_type`, `form_id`, `location_id`, `visit_id`                                         | the visit record's kind, form, place and whole visit                            |
| `concept_id`                                                                                   | the question                                                                    |
| `value_kind`                                                                                   | which kind of value: coded, numeric, datetime, text, drug, modifier, or `group` |
| `value_coded`, `value_numeric`, `value_datetime`, `value_text`, `value_drug`, `value_modifier` | the value, in the column of its kind                                            |
| `obs_datetime`                                                                                 | the answer's own day                                                            |
| `obs_group_id`, `group_concept_id`                                                             | the group it sits in, and that group's question                                 |
| `date_created`                                                                                 | when it was saved                                                               |

- **Indexes.** The table's own order (its primary key) is patient, visit day, visit record, answer: one patient's answers lie side by side, oldest first, and are read with no sort. Two more: by visit record, by answer number.
- **Beside it, `o4.visit_record`:** one row for each visit record with a standing answer (201,609), in the same order. It is what the walk takes as "a visit".
- **One thing is kept that is not an answer.** A row that only holds a group together has no value; it is kept, marked `group`. AMPATH's packed table takes its newest date of saving from those rows too, so equality needs them.
- **Not in it:** the concept's stable identifier and a table that maps concepts (the design's parts 3 and 4). The copy of the record here already carries AMPATH's numbers, put there by the layer of steps 1b and 2.

**Time to make it:** 139.1 seconds, and 158.5 the second time, for 8,454,421 rows; the visit-record table is in that.

## 2. AMPATH's packed table from the narrow table

`reports/measure/e3/flat-from-narrow.sql`: one statement, the same words for each value as AMPATH's `flat_obs_v1.3.sql`, reading `o4.answer`. Compared by `compare-flat.mjs` with AMPATH's own `etl.flat_obs`.

| Compared                                                                        |                    Result |
| ------------------------------------------------------------------------------- | ------------------------: |
| Rows: AMPATH's, ours, the same visit record in both                             | 201,609, 201,609, 201,609 |
| Patient, whole visit, day, kind, place, newest date of saving: rows that differ |                 0 of each |
| The packed answers: rows not the same letter for letter                         |   0 (139,885,259 letters) |
| The packed days of the answers: rows not the same letter for letter             |                         0 |

- **Number formatting:** no difference. The narrow table keeps a number as the record does, so the server writes it the same way.
- **Order of ties:** no difference found. One could arise: AMPATH's program asks for no order among answers to one question with the same coded value, and takes what the server gives; ours adds the answer's number as the last word of the order. On this data the server gave AMPATH that order too. The comparison names this kind apart if it ever shows.
- **Anything else:** nothing.
- **After the twelve changes** below, with the narrow table mended one patient at a time and AMPATH's own round run over the same record: equal again, 201,609 rows, letter for letter.
- **Time:** 17.5 and 18.1 seconds from the narrow table. AMPATH's own from the record: 108.4 here, 96.7 in E1.
- Not made: the laboratory and orders tables (the made-up record has no such rows), and visit records with no visit of their own (there are none here, so AMPATH's stand-in number for them was not tried).

## 3. The walk

`reports/measure/e3/walk.ts`, pure: no database, no clock. For one patient, the visit records oldest first; `step` makes the state after a visit from the state before it and that visit's answers, and that visit's row. Nothing earlier is read again.

**What is carried:** the return date in force and the answer it came from; the last clinical visit and the return date it had; a death known from a visit; whether the last visit that settled it said there is a regimen; the start date, the rule that set it, and its place.

**The wide table, `o4.visit_state`,** one row a visit record: `encounter_id`, `person_id`, `encounter_datetime`, `encounter_type`, `location_id`, and

| The walk's column                                           | The term                                  | AMPATH's newer summary column  |
| ----------------------------------------------------------- | ----------------------------------------- | ------------------------------ |
| `is_clinical`, `not_read`                                   | the month's visit: this record can be one | `is_clinical_encounter`        |
| `return_date`, `return_date_obs`                            | active: the return date kept              | `rtc_date`                     |
| `death_date`                                                | active: the date of death                 | `death_date`                   |
| `regimen_on_record`                                         | a regimen on record                       | `cur_arv_meds` is not empty    |
| `art_start_date`, `art_start_rule`, `art_start_location_id` | line 3.1's start date                     | `arv_first_regimen_start_date` |

"Active on 31 March" is true only as of a day asked about, so it is not stored, as the semantic-layer design says: `monthsRow` and `activeAt` work it out from a row.

**Run for one patient with no table:** `walk(facts, kinds, regimens)` takes a patient's facts and gives the rows. `pages.ts` does it from what the backend's ordinary interface gave, and from the copy of the record; `fill.ts demand` times it.

**What was reused, and what had to change.** No file of the calculators was edited or copied whole. Taken by import, unchanged: every number and concept, `answersTo`, `dayOf`, the day arithmetic, the kinds of visit and the list of regimens. **Written again, as steps:** the four rules themselves. The originals answer "what holds at this visit?" by reading every record up to it again, which is right for one month of one patient and is not a walk. **Copied:** the short list of answers that leave a record out whole, which `shared-rules.ts` keeps to itself. So for now there are **two writings of four rules,** which the design warns against; they are held together by a test over every visit (below), and one of them should go.

### Shown equal

**(a) The 24 definition-page patients** (line 3.2's fourteen, line 3.1's ten), records made by `reports/1a.sh` and `reports/4.sh --records`, AMPATH's programs run over them by `reports/2b.sh`.

| Beside                                                             | Compared                                                     | Result                                 |
| ------------------------------------------------------------------ | ------------------------------------------------------------ | -------------------------------------- |
| The calculators' answers, every month of 2026 (288 patient-months) | has a month's visit; line 3.2 counted; line 3.1's start date | **0 differ,** the walk run both ways   |
| The calculators' rules asked about each visit in turn              | return date, death, regimen, start date, its rule and place  | **0 differ**                           |
| The replica's newer summary, its 29 rows for these patients        | the five pairs of columns above                              | **equal in all 29 rows, every column** |

In those months 36 are before a first visit, 37 are counted on ART and 250 have a start date. The replica's server also holds 995 visit records of other made-up persons, of kinds AMPATH's summary does not read; the walk's table has rows for them and the summary has none.

**(b) The small size, all 201,609 rows,** AMPATH's summary built from nothing by its own program unchanged:

| Pair                                              | Differing cells |
| ------------------------------------------------- | --------------: |
| `is_clinical_encounter` / `is_clinical`           |               0 |
| `rtc_date` / `return_date`                        |               0 |
| `death_date` / `death_date`                       |               0 |
| `cur_arv_meds` empty or not / `regimen_on_record` |               0 |
| `arv_first_regimen_start_date` / `art_start_date` |               0 |

So there was no cell to explain by a known fault, and none laid to the walk. The faults E1 and [the replica's page](replica-on-mysql.md) name (`visit_num`, `prev_clinical_datetime_hiv`, `prev_arv_end_date`, `hiv_start_date`, `arv_start_date`) are in columns this slice has not taken on.

And beside the calculators' own rules, unchanged, asked about every visit in turn (`fill.ts replay`): **10,000 patients, 201,609 visits, 0 differ.**

**How much that equality tries.** Less than its size suggests, because every patient is one of fourteen:

- 3,039 rows keep a return date from an earlier visit; 9 have none. 38,758 rows have no regimen on record. The start date is set by rule 1 in 14,404 rows, rule 3 in 18,837, rule 4 in 168,360 (the stand-in 1 January 1900), and is empty in 8.
- **Never met at this size:** a start by rules 2, 5 or 6, or a typed date replacing 1900; a death known from a visit (all 14,387 rows with a death have it from the person's record); a record left out whole; a visit of a kind that is not clinical (so the first pair is equal trivially: every row is 1); two visits in one minute. These are tried by the unit tests and, in part, by the 24 patients, and by nothing larger.

### After a change: where AMPATH's column is wrong

Twelve changes were made (part 4), each patient done again by the walk, and then AMPATH's own next round was run over the same record, unchanged. Its list held 9 patients: the lone struck-out answers put nobody on it.

| Pair           | Differing cells after the changes | Which                                                         |
| -------------- | --------------------------------: | ------------------------------------------------------------- |
| `rtc_date`     |                                 3 | patients 1205, 1293, 1360: visit records 97028, 90207, 114806 |
| the other four |                                 0 |                                                               |

**The known fault, by name: the lone struck-out answer** (E1, "An incremental round beside a build from nothing", 1). In each of the three the visit's return date was struck out and nothing put in its place. AMPATH's summary still shows the struck-out day (4 March 2021 for patient 1205); the walk shows 17 January 2021, the day the patient's clinical visit before had given, from answer 3913692, which stands in the record. That is the patient's own value by the page's rule, and it is the value E1's build from nothing by AMPATH's own program gave for the same patient. AMPATH's own flat table is right in all three.

**A build from nothing beside the tables as the changes left them** (`e3.sh nothing`): narrow table 8,454,417 rows of 8,454,417 the same in every compared column; wide table 201,609 of 201,609 the same in every column. Done a second time with nothing changed, each of the twelve patients wrote no row.

## 4. Timed

Held server, alone, seconds. Only what part 3 showed equal.

### A full build

| What                                     |          Here | AMPATH's chain doing the same, E1 (and here) | The design's guess, a tenth of the large size's | Held?                                     |
| ---------------------------------------- | ------------: | -------------------------------------------- | ----------------------------------------------- | ----------------------------------------- |
| The narrow table                         |  139.1, 158.5 | `flat_obs` 96.7 (108.4)                      | 2 to 4 minutes                                  | **Yes.** But slower than AMPATH's packing |
| The packed table from it                 |    17.5, 18.1 | (in the line above)                          | 3 to 6 minutes                                  | **No: ten to twenty times quicker**       |
| The wide table by the walk, five columns | 6.0, 6.1, 6.5 | the summary, 153 columns: 495.3 (461.8)      | half a minute to a minute and a half            | **Yes, for five columns only**            |
| Line 3.2's facts for every visit         |    (the same) |                                              | under 2 minutes                                 | Yes                                       |

Where the wide table's six seconds go (the first build): reading the visit records 0.2; **reading the 626,579 answers to the fourteen questions the walk reads 2.2;** the persons, and making patients of the lines, 0.7; **the walk itself and its rows as text 0.6;** writing 201,609 rows 2.3. The walk alone takes 0.018 thousandths of a second for a patient at the median, 2.2 at the worst.

So the first hop and the walk together are about **165 seconds** (narrow 139 to 159, wide 6), beside AMPATH's packing and summary at 592 in E1 and 570 here. **Nearly all of ours is now the narrow table.**

### One change, to a correct row for that patient

**The walk was handed the patient.** Nothing here looks for what changed; AMPATH's figures include its looking. Each change was made by E1's `change.mjs` to the same patients as in E1 (thirty visits each), three times.

| Change                      | The patient's answers made afresh | The walk, and rows written | **In all** (three)  | Rows written            | AMPATH's chain, E1: in all; of it the summary stage | The design's guess   | Held?                     |
| --------------------------- | --------------------------------: | -------------------------: | ------------------- | ----------------------- | --------------------------------------------------- | -------------------- | ------------------------- |
| One changed answer          |                    0.069 to 0.074 |             0.005 to 0.007 | 0.082, 0.080, 0.074 | 1 of 30                 | 6.3 to 6.8; 0.42 to 0.45                            | under 1 second       | Yes, without the noticing |
| One struck-out visit record |                    0.064 to 0.073 |             0.005 to 0.006 | 0.069, 0.078, 0.072 | 1 removed, none written | 5.9 to 6.1; 0.41 to 0.56                            | the same; correct    | Yes; the visit is gone    |
| One late-entered visit      |                    0.064 to 0.071 |             0.004 to 0.006 | 0.076, 0.070, 0.069 | 1 new                   | 6.0; 0.44 to 0.65                                   | the same; correct    | Yes                       |
| One answer struck out alone |                    0.062 to 0.069 |                      0.004 | 0.067, 0.073, 0.069 | 1 of 30                 | 5.9 to 6.2, **never corrected**                     | right in every table | **Yes, 3 of 3**           |

- **Nine tenths of our time is the narrow table:** a patient's 1,300 or so rows deleted and written again, durably. Mending only the changed visit record's forty rows, as the design says, was not tried and would be quicker.
- **AMPATH's own work on one patient is about 0.1 second** (E1); the rest of its six seconds is one search with no index, which E1 showed an index cures. So **on one change the walk is not meaningfully quicker than AMPATH's patient step.** What it gains is that the lone struck-out answer comes right, that one row is written and not thirty, and that no batch of other patients is touched.
- The late visit's answers are a copy of an earlier visit's, so no later row changed; a late visit that changes later rows was tried only in the unit tests.

### The walk on demand, one patient, nothing written

100 patients spread through the 10,000 (1,960 visits), through one client kept open:

| Read from                                               | Median |   Worst | The design's guess | Held? |
| ------------------------------------------------------- | -----: | ------: | ------------------ | ----- |
| The narrow table                                        | 2.5 ms |  7.1 ms | under 0.1 seconds  | Yes   |
| The copy of the record itself (no table of ours at all) | 7.7 ms | 24.3 ms | under 0.1 seconds  | Yes   |

Through the backend's ordinary interface it was run for the 24 patients and not timed.

### What makes the comparison unfair

1. **Five columns against 153.** The walk reads fourteen questions; AMPATH's main pass asks up to 395 things of a row.
2. **No laboratory answers, no orders,** as in E1: the viral load and CD4 rules, a large part of a real summary, are not in either side's time in any real way.
3. **No looked-ahead column.** The design's second, backward step was not written; none of the five needs it.
4. **No noticing of change,** and no list of changed visit records. A round here costs nothing only because it was not built.
5. **The walk's program used a processor the held server did not have.**
6. **AMPATH's summary searches packed text because that is what it was given.** E1 found a quarter of its time in one small function that a fixed table of drug numbers would cure. A mended AMPATH program would be much nearer.
7. **One machine, one or three runs of each, fourteen patterns of patient.**

**What the rest would cost, honestly: it cannot be measured here, and this is a guess.** If the walk took on all 153 columns, it would read most answers and not 7% of them (reading: about 30 seconds in place of 2.2), make patients of twelve times the lines (about 8), do thirty times the rule work (about 18), and write rows ten times as wide (about 25). **About 80 seconds, say one to two minutes,** beside 462 to 495: **four to six times quicker, on top of a narrow table that costs 140 to 160.** By the share of AMPATH's main pass instead: these five columns cannot be cut out of its 79%, since the pass is one statement.

## 5. What this says for the design

**Supported by the numbers:**

- **AMPATH's flat table can be made from the narrow table and be the same,** so its summary and monthly programs can run on unchanged (part 4, item 5). Shown letter for letter, and cheap: 17.5 seconds.
- **A walk in ordinary code is the problem's own shape and is cheap** (way Y). Each rule is a few lines, tested alone on a patient of three visits; 201,609 visits are walked in 0.6 seconds. E1's reading holds: what is saved is the searching of text, and only because the answers are typed and narrow.
- **Fold the whole patient and write only the rows that differ** (the judgement against way Z). Thirty visits are walked and compared in 5 thousandths of a second; one row is written. A second path for "only from the changed visit on" would save nothing worth having.
- **The same function on demand, with no table,** in thousandths of a second from the copy.
- **A lone struck-out answer comes right** when the patient is done again from the narrow table.

**Not supported, or not as the design put it:**

- **The first hop is not quicker than AMPATH's; it is slower.** The narrow table takes 139 to 159 seconds against 97 to 108 for packing. At the large size its 8.5 million rows become 85 million and stop fitting in the server's memory. The design's guess held, but its hope that the first hop is the easy part did not.
- **"One changed answer in under a second" says little by itself.** AMPATH's own patient step is a tenth of a second too. The design's case for the single change rests on the list of what changed and the nightly comparison, and **neither exists yet.**
- **"There must be one copy of a rule."** This slice has two, held equal by a test.
- **The full-build claim for the whole summary** is a guess of four to six times, not a measurement.

**What a next sitting should do, in this order:**

1. **The list of changed visit records and the nightly comparison,** with a round timed with nothing changed. It is where a round's cost and the design's claim of missing nothing now lie.
2. **Make the narrow table cheaper, and mend it by visit record:** load it in its own order without the two further indexes and add them after; try the large size (E2's machine), where it will not fit in memory.
3. **Take on more terms, the hard ones first:** a looked-ahead column (the backward step), and the viral load rules, which need laboratory answers in the seed. Then the guess above can be replaced by a number.
4. **Seed patients that try what this data cannot:** a visit of a kind that is not clinical, a record left out whole, a death known from a visit, starts by rules 2, 5 and 6, two visits in one day.
5. **Bring the two writings of the rules to one:** let the calculators ask the walk's rows for the month's visit, and keep the words for a person beside the step that sets a value.
6. **A database library,** when the experiment becomes a part: the command-line client was enough to measure with and is not what to build on.

## Not done, and not sure of

- **Whether equality in five columns says anything about the other 148.** It does not.
- **The time of day to the second.** The walk keeps a visit's time to the minute, as the calculators do; every made-up visit is on a whole minute.
- **The estimate for the whole summary.** Four multiplications, each a guess.
- **AMPATH's summary from nothing after the changes** was not built again (eight minutes); its round was, and E1's build from nothing is cited for the one value that matters.
- **The first narrow build** had two idle servers beside it; the second (158.5 s) ran straight after the keeping of two large tables. Neither is a clean figure; both are given.
- **Whether a real clinic's answers behave like these.** They do not: see E1, "What it is unlike".

**Start and end by this machine's clock, UTC, 25 Dec 2026:** 05:37:34 to about 06:10. **The clock cannot be trusted:** it advances only while a command runs, so the time that passed is more, by an amount not known here. Reported cost is not visible to this sitting.
