# The pages of lines 3.2 and 3.1, put right

25 Dec 2026. A documents sitting between step 3 and step 4 of [the plan](../../design/reports-and-etl.md). It mends the pages of MOH 731 lines [3.2](../moh-731/currently-on-art.md) and [3.1](../moh-731/starting-art.md), [their index](../moh-731/index.md) and their patients files, against what steps [1a](1a.md), [2](2.md), [2b](2b.md) and [3](3.md) showed. No program, check, script or design page was changed. Made-up patients only. No AMPATH server was contacted, and AMPATH's report server repository was not opened. **The pages are still unconfirmed by anyone who knows the report, and may only warn.**

## In short

- **The two pages now follow the newer HIV summary program,** `build_flat_hiv_summary.sql`, with the older one's reading beside it. All 28 citations of the older summary on the three pages were read again in both. **Three rules differ:** the return date a visit keeps, what replaces a start date of 1 January 1900, and the transfer-out date; and so do the lists of kinds of visit.
- **None of A to H changed its answer, on either page.** Line 3.2's eight keep their facts word for word.
- **Line 3.2 has six more made-up patients, I to N; line 3.1 has two, I and J.** The ninth, I, is "No" by the newer program and "Yes" by the older. None of the eight new ones has been run.
- **⚠ `reports/1a.sh` stops until the new patients have records,** and step 2b's table prints "9 of 8". See "The earlier steps, when next run".
- **Two things about other pages, not changed here:** the first item in the reports team's list, and line 3.4's patient F, are wrong for the newer program. See "For the coordinating session".

"Run" below means what AMPATH's programs gave for A to H. `reports/1a.sh`, `2b.sh` and `3.sh` were run as they stand at the start of this sitting and gave the figures those steps report.

## 1. Each place cited from the summary program

[N …] is the newer program, [S …] the older. "Run" names the patient of line 3.2 who turns on it.

| Page           | The sentence                     | Was                            | Is                                                           | Differs?             | Mark                                                                      | Need shown by |
| -------------- | -------------------------------- | ------------------------------ | ------------------------------------------------------------ | -------------------- | ------------------------------------------------------------------------- | ------------- |
| Index          | Kinds of visit read              | S 314: forty                   | N 357–358: 48, and 186 under a condition                     | **yes**              | run for 2, and for 10 and 265 (H); rest read                              | 2, 2b         |
| Index          | Clinical kinds                   | S 297–298: thirty and 186      | N 334–336: 34 and 186; the rule for 158 decides nothing      | **yes**              | the same                                                                  | 2, 2b         |
| Index          | Kind 34 clinical and never read  | S 297, 314                     | N 334, 357                                                   | no                   | read                                                                      | 2b            |
| Index          | Facts carried forward            | S 549, 645, 760, 1162, 1182    | N 709–712, 806, 921, 1327, 1348                              | only the return date | regimen "none" (F) and a 1900 date (F) run; rest read                     | 2b            |
| Index          | The return date a visit keeps    | S 548–550                      | N 439–478, 709–712; older S 547–551                          | **yes**              | a visit's own date run (A, B, E to H); kept date read                     | 2b, 3         |
| Index          | The date of death                | S 579–587                      | N 739–749; older S 578–588                                   | no                   | the person's record run (G); rest read                                    | 2b, 3         |
| 3.2 part 6     | The transfer-out date            | S 1889–1891, "not read"        | N 2378–2386 with 2182–2193; older S 1888–1893 with 1729–1740 | **yes**              | read                                                                      | 2b            |
| 3.2 parts 2, 4 | The regimen on record, six steps | S 635, 636, 639, 641, 643, 645 | N 796, 797, 800, 802, 804, 806                               | no                   | steps 1, 3 and 5 run (E; A, C, G; H); step 6 for "none" (F); 2 and 4 read | 2b            |
| 3.1 parts 2, 4 | The start date, rules 1 to 6     | S 716–757                      | N 877–918                                                    | no                   | rules 1 (H) and 4 (E, F) run; 2, 3, 5, 6 read                             | this sitting  |
| 3.1 part 2     | What replaces 1 January 1900     | S 758–759                      | N 919–920: concept 1633 is no longer asked for               | **yes**              | read                                                                      | this sitting  |
| 3.1 part 2     | Any other date is not changed    | S 760                          | N 921                                                        | no                   | read                                                                      | this sitting  |

The [M …] tags are of the monthly program, one file after either summary. Those the two pages use were looked at again and marked; two were widened (M 421–425 for 422, M 372–375 for 373). The [R …] and [O …] tags were not read again.

**Three corrections to the earlier steps' own pages**, which were not edited:

1. Step 2b says the transfer-out rule stands in "the same words at lines 2370 to 2374". Those lines are inside a comment. The rule in force is lines 2378 to 2386, and it differs.
2. Step 2 says every patient's first regimen starts in 1900. H's starts on 2 June 2025, the day its form saved, in both programs' output. That is what shows rule 1 of line 3.1.
3. Steps 1a and 2 call C and D the edge by time of day. They come out the same at any hour. The patient who turns on the hour is one seen on 29 January; N is new for it.

## 2. The return date, and the ninth patient

**Was:** a visit that recorded no return date keeps the earlier record's only if it is still after this visit; otherwise it has none. **Is:** it takes the last return date a clinical visit gave, passed or not. [N 439–478, 709–712] The older rule stays beside it. Step 2b showed the need and step 3 asked for the patient.

Step 2b's wording, "the patient's last clinical visit", is made exact: the last earlier clinical visit **that recorded one**.

**I:** seen 8 January 2030, return date 5 February; seen again 10 March, none recorded. Newer: judged by 5 February, 54 days, a defaulter: **No.** Older: 10 March plus 30 days: active: **Yes.** The answer the page calls right is the newer program's. It has not been run.

## 3. The kinds of visit

**Was:** two counts, thirty and forty, and no list. **Is:** [`kinds-of-visit.json`](../moh-731/kinds-of-visit.json): both programs' lists, the conditions on 186, what the newer adds, and the records left out whatever their kind. Steps 2, 2b and 3 (question 1) showed the need.

- Four kinds are tied to the forms' long identifiers, **by name only:** 1 to 4, adult and paediatric, initial and return.
- **The antenatal number is marked unknown.** More evidence that settles nothing: AMPATH's programs of 2026 name 264 and 265 antenatal, and by their own note two of them take opposite views of which is the first visit (`datalake/generate_flat_moh_717.sql` 575–577). Our forms have two antenatal identifiers, a first visit's and a return's; H's form uses the return's. **264 is on neither program's list,** so if either form saves under it, its visits are not read.
- **A calculator that takes identifiers can be handed only those four,** and whatever is decided for the antenatal form.

## 4. The vague places

**Step 1a's four**

| Place                                      | Now                                                                                                                                                                      |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Which regimen question C, D and G answered | "Current regimen" (1088), as step 1a chose. The code cannot settle a made-up patient's facts; the page says so, and that any of the four questions gives the same answer |
| The ART plan of C and D                    | No answer, as step 1a chose. Any plan but "Not on ARVs" and "Stop all" gives the same answer [N 796]                                                                     |
| F's January visit                          | 15 January, "current regimen" also answered, return date 12 March, as step 1a chose                                                                                      |
| Sex, age, time of day                      | Sex and age as step 1a chose, now in the file. The time is the one the database holds; **which clock AMPATH's database keeps is still open**                             |

**Step 1a's other points:** H's "form with no ART plan question" is now "the antenatal form, which left it unasked"; "no page names a regimen" is answered by the 46 numbers the program knows; G's death is on the person's record. Its two answers to the page's open questions (the return date has no time of day; "Restart" always brings a regimen question) are now in the page, the first with the line of AMPATH's flattening program that shows it.

**Step 3's two questions**

| Question                                  | Now                                                                                                                                                                                                                  |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Which kinds of visit                   | Settled as to numbers; **open as to all identifiers but four**                                                                                                                                                       |
| 2. What is "a visit that records a death" | Settled: an answer to 1734 or 1573, or "deceased" to 9082, 6206 or 1733, and only where no earlier record gave a date. [N 742–747] What 1733 asks is **open**: our dictionary does not name it. Kind 31 never counts |

**Step 3's five smaller readings**

| Reading                                      | The calculator's choice                                | Now                                                                                                                                                         |
| -------------------------------------------- | ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Whole days, and from when                    | to the midnight that begins the last day, rounded down | **Settled, the same.** [M 346]                                                                                                                              |
| "On or before the month's end"               | the whole last day                                     | **Settled, the same.** [M 819–820]                                                                                                                          |
| "The previous record"                        | the one before in time, of any kind                    | **Settled, the same,** laboratory results included. [N 363–382, 482–486, 806] The order of two clinical records of one day is **open**: the code gives none |
| A return date kept from an earlier record    | only if still after this visit                         | **Settled, otherwise,** for the newer program; and only a clinical visit's date is kept                                                                     |
| Several answers to one question at one visit | answered if any is; past treatment, if any is not "No" | **Settled.** Regimens are taken together. For past treatment it is **otherwise**: one "No" among the answers is enough to set the question aside. [N 804]   |

**The transfer-out rules,** which the page could not read, are now read and written in the index. Not run; no made-up patient is a transfer.

## 5. The new patients of line 3.2

Every patient of the file now has sex, date of birth, age at the month's end, kind of visit, cell, the older program's answer, the rule they turn on, and "read" or "read and run".

| Patient | Counted               | In a line                                                                                                                   |
| ------- | --------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| I       | **No** (older: Yes)   | Woman of 41, back late with no new return date: the passed one is kept                                                      |
| J       | **Yes**, female 5–9   | Girl who turns 10 the day after the month                                                                                   |
| K       | **Yes**, male 5–9     | Boy who turns 5 on the month's last day, 4 when seen                                                                        |
| L       | **Yes**, female 15–19 | Girl who turns 15 on the month's last day, 14 when seen; starts treatment, so "ART regimen started" is the regimen          |
| M       | **Yes**, male 15–19   | Youth who turns 20 the day after the month                                                                                  |
| N       | **Yes**, male 20–24   | Seen 29 January at 10:00 with no return date: 30 whole days by the hour, 31 from midnight. Added so that the hour is tested |

Counted: 9 of 14, in 7 of the 14 cells (it was 4 of 8, in 2). Not reached: under 1, 1–4, 10–14, and female 20–24.

## 6. Line 3.1

- **The rules** are those of part 1 above. New for this page: the replacement of the 1900 date differs between the programs.
- **Found and flagged:** a patient who arrives on treatment and has the regimen changed at the first visit is a new start that day, since "ART regimen started" is tried before "current regimen". [N 889–893]
- **Corrected in emphasis:** past treatment and "Start ARVs" at one visit give 1900 only where no date is given for the past treatment. The adult initial form insists on one, so there the old date is used. The patient is a new start under neither.
- **Settled from the forms:** what 7015 and 1633 look like; that "ART start date" and "Start ARVs" cannot be saved at one visit of the three return forms, and can on the initial ones. **Settled from the code:** a later visit's start date never reaches an earlier visit's row.
- **The column step 2 saw differ between A and B,** `arv_start_date`, is not the one this line reads.
- **A to H: answers unchanged; facts made whole** (first visit or not, sex, age, plan, regimen, return dates). E is now a child of 8, whose form does not insist on a date. E's and F's "in any month" now says "unless a later visit gives a start date in its own month". No step has used this file, so no table changes.

| New patient | Counted                                 | In a line                                                                                        |
| ----------- | --------------------------------------- | ------------------------------------------------------------------------------------------------ |
| I           | **Yes**, female 25 and over (older: No) | Arrives on treatment, 1900; a start date in the month is typed at the next visit and replaces it |
| J           | **Yes**, female 10–14                   | Arrives on treatment; the regimen is changed at the first visit and counts as a start            |

Counted: 5 of 10 (it was 3 of 8), in 4 cells.

## The earlier steps, when next run

What each prints with the new file, as run in this sitting; `1a.sh` last, the others over step 1a's nine records and step 2b's snapshots, made before the file was changed.

| Command                 | Before             | Now                                                                                                                                                                                                                                                                         |
| ----------------------- | ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `reports/1a.sh`         | nine records       | **resets the test backend, then stops: "the patients file has other patients".** It makes no record, so nothing after it can be run afresh. It means to: its script refuses a file with patients it has no records for                                                      |
| `reports/2b.sh --table` | 8, 8, 7 and 8 of 8 | six more rows, all "No (no row)"; J to N say DIFFER. The total reads **"9 of 8", "9 of 8", "8 of 8", "9 of 8"**: I has no row, and no row is taken as "No", which is the page's answer. **I has not been tested, and that 8 of 8 hides H's known difference.** Exit still 0 |
| `reports/2.sh --table`  | 8 of 8, 7 of 8     | the same                                                                                                                                                                                                                                                                    |
| `reports/3.sh`          | 8 of 8             | the same: it asks only about the patients in step 1a's list                                                                                                                                                                                                                 |
| `reports/3.sh --check`  | 26 tests pass      | **7 of 32 fail**: the test that the file has the eight, and one for each of I to N, for whom the test file words no facts                                                                                                                                                   |

A to H read the same in every table. All of this is mended by giving I to N records and test facts, which is a builder's work. Once they have them, **the calculator is expected to answer "Yes" for I**, where the page says "No": it follows the older rule, as the page then said.

## For the coordinating session

**What step 4 should know**

1. Step 1a's records, step 1a's reader and step 3's unit tests need I to N before anything prints a true figure. The step 1a reader takes facts from the file's words and will not read I's two visits as they are worded.
2. J and K have the paediatric return kind, 4, which the replica's layer does not yet show under AMPATH's number. Without it they have no row.
3. The paediatric return form offers only two regimens with a public number (6180 and 6159), both known to the program.
4. The calculator needs three changes to follow the page: the return date kept; one "No" sets past treatment aside; a regimen the program does not know, "None" included, is no regimen. And it can now judge a death by a visit.
5. For line 3.1, patient D (return date before the visit) cannot go through a form; C, D, I and N of line 3.2 cannot either.
6. The design's step 5 predicts cells that add up to 4 and 3. With the new patients the pages count 9 and 5.

**Other pages, not changed**

- **Line 3.4 and item 1 of the reports team's list.** They say a family planning method's start date (1190) is taken as the start of TB preventive treatment, and the form's own date (6984) is never read. The newer program reads 6984 and has the line for 1190 turned into a comment. [N 1345–1346; S 1180] The page's patient F would not be counted by the newer. **The item should not go to the reports team as it stands.**
- The pages of 3.3 to 3.6 all cite the older program and were not read against the newer.
- `docs/reports/README.md` was changed in four places, to describe the new fields and to say that part of the code has now been run.

**For the reports team's list, if wanted** (not added there):

- The newer program, as read, judges a patient who returns late and is given no new return date by the old date, which has passed; please check. (3.2)
- The code, as read, leaves a patient answered "Transfer care to other centre" active until a transfer-form record exists; please check. (index)
- The newer program, as read, makes the transfer-out date of some patients from another patient's return date (`@cur_rtc_date` where `cur_rtc_date` seems meant, lines 2379, 2380 and 2382); please check. (index)
- The code, as read, takes a patient off ART when the regimen answered is not one of 46 numbers; please check that every regimen on the forms is among them. (3.2)
- The code, as read, counts a change of regimen at a patient's first visit as a new ART start; please check. (3.1)

## Not sure of

- **Everything marked "read".** The largest are the return date kept, the 1900 date replaced and the transfer rules. They work by carrying values from row to row, where a reading can go wrong.
- **That the newer program is the one AMPATH runs.** The pages follow it on step 2b's evidence.
- **The other patient's return date** in the transfer rule: read twice, not run, and surprising.
- **That the ties of kinds 1 to 4 by name are right.** Only 2 has been used in the replica.
- **Whether the pages are now too full** for a physician to read a line's rule and say yes or no, which is what they are for.
