# Extraction, step 3: made-up patients for the branches never met

27 Dec 2026. A checks sitting: step 3 of the plan in [the extraction design](../../design/extraction.md), "Revision after the measurements". **Made-up data only.** It wrote patients and checks. No calculator, walk, definition page, design, existing check or existing patients file was changed. No AMPATH server was contacted, AMPATH's report server repository was not opened, and AMPATH's programs (public ETL repository, commit `f2c02d9`) were run unchanged.

**For a physician.** Two of our programs work out, from a patient's visits, whether the patient is on treatment at a month's end and when treatment began. [Sitting E3](extraction-e3.md) showed them equal to AMPATH's own program on ten thousand invented patients, but those were fourteen patterns repeated, and several situations never came up. This sitting invented 46 patients for those situations (and three plain ones to compare with), wrote down from the definition pages what must be true of each, and only then asked the programs. **Our two programs are wrong for six of these patients, and their answer is not settled for three more. AMPATH's own program gave the pages' answer every time.** The faults are about which kinds of visit record count, not about regimens or dates. Nothing here has been checked by anyone who knows the report or the clinic.

> **Added later on 27 Dec 2026: both questions below are answered,** and our calculators and walk now follow the answers. The rules are on [the definition page](../moh-731/currently-on-art.md#the-order-of-records-within-a-day). `day-3`, `day-4` and `minute-2` are no longer red: 14 checks are still expected to fail, from causes 1 to 4 below. The rest of this page is as it was written before that.
>
> **What was changed in the checks, so that it can be seen and overturned.** The three marks were taken off, and the three checks pass with their assertions untouched. With them went two lines of the test "every check marked red is still red", which said that the same pairs still differ:
>
> ```ts
> for (const way of WAYS) assert.notDeepEqual(...pair(way));
> assert.notDeepEqual(...listed("the calculators"));
> ```
>
> They were the "still red" half of those three marks: the exact opposite of what the three checks ask, so both could not pass. The rest of that test, every expected answer and every other mark are as they were. `same-day.test.ts` is new and asks which answer each rule gives.

## In short

- **49 patients, 310 answers stated by the pages** (each asked of the calculators and of the walk), and six checks more.
- **17 checks are red on the code as built,** from six causes (below). Each is marked as expected to fail, with its reason; none was loosened and no code was changed.
- **AMPATH's newer summary and monthly dataset, run unchanged on MySQL 5.7.44: 146 of 146 answers are the pages',** and 9 of 9 for the three late patients before their late visit was typed in.
- **The walk read straight from that same database differs from the pages in 8,** the same 8 as in the checks.
- **Green everywhere:** a visit record left out whole, the late-entered visits, start rules 2, 5 and 6 and "replaced", and every way of knowing a death from a visit but one.
- **Two questions for the project owner,** where the pages do not say what must be true. In both, the walk and AMPATH's program give different answers today. By the plan's own stop for this step, **the walk's columns `regimen_on_record` and `art_start_date` should not go into the product until they are answered.** _Both were answered on 27 December 2026; see the questions below. The calculators, the walk and the marks on the checks were changed with them later the same day; see the note at the top._

## Run it

```sh
(cd engine && npm ci --ignore-scripts)        # once
reports/measure/branches.sh                   # the checks: no backend, no database; under two seconds
reports/measure/branches.sh ampath            # the same patients through AMPATH's programs, about a quarter of a minute
reports/measure/branches.sh remove            # its throwaway server
```

| File, under `reports/measure/`          | What                                                                                                                      |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `branches/patients.ts`                  | The patients, each a plain patient with one thing changed; the pages' answers; the sentence of the page each one turns on |
| `branches/ask.ts`                       | Puts a patient to the calculators and to the walk, each with the kinds of visit it is handed today                        |
| `branches/red.ts`                       | The red checks and the reason for each                                                                                    |
| `branches/branches.test.ts`             | The checks. A red one is marked `todo`, the test runner's own word for expected to fail                                   |
| `branches/ampath.ts`, and `branches.sh` | The patients as rows of the record's tables; AMPATH's programs over them; the two set side by side                        |

The command fails if a check is red without a mark, and if a marked one has turned green. Both were tried, by moving one mark to the wrong patient: exit 1, three failures, each naming the patient.

The month is March 2030, the pages' own. In the database every date is moved back four years, as in the steps before.

## Red on the code as built

The page is the authority. "Both" is the calculators and the walk.

| Patient          | What the patient is                                                                                                      | The page says                                                            | As built                                                    | By              |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------ | ----------------------------------------------------------- | --------------- |
| `kind-5`         | On a regimen, seen 5 Mar. A record of kind 31, on no list of kinds read, says "deceased" on 20 Feb                       | Kind 31 never counts: **counted on 3.2**                                 | Taken as dead, not counted                                  | both            |
| `kind-6`         | Arrives on a regimen on 5 Mar. A record of kind 31 says "Start ARVs" on 3 Mar                                            | That record is not read: **start date 1 Jan 1900**                       | Start date 3 Mar 2030, so a new start in March              | both            |
| `kind-7`         | Last seen 5 Feb, 31 days late. A record of kind 34 on 12 Mar                                                             | Kind 34 can never be a clinical visit: **5 Feb, not counted**            | Month's visit 12 Mar, counted (2 checks)                    | the walk        |
| `kind-8`         | The same, but the March record is of kind 186, in a whole visit whose kind is recorded and is none of 24, 25, 80 and 104 | It is clinical: **12 Mar, counted**                                      | Month's visit 5 Feb, not counted (2 checks)                 | both            |
| `kind-10`        | On a regimen. On 4 Mar a record of kind 186, in a whole visit of kind 80, says "Stop all"                                | It is not read: **counted**                                              | "Stop all" is believed, not counted                         | both            |
| `death-6`        | Question 1733 is answered "deceased" on 5 Feb                                                                            | A death: **not counted**                                                 | Not known, counted                                          | both            |
| `day-3`, `day-4` | One patient twice: seen at 10:00 with no regimen written; the same day a record of kind 21 has it, at 14:00 or at 08:00  | Ordered by kind, not by hour: **the two have one answer**                | 14:00: not on treatment, no start date. 08:00: on treatment | both            |
| `minute-2`       | Two clinical visits in one minute, "Stop all" and a regimen                                                              | (Not a page: `reports/step-3/facts.ts` says records come "in any order") | The answer turns with the order the records are handed over | the calculators |

**The six causes.**

1. **Every kind of visit is read.** Both are handed `read: null`, "every kind", where the index says the summary reads 48 kinds, and 186 under a condition. `kind-5`, `kind-6`.
2. **Kind 34.** The walk is handed the clinical list with 34 on it and no word that 34 is never read. `kind-7`. The calculators are green here only because 34 has no public identifier, so they cannot know it as clinical; that is luck, not a rule.
3. **Kind 186 cannot be judged.** The facts of a visit record have no place for the kind of the whole visit. `kind-8`, `kind-10`.
4. **Question 1733** has no public identifier. Already written down among what the rules do not judge. `death-6`.
5. **Records of one day are taken by the hour.** `day-3`, `day-4`.
6. **Records of one minute are left in the order they came,** by the calculators. The walk sorts them by their identifier. `minute-2`.

Causes 1 and 2 lie in the data handed to the rules, not in the rules: the rules already take a list of kinds read. For the walk the 48 numbers are in [`kinds-of-visit.json`](../moh-731/kinds-of-visit.json). The calculators know kinds by their long identifiers, and only four of the 48 are tied to one, so for them the same mending needs AMPATH's numbers. Cause 3 needs one more fact for each visit record. None of it was mended here.

**Why ten thousand patients did not show it.** Every visit there is of a kind that is read and clinical, and none is 34 or 186.

## Each branch

Checks are the pages' answers, asked both ways. AMPATH's answer is the newer summary's, through the monthly dataset.

| Branch                                                                 | Patients | Checks |                                Red | AMPATH's program beside the pages |
| ---------------------------------------------------------------------- | -------: | -----: | ---------------------------------: | --------------------------------- |
| Plain patients, to compare with                                        |        3 |     18 |                                  0 | agrees                            |
| A kind of visit that is not clinical, or not read                      |       10 |     66 |                                 12 | agrees                            |
| A visit record left out whole: 664, 822 and 1067 to 5303; 9036 to 9082 |        5 |     30 |                                  0 | agrees                            |
| A death known from a visit                                             |       11 |     72 |                                  2 | agrees                            |
| The start date: rules 2, 5, 6; the 90 days of rule 4; "replaced"       |       10 |     60 |                                  0 | agrees                            |
| Two visits in one day or one minute                                    |        7 | 28 + 4 | 3 (of the 4 that compare two runs) | agrees where the pages speak      |
| A late-entered visit that changes later rows                           |        3 |     36 |                                  0 | agrees, before and after          |

Two further tests keep the marks and the names in order: 316 in all.

**What the green ones show, in words.**

- A record that is read but not clinical gives a regimen to the visits after it, gives no return date, and is never the month's visit. One after the month's visit changes nothing until the next visit.
- A record left out whole gives nothing: not its return date, its "Stop all", its "Start ARVs" or its cause of death. A patient with no other record has no visit at all.
- A death after the month's visit is not known that month; one in the month counts from the next; a typed date goes before the day of a visit; a person's record that says dead with no day ends the matter.
- Past treatment (2157), reported current treatment (2154) and a transfer in with a regimen each give 1 January 1900. At 89 days after the last return date rule 4 fits, at 94 it does not. A typed date replaces 1900 once and is then kept.
- A visit typed in last, with an earlier day, changes the rows after it: a "Stop all" takes the regimen from the visit after it, a return date is carried forward, a "Start ARVs" becomes the start date. AMPATH's next round, with three patients on its list, gave the same.

## Questions for the project owner

**Both answered, 27 December 2026.** The calculators and the walk were changed with the answers later the same day; the note at the top says what changed in the checks. The answers are also on [the definition page](../moh-731/currently-on-art.md#the-order-of-records-within-a-day), part 2.

The pages do not settle these, and no rule was made up. Neither is asked of AMPATH here.

**Where our programs now differ from AMPATH's, on purpose:** two clinic visits at the same clock time, where AMPATH's took the lower record number. For `minute-2` ours say on treatment, AMPATH's not.

**Question 1. When a clinic visit and another kind of record fall on the same day, does the other record count towards that visit?**

Example: a woman is seen in the clinic on 5 March at 10:00. Nobody writes down her regimen. At 14:00 the same day another record, one that is not a clinic visit, does write it down. She has no earlier visit. At the end of March, is she on treatment? AMPATH's program says yes, whatever the hour: it puts such a record before the day's clinic visit. Our two programs say no at 14:00 and yes at 08:00. The definition page says only that the records of one day are ordered by their kind; it does not say which kind comes first.

- _Yes, whatever the hour,_ as AMPATH's program does. The page then says "records that are not clinical come first in their day".
- _Only if it was written before the clinic visit._ Our programs stay as they are, the page changes, and our counts will differ from AMPATH's for such patients.

**Decided, 27 December 2026, by the project owner: the first,** so that our count is AMPATH's. The other record counts towards that visit whatever the hour: records that are not clinical come first in their day. The checks on `day-3` and `day-4` already ask for one answer whatever the hour.

**Question 2. When a patient has two clinic visits on one day and they disagree, which one stands?**

Example: on 5 March a man's treatment is stopped at one visit and written down as continuing at another. At the end of March, is he on treatment? If the visits were at 09:00 and 15:00, all three programs took the later one, whichever was typed in first. If both carry the same time, AMPATH's program took the visit with the lower number in the record, the walk took the higher, and the calculators took whichever they were handed last. The page says two clinical records of one day are in no stated order, so AMPATH's answers here are what its database happened to give and not a rule.

- _The later by the clock; if the clock is the same, the one saved later._
- _The later by the clock; if the clock is the same, "Stop all" stands,_ because it is the graver thing to miss.
- _Show such a patient on a list for a person to look at,_ and count by the first rule meanwhile.

**Decided, 27 December 2026, by the project owner: the first.** The later by the clock; if the clock is the same, the one saved later. In the run above, with one time on both, the walk took the visit with the higher number, which is the one saved later if numbers are given in the order of saving; AMPATH's program took the other. Two visits saved with the same time and opposite plans should be rare, and any fixed rule is better than an answer that changes between runs. How rare is not known.

## What came out other than was thought

The design made no prediction for this step. It did say when the plan must change course: when the walk and AMPATH's summary differ, no named fault explains it, and the page cannot say which is right. That is so for `day-3` and `minute-2`, and only for them. In every other difference the page is clear and AMPATH's program agrees with it.

## Still untried, and not sure of

- **None of these patients was entered through a form.** The plan asked for the real forms where they allow it. Every row here is written directly, so nothing is known of whether a form could save such a visit.
- **The record's tables were written by hand,** with only the columns the programs name, on a server of this command's own. They are not a copy of the test backend's tables, as they are in `reports/2b.sh`.
- **Not fed to the generator.** `reports/measure/generate.mjs` copies the fourteen and draws visits from what the forms saved. These patients stand in their own file and at one each; the branches are still not met at the size of 10,000.
- **The calculators' reader and the walk's written table** (`o4.visit_state`) were not tried with them. The walk was run from the database for each patient, with nothing written.
- **Transferred out** (kind 116), the persons with AMPATH's mark 28, a whole-visit kind that moves the place, and two return dates in one visit: not among the branches asked for, and not tried.
- **Kinds of visit.** Kind 21 stands for all that are read and not clinical, and 31 for all that are not read. Kinds 212, 214, 218, 220 and 129 have a place of their own in AMPATH's order of a day and were not tried.
- **Three facts only:** the month's visit, counted on 3.2, the start date. The place and the cells were not checked.
- **AMPATH's older summary** was not run.
- **One run on one server** for the order within a day; the hour-by-hour case was run with the two visits numbered both ways.

## The commands' results before pushing

| Command                                        | Result                                                                                         |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `reports/measure/branches.sh`                  | exit 0: 316 tests, 299 pass, 0 fail, 17 expected to fail                                       |
| `reports/measure/branches.sh ampath`           | exit 0: AMPATH's programs differ from the pages in 0 of 146 (and 0 of 9 before); the walk in 8 |
| `reports/3.sh --check`                         | exit 0: 39 pass                                                                                |
| `reports/4.sh --check`                         | exit 0: 28 pass                                                                                |
| `reports/measure/e3.sh check` (the walk's own) | exit 0: 11 pass                                                                                |
| the formatter over the new files               | nothing to change                                                                              |
| `./check guard`                                | nothing refused                                                                                |

**Start and end by this machine's clock, UTC, 27 Dec 2026:** 18:16 to about 18:25. The clock cannot be trusted: earlier sittings found that it moves only while a command runs. Reported cost is not visible to this sitting.
