# Extraction: from the record's tables to flat tables

## Revision after the measurements

27 Dec 2026. A design sitting. Documents only: nothing was built and nothing was run. It reads the four timing sittings ([E1](../reports/steps/extraction-e1.md), [E2](../reports/steps/extraction-e2.md), [E3](../reports/steps/extraction-e3.md), [E4](../reports/steps/extraction-e4.md); side by side in [one page](../reports/steps/extraction-measurements.md)) and says what they change in this design. Every figure below is from those pages: made-up patients only, each a varied copy of one of fourteen invented ones, on MySQL 5.7.44 held to 2 processors and 4 GB. None says how long anything takes at AMPATH. AMPATH's report server repository was not opened and no AMPATH server was contacted.

**How this page was changed.** This section is new. Below it the page of 25 Dec stands as it was written. Where a claim there was measured false, a note beginning "Corrected 27 Dec 2026" stands beside it and the claim is left to be read; where a recommendation is changed by this section, a note beginning "Revised 27 Dec 2026" points here. No sentence was taken out. (The tables' spacing was made regular by the formatter, in a commit of its own, with no word changed.)

For the project owner to judge. **The three questions of part 6 were decided on 27 December 2026,** and the answers are written there; the rest of this page is still a proposal. "The walk" is what the page below calls the fold: one function that goes through one patient's visits once, oldest first.

### In short

- **The owner's memory holds, and the design's explanation of it did not.** Building the HIV summary is the slow part: 87 of about 176 minutes for 100,000 made-up patients, against 35 for the flat tables and 53 for the monthly dataset. But the nine re-orderings this design put at the centre are about a tenth of that time. More than half is searching the packed text, and a quarter is one stored function that works out the regimen.
- **For reports alone, AMPATH's chain with two indexes and that one function rewritten would be fast enough.** A round falls from about 75 seconds to about 3; a full build is a night's work. That is said plainly in part 1, with what it would leave unsolved: wrong rows that nothing ever corrects, no evidence behind a count, rules that exist only as text searches, and a chart no fresher than a round.
- **So the case for the new way no longer rests on speed.** It rests on being right, on one written rule for each term, and on giving one patient's state the moment a chart asks. Speed is a second gain and partly unproven: equal answers were shown for five facts of 153.
- **The architecture is smaller than the one first recommended** (part 2). AMPATH's own programs go on writing AMPATH's own tables, unchanged, and are the referee. Beside them: a list of what changed, and one wide table of one row a visit, written by the walk. **The narrow table of answers is no longer kept in MySQL:** it was the slowest thing we built, and the walk reads one patient straight from the record in thousandths of a second. The column store is kept out of the product for now.
- **The chart's on-demand state needs the least of all:** no list, no table of ours. It can be shown first.
- **Nine small steps** (part 4), about twelve hours and $196 in all if each keeps its budget. The first shows the owner a working list with its evidence, both ways side by side.
- **Three questions** (part 6): may our replica carry the two indexes; may the chart read a fact from the new summary before all 153 are done; was a night enough for a full rebuild.

### What held and what did not

| This design said (25 Dec)                                                | Measured                                                                                                                                                                        | Verdict                                                |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| The summary, not the packing, is the slow part                           | 87 minutes of 176 at the large size; flat tables 35, monthly 53 (E2)                                                                                                            | Held                                                   |
| The nine sorts and thirteen tables a batch are a main cost               | About 10% at the small size, 12% at the large (E1, E2)                                                                                                                          | **False**                                              |
| Searching text is a cost, third on the list                              | It is the cost: 53% in the main pass's own searches, 25% more in `normalize_arvs` (E2)                                                                                          | Understated                                            |
| Rebuilding a whole patient for one change is the central cost            | One patient's rebuild is 0.1 second. A round costs the same whether anything changed (E1, E2)                                                                                   | **False**                                              |
| One unindexed search dominates an ordinary round                         | 57 of 75 seconds; a second search of the same kind is most of the rest. One index: about 16 seconds. Two: about 3, on three rounds with nothing changed (E2)                    | Held; "under 2 seconds with an index" was false        |
| An answer struck out alone never reaches the summary                     | So, 3 of 3 and 6 of 6; the monthly dataset then counts patient-months "active" that a build from nothing does not (E1, E2)                                                      | Held                                                   |
| AMPATH's packed table can be made from a narrow table, letter for letter | 201,609 rows of 201,609, with no laboratory rows or orders (E3)                                                                                                                 | Held, at the small size                                |
| The first hop (the narrow table) is the easy part                        | 139 to 159 seconds against 97 to 108 for AMPATH's packing. Never built in MySQL at the large size (E3, E4)                                                                      | **False**                                              |
| The walk gives AMPATH's answers                                          | Five columns equal in all 201,609 rows; the other 148 not tried. A lone struck-out answer right at once, 3 of 3, where AMPATH's stays wrong (E3)                                | Held, for five columns                                 |
| One patient on demand in under a tenth of a second                       | 2.5 thousandths of a second from a narrow table, 7.7 straight from the copy of the record (medians; worst 7 and 24). Through the backend's ordinary interface: not timed (E3)   | Held                                                   |
| The walk fills the wide table in 5 to 15 minutes at the large size       | Five columns: 6 seconds at the small size. All 153: an estimate only, one to two minutes there, four to six times quicker than AMPATH's (E3)                                    | Not shown                                              |
| A single-file column store is the fastest full build                     | Narrow, packed and five columns: 27 to 30 seconds small, 333 seconds large. It follows no changes. At the large size its packed table was checked for one patient in fifty (E4) | Held, for a full build only                            |
| A full build may take days                                               | About three hours at 100,000 made-up patients, one worker (E2)                                                                                                                  | **False** here; AMPATH's own size and server not known |

Two things nobody predicted. **The monthly step can fall into a slow state,** about 22 hours in place of one at the large size, when the server's stored figures about the summary table are stale (met by chance in E1, made on purpose in E2). And **some summary columns depend on which patients were built alongside:** `visit_num` and `prev_clinical_datetime_hiv` are lost for every patient in the first batch of a call, which is every patient of a small round, and `prev_arv_end_date` can hold another patient's day (E1, E2).

**Why the comparison between the two ways is unfair,** as E3 and E4 say themselves: five columns against 153; no looked-ahead column; laboratory answers and orders absent from E1 and E3; the walk was handed the changed patient and looked for nothing; fourteen patterns of patient repeated, which flatters every figure and a column store most of all; one machine, one to three runs.

### 1. What the case for the new way rests on now

**It rests on four things, in this order.**

1. **Being right, in ways that can be shown.** AMPATH's chain leaves a lone struck-out answer in the summary until something else touches the patient, and the monthly dataset counts by it. A round changes columns of every patient it touches. One column can carry another patient's day. The walk starts every patient from empty and reads only what stands in the record, so none of these can arise in it. **Honestly:** only the first has been shown (3 of 3). The others are true of the walk by how it is made, and are in columns it has not yet taken on.
2. **One written rule for each term, in place of text searches.** A rule in the walk is a few lines that can be tested alone on a made-up patient of three visits. It keeps the number of the answer that decided, so a count can open into its patients with the evidence and a link to the chart, which the decisions page puts first among improvements. AMPATH's packed text has lost that number, the group and the form, so no mending of AMPATH's summary can give the evidence. [Step 4](../reports/steps/4.md) showed a second report line reusing three terms unchanged.
3. **One patient's state at the moment a chart asks.** The walk for one patient takes thousandths of a second and needs no table. AMPATH's table can be no fresher than a round, and says nothing of its own age.
4. **Speed, as a second and partly unproven gain.** For a full build the walk is perhaps four to six times quicker than AMPATH's summary; that is an estimate from five columns. For one changed patient it is not quicker in any way that matters: both take about a tenth of a second.

**It no longer rests on:** the nine re-orderings; the whole patient rebuilt for one change; a fixed cost for each batch; a first hop cheaper than AMPATH's; a full build that takes days.

**Would AMPATH's chain with two indexes and one function rewritten be enough, for reports alone?** For speed, yes. Reports are counted from the monthly dataset, which is rebuilt at night. With the two indexes a round is about 3 seconds at the large size. A full build is about three hours and would be nearer two and a half with the function mended (not tried). One statement between the summary and the monthly program guards against the slow state. Nothing in the new way is needed to make reports arrive on time.

**What that would leave unsolved:**

- **Rows that are wrong and stay wrong.** The lone struck-out answer; the columns that depend on a patient's company, one of which (`arv_start_date`) the monthly program reads for the viral load lines. Each needs a change inside AMPATH's programs.
- **No evidence behind a count.** The packed text cannot say which answer decided.
- **The rules stay unwritten.** They remain 395 text searches in one statement of 1,400 lines, where "active" has meant 30 days late, 28, none at all and 90 in different programs and versions ([the semantic-layer design](semantic-layer.md)).
- **No proof that nothing was missed.** Nothing compares the tables with the record.
- **The chart.** An alert as old as the last round, with no word of its age.

So the honest sentence is: **AMPATH's chain, cheaply mended, is fast enough; it is not trustworthy enough, and it cannot explain itself.** That is the case for building beside it.

### 2. The architecture now recommended

**In one picture.** The record's copy is read by two things that do not depend on each other. AMPATH's programs, unchanged, write AMPATH's tables as they always did. Beside them a small program of ours notices what changed, walks each changed patient from the record, and writes one wide table. The chart asks the walk directly and reads no table.

```
 the copy of the record (answers, visit records, persons, orders)
   │
   ├─► AMPATH's programs, unchanged, every round and nightly      ── THE REFEREE ──
   │     flat_obs, flat_lab_obs, flat_orders ─► the summary's list ─► HIV summary ─► monthly dataset
   │     (reports are counted from here until a line is shown equal on the new side)
   │
   ├─► ours, every round
   │     the noticer ─► changed_visit_record ─► the walk, one whole patient at a time,
   │     (four searches by date,                 reading that patient's standing answers
   │      each with an index)                    from the record ─► visit_state (only rows that differ)
   │                                                                  │
   │                                                                  └─► working lists, quick questions,
   │                                                                      the evidence behind a report's count
   ├─► ours, when a chart opens
   │     the same walk, for that one patient, from the record; nothing written ─► the chart's alerts
   │
   └─► ours, nightly
         every patient walked again from nothing and set beside visit_state;
         a patient that differs goes on the list, with the reason
```

**The tables, who writes each, and when.**

| Table                                                                                                                                        | Written by                                                     | When                                                                | Read by                                                                                               |
| -------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `flat_obs`, `flat_lab_obs`, `flat_orders`, the summary's list, the HIV summary, the monthly dataset                                          | AMPATH's own programs at the fixed commit, unchanged           | Every round; the monthly nightly                                    | AMPATH's reports; our comparisons; the chart and the lists for any fact the walk has not yet taken on |
| `changed_visit_record` (the list)                                                                                                            | The noticer. Also the nightly comparison, and a person by hand | Every round                                                         | The walk. It is also the account of what was noticed, why, when, and what was done                    |
| `visit_state` (one row a visit record, and one for a patient's day of laboratory answers that have no visit record, as AMPATH's summary has) | The walk                                                       | Every round, for listed patients; only rows that came out different | Working lists, quick questions, report evidence                                                       |
| `concept_map`                                                                                                                                | By hand, from the dictionary                                   | When a term is added                                                | The walk                                                                                              |
| When the copy was taken, and how far the noticer has read                                                                                    | The command that copies; the noticer                           | Every copy; every round                                             | Every screen that shows a fact from a table, to say its age                                           |

**Which is the referee.** AMPATH's HIV summary, built from nothing by AMPATH's own programs in the replica. A column of `visit_state` is compared with it cell by cell on every made-up patient before anything reads that column, and until then AMPATH's column is the one in use. For the columns that depend on a patient's company, the referee is the same program run for each patient alone, and the difference from a round's result is listed by name and never passed in silence.

**What changed from the recommendation of 25 Dec, and why.**

- **AMPATH's flat tables stay AMPATH's own.** The page below would have made them from our narrow table. Measured, AMPATH's own packing is quicker than our narrow table and costs under 2 seconds a round once the index is there. Replacing it would put our program under the referee for no gain. Making the packed table from our rows is kept as a **check** (it came out letter for letter the same), not as the source.
- **The narrow table of answers is not kept in MySQL.** It took 139 to 159 seconds where everything after it took 6; it was nine tenths of the time after one change; it is a second copy of every answer; and at the large size it was never built. The walk needs one patient's standing answers in order, typed, with the visit record's facts beside them. That is one stated question to the record for one patient, and E3 timed it: 7.7 thousandths of a second at the median. So the narrow table lives on as the **shape the walk is handed,** not as a table to keep up. _Given up:_ about 5 thousandths of a second a patient; a plain typed table of answers that a person could question in MySQL; a cheap count-and-sum comparison with the record.
- **The column store is not in the product yet.** E4 showed it is the fastest way to build everything from nothing, and that it follows no changes. Its place, if it comes, is beside the live tables: a full rebuild loaded back into MySQL, and the from-nothing side of the nightly comparison. It costs a new dependency, a second dialect of every statement, and a plain file with every answer in it that must be guarded like the database. Whether that is worth paying turns on how often everything is rebuilt (question 3) and on what the large-size step finds. Until then the night's comparison is done in MySQL alone.

**How a change is noticed** (the piece no sitting built). The noticer runs each round on the copy and asks four things, each answered by an index: answers created since; answers struck out since; visit records created, changed or struck out since; persons changed since. "Since" is the newest date it has already seen, less an overlap of some minutes, because a slow save can arrive with an old date. The overlap is safe: doing a patient twice writes nothing the second time. Each thing found becomes a row of the list: the visit record (or, for a laboratory answer with none, the patient and day), the patient, the reason, and when. A lone struck-out answer is found by its own date of striking out, which is what AMPATH's chain reads and then loses. **What dates cannot see** (a row mended or deleted by hand; whatever a merge of two patients does) is left to the night's comparison, and the list says "found by the nightly comparison" when it catches one. The database's own log, and a note written at the moment of saving, stay held back as the page below has them: either would replace the noticer alone.

**How the chart asks for one patient.** The chart's stand-in ([the chart design](chart-from-the-replica.md), stage 3 of its road) is asked for a patient. It checks, as it already must, that the record would show that patient to this user. It reads the patient's standing answers from the record, runs the walk, and hands the rows to the alert rules, which do not know where rows come from. Nothing is written, and neither the list nor `visit_state` is needed. It says "from visits saved up to 10:02 today", taken from the newest answer it read. Two roads to the record are to be timed before one is chosen: a read-only login to the database (thousandths of a second, measured) and the backend's ordinary interface with the user's own session (not timed; guessed at one to three seconds for thirty visits).

**How working lists are served.** From `visit_state`: each patient's newest row, found by an index on place and return date as AMPATH's table has. What is true only as of a day ("31 days past the return date today") is worked out when the list is asked for and is not stored. Every row of a list carries the number of the answer its return date came from, so it opens into the chart. A list says how old it is, from the noticer's mark. Until `visit_state` has the columns a list needs and they are shown equal, the list comes from AMPATH's summary.

**Alternatives, and why not.**

- _AMPATH's chain mended, and nothing beside it._ Fast enough; fails on everything in "what that would leave unsolved" above.
- _The walk on demand only, with no table._ Serves the chart and fails the third use, lists and quick questions.
- _Keep the narrow table in MySQL, mended by visit record_ (E3's own next step). It may yet be needed: if reading one patient from the record is slow at the large size, or burdens the copy, this is the fallback, and the large-size step decides. Not the first choice, for the reasons above.
- _The walk written as SQL window functions._ E4 did it as a check: 0.6 seconds against 2.8. It is one more writing of rules that should have one, has no test on a patient of three visits, and knowingly leaves a case out.
- _The column store as the table people query._ It follows no changes, one writer locks out every reader, and nothing reaches it over the network.

### 3. Cheap improvements inside AMPATH's own design

**For AMPATH's team. The owner's alone to pass on or not.** Nobody at AMPATH has been asked anything. Each is what was seen on made-up patients with AMPATH's public programs; whether AMPATH's own server already has any of them is not known. The fuller wording, with what each rests on, is in [the list for the reports team](../reports/moh-731/for-the-reports-team.md).

| #   | What                                                                                                                                                                                                                                                    | What it bought here                                                                                | Kind                               |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ---------------------------------- |
| 1   | An index on the date an answer was struck out (`obs.date_voided`)                                                                                                                                                                                       | A round from about 75 seconds to about 16 at the large size. 85 seconds to make, 1 GB              | An index                           |
| 2   | An index on the visit record's date of change                                                                                                                                                                                                           | With the first, a round of about 3 seconds (three rounds, nothing changed). 2 seconds to make      | An index                           |
| 3   | The server's figures of the summary table renewed (`analyze table`) between the summary and the monthly program, at least after a rebuild from empty                                                                                                    | Guards against the slow state: about 22 hours in place of one. Under a second. Not timed as a cure | One statement between two programs |
| 4   | `normalize_arvs` with its patterns fixed, or reading one table of drug numbers, in place of twenty-one patterns put together afresh for each row                                                                                                        | It is a quarter of the summary's time. Not tried                                                   | A change inside one function       |
| 5   | A first value for the variables behind `visit_num` and `prev_clinical_datetime_hiv` (and `prev_month_arvs_names` in the monthly program); a branch for a new patient at `prev_arv_end_date`; the start-date rules that test for "empty" before emptying | Rows that no longer depend on which patients were built alongside                                  | Changes inside the programs        |
| 6   | The patient put on the summary's list when a flat row is rebuilt because an answer was struck out                                                                                                                                                       | The lone struck-out answer corrected at the next round                                             | A change inside a program          |
| 7   | **Not worth doing:** bringing the nine orderings down to two                                                                                                                                                                                            | About a tenth of the summary's time at most, for the riskiest rewrite on this page                 |                                    |

**Which of these our own replica may adopt without editing AMPATH's programs: 1, 2 and 3, and no others.** The two indexes are on our copy of the record's tables. The third is one statement in our own script, between two of AMPATH's programs. None changes a line AMPATH wrote. Each must first be shown to change no cell of the referee (step 2 of the plan), because these programs lean on the order the server happens to give rows back, and an index can change that order. Whether the replica should carry them is question 1. _Decided, 27 December 2026: it may, once they are shown to change no cell._

**Which it may not, without the owner's yes:** 4, 5 and 6 are changes inside AMPATH's programs. This design does not ask for that yes now. Nothing in the plan needs them, and a referee that has been mended is weaker evidence of what AMPATH's programs do. Item 6 could be done from outside, by a statement of ours that adds patients to AMPATH's list; that too would make the referee show something AMPATH's programs do not, and is not recommended. The right value is shown by `visit_state`, beside the referee's, with the difference named.

**Decided, 27 December 2026, by the project owner:** our copy of AMPATH's summary program stays exactly as AMPATH's, because it is the referee. Corrections belong in our own summary. So 4, 5 and 6 are not made in the replica.

### 4. The plan from here

Small steps. Each has a measure, a stop, a budget of time and reported cost, and who does it: a _design_ or _checks_ sitting (top tier, writes no product code), a _builder_ (middle tier, against checks it did not write), or a _fresh_ sitting that built none of it. A step that reaches its budget stops and reports, finished or not. Steps 1 to 4 and 6 to 9 are experiments under `reports/measure/`; only step 5 puts anything into the product.

| Step  | What                                                                                                                                                                                                                                                                                                                                                              | Measure                                                                                                                                                                                                                                                                       | Stop                                                                                                                                                     | Budget                                  | Who                                           | Serves                                                                                                   |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- | --------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| **1** | **A working list with its evidence, both ways side by side.** One command at the small size, after E3's twelve changes: the patients more than 30 days past the return date as of a stated day, from AMPATH's summary and from `visit_state`, each row with the visit, the answer the date came from, and the chart's address                                     | The two lists set side by side, and every difference named with its cause. **The first thing the owner can look at**                                                                                                                                                          | A difference with no known cause: write it down with both values and stop                                                                                | 45 min, $12                             | Builder                                       | Lists; the evidence behind a report                                                                      |
| **2** | **The two indexes and the statistics statement shown to change nothing.** AMPATH's chain from nothing on the 24 definition-page patients and at the small size, with and without them                                                                                                                                                                             | Cells of the summary and the monthly dataset that differ: the number, and which columns                                                                                                                                                                                       | Any cell differing outside the columns already known to depend on company: stop, and the replica does not carry them                                     | 30 min, $8                              | Builder                                       | The replica; reports                                                                                     |
| **3** | **Made-up patients for the branches never met:** a visit of a kind that is not clinical; a record left out whole; a death known from a visit; a start by rule 5; two visits on one day; a late visit that changes later rows. Entered through the real forms where they allow it. Expected answers written from the definition pages first, by the checks sitting | Each branch: the walk beside the page and beside AMPATH's newer summary, cell by cell                                                                                                                                                                                         | A form that refuses: written directly and marked. A difference the page cannot settle: it becomes a question to the page, and the column is not taken on | 75 min, $20                             | Checks, then builder                          | Chart and reports: **needed before anything is built into the product**                                  |
| **4** | **The two writings of the rules brought to one.** The report calculators ask the walk's rows; the words for a person are kept beside the step that sets a value                                                                                                                                                                                                   | The calculators' existing tests pass with none changed; 288 patient-months of [step 4](../reports/steps/4.md) still differ in none                                                                                                                                            | A test that must change to pass: stop and report it                                                                                                      | 60 min, $15                             | Design sitting writes; fresh sitting runs     | Chart and reports: **needed before anything is built into the product**                                  |
| **5** | **The walk behind the chart's first alert.** After the chart design's own first slice is built and question 2 is answered yes. The stand-in reads one patient from the site's record, both roads timed, and rule 1 takes its rows from the walk                                                                                                                   | A nurse saves a visit for made-up patient B with a new return date; the chart, opened again, shows no alert and says up to when it has read. Thousandths of a second for each road, thirty visits                                                                             | The interface road over a second at the median and the database road not allowed: stop; the chart keeps stage 1 of its road                              | Checks 45 min, $12; builder 60 min, $15 | Checks, then builder, then a fresh second run | **The chart's alerts**                                                                                   |
| **6** | **The noticer and the list,** at the small size; its four searches alone at the large size                                                                                                                                                                                                                                                                        | A round with nothing changed, in seconds. After each of E1's four kinds of change, a laboratory answer arriving, and a save in the same second as a round: `visit_state` beside a build from nothing, rows that differ. From the save to a correct row, the noticing included | A row that differs at budget: list it, stop. A search over a second at the large size: stop and say which                                                | Checks 45 min, $12; builder 90 min, $25 | Checks, then builder                          | Lists and reports: **needed before any list or report in the product reads `visit_state`**               |
| **7** | **The night's comparison,** in MySQL alone                                                                                                                                                                                                                                                                                                                        | Five faults planted where no date records them (a row deleted in the record, a value mended by hand, a row lost from `visit_state`, a row too many, a state wrong): each found, each once. A night with none planted finds none. Minutes at the small size                    | A planted fault not found: stop                                                                                                                          | 60 min, $15                             | Builder                                       | Lists and reports: **needed before any claim that nothing was missed**                                   |
| **8** | **Harder terms.** A looked-ahead column (the next clinical visit), which needs the backward step. The viral load terms, which need laboratory answers that have no visit record. And two of the columns AMPATH has wrong after a round (`visit_num`, `arv_start_date`)                                                                                            | Cells equal to AMPATH's from nothing; each differing cell laid to a named fault. The full build timed with these columns, so that "four to six times" is replaced by a number                                                                                                 | A cell differing with no named cause at budget: list, stop                                                                                               | Checks 45 min, $12; builder 90 min, $25 | Checks, then builder                          | Reports (the viral load lines); lists (next visit)                                                       |
| **9** | **The large size.** The walk reading from the record at 100,000 patients, beside AMPATH's summary there: one patient on demand, a round, a full build. The full build tried in MySQL alone and by the column store loaded back; the packed table from the store beside AMPATH's own for every row                                                                 | Thousandths of a second for one patient, median and worst. Minutes for a full build each way. Rows of the packed table that differ                                                                                                                                            | Six hours of machine time. A full build in MySQL alone not done in three: stop it, and that is the answer                                                | 90 min, $25                             | Builder                                       | A site of real size: **needed before the product is offered at that size, not before the demonstration** |

**In all:** about twelve and a quarter hours and $196 if each step keeps its budget. Steps 1 and 2 need no answer from the owner. Step 5 needs question 2 and the chart design's own slice. Steps 6 and 7 are E3's first-named next step, cut in two. Step 9 is E3's second, widened by E4. Step 8 is its third, step 3 its fourth, step 4 its fifth. _27 December 2026: question 2 is answered yes, so step 5 waits only for steps 3 and 4 and the chart design's own slice. The column store stays out of the plan (question 3), so step 9 is the walk and MySQL alone, without the column store._

**What must be done before anything is built into the product:** steps 3 and 4, always. For the chart's on-demand alert, nothing more. For a list or a report that reads `visit_state`: steps 6 and 7 as well. For a site of real size: step 9.

**What this plan does not include:** the community's flattening tool, the other half of E4, which still waits for the owner; and any change inside AMPATH's programs.

### 5. Predictions, and when the plan must change course

Made now, before either step is begun. Each is a guess.

**Step 1.** Asked as of 31 March 2026 at the small size, the two lists hold the same patients, with the same return date in every row, but for at most the three patients whose return date was struck out alone in E3's changes; for those the walk shows the patient's earlier date and AMPATH's summary the struck-out one. Every row of the walk's list that has a return date names the answer it came from. Each list is made in under a second. Likeliest to be wrong: the three may not appear as differences on that day at all, if their struck-out visit is not their newest; then the command must also be asked as of a day soon after each such visit, and it shows them there.

**Step 2.** No cell differs: about four chances in five. If any does, it is in the columns already known to depend on company (`visit_num`, `prev_clinical_datetime_hiv`, `prev_arv_end_date`, the start dates), because an index changed the order patients were gathered in. The monthly program's batches take the fast time, about 2.4 seconds each at the small size, at every start once the statistics statement is there.

**The plan must change course if:**

- **Step 2 finds a cell changed outside the known columns.** Then AMPATH's programs lean on row order more deeply than is known. The replica stays as its files came, the finding goes on the team's list, and the noticer's searches need a copy of their own or a different way of asking.
- **Step 3 or step 8 finds the walk and AMPATH's summary differing where no named fault explains it and the page cannot say which is right.** No further column is taken on until the page is settled; that is the semantic layer's work, not this design's.
- **Step 8 puts the walk's full build for all columns at under twice AMPATH's speed.** Speed leaves the case altogether. The walk is kept for the chart and for evidence, `visit_state` is narrowed to the columns lists and evidence need, and AMPATH's summary remains the wide table people question.
- **Step 5 finds no allowed road to one patient's answers under a second.** The chart keeps its table and says "a visit was saved since"; the fallback in the page below (the table's last row as the starting state, and only visits saved since walked) is designed then.
- **Step 9 finds one patient read from the record slow or heavy at the large size** (worst case over a tenth of a second, or the copy falling behind). The narrow table returns to MySQL, mended by visit record, and holds only the questions the terms read.
- **The night's comparison, once running, keeps finding what dates should have caught.** The database's own log replaces the noticer, as the page below holds back.
- **The owner answers that everything was rebuilt often, or that a night was not enough.** The column store moves from step 9 to straight after step 4. _Answered, 27 December 2026: rebuilds were rare and a night was enough, so this does not arise._
- **AMPATH's team changes the summary programs.** The replica follows their new commit, steps 2 and 8 are run again, and the case in part 1 is read again against the new figures. Its first three legs do not depend on them.

### 6. Three questions for the owner

_All three were answered on 27 December 2026. The questions are left as they were asked, each with its answer._

**Question 1. May our replica carry two indexes and one statement that AMPATH's public files do not have?**

Example: at 100,000 made-up patients, bringing the tables up to date after one corrected answer takes about 75 seconds with the files as they come, and about 3 with both indexes. A monthly build that would take an hour can take most of a day without the one statement. None of the three edits a line of AMPATH's programs. But the replica would then be AMPATH's files and three things more.

- _Yes, once step 2 shows that no cell of any table changes,_ and the three are listed wherever the replica is described.
- _No: the replica is AMPATH's public files and nothing else._ Nothing suffers at the demonstration's size of a few dozen patients. At a real site rounds would be slow, and our own noticing, which needs the same indexes, would need a second copy of the record's tables.
- _Yes, and only after AMPATH's team has been told._ Courteous; but there is no date for that, and nobody at AMPATH has been asked anything so far.

**Decided, 27 December 2026, by the project owner: the first.** The replica may carry the two indexes and the statistics statement once step 2 has shown that no cell changes, and from then on the three are listed wherever the replica is described.

**Question 2. May the chart read a fact from the new summary as soon as that one fact is shown equal, before all 153 are?**

Example: the alert "Return date passed" turns on one fact, the return date in force. The walk's return date equalled AMPATH's on all 201,609 made-up visits. Read from the walk when the chart opens: a nurse saves a visit at 10:02 with a new return date, and at 10:03 the alert is gone. Read from AMPATH's table: the alert stays until the next copy and build. But a chart would then show some facts worked out our way and others AMPATH's way, for many months.

- _Fact by fact._ A fact is read from the walk once steps 3 and 4 are done and its column is shown equal on every made-up patient; every other fact comes from AMPATH's table with its age. The screen says which. Where the two differ by a fault of AMPATH's that has a name, ours is shown and the difference is listed.
- _Not until all 153 are equal._ One source on the screen. The chart stays as old as the last copy for as long as that work takes, and the lone struck-out answer stays wrong on it.
- _Never: the chart reads AMPATH's table only,_ and the walk serves lists and report evidence. Closest to AMPATH today; gives up the one thing no mending of AMPATH's chain can give.

**Decided, 27 December 2026, by the project owner: the first.** The chart may read a fact from the new summary as soon as that one fact is shown equal to AMPATH's, and the screen says which source.

**Question 3. When everything had to be rebuilt from nothing, was a night enough?**

Example: a new column is wanted for every patient, so every row must be made again. At 100,000 made-up patients AMPATH's programs take about three hours with one worker: begun in the evening, done by morning. A second kind of database made the same rebuild, for the five facts tried, in about five and a half minutes; it costs a new dependency and a file holding every answer, to be guarded like the database itself. The page below assumed rebuilds took days and came often. The measurement says a night, at this guess of AMPATH's size.

- _It was rare and a night was enough._ The second database stays out of the product. The work goes on being right and on the chart.
- _It was often, or took far longer than a night at AMPATH's true size._ The second database comes in early, for the full rebuild and the night's comparison, and never as the table people query.
- _Not known._ Then a rough count of AMPATH's patients and visits at the time would do instead: it turns "large" from a guess into a target for step 9.

**Decided, 27 December 2026, by the project owner: the first.** A full rebuild was rare and a night was enough, and the column store stays out of the plan. This reverses the page below, whose first question recommended assuming days and often.

### What I am unsure of in this revision

- **Dropping the narrow table from MySQL.** It rests on one figure, 7.7 thousandths of a second for one patient straight from the record, taken at the small size where everything fits in memory. At the large size the record's answers do not fit, and one patient's rows may each need the disk. Step 9 is the test; the fallback is written above.
- **That the walk cannot have the company faults.** True by how it is made. Shown for none of those columns yet.
- **The night's comparison without a narrow table.** Walking every patient again each night is dearer than a count and a sum. At the large size, only reading every row took MySQL 18 minutes with four sessions (E4, with other work beside it). A night is long, but this is a guess until step 7 and step 9.
- **That an index changes no cell.** E2's rounds with the index showed only known causes, on 2,300 patients. Step 2 is the proper test.
- **"Does not fit memory at the large size,"** said of our narrow table: the pages do not show it. It was never built in MySQL at that size (E4 says so). What was seen is that the record's own answers, 12.5 GB, do not fit the server's 2 GB store (E2), and that the column store ran out of memory making the narrow table as one statement (E4).
- **The budgets.** Step 6's is the least sure: the noticer is the one part with no sitting behind it.
- **Every figure's meaning for AMPATH.** Fourteen patterns of patient, light visits, an old server, nothing else running. The shares of time are likelier to carry over than the times.
- **The clock.** This machine's clock moves only while a command runs, as earlier sittings found, so the time this sitting took cannot be read from it. Reported cost is not visible to this sitting.

## The page as written on 25 Dec 2026

25 Dec 2026. A design sitting. Documents only, with one exception said in part 6: AMPATH's own
flattening and summary programs were timed, unchanged, on the test backend's made-up records. No
new program was written. No patient's record was met; every patient spoken of here is invented.
AMPATH's public ETL programs were read from a copy fetched by `git clone` at commit `f2c02d9`.
Its report server's repository was not fetched. No AMPATH server was contacted, nobody at AMPATH
was asked anything, and nobody is named.

This page is for the project owner to judge. Nothing in it is decided. It stands beside
`docs/design/reports-and-etl.md`, `docs/design/indicator-and-dataset-definitions.md` and
`docs/design/semantic-layer.md` and edits none of them; what it would change in them is gathered
in part 8 as proposals.

**What changed in the revisions of this page** (same day, after the owner's sharpened account
reached this sitting through the coordinating session):

- The page is centred on the **summary build**, which the owner says was the slow part, and no
  longer on the flattening. Part 1 has the build pass by pass, with its fields counted by kind.
- The recommendation's first claim is now **how a visit's fields that depend on earlier visits
  are computed** (one fold for each patient), not the first hop. The first hop's changes remain,
  as what feeds it.
- **Three users of the summary** are named and every alternative is judged on each: reports; the
  alert shown when a chart is opened; questions and working lists. A part on the chart's alerts
  is added.
- An earlier recommendation, that no clinical screen should read an extracted table, is
  **withdrawn:** at AMPATH the chart's alerts did read the summary, and the distribution must
  mirror that. The honest choices are argued in part 4.
- Question 3 for the owner is replaced. "Time taken" is corrected to what the clock shows.

**Why this page.** What the owner has said, in paraphrase: at AMPATH the calculations over the
flat tables were always fast. What took the time, and was inefficient, was getting the data out
of the record's own tables and into a form from which analytical data sets could then be built.
A more robust, more efficient and faster way of doing that is what is wanted. Today's pipeline is
replicated whatever else is done, and improvements to it are welcome (the decisions page).

So the first design's second track aims at the wrong stage. It argues about how a line is
counted, and its step 10 would measure the speed of counting. The stage to design and to measure
is the one before: **extraction**.

**The owner's account, sharpened after this page was first written** (paraphrase; he says it
is from memory of an earlier time and he does not know whether it still holds):

- **Packing the answers into the flat table was fast. The slow part was the HIV summary built on
  top of it:** far more complicated, and needing the data set put in order several times over so
  that a field could be worked out from the row before it.
- **The summary had three users, not one.** Reports. **Alerts** for one patient, made when a
  clinician opened that patient's chart. And **questions and working lists:** many questions
  could be answered quickly from it, about one patient or everyone, and it gave lists such as
  the patients so many days past their return date.

So this page is centred on the summary build (part 1, "The summary build, ordering by
ordering", and part 3, "The core problem"). The flattening is kept, briefly, and is marked as
**not where the time went by the owner's account**. What in today's code agrees with the account
and what does not is said at the end of part 1.

**Words used.** The _record_ is the patient record's database (OpenMRS). A _visit record_ is one
filled form saved for one patient on one day (an "encounter"). An _answer_ is one saved reply to
one question (an "observation"); the record keeps one row for each answer. A _group_ is a set of
answers that belong together inside a visit record (one vaccine with its dose and date). To
_strike out_ an answer or a visit record is to mark it as no longer true without deleting it
("void"). _Late entry_ is a visit typed in days after it happened. _Extraction_ is every step
from the record's tables up to and including the first tables a report-writer can use without
knowing how the record stores things. The _copy_ is a second database server that follows the
clinic's server and is read in its place. The _replica_ is AMPATH's own programs run unchanged
on made-up patients in this repository (steps 1b to 2b). A _round_ is one pass of the scheduler
over all its programs.

Every statement about AMPATH's programs below is marked **[read]** (I read it in the file at the
line given), **[run]** (seen in a run here or in steps 1b to 2b), or **[judgement]**.

## In short

- **The core problem is a value that depends on the patient's earlier visits.** A visit that
  records no regimen is still "on" the regimen of the visit before. AMPATH's summary solves it by
  sorting each batch of patients' visits **nine times, in five different orders, seven passes
  forwards and two backwards,** carrying the row before in 139 session variables, through
  thirteen temporary tables; and it searches the packed text 395 times a row (part 1). By
  reading, one forward and one backward ordering would do.
  _**Corrected 27 Dec 2026:** measured, the nine orderings with their tables and column changes are about a tenth of the summary's time (10% at the small size, 12% at the large). The searches of the packed text are 53% and one stored function, `normalize_arvs`, 25%. Two orderings in place of nine would save little. ([E1](../reports/steps/extraction-e1.md), [E2](../reports/steps/extraction-e2.md))_
- **Any alternative must solve that problem for three users at once** (part 3): reports; the
  alert shown when one patient's chart is opened; and a wide, plain table of one row a visit
  that a person can question directly and make working lists from.
- **Recommended for it: one function that takes one patient's visits in order and gives each
  visit's state from the one before** (a fold). The same function fills the wide table for
  reports and lists, and can be run for one patient when a chart opens, with no table at all. It
  is also what the semantic layer's derived facts are.
- **Today a clinician's alert can be no fresher than a whole round,** by reading: nothing in the
  public ETL code puts a patient on the summary's list when a visit is saved (part 4, "The
  chart's alerts").
- **Today's extraction has two hops, and the second rewrites far more than changed.** The first
  packs each visit record's answers into one piece of text. The second, for each patient with
  any change at all, throws away every summary row the patient has and builds them all again.
- **It finds what changed by asking for dates later than the last run.** That misses things, by
  reading: an answer struck out with nothing put in its place reaches the flat table and then,
  as far as I can read, never reaches the summary; a change saved in the same second as a run
  can be missed for good; a row deleted or mended directly in the database is never seen. The
  newest flattening program (September 2026) no longer looks for struck-out answers at all.
- **One search is probably the slowest thing in an ordinary round, and it finds nothing most of
  the time:** the search for answers struck out since the last run has no index to use in the
  record as it comes, so it reads the whole table of answers every round **[judgement; an index
  AMPATH added by hand would cure it, and I cannot see AMPATH's database]**.
- **The flattening loses the group an answer was in, and the form it came from.** One of the
  summary's own steps has to go back to the record's table of answers because of it.
- **Recommended (part 4): change the first hop and how change is noticed; keep the tables
  AMPATH's later programs expect.**
  1. One **list of changed visit records**, kept as a table that says what was noticed, why,
     when, and when it was dealt with. Everything downstream reads only this list.
  2. One **narrow, typed table of answers**: one row for each answer that stands, with its group,
     its form, its visit record's facts, and its concept mapped in one place.
  3. **AMPATH's flat tables made from that table,** shown equal to AMPATH's own row for row, so
     the summary and monthly programs run on unchanged.
  4. **The semantic layer's facts for each patient at each visit made from the same table,** by
     statements over all changed patients at once, with no text search.
  5. **A nightly comparison** of the record with the narrow table, patient by patient, that
     says what differed. It is what makes "nothing was missed" a thing shown and not hoped.
  6. What notices a change is a part that can be swapped: at first the dates, mended; later, if
     measurement or the owner's answers call for it, the database's own log of changes.

  _**Revised 27 Dec 2026:** items 2 and 3 are changed. The narrow table kept in MySQL was slower to make than AMPATH's own packing ([E3](../reports/steps/extraction-e3.md)), so it is no longer kept there, and AMPATH's flat tables stay made by AMPATH's own programs. See "Revision after the measurements", part 2._

- **What it gives up:** freshness in seconds; catching a change that leaves no date before the
  night's comparison; a ready-made community tool; and it keeps a second copy of the answers.
- **A first, small, honest number (part 6):** see the table there. It was taken on about a
  thousand visit records and says little about real size.
- **The measurement plan (part 5) replaces the first design's step 10.** Made-up data at two
  sizes; four things timed (a full build, one changed answer, one struck-out visit record, one
  late entry); numbers guessed beforehand and marked as guesses; four sittings, then stop.
- **Three questions for the owner** are in part 7. None is about tooling.

## 1. Today's extraction

### In plain words

A clinician saves a form. The record keeps the visit record as one row, and each answer as a row
of its own: this patient, this question, this value, this visit record, and, where the answer
sits inside a group, which group. Nothing is ever changed in place: a corrected answer is struck
out and a new one saved beside it.

A second database server follows the clinic's server and holds a copy. AMPATH's programs run
there, so the clinic is not slowed. They do four things, over and over through the day:

1. **Pack.** For each visit record that has anything new, gather its standing answers and write
   them into one long piece of text, each as "concept number = value", in the order of the
   concept numbers. One row for each visit record. Laboratory answers are packed the same way,
   one row for each patient for each day. Orders likewise.
2. **List the patients touched.** Any patient with a new packed row, a changed visit record, or
   a change to their own details goes on a list (a "queue").
3. **Rebuild each listed patient from the beginning.** All the patient's summary rows are
   deleted. All the patient's packed rows are read again, oldest first. For each visit the
   program searches the text for each concept number it knows, and where a visit did not
   answer, carries the last answer forward. It writes one summary row for each visit.
4. **Each night, rebuild the months.** For each patient whose summary was rewritten, all the
   patient's month rows are deleted and made again from the summary.

Reports then count rows of the month table. That last part is fast, as the owner says, and this
page leaves it alone.

```
 clinic's server                the copy (a second server)
 ───────────────                ─────────────────────────────────────────────────────────────

 visit records ──┐  followed    ┌── flat_obs ────────┐         one row a visit record,
 answers, one    ├─ by the ───► │   (answers packed  │         all answers in one text
 row each, with  │  database    │    into text)      │
 their groups    │  itself      ├── flat_lab_obs ────┼─► queue of ─► HIV summary ─► monthly
 orders        ──┘              │   (a patient-day)  │   patients    one row a      dataset
 persons                        └── flat_orders ─────┘   touched     visit record   one row a
                                                                     (all of a      patient a
                                 every round, 05:00–21:59            patient's      month
                                 a round starts when the             rows deleted   (all of a
                                 one before ends                     and rebuilt)   patient's
                                                                                    rows deleted
                                 found by: dates later than                         and rebuilt),
                                 the last run, kept in a log                        nightly 22:30
```

### The stages

"Reads" and "rewrites" are per round. Line numbers are of the file named, at the fixed commit.
`F` is `etl-scripts/flat_tables/flat_obs_v1.3.sql`; `B` is
`etl-scripts/stored-procedures/build_flat_hiv_summary.sql`; `Q` is
`etl-scripts/stored-procedures/generate_flat_hiv_summary_sync_queue.sql`; `M` is
`etl-scripts/stored-procedures/generate_hiv_monthly_report_dataset_v1_4.sql`; `D` is
`etl-scripts/stored-procedures/datalake/generate_flat_obs.sql`; `S` is
`airflow/dags/all_etl_jobs_realtime.py`.

| Stage                                         | What triggers it                                                                                                                                                                 | What it reads                                                                                                                                                                                                                     | What it rewrites                                                                                                                                                                                                                                                                       | Why it is slow or fragile                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **0. The copy**                               | The database's own following of the clinic's server                                                                                                                              | The clinic server's log of changes                                                                                                                                                                                                | The whole record, row for row                                                                                                                                                                                                                                                          | The flattening's own comment says its reading of the log breaks when the following is down (F 55) **[read]**. A newer scheduler file ends each round by starting the following again and waiting two minutes (`test_new_etl_scripts.py` 64–66, 108–110), which suggests it is stopped while a round runs; the line that stops it is not in the repository **[read; the stopping is judgement]**                                                                                                                                                                                                                                        |
| **1. Find what changed, for the flat tables** | Each round                                                                                                                                                                       | The newest creation date of any answer and any visit record (F 21–23); the log's last date (F 56); then three searches: answers struck out since (F 72), visit records changed since (F 76–82), answers created since (F 193–200) | Three small working tables                                                                                                                                                                                                                                                             | The search for struck-out answers asks for `voided=1 and date_voided > last and date_created <= last` (F 72). The record as it comes has no index on the date of striking out, so this reads the whole table of answers **[judgement: unless AMPATH added one; step 1b found one index AMPATH did add, on the creation date]**. The date kept in the log is the newest creation date seen at the start (F 23, 337), and the next run takes only what is strictly later (F 199): an answer saved in that same second and not yet visible, or visible only after a slow save, is never taken **[read; how often it bites is judgement]** |
| **2. Pack the answers (`flat_obs`)**          | Each round, for each visit record found                                                                                                                                          | Every standing answer of each such visit record, joined to its visit record (F 237–241, 320–324)                                                                                                                                  | The whole row of each such visit record, by `replace` (F 108, 203, 286). A struck-out answer first deletes the row (F 92–94), then the row is built again from what stands                                                                                                             | Per visit record, so cheap when little changed. A first build is one statement that sorts every answer in the record by visit record (F 203–242). The packed text is cut off silently at 100,000 characters (F 20). It loses the group, the answer's own number, the form, the time of day of a date answer (F 120), and whether "5" was a number, a coded answer or text. A text answer containing `!!` or `##` breaks every later search (step 1b) **[read]**                                                                                                                                                                        |
| **2b. Laboratory answers (`flat_lab_obs`)**   | Each round                                                                                                                                                                       | Answers under a list of 53 concept numbers written into the file (`flat_lab_obs_v1.8.sql` 204–207)                                                                                                                                | One row for each patient for each day                                                                                                                                                                                                                                                  | The same searches by date. A struck-out result deletes the patient's whole day and rebuilds it (138, 141–176). A new laboratory test needs the file edited **[read]**                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| **2c. Orders (`flat_orders`)**                | Each round                                                                                                                                                                       | The record's orders                                                                                                                                                                                                               | One row for each visit record with orders                                                                                                                                                                                                                                              | As step 2 found, it writes a place's number into a column for a date; a strict server refuses it **[run]**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| **3. List the patients touched**              | After the flat tables. Either inside the summary program when called with "sync" (B 214–266), or as a program of its own (Q), which is the only one that moves the log on (Q 96) | Visit records changed since the log's date (B 232–236); flat rows whose newest answer was created since (B 238–254); persons struck out or changed since (B 256–266)                                                              | The queue: one row a patient                                                                                                                                                                                                                                                           | **The patient, not the visit record, is the unit from here on.** A flat row rebuilt after an answer was struck out carries the newest creation date of the answers _left_ (F 138), which is not later than the log's date. So the patient is listed only if the visit record's own date of change moved **[read; whether striking out one answer moves that date is the record's behaviour and was not tried]**. The summary reads its log and never writes it (step 2b) **[run]**                                                                                                                                                     |
| **4. The HIV summary**                        | The queue                                                                                                                                                                        | For each batch of patients (`cycle_size`, 20 in the scheduler's call, S 98): all their packed rows, laboratory rows and orders (B 315–382)                                                                                        | **All rows of every queued patient, deleted before any is rebuilt** (B 290), then written again batch by batch (B 2406). In "build" mode the new rows are kept in a side table until the worker finishes (B 2623), so those patients have no summary rows for the whole run **[read]** | See "Where the time must go" below. 2,660 lines; 395 searches of the packed text by pattern; 13 temporary tables a batch; 9 sorts by patient and date; 8 changes of a temporary table's columns after it is filled. It asks for a 512 MB sort buffer for its session (B 12). One step goes back to the record's own table of answers for a drug (B 489–499), which the packing could not carry **[read]**                                                                                                                                                                                                                              |
| **5. The monthly dataset**                    | Nightly at 22:30 (`hiv_monthly_summary_nightly.py` 24)                                                                                                                           | Summary rows written since its log's date (M 203)                                                                                                                                                                                 | All month rows of each such patient, deleted (M 221) and rebuilt, one for every month from the first visit to two years ahead (step 2)                                                                                                                                                 | Driven by the time a summary row was written, not by whether it changed: a patient rebuilt with the same content is rebuilt here too (step 2b: 272 of 272 rows written again) **[run]**                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| **The scheduler**                             | A round starts when the one before ends, between 05:00 and 21:59 Nairobi time (S 183–191, 229–231)                                                                               |                                                                                                                                                                                                                                   |                                                                                                                                                                                                                                                                                        | The three flat tables side by side, a five-second wait, then the summary and seven other summaries one after another (S 214–226). A round may run for at most an hour (S 45). The scheduler files stopped changing in 2020 and are probably not what runs (step 2b) **[read; judgement]**                                                                                                                                                                                                                                                                                                                                              |
| **A first build, or a rebuild**               | A person, by hand: a new column, a new version, a fault                                                                                                                          | Everything                                                                                                                                                                                                                        | Everything                                                                                                                                                                                                                                                                             | The repository's instructions: each program takes from seconds to hours, run by hand in a terminal that must stay open, with the scheduled rounds stopped first. For the summary: the queue is cut into slices, one for each of five workers started 15 seconds to 8 minutes apart (`build_hiv_summaries.py` 64–98, 148–152) **[read]**                                                                                                                                                                                                                                                                                                |
| **The newest flattening (September 2026)**    | The same queue-and-batch shape, by patient                                                                                                                                       | Answers created since the log's date (D 94–97)                                                                                                                                                                                    | **All flat rows of each patient with a new answer** (D 115), rebuilt; and it puts each such patient on the summary's queue (D 389)                                                                                                                                                     | It no longer looks for struck-out answers or changed visit records at all: only a creation date puts a patient on its list (D 94–97 is its only such statement) **[read]**. Its own instructions warn that a first "sync" without a build would read the whole table of answers by date                                                                                                                                                                                                                                                                                                                                                |

### The summary build, ordering by ordering

This is where the time went, by the owner's account. All of it is inside one loop that takes 20
patients at a time (B 299–2601). Every line below is of `B` and was **[read]**. "Carried" means:
a session variable is set on one row and read on the next, and a second pair (`@prev_id`,
`@cur_id`) tells whether the next row is still the same patient (for example B 617–618).

_**Corrected 27 Dec 2026:** the table below stands as a description of the program. As an account of where the time goes it is wrong. Pass 5 alone is 79% of the summary's time, nearly all of it searching the packed text; passes 1 to 4 and 6 to 10 together, with their sorts, tables and column changes, are about 10% at the small size and 12% at the large. ([E1](../reports/steps/extraction-e1.md), [E2](../reports/steps/extraction-e2.md))_

| #   | Lines     | Table made                      | Order asked for                                                                                      | Direction      | What is carried from the row before                                                                                                                                                                        | Why this order                                                                                                                      |
| --- | --------- | ------------------------------- | ---------------------------------------------------------------------------------------------------- | -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| 0   | 315–382   | `flat_hiv_summary_0a`           | none                                                                                                 |                | Nothing. Gathers the batch's packed rows, laboratory rows and orders; two pattern searches a row to leave rows out (348–349)                                                                               |                                                                                                                                     |
| 1   | 389–426   | `flat_hiv_summary_enrollment`   | patient; enrolment rows first; day; kind of visit, most clinical first (426)                         | Forwards       | The enrolment date (1 column, 3 variables)                                                                                                                                                                 | The patient's enrolment date must be met before any other row of the patient, so rows that state one are sorted to the top          |
| 2   | 439–455   | `flat_rtc`                      | patient; time of visit (455)                                                                         | Forwards       | The return date last given at a clinical visit (2 columns)                                                                                                                                                 | "Where a visit gives no return date, the last clinical one stands"                                                                  |
| 3   | 466–477   | `flat_rtc_lag`                  | patient; time of visit (477)                                                                         | Forwards       | Nothing: it only chooses between two columns of the same row (471–474). It is sorted and carries the patient pair all the same                                                                             | None that I can read                                                                                                                |
| 4   | 483–485   | `flat_hiv_summary_0`            | patient; day; kind of visit, least clinical first (485)                                              | Forwards       | Nothing. A copy, sorted, with two indexes                                                                                                                                                                  | To fix the order pass 5 will read in                                                                                                |
|     | 489–499   | `tb_prophylaxis_medication_obs` | none                                                                                                 |                | Nothing. Goes back to the record's table of answers for one drug                                                                                                                                           | The packing could not carry it                                                                                                      |
| 5   | 613–2035  | `flat_hiv_summary_1`            | **none asked for** (2032–2035). It relies on reading pass 4's table back in the order it was written | Forwards       | **120 columns, 134 variables:** regimen, line, start dates, return date, care status, death, tuberculosis, CD4 and viral load with their "one before", pregnancy, and the rest. This is the summary proper | Every carried-forward field needs the patient's visits oldest first. Within a day, the clinical visit last, so that its answer wins |
| 6   | 2046–2064 | `flat_hiv_summary_02`           | patient; time of visit, newest first (2064)                                                          | **Backwards**  | The place of the next clinical visit (2 columns)                                                                                                                                                           | "Next" is "previous" read backwards                                                                                                 |
| 7   | 2088–2196 | `flat_hiv_summary_2`            | patient; day, newest first; kind of visit, most clinical first (2196)                                | **Backwards**  | 16 columns: the next visit's time and kind, the next clinical visit and its return date, and outreach and transfer facts with their "next"                                                                 | The same                                                                                                                            |
| 8   | 2207–2227 | `flat_hiv_summary_03`           | patient; time of visit (2227)                                                                        | Forwards again | The place of the previous clinical visit (2 columns)                                                                                                                                                       | Needs oldest first; pass 5 had that order and did not take it                                                                       |
| 9   | 2242–2308 | `flat_hiv_summary_3`            | patient; day; kind of visit (2308)                                                                   | Forwards       | 10 columns: the previous visit's time, kind and visit number, the previous clinical visit and its return date                                                                                              | The same. One of them, `prev_clinical_datetime_hiv`, was already made in pass 5                                                     |
| 10  | 2324–2391 | `flat_hiv_summary_4`            | patient; day; kind of visit (2391)                                                                   | Forwards       | Transfer in and out (2 columns)                                                                                                                                                                            | Needs pass 9's "previous place"                                                                                                     |
|     | 2406–2560 | the summary itself              |                                                                                                      |                | Written by `replace`, by position                                                                                                                                                                          |                                                                                                                                     |

**Counted:** 13 temporary tables a batch; **9 sorts** asked for (426, 455, 477, 485, 2064, 2196,
2227, 2308, 2391) and a tenth order relied on without being asked for; **5 different orders;**
7 passes forwards and 2 backwards, with the direction turned twice; 8 changes of a table's
columns after it is filled, to take the carrying columns out again (429, 458, 480, 2037, 2067,
2199, 2230, 2311); 139 distinct session variables set inside the loop; 395 pattern searches of the packed text.

**The fields, counted by kind.** The summary's table has 153 columns (21–174). The passes make
155 computed columns between them (some are helpers dropped again). Sorted by a mechanical rule
(does the column's `case` test whether the row before was the same patient; is it named
`prev_` or `next_`), so the counts are near, not exact **[read, by a count I did not check
column by column]**:

| Kind                                                                                                                                | About how many                                | Where                                                                                            | What it asks of the order                                                                                                   |
| ----------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| **Carried forward:** this visit's answer if it gave one, else what the row before had, sometimes emptied by another answer          | 93                                            | 91 in the main pass (613–2035), the enrolment date (389–426), the clinical return date (439–455) | Oldest first. A forward walk does it                                                                                        |
| **Looked back one visit:** the value the visit before had (`prev_...`)                                                              | 16                                            | 9 in the main pass, 7 in passes 8 and 9                                                          | Oldest first. The same walk: it is the state before this visit                                                              |
| **Looked ahead:** the next visit's time, kind, place, return date (`next_...`), and 5 outreach and transfer facts carried backwards | 16                                            | Passes 6 and 7 (2046–2196)                                                                       | Newest first. **These are what forbid a single forward walk:** a visit's row is not final until the visit after it is known |
| **Plain:** read from this visit's own answers, or copied (numbers, dates, place)                                                    | about 22 computed, and the uncomputed columns | Main pass                                                                                        | None                                                                                                                        |
| Helpers (`cur_...`) kept only to make the above                                                                                     | 16                                            | All passes                                                                                       |                                                                                                                             |

So about seven in ten of the computed columns are carried forward, one in ten looks ahead, and
the looked-ahead ones are the whole reason for the backward passes.

**What forces an ordering, and what does not.**

- _Oldest first_ is forced by every field that is carried forward or decided by the visit
  before. The plainest example is the regimen (796–808): a plan of "stop all" empties it; a
  visit naming drugs sets it; any other visit of the same patient keeps what the row before
  had; a new patient empties it. That is a state passed from visit to visit, and it cannot be
  had without meeting the visits in order.
- _Newest first_ is forced by every "next" field (passes 6 and 7).
- _The enrolment order_ (pass 1) is forced only by the choice to carry a value that belongs to
  the whole patient along the rows. Looked up once for each patient, it needs no order.
- _Passes 3, 4, 8, 9 and 10_ need only "oldest first", which pass 5 already has. As far as I can
  read, they are separate because the program grew by adding a pass for each new field, each
  safely apart from the 1,400 lines of pass 5. **So by reading: two orderings are needed (oldest
  first, newest first), and one if "next" is taken as the following row's value in the same
  order. Nine are made** **[judgement]**.
- _Pass 5 names no order at all._ The database server is free to give rows back otherwise; that
  it does not is how these servers happen to behave **[judgement]**. Every carried-forward
  field rests on it.

**What an earlier visit, typed in late or struck out, does.** Every later row of the patient may
change: the regimen in force, the visit number, the "previous" of the next visit, the "next" of
the one before. AMPATH's answer is the simple one: delete all the patient's rows and run all ten
passes for all the patient's visits (290). It is correct for exactly this reason, and it is why
the patient, not the visit, is the unit.

**How this sits with the owner's account.** It agrees: the flattening is one grouping statement
for each changed visit record, and the summary is as he describes, several re-orderings with
values carried from the row before. The small timing in part 6 agrees in kind: the summary cost
over a hundred times what the packing cost for each row. Two things in today's code differ from
an account of an earlier time. The flattening written in September 2026 works by whole patient,
so it is heavier than the one he would have known. And my own judgement that one search in the
flattening reads the whole table of answers each round (below) is **against** his account that
the flattening was fast; his memory is evidence that AMPATH had an index for it, or that I am
wrong, and I have marked that item down accordingly.

_**Corrected 27 Dec 2026:** three things. (1) "Over a hundred times" came from nine rows; at size the summary costs 2.5 to 5 times what the flat tables cost (5,204 seconds against 2,071 at the large size; 495 against 104 at the small). The summary is still the largest part, 87 of about 176 minutes, so the owner's account holds. (2) The re-orderings are in the program as he describes, and are about a tenth of its time; the rest is searching text. (3) On a copy of the record with the indexes it comes with and the one AMPATH is known to have added, the search for struck-out answers does read every answer, every round: 57 of a round's 75 seconds. That does not go against his account of the packing, which was the quick part of a full build here too. Whether AMPATH's own copy has an index for it is still not known. ([E1](../reports/steps/extraction-e1.md), [E2](../reports/steps/extraction-e2.md))_

### What happens when one answer changes, is struck out, or arrives late

Followed through the files; not run. A, B and so on are no one's patients.

| What the clinic does                                                                           | Flat table                                                                                                                    | Summary                                                                                                                                                                    | Month table                                                                                                                             |
| ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| **Corrects one answer** on a visit (the record strikes out the old answer and saves a new one) | Row deleted (F 92–94) and rebuilt, twice over (F 108, then F 203)                                                             | Patient queued (new creation date); **every** visit of the patient deleted and rebuilt                                                                                     | That night, every month of the patient deleted and rebuilt                                                                              |
| **Strikes out one answer,** nothing in its place                                               | Row deleted and rebuilt without it (F 92–146)                                                                                 | Queued only if the visit record's date of change moved. If not: **the summary keeps the struck-out answer until something else touches the patient** **[read; judgement]** | Follows the summary                                                                                                                     |
| **Strikes out a whole visit record**                                                           | Row deleted (F 92–94); nothing rebuilt, since no answer stands                                                                | Queued if the visit record's date of change moved (B 232–236); then the patient is rebuilt without the visit                                                               | Follows                                                                                                                                 |
| **Types in a visit three weeks late**                                                          | Found by its creation date, like any new visit. Good: late entry is caught, because nothing here goes by the visit's own date | Patient queued and wholly rebuilt, so later visits' carried-forward answers are put right                                                                                  | Every month of the patient rebuilt, including months already reported (the decisions page keeps a month as sent beside today's recount) |
| **Someone mends a row directly in the database,** or deletes one                               | Not seen, unless a date was also set by hand                                                                                  | Not seen                                                                                                                                                                   | Not seen                                                                                                                                |
| **Two patients' records are merged**                                                           | Not read. I do not know what dates the record moves                                                                           |                                                                                                                                                                            |                                                                                                                                         |

### What locks are taken

None is asked for by name in any file read **[read: no `lock` statement in F, B, Q, M or D]**. What
holds things up is quieter:

- The programs run on the copy, so the clinic's server is spared **[read: the connection is named
  for the copy, S 20]**. The price is that the copy must apply the clinic's changes while long
  statements read the same tables.
- `replace` and `delete ... join` over many rows hold row locks in the `etl` database for the
  length of each statement; a report asking for a patient mid-rebuild finds no rows (B 290).
- A companion program kills database sessions idle for more than 1,000 seconds
  (`etl_kill_idle_processes.sql`), and a scheduler file asks the application for a clean-up every
  ten minutes (`amrs_garbage_collection.py`). Both are signs of trouble met, not causes
  **[read; judgement]**.

### Where the time must go

By reading, by the owner's account, and by the small timing in part 6. Nothing here was measured
at size. Items 1 to 3 are the summary, where the owner says the time went. Items 4 and 5 are the
flattening, **which by his account was not where the time went**; item 4 is my judgement alone
and his account weighs against it.

1. **Rebuilding a whole patient for one changed answer** (B 290, 299–2601). A patient with forty
   visits has forty rows rebuilt to change one. This is forced by the carry-forward: a visit's
   row depends on every earlier visit. It is the design's central cost.
2. **Fixed cost for each batch.** Each batch of 20 patients makes 13 temporary tables, sorts 9
   times, and changes columns 8 times (for example B 439–458: make a table sorted by patient and
   date, then `alter table ... drop prev_id, drop cur_id`). Previous and next visit are not found
   by a join of the table with itself but by sorting and carrying values from row to row in
   session variables (B 2046–2064 for "next", B 2207–2227 for "previous"), once forwards and
   once backwards, each into a new table.
3. **Searching text.** Each fact is found by pattern in the packed text, and then cut out of it:
   `WHEN t1.obs REGEXP '!!5096=' THEN @cur_rtc_date := replace(replace((substring_index(substring(obs,locate("!!5096=",obs)),@sep,1)),"!!5096=",""),"!!","")`
   (B 445). 395 pattern searches a row, over a text of forty or more answers.
4. **Finding what changed, each round.** Two newest-date questions (F 21–22), and the search for
   struck-out answers (F 72), which I judge reads the whole table of answers.
5. **A first build.** One statement packs every answer in the record (F 203–242): a sort of the
   whole table. Then every patient through item 1.

_**Corrected 27 Dec 2026:** by measurement. **Item 1 is false as a cost:** one patient's whole rebuild takes about a tenth of a second, at either size. **Item 2 is false:** the batch's sorts, tables and column changes are about a tenth of the summary. **Item 3 is the cost:** 53% of the summary in the main pass's own searches, and 25% more in one function, `normalize_arvs`, that puts twenty-one patterns together afresh for each row. **Item 4 held:** 57 of a round's 75 seconds at the large size, and a second search of the same kind, over the visit records, most of the rest. **Item 5:** the packing grew in proportion; the statement before it, which lists the visit records that have answers, grew 48 times for ten times the data once the answers no longer fitted in the server's memory. ([E1](../reports/steps/extraction-e1.md), [E2](../reports/steps/extraction-e2.md))_

The small timing agrees in kind: see part 6.

## 2. What a good extraction must do

Each property is followed by how today's does against it.

1. **Correct after any change.** After a new answer, a corrected one, a struck-out one, a
   struck-out visit record, a late entry, a merged patient, or a row mended by hand, the
   extracted tables equal what a build from nothing would give. _Today:_ no, for a lone
   struck-out answer (by reading) and for anything that leaves no date; never checked.
2. **Incremental, and in proportion.** The work done is in proportion to what changed, at the
   smallest unit that is safe: the visit record for facts as recorded, the patient only for facts
   that are carried forward. _Today:_ the first hop yes; from the queue on, the whole patient.
   _**Corrected 27 Dec 2026:** not in proportion at either hop, and not for the reason given. A round costs the same whether one answer changed or none, 71 to 79 seconds at the large size, because nearly all of it is looking for what changed. The whole patient's rebuild is about a tenth of a second. ([E2](../reports/steps/extraction-e2.md))_
3. **Restartable.** Stopped at any moment and started again, it ends in the same tables, with
   nothing done twice that matters and nothing lost. _Today:_ mostly, by accident of `replace`;
   but a patient is without summary rows from the delete to the rewrite, and a stopped "build"
   leaves side tables to be understood by hand.
4. **Observable.** It can say, for any visit record: seen changed at this time, for this reason,
   dealt with at this time, or skipped and why. And for any round: how many, how long each
   stage. _Today:_ one row a run in a log (one program reads it and does not write it); a
   program that finds nothing to do says nothing (steps 1b, 2, 2b).
5. **Provably complete.** A regular comparison with the record that would catch a miss.
   _Today:_ none. A separate program looks for patients missing from the summary
   (`find_missing_hiv_summary_records.sql`), which says the need was felt.
6. **Cheap on a modest server.** One ordinary database server beside the record's, a few
   gigabytes of memory, no service that needs a specialist to keep alive.
   _Today:_ yes in parts; it asks for half a gigabyte of sort memory a session.
7. **Does not slow the clinic's database.** It reads a copy, or reads the clinic's server only
   by short questions that use an index. _Today:_ yes, by the copy.
8. **Keeps what the record knew.** The group an answer was in, the form and its version, the
   answer's own number (so a doubted fact can be opened in the chart), the kind of value, the
   time. _Today:_ lost in packing.
9. **One place where a concept's meaning is mapped.** A concept is named in one table, with its
   number at this site and its stable identifier. _Today:_ numbers written into each program:
   a list of 53 in the laboratory flattening, lists of kinds of visit in three places in the
   summary alone (B 334–336, 342, 357).
10. **Serves what exists.** AMPATH's later programs find the tables they expect, unchanged.
11. **Fresh enough for reports and lists.** About a minute should be reached without being
    depended on.
12. **Fresh for one patient, on demand.** When a clinician opens a chart, what is shown about
    that patient reflects the visit just saved, or says plainly how old its basis is. _Today:_
    no fresher than a round, and the row does not say how old it is in terms a clinician sees.
13. **Leaves a wide, plain table of one row a visit** (or a view as easy to question) that a
    person can query directly, for one patient or all, and make working lists from. _Today:_
    yes. It is the summary's great strength, and anything that only computes on demand fails
    it.

## 3. The alternatives

Each is judged on the same five things: **robustness** (what it can miss, and whether a miss is
found), **freshness**, **load on the clinic's server**, **cost at a modest site**, and **what it
would take to show it equal to the replica on made-up patients**.

What is marked **[documentation]** was read on 25 Dec 2026 in the tool's own public repository
(its instructions, its documentation's source, or its code) at the newest commit. Several
documentation sites could not be reached from this sitting, so the rendered pages were not seen.
None of the tools was installed or run. Everything else is judgement.

### The core problem: a value that depends on the patient's earlier visits

Whatever notices a change and whatever shape the answers are kept in, the summary's rows cannot
be made one visit at a time. Four ways of making them, each judged against the three users:
**reports**, **the chart's alert** for one patient, and **questions and working lists**.

**W. Sorted passes with carried variables (today's way).** Part 1. Reports: yes. Lists: yes, it
fills the wide table. Alerts: only as fresh as the table. Its costs are the nine sorts and
thirteen tables for each batch, an order relied on and not asked for, and 2,660 lines no one can
test a piece of. _**Corrected 27 Dec 2026:** the sorts and tables are about a tenth of its time; its cost is the searching of text. ([E1](../reports/steps/extraction-e1.md), [E2](../reports/steps/extraction-e2.md))_

**X. The database's own previous-row and next-row functions, over one ordering.** One statement
orders each patient's visits once; "the value on the row before", "the value on the row after"
and "the last value so far" are asked for by name. The database server here has had these for
years.

- _For:_ one sort in place of nine; no temporary tables; the order is stated; it stays SQL, so
  it fills the wide table directly and a person who knows the old program can read the new.
  Run for one patient, it is quick, so an alert could ask for it.
- _Against:_ two things, by judgement. A field that is only "the last answer given" fits well.
  A field that is a _state_ does not: the regimen rule above (set by one answer, emptied by
  another, otherwise kept) has to be twisted into "find the last row that set or emptied it",
  and each such rule is twisted differently. And, from memory and to be checked, this family of
  database server lacks the option to skip empty values in "last value", which is the very
  thing wanted, so each carried field needs a known workaround of two steps.
- _The three users:_ reports yes; lists yes; alerts yes if asked of the copy, which is itself
  behind the clinic's server.

**Y. A fold for one patient, in ordinary program code.** A function takes one patient's visits,
oldest first, each with its answers, and walks them once: the state after a visit is made from
the state before it and that visit's answers. "Next" fields are filled by a second walk
backwards over what the first made, or by looking one ahead. Its result is one row a visit.

- _For:_ it is the problem's own shape. The regimen rule is four lines that read as the rule
  reads. Each rule can be tested alone on a made-up patient of three visits. It is what the
  semantic-layer design asks for under "derived facts computed for a patient", and what step
  3's calculator already is for one line; the reason a value was set can be kept as it is set.
  **It can be run for one patient when a chart opens, from that patient's answers, with no
  table at all;** and the same function, run over every changed patient, fills the wide table.
- _Against:_ it leaves SQL, so whoever keeps AMPATH's programs today meets a new language; the
  table is filled by a program beside the database, which must read a patient's answers and
  write rows back (a guess: a few thousandths of a second a patient, so 100,000 patients in
  minutes for each worker; to be measured). Two copies of a rule, one in SQL and one in code,
  would drift: there must be one.
- _The three users:_ reports yes, through the table; lists yes, through the table; alerts yes,
  and fresher than any table. **Run on demand only, with no table, it fails the third user**
  and is not proposed.

**Z. Recompute from the changed visit forwards only.** Keep each visit's state as its row;
when visit 31 of 40 changes, start from row 30 and redo 31 to 40, and mend row 30's "next".

- _For:_ the commonest change by far is a new last visit, which then costs one row and one
  mend.
- _Against:_ a late or struck-out _earlier_ visit still invalidates every later row, so the
  whole-patient path must exist and be right anyway. And once the batch's fixed costs and the
  text searches are gone, folding forty visits is so little work that saving thirty of them is
  not worth a second path that can be wrong **[judgement; E3 would show]**.
- _So:_ fold the whole patient every time; **write back only the rows that came out different.**
  That gives Z's benefit to everything downstream (the monthly table is no longer rebuilt for
  rows that did not change) without Z's risk.

**Judgement: Y, filling the table X would fill.** X is the right mend _inside_ AMPATH's program
if that is ever undertaken (alternative A below). Y is the better track's way.

### A. Today's design, mended in place

Keep the packed text, the queue and the summary program; mend what part 1 found.

- **What would be done.** An index on the date of striking out (and on the visit record's date
  of change). The log written by the program that reads it. The list of changed things taken
  with an overlap of a few minutes behind the log's date, which is safe because every write is a
  `replace`. A lone struck-out answer made to queue its patient. The summary's nine sort-and-carry
  passes written as the database's own "previous row, next row" functions (window functions,
  which this database server has had for years), in one statement, with no temporary table
  altered after filling. The packed text searched once per row into columns, not 395 times.
- **Robustness.** Better, and still by dates: what leaves no date is still missed. The big
  program stays one program of 2,660 lines with no test but ours.
- **Freshness.** As today, a round; rounds become shorter.
- **Load on the clinic's server.** None; it reads the copy.
- **Cost.** Lowest of all. No new part.
- **To show equal.** Easiest: same tables, so every cell of every row is compared with the
  unchanged replica on the made-up patients, before and after each mend (the first design's
  "improvement of kind 1").
- **Against.** It keeps the loss of groups and forms, and the patient as the unit. Rewriting the
  inside of the summary program is the largest and riskiest piece of work on this page, for a
  table whose shape is still the old one. The decisions page now allows changing AMPATH's
  programs, so this is permitted; it is not thereby wise as the first thing.
  _**Corrected 27 Dec 2026:** measured, the parts of this alternative that buy time are the two indexes (a round from about 75 seconds to about 3) and the one function (a quarter of the summary). Writing the nine passes as window functions would save about a tenth. See "Revision after the measurements", part 3. ([E2](../reports/steps/extraction-e2.md))_

### B. Change capture from the database's log, into typed, narrow tables

The database server already writes every change, in the order it was made final, into a log that
the copy follows. A reader of that log sees each new, changed and deleted row, whoever made it.

- **[documentation] Debezium** (version 3.8.0, tagged 17 Dec 2026) is the usual reader. It
  requires the log kept row by row with whole rows (`binlog_format=ROW`,
  `binlog_row_image=FULL`), and a login with the rights of a copy. It can follow the clinic's
  server or a copy that keeps a log of its own. Its first reading of the tables ("snapshot")
  by default holds a lock on the whole server only while it notes where it is, then reads
  inside one transaction; other settings hold the lock throughout, or take none. It can be run
  without a message system ("Debezium Server"); its form built into another program is
  described by its own documentation as less reliable, since that program must keep its state.
  I found no figure for the memory it needs, and no statement of its load on the server it
  reads.
- **[documentation] Three OpenMRS projects wrap it.** One builds it into the backend as a module
  (newest commit September 2026; its instructions say it does not support the newest database
  server version). One is the community's own module, unreleased, needing a backend version
  that is itself unreleased. One is a separate program beside the backend, with a retry queue,
  quiet for fourteen months.
- **Robustness.** The best for noticing: nothing that changes a row is missed, and deletions and
  hand-mended rows are seen. New weaknesses: the reader's place in the log must be kept safe; if
  the log is thrown away before the reader catches up (after a long stop), everything must be
  read again; a change to a table's shape must be handled.
- **Freshness.** Seconds.
- **Load on the clinic's server.** One more follower of the log, like one more copy
  **[judgement]**. The first reading is a whole read of the big tables once.
- **Cost.** A service running on Java, always on, that someone must understand when it stops.
  Whether the clinic's log is kept row by row is a setting of the clinic's server.
- **To show equal.** The capture has no equal in the replica; what is compared is the tables
  made from it (see the recommendation). Extra tests: stop the reader mid-change and start it.
- **Against.** It answers "what changed?" perfectly and does nothing about the two real costs:
  the patient rebuilt whole, and the text searched. It is a better trigger, not a better
  extraction. It is worth its cost only if dates are shown to miss things that matter.
- **A cheaper form of the same idea, not checked today:** since a copy already follows the log,
  the copy's database server could itself be made to note each changed row in a small table. I
  believe one of the two database server families allows this and the other does not. From
  memory; to be looked up before it is leaned on.

### C. Flattening when the form is saved, by the application

Whatever saves a visit record says so: "visit record 123 of patient 45 was saved". A listener
flattens that one visit record at once.

- **Who could say so.** _The O4 data layer_ (this project's own code in the clinic app): it
  knows the moment of every save it makes, and only those. _The backend:_ **[documentation]** its
  long-standing event module notices each created, changed, struck-out and deleted thing and
  publishes after the save is final, to a message queue inside the backend; nothing ties the
  message to the save, so a crash between the two loses it **[judgement from its code]**. The
  backend's next version, unreleased, has events written in the same transaction as the save and
  retried until delivered, which closes that gap.
- **Robustness.** Poor as the only source. It sees only saves that pass through it: not another
  program writing to the record, not a laboratory feed, not a merge, not a hand-mended row. Good
  as a _hint_ that brings a visit record to the front of the list seconds after saving, with
  something complete behind it.
- **Freshness.** The best: the save itself.
- **Load on the clinic's server.** Small if only a note is written; if the flattening itself ran
  on the clinic's server at save time it would be the one alternative that slows the clinic.
- **Cost.** In the data layer: little. In the backend: a module, which earlier designs ruled out
  as a first step.
- **To show equal.** As for B.

### D. The OpenMRS community's own flattening tools

- **[documentation] MambaETL** (version 3.0.0, September 2026; last change December 2026). A
  backend module that installs stored programs into a second database on the same database
  server. It copies answers into a table of its own, then turns them into one wide table for
  each kind of visit, a column for each concept, from a file that maps concepts to column names.
  Groups are kept: a separate table for each group. I found no column for the form. **It is
  incremental, by dates:** created since the last finished run, or changed, or struck out since;
  each affected visit record is deleted from its wide table and written again. So it has
  today's way of noticing, with the struck-out case looked for explicitly, and the visit record
  as its unit. It needs nothing but the database server. Named users in search results, not
  opened: a national system in one country and a pilot in another.
  _Judgement:_ the nearest thing to what this page recommends, already built. Against it here:
  it is a backend module; its wide tables are a third flattening, equal to neither AMPATH's
  packed text nor the semantic layer's facts; it runs on the record's own database server unless
  pointed at a copy; and how it behaves at a large site I could not find. It is the alternative
  most worth a boxed trial (part 5, sitting E4).
- **[documentation] Ozone Analytics** (version 2.6.2, January 2026; active). Debezium, a message
  system, a stream processor and a second database. Its flattening is 13 queries; the one for
  answers gives one row an answer with the concept's name, the struck-out flag, the group and
  the form's path, and its table of visit records carries the form's name and version. That
  row is very close to the narrow table recommended below. But its own settings ask for 11 GB
  of memory for its one-off mode and about 30 GB for its continuous mode. Not a modest server.
- **[documentation] The health-data pipeline once named for OpenMRS** (fhir-data-pipes; version
  0.5.0, October 2024; last change December 2026). Batch copying from the health-data interface
  or straight from the database into analytics files, with flat views defined on top. Its
  incremental mode is, by its own code, for another backend only; its log-reading mode is gone
  from the code. Sample settings use several gigabytes.
- **[documentation] Two others, briefly.** One distribution's tool writes a table for each form
  into a second database and is incremental from that distribution's own feed of events, which
  this backend does not have. One organisation's job-runner runs hand-written SQL on a
  schedule; its instructions warn that incremental loading is hard to get right and needs much testing.
- **To show any of them equal:** their tables are of another shape than AMPATH's. Equality can
  only be shown fact by fact: for each made-up patient, each answer the replica's flat row holds
  is found in the tool's table with the same value. That comparison has to be written for each
  tool.

### E. A column store fed by copy

Copy the record's tables, whole, into a database built for reading many rows fast, and do the
flattening there.

- **[documentation] DuckDB** (a single file and a small program, no server) can attach a
  database of the record's kind read-only, copy whole tables or the result of a question, and
  write analytics files. It documents no way of following changes: incremental would be our own
  "created since" questions, which is alternative A's noticing again.
- **[documentation] ClickHouse** (a server): its feature for following such a database was
  removed in its version 25.1, by its own change notes. What remains are plain remote reads.
- **Robustness.** A whole copy each night cannot drift: it is a build from nothing every time.
  That is its great virtue, and it is why it belongs in the nightly comparison.
- **Freshness.** As old as the last copy. Poor alone.
- **Load on the clinic's server.** None if it copies from the copy.
- **Cost.** The single-file kind: almost nothing to run; a file of some gigabytes.
- **To show equal.** The packed text can be made there by the same grouping and compared row for
  row with the replica's.
- **Judgement.** Not the extraction, but likely the fastest way to do a **full build** and the
  nightly check, because it reads and sorts on all the machine's processors and this database
  server uses one for a statement. To be measured, not assumed.

### F. Reading the record through the standard health-data interface, in bulk

- **[documentation]** The backend's module for the standard interface (FHIR; version 4.3.0,
  September 2026) has **no bulk export** in its code today. The nearest thing is asking for
  what changed since a time, which goes by the date of change or, lacking one, of creation.
  Struck-out answers are left out of searches, and asking for one by its identifier answers
  "gone": so **a reader by this road cannot learn that an answer was struck out** except by
  asking for each one it holds **[judgement from the code]**. Groups are shown (a group lists
  its members). The form is not shown.
- **Robustness.** Poor for this purpose, for the reason just given.
- **Freshness, load, cost.** It runs on the clinic's backend, answering one page at a time, each
  answer built as a large document. The heaviest of all on the clinic's server and the slowest
  **[judgement; step 3's calculator reads this way for eight patients and that is its place]**.
- **For.** It is the one road that is the same for every backend. It is the right road _out_ of
  the extracted tables to others, not the road in.

### Side by side

|                          | Misses                                                                            | Freshness       | Clinic's server       | New parts            | Keeps group and form | Unit of rework                                            |
| ------------------------ | --------------------------------------------------------------------------------- | --------------- | --------------------- | -------------------- | -------------------- | --------------------------------------------------------- |
| Today                    | Lone struck-out answer (to the summary); same-second saves; anything with no date | A round         | None (copy)           | None                 | No                   | Patient                                                   |
| A. Mended                | Anything with no date                                                             | A shorter round | None                  | None                 | No                   | Patient                                                   |
| B. The log               | Nothing                                                                           | Seconds         | One more follower     | A service            | As built             | As built                                                  |
| C. At save               | All that does not pass through it                                                 | The save        | Small                 | Little, or a module  | As built             | Visit record                                              |
| D. MambaETL              | Anything with no date                                                             | Its schedule    | Its database server's | A module             | Group yes, form no   | Visit record                                              |
| D. Ozone                 | Nothing                                                                           | Seconds         | One more follower     | Four services, 30 GB | Yes                  | Row                                                       |
| E. Column store by copy  | Nothing, at each copy                                                             | The last copy   | None (copy)           | A file               | As built             | Everything                                                |
| F. Health-data interface | Struck-out answers                                                                | Slow            | Heaviest              | None                 | Group yes, form no   | Resource                                                  |
| **Recommended**          | Until night: anything with no date. After the nightly comparison: nothing         | About a minute  | None (copy)           | None at first        | Yes                  | Visit record for recorded facts; patient for carried ones |

**The same, against the three users.** "Table" means the wide table of one row a visit.

|                          | Reports                                                                                                              | The chart's alert for one patient                  | Questions and working lists                        |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- | -------------------------------------------------- |
| Today                    | Yes                                                                                                                  | A round late or more; does not say how old         | Yes                                                |
| A. Mended                | Yes                                                                                                                  | A shorter round late                               | Yes                                                |
| B. The log               | Only notices; the table must still be made                                                                           | Could put the patient first in line within seconds | Only notices                                       |
| C. At save               | The same                                                                                                             | The same, sooner still                             | The same                                           |
| D. MambaETL              | Wide tables by kind of visit, but **no carried-forward fields:** the summary's problem is left to whoever reads them | As late as its schedule                            | Yes for facts as recorded; no for "in force" facts |
| D. Ozone                 | The same: one row an answer, nothing carried                                                                         | Seconds, at 30 GB                                  | The same                                           |
| E. Column store by copy  | Yes, fast                                                                                                            | No: as old as the copy                             | Yes, fast, for whoever can reach the file          |
| F. Health-data interface | Too slow at size                                                                                                     | Yes for one patient: it is how step 3 reads        | No                                                 |
| **Recommended**          | Yes                                                                                                                  | Yes: the fold run when the chart opens             | Yes: the table kept                                |

None of the community's tools read here solves the carried-forward problem. They stop at facts
as recorded.

## 4. Recommendation

**Compute each patient's visits by one fold, in place of nine sorts; keep a wide, plain table of
one row a visit filled by it; run the same fold for one patient when a chart opens. Feed it from
a narrow table of answers and a kept list of what changed. Keep AMPATH's own summary program,
unchanged, in the replica as the referee.** All of it on the copy, in the same kind of database,
with no new service at first.

_**Revised 27 Dec 2026:** the first sentence stands. What feeds the walk is changed: of the parts listed below, part 3 (the narrow table kept as a table), part 5 (AMPATH's flat tables made from it) and part 9 (the full build) are no longer recommended as written. See "Revision after the measurements", part 2._

**The fold, in a paragraph.** For one patient, the visits oldest first. A state (regimen in
force, return date in force, visit number, and so on) starts empty. At each visit the row is
made from the state before and this visit's answers; that covers the carried-forward, the
looked-back and the plain fields, about nine in ten. The looked-ahead fields are filled by
looking at the following visit's row once the walk is done: a second, backward step over rows
already in memory, with no sort. **When a visit changes, the whole patient is folded again**
(forty visits is little work once there is no batch cost and no text search), **and only rows
that came out different are written.** A new last visit therefore writes one row and mends the
"next" fields of the one before. A late or struck-out early visit may write every later row,
and that is right: they did change. Parts 1 to 5 below are what feed the fold; part 6 is the
fold.

### The parts

1. **A list of changed visit records** (`changed_visit_record`): the visit record, the patient,
   why it is on the list (new answer, struck-out answer, visit record changed, person changed,
   found by the nightly comparison, asked for by hand), when it was noticed, when each consumer
   dealt with it, and what the consumer did (rows written, or "nothing differed"). It is never
   emptied, only aged. This one table is the extraction's memory: it makes it restartable (a
   consumer takes what it has not marked done) and observable (it _is_ the account of what was
   done and skipped).
2. **What fills the list, at first: dates, mended.** The searches of part 1, with an index for
   each, an overlap behind the last run, and the struck-out search made cheap. Nothing new to
   run.
3. **A narrow, typed table of answers** (`answer`): one row for each answer that stands. Its
   columns: the answer's own number in the record; patient; visit record; the visit record's
   date, kind, form and form version, place; the concept, as the site's number _and_ its stable
   identifier; the value in a column of its own kind (coded, number, date and time, text, drug);
   the answer's own date; the group it sits in, that group's concept, and the outermost group;
   when it was created. Kept in order of patient, then date. A changed visit record's rows are
   deleted and written again from the record: forty rows read by an index.
   This is the record's own table of answers with four things done once: the struck-out rows
   gone, the visit record's facts brought alongside, the group worked out, and the concept
   mapped.
4. **One table that maps concepts** (`concept_map`): the site's number, the stable identifier,
   AMPATH's number, the name. Every program that today carries a list of numbers reads this. On
   the test backend it replaces the layer's table of pairs.
5. **AMPATH's flat tables, made from the narrow table.** `flat_obs` for a changed visit record
   is the same grouping AMPATH's program does, over forty rows of `answer`. Likewise the
   laboratory and orders tables. The summary's queue is filled from the list (which is exactly
   what AMPATH's newest flattening does, D 389). **AMPATH's summary and monthly programs then
   run unchanged.**
6. **The summary's work done by one fold** (part 3, way Y). A function takes one patient's
   visits from `answer`, oldest first, and gives each visit's state from the one before:
   "return date in force", "ART plan", "regimen on record", and each further term as it is
   defined. These are the semantic layer's facts as at a visit. No text is searched and nothing
   is sorted twice. **Its rows fill a wide, plain table of one row a visit,** which a person can
   question and make lists from as they do the summary today; only rows that came out different
   are written. **The same function is run for one patient when a chart opens** (below). A fact keeps the number of the answer it came
   from, so "the evidence, with a link to the chart" (the decisions page) is a join, not a
   search. Facts that are true only as of a day asked about ("active on 31 March") are not
   stored here, as the semantic-layer design says.
7. **A nightly comparison.** For each patient: the count of standing answers and a sum over
   their numbers and values, in the record and in `answer`. A patient that differs goes on the
   list with the reason "found by the nightly comparison", and is counted. A night that finds
   none is the evidence that dates miss nothing here. A night that finds some says what to mend,
   or that it is time for part 8.
8. **Held back: the database's log as the filler of the list** (alternative B), and **a note at
   save time** as a hint that brings a visit record to the front (alternative C). Either is a
   change to part 2 alone. Nothing downstream would know.
9. **A full build** is parts 3 to 6 with the list filled with everything. If the measurement
   says this database server is too slow at it, the same statements are run in a single-file
   column store over a copy (alternative E), and the result loaded back.

### The chart's alerts

The owner's account: the summary also fed the alerts a clinician saw on opening a patient's
chart. The alerts themselves are worked out in AMPATH's report server, whose repository this
sitting did not open; what follows is from the ETL side only.

- **How fresh a patient's row is made today [read].** A patient reaches the summary's list only
  by the searches of a round (B 232–266, or Q 35–68), or because the newest flattening rebuilt
  the patient (D 389), or by hand (`rebuild_etl_data_v1_1.sql` 187). **Nothing in the public
  ETL code puts a patient on the list when a visit is saved.** Two scheduler files carry a
  line, turned into a comment, that once ran a separate summary job on another machine (S
  105–109); that job is not in the repository.
- **So the wait a clinician would meet** is: the copy catching up with the clinic's server;
  then the rest of the round in progress; then the next round's flat tables; then the patient's
  turn in the list, 20 patients at a time. At best that is one whole round. A round may take up
  to an hour before the scheduler gives up on it (S 45), and no round starts between 22:00 and
  05:00 (S 188). The repository's older instructions speak of five minutes. **What it was in
  practice only the owner can say** (question 3).
- **What a clinician-facing reader of a batch table shows when the row is stale:** the patient
  as of the visit before. A reminder already acted on this morning is shown again; one that
  this morning's visit should raise is not shown. Nothing on the screen says so.
- **What this design does about it.** The fold is run for the one patient when the chart opens,
  over that patient's answers read from the record itself, so it reflects the visit just
  saved. **Does that hold?** For the function, yes: it needs only one patient's visits in
  order. For the reading, it depends on the road: asked of the database, one patient's answers
  are some hundreds of rows found by an index, a few thousandths of a second **[guess]**; asked
  through the backend's ordinary interface, as this distribution's clinic app must, it is many
  requests and may be a second or more for a patient with many visits **[guess; step 3 read
  eight patients this way and did not time it]**. If that proves too slow, the middle way is the
  table's row for the patient's last tabled visit as the starting state, and the fold run only
  over visits saved since.
- **And the chart should say how old its basis is,** always: "from visits saved up to 10:02
  today", taken from the newest answer the fold read. With the fold on demand that line is dull,
  which is the aim. Any screen that does read the table must show the table's age for that
  patient, from the list of part 1.

### How it serves the replica

AMPATH's later programs must still find the tables they expect. They find `flat_obs`,
`flat_lab_obs`, `flat_orders` and the queue, under the same names with the same columns. The
test is exact and already has its tools: AMPATH's own flattening is run beside it on the same
made-up records, and **every row of each flat table must be equal, character for character**;
then the summary and monthly tables made downstream of each must be equal in every cell (step
2b's comparison already does this between two runs). Where AMPATH's own table is wrong by its own
lights (the place's number in a date column), the made table copies the fault and says so, and
the mend is a separate, dated change.

Until that equality is shown, AMPATH's own flattening stays in the replica, and this runs beside
it.

### How the new summary is shown equal to AMPATH's

The replica is the referee. On every made-up patient, AMPATH's summary program unchanged makes
its table; the fold makes its own; **each column the fold has taken on is compared cell by cell,
for every visit.** A column is taken on one term at a time, and until it is shown equal the
replica's column is the one in use. The comparison prints, for each column: equal in all rows,
or the rows that differ with both values.

Columns I expect to differ because AMPATH's are wrong, each to be listed by name in the
comparison and never silently passed:

- **The nine values under wrong names** (step 2b): the program's table and its rows disagree
  about the order of the last nine columns, so on a server that is not strict nine values lie
  under other columns' names. The fold will have them under their own names.
- **Values carried from one patient into the next in a batch** (step 2: two made-up patients
  differing only in return date were given different dates of starting treatment; the first
  patient of a batch is treated otherwise). The fold starts each patient empty.
- **The stand-in date of 1 January 1900** for an unknown start, and the first regimen recorded
  as "unknown" (step 2). The fold will say "not known"; whether the table shows AMPATH's
  stand-in for equality's sake is a dated choice, as the first design says of such changes.
- **Rows whose order within a day is not settled** by the order asked for (two visits on one
  day of the same kind): AMPATH's result depends on the order the server happens to give.
- Anything else that differs is, until explained, a fault in the fold.

### How it serves the semantic layer

The semantic-layer design asks for derived facts for each patient at each visit, each with the
sentence that decided and the recorded fact it turned on. Part 6 is where they are made. The
narrow table gives them what the packed text could not: the answer's own number as evidence; the
group, so that a dose is tied to its vaccine; the form, so that a fact can be traced to the
question that recorded it and a form change can be judged against a term.

### What it gives up

- **Freshness in seconds.** It reaches about a minute. If minutes matter clinically (question
  3), part 8's hint is added.
- **Certainty before night.** A change that leaves no date is wrong until the comparison finds
  it.
- **A community tool.** It is ours to keep. MambaETL does much of parts 2, 3 and 5 already, and
  if its boxed trial (E4) shows it equal on the made-up patients, taking it for those parts
  should be argued again.
- **Space.** A second copy of every standing answer, on the copy.
- **It does not make AMPATH's own summary program faster.** In the replica that program still
  runs its nine sorts and 395 searches. The fold stands beside it and must be shown equal to
  it, column by column for each term as the term is defined, on the made-up patients; that is
  slow, careful work, a term at a time, and until a column is shown equal the replica's is the
  one to trust. Mending AMPATH's program itself is alternative A with way X, later, with this
  as its safety net.
- **SQL as the only language.** The fold is program code.
- **Proof at size.** Every claim of speed here is a guess until part 5 is done.
  _**Corrected 27 Dec 2026:** part 5 is done ([E1](../reports/steps/extraction-e1.md) to [E4](../reports/steps/extraction-e4.md)). The claims of speed for the first hop were false in MySQL; the claim for the walk is shown for five columns of 153 and is an estimate for the rest._

### Alternatives to the recommendation, argued

- _Go straight to the log (B)._ For: it is the only complete way of noticing, and the owner
  asks for robust. Against: it adds a service to keep alive at every site to cure a fault not
  yet shown to occur; the nightly comparison will show within weeks whether it occurs; and the
  design lets it be added without touching anything else.
- _Take MambaETL and stop._ For: built, used, maintained by others. Against: a backend module;
  no form; not equal to AMPATH's tables, so the replica would still need its own flattening.
- _Mend in place only (A)._ For: least work for the replica. Against: it leaves groups and forms
  lost, which the semantic layer and "the evidence" both need.

## 5. The measurement plan

This replaces the first design's step 10 (proposed; that design is not edited). Its question
changes from "how fast is counting?" to "how long does extraction take, at first build and after
one change, today's way and the recommended way?".

### The made-up data, and how it is made honestly

- **The seed** is what the real forms saved for the made-up patients of the definition pages
  (eight today; forty-six when the first design's step 7 is done), on the test backend, with
  their groups. Nothing else. No real record is used, looked at or imitated.
- **Multiplied inside a throwaway database,** by statements that copy a seed patient's visit
  records and answers under new numbers. Not through the forms: 100,000 patients through the
  forms would take days. So the copies are exactly as well-formed as the seed and no better:
  the same answers per visit, the same groups, the same text lengths.
- **Varied by stated rules, each written in the generator's head:** the number of visits a
  patient has (4 to 60, most between 10 and 30); the days between visits (28 to 90); visit dates
  spread over ten years; one visit in fifty typed in late; one answer in two hundred struck out
  and replaced; one in a thousand struck out alone; one visit record in five hundred struck
  out whole. These rates are **guesses** and are for the owner or anyone who knows to correct.
- **What it cannot show:** anything that depends on real variety (how many patients have a
  hundred visits; how long free text is; how laboratory results arrive). It measures the
  machinery, not AMPATH.
- **Sizes.** Small: 10,000 patients, about 200,000 visit records, about 8 million answers.
  Large: 100,000 patients, about 2 million visit records, about 80 million answers. I do not
  know AMPATH's size; the large size is a guess at its order, and question 1 may correct it.

### What is timed

Each for (i) AMPATH's chain unchanged (flat tables, queue, summary, monthly), and (ii) the
recommended first hop with AMPATH's summary downstream, and (iii) the recommended first hop
with the semantic layer's facts for line 3.2 downstream. Each stage timed apart.

1. **A full build** from an empty `etl`.
2. **One changed answer** (a return date corrected on one visit of a patient with thirty):
   from the save to the corrected row being readable.
3. **One struck-out visit record.** Also a test of correctness: is the visit gone from every
   table?
4. **One late entry** (a visit dated three weeks back, between two others).
5. **One answer struck out alone** (correctness first: does the summary still show it?).
6. **A round with nothing changed.** What the clinic's copy pays every few minutes for nothing.
7. **Time to a correct row for one patient after one saved visit:** from the save to (a) the
   patient's row in the wide table being right, and (b) the fold run on demand for that patient
   giving the right state, read both from the database and through the backend's ordinary
   interface.

**The summary build is always timed apart from the flattening,** and inside AMPATH's summary
each of the ten passes of part 1 is timed apart (the program already prints the time of each
batch, B 2586–2599).

After each of 2 to 5, a build from nothing is compared with the tables as kept: any difference
is a fault.

### On what hardware

The kind of machine this sitting ran on (4 processors, 15 GB of memory), with the database
server held to 2 processors and 4 GB as a stand-in for a modest site, and the same again
unheld. Both stated with every number. No AMPATH machine and no cloud service.

### Predictions, made beforehand. Every one is a guess

At the large size, database server held to 2 processors and 4 GB:

|                                                      | AMPATH's chain                                                                                                      | Recommended first hop                                                                                                                                        |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Full build, flat tables                              | 1 to 2 hours                                                                                                        | Narrow table 20 to 40 minutes; packed text from it another 30 to 60 minutes in this database server, under 10 minutes in a single-file column store          |
| Full build, summary (one worker)                     | 3 to 6 hours                                                                                                        | AMPATH's summary downstream: the same. The semantic layer's facts for line 3.2: under 20 minutes in this database server, under 3 in a column store          |
| Full build, monthly                                  | 1 to 2 hours                                                                                                        | Not changed by this design                                                                                                                                   |
| A round with nothing changed                         | 30 to 90 seconds, nearly all of it the search for struck-out answers; under 2 seconds if I am wrong about the index | Under 2 seconds                                                                                                                                              |
| One changed answer, to the flat row                  | The round above, plus under a second                                                                                | Under 2 seconds                                                                                                                                              |
| One changed answer, to the summary row               | Plus 1 to 3 seconds (one batch, thirty rows rebuilt)                                                                | AMPATH's summary: the same. Line 3.2's facts: under 1 second                                                                                                 |
| One struck-out visit record                          | As a changed answer; correct                                                                                        | The same; correct                                                                                                                                            |
| One late entry                                       | As a changed answer; correct                                                                                        | The same; correct                                                                                                                                            |
| One answer struck out alone                          | Flat row right; **summary still shows the answer**                                                                  | Right in every table                                                                                                                                         |
| One saved visit, to a correct row for that patient   | One round at best: 2 to 10 minutes                                                                                  | Table: under 1 minute. Fold on demand from the database: under 0.1 seconds. Fold on demand through the backend's interface: 1 to 3 seconds for thirty visits |
| Full build of the wide table by the fold, one worker | (AMPATH's summary: 3 to 6 hours, above)                                                                             | 5 to 15 minutes                                                                                                                                              |
| The nightly comparison                               | (none exists)                                                                                                       | 5 to 15 minutes                                                                                                                                              |

If the round with nothing changed takes under 2 seconds on AMPATH's chain, my reading of the
struck-out search is wrong and "where the time must go" item 4 is struck. If the full build of
AMPATH's chain takes under an hour in all, the full build is not the problem and the plan should
turn to the single change.

_**Corrected 27 Dec 2026:** the left column, measured at the large size ([E2](../reports/steps/extraction-e2.md)): flat tables 35 minutes, not 1 to 2 hours; summary 1 hour 27, not 3 to 6; monthly 53 minutes, or about 22 hours in a slow state nobody predicted; a round with nothing changed 76 to 77 seconds, as guessed, and **15 to 17 with the index, not under 2** (2.6 to 3.2 with a second index); one patient to the summary row 0.12 seconds, not 1 to 3. So neither test above was met: the reading of the struck-out search stands, and the full build is about three hours. The right column, measured at the small size only ([E3](../reports/steps/extraction-e3.md), [E4](../reports/steps/extraction-e4.md)): the narrow table 139 to 159 seconds, inside the guess and slower than AMPATH's packing; the packed text from it 17.5 seconds, ten to twenty times quicker than guessed; the wide table 6 seconds for five columns of 153, so "5 to 15 minutes" is not shown; on demand 2.5 to 7.7 thousandths of a second, as guessed; through the backend's interface not timed; the lone struck-out answer right, 3 of 3. The nightly comparison was not built._

### Budget and stop

Four sittings, each 90 minutes and $25 of reported cost, each stopping at its budget and
reporting, finished or not. A check-writing sitting writes the equality checks; the builder does
not.

| Sitting | What                                                                                                                                                                                                                                    | Its number                                                                                                           | Stop                                                                                                       |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| **E1**  | The generator, and the small size made. AMPATH's chain timed on it, all six things                                                                                                                                                      | The six timings at the small size, beside a tenth of this page's predictions for the large                           | Generator not making well-formed records at budget: stop; say what the record refused                      |
| **E2**  | The large size. AMPATH's chain timed. The lone struck-out answer tried                                                                                                                                                                  | The table above, left column, measured                                                                               | Full build not finished in 8 hours of machine time: stop it, report how far it got, and that is the answer |
| **E3**  | The narrow table, the list, and `flat_obs` made from it, at the small size; shown equal to AMPATH's row for row; then timed at the large. The fold for line 3.2's three terms, filling the wide table and run on demand for one patient | Rows equal: all. The three terms equal to the replica's columns on every made-up patient. The right column, measured | Not equal at budget: stop; list the rows that differ                                                       |
| **E4**  | Boxed trials: the same full build in a single-file column store; MambaETL installed on the test backend and its tables compared fact by fact for the eight patients                                                                     | Two numbers and a yes or no                                                                                          | Either not running at half the budget: stop that one                                                       |

$100 in all. The first design's step 9 ("after 20 scripted changes the day's table and the full
recount differ in 0 rows") stands and should be run on these tables.

## 6. A first, small, honest number

Docker was available, so the one exception was used. AMPATH's programs at the fixed commit,
unchanged, on the test backend after `reports/1a.sh` and `reports/2b.sh`: 5,602 answers in 1,405
visit records, of which 1,004 have a standing answer; 8 made-up patients with 9 visit records
of a kind the summary reads. Database server MariaDB 10.11 in a container, on a machine with 4
processors and 15 GB. Each figure is three runs by the clock round the database's own client,
which itself takes 0.19 seconds to start and answer "1"; that is taken off. No program was
written; the commands were those of `reports/2b.sh`, typed singly.

| Stage                                          | What it did                                                                     | Seconds, three runs, client taken off |
| ---------------------------------------------- | ------------------------------------------------------------------------------- | ------------------------------------- |
| `reports/1a.sh` whole                          | Resets the backend and enters the nine visit records                            | 245 (nearly all the backend starting) |
| `reports/2b.sh` whole                          | Both chains under both readings, a second run, the comparison                   | 44                                    |
| `flat_obs`, first build                        | 1,004 rows from 5,602 answers                                                   | 0.06, 0.07, 0.08                      |
| `flat_obs`, a round with nothing changed       | 0 rows                                                                          | 0.04, 0.02, 0.03                      |
| `flat_lab_obs`, nothing changed                | 0 rows                                                                          | 0.03, 0.02, 0.03                      |
| `flat_orders`, nothing changed                 | 0 rows                                                                          | 0.00, 0.00, 0.00                      |
| HIV summary (`build_flat_hiv_summary`, "sync") | 8 patients, 9 rows, one batch. All rebuilt each time, since its log never moves | 0.08, 0.09, 0.11                      |
| Monthly dataset                                | 272 rows rebuilt                                                                | 0.13, 0.10, 0.10                      |

**What it says.** Packing took about 0.07 thousandths of a second a row. The summary took about
ten thousandths of a second a row: more than a hundred times as much, for nine rows in one
batch. That is the fixed cost of a batch (thirteen temporary tables) and agrees in kind with
"where the time must go".

_**Corrected 27 Dec 2026:** the inference was wrong. At size the fixed cost of a batch is about a tenth of the summary, and the summary costs 2.5 to 5 times the flat tables, not a hundred. What nine rows showed was the cost of starting. ([E1](../reports/steps/extraction-e1.md), [E2](../reports/steps/extraction-e2.md))_

**What it does not say.** Almost anything about real size. At 1,405 visit records every table
fits in memory, every search is instant with or without an index, and one batch is the whole
job. The figures are near the limit of what a clock round a client can tell. Multiplying them
up to AMPATH's size would be dishonest, and I have not.

## 7. Three questions for the owner

About what only someone who ran the original pipeline could say. None is about tooling.

**1. When the flat tables had to be built again from nothing, how long did that take, and what
made it necessary?**

Example: a new column is wanted in the HIV summary, say whether a patient was screened for
cervical cancer. The program is changed, and every patient's rows must be made again. Was that
an afternoon, a weekend, or a fortnight during which reports ran on old tables? And did it
happen a few times a year, or most months?

- _If it took hours and was rare:_ the full build is not the pain. The design should spend
  itself on the daily upkeep and on never missing a change.
- _If it took days, or was needed often:_ the full build is the first thing to make fast, and
  the single-file column store (part 5, E4) moves from a side trial to the front.

**Recommended until answered: assume days and often,** and measure the full build first (E1 and
E2 do). _**Revised 27 Dec 2026:** measured, the full build is about three hours at 100,000 made-up patients: a night. The assumption is reversed in "Revision after the measurements", question 3, **and decided there the same day: rare, and a night was enough.**_ A rough figure for how many patients and visits AMPATH held at the time would also turn
the "large size" from a guess into a target.

**2. What went wrong most often, and how did anyone find out?**

Example: on a Monday a clinic says its list of patients due this week is short. It turns out
the copy of the database stopped following on Saturday night and every round since ran happily
over stale data. Or: one patient's summary shows a regimen that was struck out weeks ago. Or: a
round took three hours and the next began before anyone noticed.

- _If it was mostly the copy falling behind or stopping:_ the first thing to build is the
  extraction saying plainly how old its source is, on every table and every report.
- _If it was mostly rounds running long:_ the unit of rework (the whole patient) is the thing to
  change first.
- _If it was mostly single patients found wrong by a clinic:_ the nightly comparison comes
  first, because those are the misses it exists to find.

**Recommended until answered: assume single patients found wrong, noticed by clinics and not by
the system,** and build the list and the nightly comparison before anything is made faster.

**3. How long did a clinician in fact wait between saving a visit and the chart's alerts taking
it into account, and did anyone notice?**

(The owner has since said that the alerts shown on opening a chart were made from the summary.
So the question is no longer whether same-day work read these tables, but what delay was met.)

Example: a clinician saves a visit at 10:00 with a new return date. At 10:10 the patient is at
the pharmacy window, or a colleague opens the patient's summary screen, or the day's list of
missed appointments is printed. If any of those read the flat tables and the round took twenty
minutes, the clinic saw yesterday's patient.

- _If the wait was a few minutes and nobody minded:_ a table about a minute old is enough for
  the alerts too, and the fold on demand is a refinement.
- _If it was often longer, or a stale alert ever misled someone:_ the fold run when the chart
  opens is needed from the start, and the chart must say how old its basis is.

**Recommended until answered: assume it was sometimes long and went unseen. Make the alert from
the fold when the chart opens, show the age of its basis, and keep the table at about a minute
for reports and lists.**

## 8. Proposed changes to the other designs

None is edited here.

To `docs/design/reports-and-etl.md`:

- Its part 5 should begin with the stage it leaves out. Its table of ways A to E compares ways
  of computing and storing lines; a row or a part is wanted for how facts leave the record.
- Its step 10 is replaced by sittings E1 to E4 here, and they come **before** its step 9, since
  step 9's "redoing only changed patients" needs the list of part 4.
- Its tooling choice "no reader of the database's log" stands as a first choice and should say
  what would overturn it: a nightly comparison that keeps finding differences.
- Its statement that the first form of way B is what "AMPATH's programs already work this way"
  should carry the two findings of part 1: the lone struck-out answer, and the whole patient as
  the unit.
- Its part 4, "keep the groups when flattening", is listed as an improvement that moves counts.
  With the narrow table beside the packed text it moves none: the packed text stays as it is,
  and the groups are kept elsewhere.

To `docs/design/semantic-layer.md`: its part 4 C (derived facts for a patient) should name where
they are computed from: the narrow table, with the answer's own number kept as the evidence.
Its point that as-of-a-day facts must not be stored against a visit is kept here.

To `docs/design/indicator-and-dataset-definitions.md`: its fact lists (concept, answers, kinds
of visit) and this page's `concept_map` are the same mapping seen from two sides, and should be
one table.

To the step pages (not designs): step 2b's "the newer summary reads its log and never writes it"
is, by part 1 here, one sign of a wider thing: the listing of changed patients is a separate
program (Q), and since September 2026 a third program also fills that queue (D 389).

## 9. What I am unsure of, and time taken

- **Whether the search for struck-out answers reads the whole table at AMPATH.** It rests on the
  record's standard indexes as I remember them and on AMPATH having added none for it. Step 1b
  shows AMPATH did add one index elsewhere. E2 settles it on made-up data; only AMPATH's
  database settles it for AMPATH.
- **Whether striking out one answer moves its visit record's date of change.** If it does, the
  lone struck-out answer reaches the summary after all, and that finding falls. Not tried; it
  would have meant writing a test, which this sitting was not to do. E2 tries it.
- **The same-second miss.** Read from the comparison being strictly "later than"; I do not know
  how the record stamps and commits, so I cannot say how often.
- **Which programs AMPATH runs.** As step 2b said. If the September 2026 flattening is in use,
  the first hop is already by patient and no longer looks for struck-out answers, and today's
  extraction is weaker on correctness than the older file I mostly describe.
- **That replication is stopped during a round.** Inferred from one scheduler file that starts
  it again.
- **Patient merges, and rows deleted outright.** Not read in the record's code.
- **Every prediction in part 5.** Guesses from reading, with nothing at size behind them. The
  ratio between this database server and a column store is the least sure.
- **The tools of part 3.** Read in their repositories on one day, by a search I directed and did
  not repeat; none run; several documentation sites unreachable. Memory figures for Debezium,
  and MambaETL's behaviour at size, were not found. The "cheaper form" under B is from memory.
- **Whether the narrow table can make `flat_obs` equal character for character.** I believe so,
  since it is the same grouping over the same rows; number formatting and the order of equal
  keys are where it could differ. E3 is the test.
- **Why the summary has nine sorts where two would do.** My reading is growth by addition. A
  pass may guard against something I did not see; way X or Y shown equal on made-up patients is
  the only proof.
- **That pass 5's unasked order is a real risk** and not merely untidy.
- **What this database server's previous-row functions lack.** From memory.
- **The fold's speed,** on demand and filling the table. Guesses; the road through the backend's
  interface least sure.
- **How the alerts read the summary.** Their code is in the repository not opened.
- **The made-up rates** of late entry and striking out. Invented.
- **AMPATH's size.** Not known to me.
- **The small timing.** Near the limit of the clock used.

_**Settled by the sittings, 27 Dec 2026:**_

- _The search for struck-out answers reads the whole table on our copy ([E1](../reports/steps/extraction-e1.md), [E2](../reports/steps/extraction-e2.md)). For AMPATH's copy it is still not known._
- _Striking out one answer does **not** move its visit record's date of change (tried on the test backend, [E1](../reports/steps/extraction-e1.md)). The finding stands: the summary kept the struck-out answer 3 times of 3 and 6 of 6._
- _The narrow table does make `flat_obs` letter for letter, at the small size, with no laboratory rows or orders ([E3](../reports/steps/extraction-e3.md), [E4](../reports/steps/extraction-e4.md))._
- _Why nine sorts where two would do no longer matters much: they are a tenth of the time._
- _More columns depend on the patient built before than were known: `visit_num`, `prev_clinical_datetime_hiv` and `prev_arv_end_date` ([E1](../reports/steps/extraction-e1.md))._
- _The fold's speed on demand held. Filling the whole table is measured for five columns only. The road through the backend's interface is still not timed._

**Time taken.** I have no clock of my own and an earlier figure here (95 minutes) was a guess and
wrong. What can be measured, by this machine's clock in UTC on 25 Dec 2026: AMPATH's repository
was cloned at 03:54; the first version was committed at 04:03; the first revision at 04:07; this
one a few minutes after. Reported cost is not visible to me.

## Where this was read

- This repository: the three designs; the decisions page; `docs/reports/steps/1b.md`, `2.md`,
  `2b.md`; `reports/1a.sh`, `reports/2b.sh`.
- `AMPATH/etl` at `f2c02d9`, by `git clone`: the files named F, B, Q, M, D and S in part 1;
  `flat_lab_obs_v1.8.sql`, `flat_orders_v1.1.sql`; the other scheduler files; the instructions;
  the instructions of the `datalake` folder; `etl_kill_idle_processes.sql`. One scheduler file
  carries an email address; it is not repeated here. Nothing that looked like a patient's data
  was met.
- The public repositories of the tools in part 3, at their newest commits on 25 Dec 2026.
