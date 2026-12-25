# Patients I to N through the whole chain, and the table of fourteen

> **Note added 25 Dec 2026, from [the replica on MySQL](replica-on-mysql.md). The page below is as first written.** The crossing start date, unsettled here, was settled by [the diagnosis](start-date-crossing.md) and is gone from the replica, which now runs on MySQL.

25 Dec 2026. A check-writing sitting between step 3 and step 4 of [the plan](../../design/reports-and-etl.md) (part 8), for MOH 731 line 3.2, [Currently on ART](../moh-731/currently-on-art.md). [The sitting before](pages-mended.md) corrected the page and added six made-up patients, which broke the earlier commands. This one gives the six their records and expected answers, and mends the commands. Made-up patients only. No AMPATH server was contacted, and AMPATH's report server repository was not opened. AMPATH's programs ran unchanged at a fixed commit, **not shown equal to what AMPATH runs.** The page is confirmed by no one who knows the report, and nothing here removes its mark.

## In short

- **All fourteen patients are on the test backend after one run of `reports/1a.sh`: 9 of 14 through AMPATH's real forms** (A, B, E, G, H, J, K, L, M). C, D, F, I and N have a visit no form gives, written directly and marked. The first eight patients' records are the same as before.
- **The page agrees with AMPATH's newer summary on 14 of 14,** under both readings of the antenatal number. With the older summary: 13 of 14 as 10, 12 of 14 as 265.
- **Patient I comes out as the page says: newer No, older Yes.** The newer program judged I by the passed date of 5 February, 54 days, a defaulter; the older by the visit of 10 March, active. This rule was only read before; it has now been run.
- **The calculator agrees with the page on 13 of 14. It differs on I:** it says Yes, by the older rule. That is for the builder of the next step.
- **⚠ Four unit tests are red and left red,** so `reports/3.sh --check` and `reports/3.sh` exit 1. They hold three rules of the mended page that the calculator does not follow. They are named below.
- **⚠ Found on the way, for line 3.1: in the replica, one patient's ART start date turned up in another patient's row.** Line 3.2 does not read that date. Line 3.1 does. See "A start date that crosses to another patient".

## Run it

```sh
(cd engine && npm ci --ignore-scripts)   # once
reports/1a.sh              # resets the test backend, makes the fourteen; about three minutes
reports/2b.sh              # AMPATH's two summaries, two readings; about half a minute
reports/3.sh --check       # exits 1: four red tests, named below
reports/3.sh --replica     # the table; exits 1, for patient I
```

## The table of fourteen

For the month ending 31 March 2026 (the page's March 2030, every date moved four years). "Older" is `generate_hiv_summary_v15_12` with fifteen empty columns added by us to its table; "newer" is `build_flat_hiv_summary` with nothing added; 10 and 265 are the two readings of the antenatal kind's number, and neither is called the answer. The last column compares the page with the calculator.

| Patient  | The page               | Older, as 10 | Newer, as 10 | Older, as 265 | Newer, as 265 | The calculator | Agree      |
| -------- | ---------------------- | ------------ | ------------ | ------------- | ------------- | -------------- | ---------- |
| A        | Yes                    | Yes          | Yes          | Yes           | Yes           | Yes            | agree      |
| B        | No                     | No           | No           | No            | No            | No             | agree      |
| C        | Yes                    | Yes          | Yes          | Yes           | Yes           | Yes            | agree      |
| D        | No                     | No           | No           | No            | No            | No             | agree      |
| E        | No                     | No           | No           | No            | No            | No             | agree      |
| F        | No                     | No           | No           | No            | No            | No             | agree      |
| G        | Yes                    | Yes          | Yes          | Yes           | Yes           | Yes            | agree      |
| H        | Yes                    | Yes          | Yes          | **no row**    | Yes           | Yes            | agree      |
| I        | No (older program Yes) | **Yes**      | No           | **Yes**       | No            | **Yes**        | **differ** |
| J        | Yes, F 5–9             | Yes          | Yes          | Yes           | Yes           | Yes            | agree      |
| K        | Yes, M 5–9             | Yes          | Yes          | Yes           | Yes           | Yes            | agree      |
| L        | Yes, F 15–19           | Yes          | Yes          | Yes           | Yes           | Yes            | agree      |
| M        | Yes, M 15–19           | Yes          | Yes          | Yes           | Yes           | Yes            | agree      |
| N        | Yes, M 20–24           | Yes          | Yes          | Yes           | Yes           | Yes            | agree      |
| Agreeing |                        | 13 of 14     | 14 of 14     | 12 of 14      | 14 of 14      | 13 of 14       |            |

**Every disagreement, and my reading of its cause:**

| Where                      | What                    | Cause                                                                                                                                                                                                                     |
| -------------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I, older summary (10, 265) | Yes, where the page: No | **A true difference between AMPATH's two summaries,** and the one the page states. The older drops a kept return date that has passed; the newer keeps it. Against what the page says of the older program, no difference |
| I, the calculator          | Yes, where the page: No | **The calculator's older rule.** `returnDateAt` in `shared-rules.ts` keeps an earlier return date only if it is still after the visit, as the page said when the calculator was written                                   |
| H, older summary as 265    | no row                  | **A true difference between the summaries,** known from [step 2b](2b.md): the older does not read kind 265                                                                                                                |

None is a fault found in the page, the patients as entered or the layer.

**What the month's row holds for the six,** newer summary, the same under both readings:

| Patient | Status    | Seen   | Return date | Days from it to the month's end | Regimen       | Sex, age |
| ------- | --------- | ------ | ----------- | ------------------------------- | ------------- | -------- |
| I       | defaulter | 10 Mar | 5 Feb       | 54                              | 628, 633, 802 | F, 41    |
| J       | active    | 4 Mar  | 1 Apr       | 1 before                        | 791, 802      | F, 9     |
| K       | active    | 6 Mar  | 3 Apr       | 3 before                        | 791, 802      | M, 5     |
| L       | active    | 12 Mar | 26 Mar      | 5                               | 628, 633, 802 | F, 15    |
| M       | active    | 18 Mar | 15 Apr      | 15 before                       | 628, 633, 802 | M, 19    |
| N       | active    | 29 Jan | none        |                                 | 628, 633, 802 | M, 23    |

So these sentences of the page can now be marked "read and run": the return date kept (I, in both programs); "ART regimen started" as the regimen on record (L); the visit's time of day (N, 30 whole days from 10:00); and the age at the month's end at four edges (J, K, L, M). The report's cells themselves were not run; the calculator's cell is the page's for all it counts and the page counts. I differs between the summaries in April 2026 too, and no patient's answer changes in any other month but for H's missing row. A second run over its own output changed nothing.

## The records

The first eight are the same, but for the ids the backend makes, as in the list kept before; `reports/1a.sh` now says so on every run. For the new six, as read back:

| Patient   | Seen               | Entered through             | ART plan   | Regimen on record    | Return date |
| --------- | ------------------ | --------------------------- | ---------- | -------------------- | ----------- |
| I, first  | 8 Jan 2026         | Adult return form v2.1      | Continue   | current (1088): 6964 | 5 Feb 2026  |
| I, second | 10 Mar 2026        | **written directly**        | Continue   | current (1088): 6964 | none        |
| J         | 4 Mar 2026         | Paediatric return form v2.1 | Continue   | current (1088): 6180 | 1 Apr 2026  |
| K         | 6 Mar 2026         | Paediatric return form v2.1 | Continue   | current (1088): 6180 | 3 Apr 2026  |
| L         | 12 Mar 2026        | Adult return form v2.1      | Start ARVs | started (1250): 6964 | 26 Mar 2026 |
| M         | 18 Mar 2026        | Adult return form v2.1      | Continue   | current (1088): 6964 | 15 Apr 2026 |
| N         | 29 Jan 2026, 10:00 | **written directly**        | none       | current (1088): 6964 | none        |

- 16 visit records in all; 12 hold a return date. Every fact read back is as the patients file says, sex and birthday now included.
- **I and N are direct for the reason C and D are:** the form refuses a visit with no return date, and N needs 10:00. The refusal is asked for on every run.
- **J's and K's regimen is chosen for its number, not its sense.** Of the paediatric form's 37 regimens only 6180 (emtricitabine and tenofovir) and 6159 (atazanavir) have a public number. No child would be given 6180 alone.
- **The patients file does not say L's reason to start,** which the form insists on. "Test and treat" was given.
- The list, `reports/step-1a/records.json`, is committed again because its content changed: fourteen patients where it had eight. Its ids are those of this sitting's last run.

## What was changed

**The layer,** `reports/step-2/layer.mjs`: the paediatric return kind (`8d5b3108-c2cc-11de-8d13-0010c6dffd0f`) is shown under AMPATH's 4. That is one row of data. The tie is by name only, as `kinds-of-visit.json` says, and no stronger than that of 2. To carry it, the mark "read" or "a guess" moved from a test on the number into the rows. Nothing else was needed for children: 4 is on both programs' clinical lists.

**The calculator's folder,** `reports/step-3/`. **`currently-on-art.ts` and `shared-rules.ts` are untouched.**

- `run.ts`, printing: the table has every patient of the page; one with no record reads "no record" and "NOT TESTED"; totals are of 14; the differing patients are named; the cell is checked too.
- `run.ts`, **data handed to the rule:** the clinical kinds now come from `kinds-of-visit.json`: those it ties to an identifier, 1 to 4. The antenatal identifier stays beside them, because that file cannot give its number. The coordinating session agreed to this change. Without it J and K read "no clinical visit".
- `currently-on-art.test.ts`: the fourteen worded by hand, each with its own sex, birthday and cell; one expected answer turned round to follow the index page; two tests added.

**The replica's printing,** `reports/step-2b/compare.mjs`: a patient with no row reads "no row", never "No", and agrees with nothing. Where the page says No it is marked "NOT TESTED". Totals are of 14. Where the page gives the older program another answer, the table says so. **One cell of the first eight reads differently for this:** H, older as 265, was "No (no row) DIFFER" and is "no row DIFFER".

**`reports/1b.sh` and `reports/2.sh`** had "nine" and "eight" written into them and would have failed or miscounted. They now count from the list, and were run: both exit 0.

**Tried with a fault planted:** with the old list of eight against the file of fourteen, `reports/2b.sh --table` names the six with no records, `reports/3.sh` says "NOT TESTED" for them and the read-back fails.

## The red tests

30 of 34 pass. This repository marks nothing as expected to fail, so these stay red until the rule is changed.

| Red test in `currently-on-art.test.ts`                                                         | The page says                                                            | The calculator                                            |
| ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ | --------------------------------------------------------- |
| the page's patient I                                                                           | No                                                                       | Yes: the older return-date rule                           |
| the index: a visit with no return date keeps the last one a clinical visit gave, passed or not | The passed date is kept                                                  | The same rule; it is dropped                              |
| the page, step 5: past treatment with "No" among several answers is set aside                  | One "No" is enough to set the question aside                             | The regimen beside the "No" is taken                      |
| the page: a regimen question answered "None" leaves no regimen from that visit on              | "None" is not one of the 46 regimens the program knows, so there is none | Any answer but "No" to past treatment counts as a regimen |

The last two were read by the sitting before and are **not run**: no patient of the file has such answers.

## A start date that crosses to another patient

Seen in `arv_first_regimen_start_date`, the column line 3.1 reads. **I's second visit has 2 June 2025, which is the day H's form saved for H.** I's first visit has 1 January 1900, as the page's rule 4 gives, and the second should keep that. Where H has no row (the older summary as 265), I's second visit does have 1900.

- It happens in **both** summaries. I follows H in the order the program works, and the value is held in a variable that goes from row to row.
- I's records are not the cause: only H's holds a date ART began (1499).
- **It is not settled whether AMPATH's own server does this.** The rules of that column, asked alone of the replica's database server (MariaDB 10.11.20) in a query that writes nothing, do the same: the row shows 1900 and the variable keeps H's date. When H's date was given as plain text and not through AMPATH's `GetValues`, it did not cross. A four-line imitation did not show it. Two tries were made and the cause was not found. It may be this server's own behaviour, and which server AMPATH runs is not public.
- It changes nothing on line 3.2. In the replica it changes I's cohort columns, and **on line 3.1 it could count a patient who did not start, or miss one who did.**

## What step 4 needs (line 3.1 through both tracks)

1. **The crossing start date settled first,** or line 3.1's replica column cannot be trusted. Its rule for replacing 1900 asks whether the held date is 1900, so line 3.1's own patient I can go wrong because of whoever comes before. Cheap tests: the same patients made in another order; a patient with two visits after one whose start date is typed. I is the one most open to it; whether G and H, who also have two visits, are was not tried.
2. **The three rule changes** above in the calculator, which turn the four tests green. The return date kept is a shared rule and line 3.1 uses it.
3. **A decision on deaths:** the page now says which visits record a death. The calculator still says it does not judge them.
4. **The layer needs kinds 1 and 3,** adult and paediatric initial: line 3.1's file gives A to F and J one of these, and H and I probably come first on the adult one. They are tied by name in `kinds-of-visit.json` and are on both clinical lists. The calculator is already handed them.
5. **Records for all ten,** a list of their own: the letters are the same as line 3.2's. The forms wanted are the adult initial v1.8 and the paediatric initial v2.0. **Neither has been opened or saved from here.** The form checker finds faults in both of the same sort (a repeated question id) as in the two return forms, which do save. D must be written directly.
6. **Facts not among line 3.2's questions:** the day ART began (1499), transferred in (7015), and for the older program 1633. `patients.mjs`, the read-back and the calculator's facts need the first two.
7. **`arv_first_regimen_start_date` in the printed table.** Today it has to be looked for among the differing cells.

**Line 3.1's new patients I and J were not put on the backend,** though there was time. Their A to H are not there either, they need the two mappings this sitting was not given, and two patients alone would test little.

## Pages found wrong or out of date

None was edited but the reports team's list.

- The page of line 3.2: I to N say "Not yet" under "Run", and the return date kept is marked "read". Both can now be changed. The index has the same mark.
- `docs/reports/README.md` says only A to H have been checked against the code running.
- [Line 3.4](../moh-731/starting-tpt.md), patient F: right for the older program only.
- `pages-mended.md` expects J and K to have no row and the commands to stop. That was true of its own branch.

**The reports team's list** was changed as asked: item 1 is marked at its head as found wrong for the newer program (both programs' lines were looked at again), and the five lines are added. The first of the five has now been run.

## Not sure of

- **The crossing start date:** the cause, and whether AMPATH has it.
- **That kind 4 is the paediatric return at AMPATH.** By name only.
- **Whether step 4 will meet a refusal** in the two initial forms.
- **Whether two of the red tests are fair.** They follow the page's words, which were read and never run.
- That "agrees" for J to N means more than arithmetic: their answers turn on nothing in dispute.
