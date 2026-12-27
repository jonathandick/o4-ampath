> Read from the code by an agent. Not confirmed by anyone who knows the report. It may only warn.

# Term sheet: active

Written from [`active.json`](active.json) by `reports/3b.sh --pages`; change that file and not this page. What it is and how it was made: [step 3b](../../steps/3b.md).

- **Answers:** whether a patient is still in care on a given day.
- **As of:** a day, not a visit: asked afresh for each month’s end.
- **AMPATH’s column for it:** status = "active" in the monthly dataset v1_4.
- **Uses the terms:** the month’s visit.
- **Number left to the report:** days_late; line 3.2 states 30.
- **Number left to the report:** days_assumed; line 3.2 states 30.
- **The ministry’s wording:**
  - MOH 731 (July 2011 form): “Currently on ART”; “from the tally sheet- this month only and from last 2 months” (the July 2011 form, first-hand (etl-scripts/moh_reports/MOH_731.pdf)).
  - Key-populations tool, 2019: “patients who made a visit to the facility” (the key-populations manual of 2019, second-hand: a search tool’s summary, not opened).
  - MOH 731 (Ver. July 2023): none (not found; not filled in from memory).

Numbers in brackets after a fact are AMPATH’s for the question; [`facts.json`](facts.json) has each with its identifier and a form that asks it. Numbers after a program or a file are its lines. The pairs are invented patients, for March 2030.

## The sentences

### A1. A patient is still in care until 30 days after the day they were told to return.

- **Who says it:** AMPATH’s practice says it. The ministry’s wording says otherwise: “from the tally sheet- this month only and from last 2 months” (the July 2011 form, first-hand (etl-scripts/moh_reports/MOH_731.pdf); and the key-populations manual of 2019, second-hand: a search tool’s summary, not opened).
- **Standing:** choice. Not confirmed by anyone.
- **Rests on:** return date (5096).
- **In the calculator:** `shared-rules.ts` 499 (active up to that many days late).
- **In AMPATH’s programs:** monthly dataset 346.
- **For the owner:** The ministry’s words that could be found count visits made; this counts appointments not long missed. The 2023 wording is still to be read.
- **Pair A1.** They differ in the return date: 1 Mar 2030, or 28 Feb 2030.
  - A1 in: **counted**. 31 March is 30 days after the return date.
  - A1 out: **not counted**. 31 March is 31 days after the return date.
  - AMPATH’s two summaries, run on both, gave the same.

### A2. Where no return date was written, the patient is taken to have been told to return 30 days after the visit.

- **Who says it:** AMPATH’s practice says it. The ministry’s wording that could be found says nothing of it.
- **Standing:** choice. Not confirmed by anyone.
- **Rests on:** return date (5096); day of the visit.
- **In the calculator:** `shared-rules.ts` 489 (the visit’s day and time plus that many days).
- **In AMPATH’s programs:** monthly dataset 346.
- **Note:** This 30 is another number than A1’s, and the calculator keeps them apart. The design’s example sheet writes one name for both.
- **Pair A2.** They differ in the day of the visit: 30 Jan 2030, or 29 Jan 2030; no return date at either.
  - A2 in: **counted**. Taken as due on 1 March, 30 days after the visit; 31 March is 30 days later.
  - A2 out: **not counted**. Taken as due on 28 February; 31 March is 31 days later.
  - AMPATH’s two summaries, run on both, gave the same.

### A3. Lateness is counted in whole days; from midnight for a return date, from the visit’s time of day where there is none.

- **Who says it:** AMPATH’s practice says it. The ministry’s wording that could be found says nothing of it.
- **Standing:** probable mistake. Not confirmed by anyone.
- **Rests on:** time of day of the visit.
- **In the calculator:** `shared-rules.ts` 161 (whole days, rounded down); `shared-rules.ts` 488 (a return date counts from midnight).
- **In AMPATH’s programs:** monthly dataset 346.
- **For the owner:** Oddity 21 of the reports team’s list. Is there any reason for the time of day to decide?
- **Pair A3.** They differ in the time of day of the visit: 10:00, or 00:00.
  - A3 in: **counted**. Due on 28 February at 10:00; to the start of 31 March that is 30 whole days and 14 hours.
  - A3 out: **not counted**. Due on 28 February at 00:00; to the start of 31 March that is 31 whole days.
  - AMPATH’s two summaries, run on both, gave the same.

### A4. A return date written at an earlier visit still stands at a later visit that wrote none, but only if it is still ahead of that later visit.

- **Who says it:** AMPATH’s practice says it. The ministry’s wording that could be found says nothing of it.
- **Standing:** in doubt. Not confirmed by anyone.
- **Rests on:** return date (5096); day of the visit.
- **In the calculator:** `shared-rules.ts` 346 (takes the last one a clinician’s visit wrote, and does not ask whether it had passed: NOT WHAT THE SENTENCE SAYS).
- **In AMPATH’s programs:** older summary 549; newer summary 472.
- **Note:** The older program does what the sentence says (its line 549). The newer keeps the date even when it has passed (its line 472).
- **For the owner:** The two programs differ. Which is meant: that a patient who came late and was given no new date is due 30 days from that visit, or that they are still late by the old date?
- **Pair A4.** They differ in the return date written at the January visit: 5 Feb 2030, or 28 Feb 2030.
  - A4 in: **counted**. 5 February had passed when the patient came on 10 February, so it no longer stands; due 30 days after that visit, on 12 March: 19 days late.
  - A4 out: **not counted**. 28 February was still ahead on 10 February, so it stands: 31 days late.
  - **⚠ The calculator does otherwise** for A4 in: not counted. The calculator follows the pages, which follow AMPATH’s newer summary: the January date is kept although it had passed, and the patient is 54 days late. The sentence is the older summary’s rule.
  - **⚠ AMPATH’s newer summary gave otherwise** for A4 in: not counted, a defaulter. It keeps the January date although it had passed.

### A5. A patient who has died stops being in care from the month after the death; in the month of death they are still counted if their return date allows.

- **Who says it:** AMPATH’s practice says it. The ministry’s wording that could be found says nothing of it.
- **Standing:** in doubt. Not confirmed by anyone.
- **Rests on:** recorded death date; date of death (1570).
- **In the calculator:** `shared-rules.ts` 476 (dead only when the day is before the month’s first day).
- **In AMPATH’s programs:** monthly dataset 342.
- **For the owner:** Oddity 10 of the reports team’s list.
- **Pair A5.** They differ in the day of death on the person’s record: 1 Mar 2030, or 28 Feb 2030.
  - A5 in: **counted**. Died in March: still in care for March, by the return date.
  - A5 out: **not counted**. Died in February: not in care from March on.
  - AMPATH’s two summaries, run on both, gave the same.

### A6. The date of death is the person’s recorded death date; failing that, a "date of death" answer; failing that, the date of a visit that records a death.

- **Who says it:** AMPATH’s practice says it. The ministry’s wording that could be found says nothing of it.
- **Standing:** in doubt. Not confirmed by anyone.
- **Rests on:** recorded death date; date of death (1570); death reported by (1734); cause of death (1573); patient care status (9082); outcome of TB treatment (6206).
- **In the calculator:** `shared-rules.ts` 399 (the person’s record first); `shared-rules.ts` 416 (then the answer); `shared-rules.ts` 432 (then the day of a visit that records a death); `shared-rules.ts` 415 (and all of it only in records up to the last clinician’s visit: MORE THAN THE SENTENCE SAYS).
- **In AMPATH’s programs:** newer summary 740, 741, 744, 745; older summary 579, 580, 583.
- **Note:** The order is AMPATH’s. That a death written down after the last clinician’s visit is not seen is what the programs do, and the sentence does not say it.
- **For the owner:** A death is most naturally written down after the last visit, by an outreach worker or on a death form. Unless it is also put on the person’s own record, no program here sees it. Is it always put there?
- **Pair A6.** They differ in the person’s recorded death date: 2 Mar 2030, or none.
  - A6 in: **counted**. The person’s record says 2 March, and it is asked first: still in care for March.
  - A6 out: **not counted**. The person’s record gives none, so the visit’s "date of death" answer stands: 26 February.
  - AMPATH’s two summaries, run on both, gave the same.
- **Pair A6-2.** They differ in the "date of death" written by the outreach worker on 6 March: 2 Mar 2030, or 26 Feb 2030.
  - A6-2 in: **counted**. Died in March: still in care for March, by the return date.
  - A6-2 out: **not counted**. Died in February: not in care from March on.
  - **⚠ The calculator does otherwise** for A6-2 out: counted. The calculator looks for a death only in records up to the last clinician’s visit. This one was written down two weeks after it, so it is not seen.
  - **⚠ AMPATH’s newer summary gave otherwise** for A6-2 out: counted. The month’s row is the February visit’s, made before the death was written down.
  - **⚠ AMPATH’s older summary gave otherwise** for A6-2 out: counted. The month’s row is the February visit’s, made before the death was written down.
- **Pair A6-3.** They differ in the "date of death" answer at the last clinician’s visit: 2 Mar 2030, or 26 Feb 2030.
  - A6-3 in: **counted**. Died in March: still in care for March, by the return date.
  - A6-3 out: **not counted**. Died in February: not in care from March on.
  - AMPATH’s two summaries, run on both, gave the same.
- **Pair A6-4.** They differ in "death reported by" at the February visit: not answered, or answered.
  - A6-4 in: **counted**. Nothing records a death: 11 days late, active.
  - A6-4 out: **not counted**. The visit records a death and nothing gives its day, so it is the visit’s day: 20 February.
  - AMPATH’s two summaries, run on both, gave the same.

### A7. A patient has transferred out if a visit says so, or, with nothing said, if their next clinician’s visit is at another clinic.

- **Who says it:** **OUR READING, for the owner**. The ministry’s wording that could be found says nothing of it.
- **Standing:** in doubt. Not confirmed by anyone.
- **Rests on:** transfer care to other centre (1285); reason for exit (1596); patient care status (9082); place of the visit.
- **In the calculator:** `shared-rules.ts` 111 (NOT JUDGED: no line carries it out).
- **In AMPATH’s programs:** newer summary 2354, 2357; older summary 1873, 1876.
- **Note:** The lines are there, but the status is not taken from them: it asks for a transfer form (kind 116) beside the date (monthly program, lines 344 and 345). The second half can move no count of this line: once the patient is seen elsewhere, that visit is the month’s visit.
- **For the owner:** When a clinician answers "Transfer care to other centre", is the patient meant to leave this clinic’s count? By the programs they do not.
- **Pair A7.** They differ in "transfer care to other centre" at the February visit: not answered, or "non-AMPATH".
  - A7 in: **counted**. Nothing says transferred: 26 days late, active.
  - A7 out: **not counted**. The visit says the patient is transferred; no visit follows, so by A8 on 5 March, and by A9, with no transfer form of that day, out of care from March.
  - **⚠ The calculator does otherwise** for A7 out: counted. The calculator judges no transfer at all (shared-rules.ts, "Transferred out" under what is not judged).
  - **⚠ AMPATH’s newer summary gave otherwise** for A7 out: counted. It asks for a transfer form (kind 116) beside the answer, and there is none.
  - **⚠ AMPATH’s older summary gave otherwise** for A7 out: counted. It asks for a transfer form (kind 116) beside the answer, and there is none.

### A8. The transfer is dated to the return date where no visit follows; else to the next visit elsewhere; else to the transfer form.

- **Who says it:** AMPATH’s practice says it. The ministry’s wording that could be found says nothing of it.
- **Standing:** in doubt. Not confirmed by anyone.
- **Rests on:** return date (5096); day of the visit; place of the visit; kind of visit.
- **In the calculator:** `shared-rules.ts` 111 (NOT JUDGED).
- **In AMPATH’s programs:** older summary 1889, 1890, 1891; newer summary 2379, 2381, 2383.
- **Note:** The three arms are the older program’s. The newer has the same order, with 28 days added to a return date still to come, and takes a return date that may be another patient’s (its lines 2379, 2380 and 2382).
- **Pair A8.** They differ in the place of the April visit: another clinic, or the same clinic.
  - A8 in: **counted**. The next visit is at another clinic, so the transfer is dated to it, 2 April: still in care here for March.
  - A8 out: **not counted**. No visit elsewhere, so the transfer is dated to the transfer form, 20 February: out of care here from March.
  - **⚠ The calculator does otherwise** for A8 out: counted. The calculator judges no transfer at all.
  - AMPATH’s two summaries, run on both, gave the same.

### A9. A transferred patient stops being in care here from the month after the transfer where a transfer form of the same day exists, and from the month of the transfer where it does not.

- **Who says it:** **OUR READING, for the owner**. The ministry’s wording that could be found says nothing of it.
- **Standing:** in doubt. Not confirmed by anyone.
- **Rests on:** kind of visit; day of the visit.
- **In the calculator:** `shared-rules.ts` 111 (NOT JUDGED).
- **In AMPATH’s programs:** monthly dataset 344, 345.
- **Note:** Two conditions turned into one sentence. The first half is the program’s. The second is not: line 345 compares the transfer’s day with the transfer form’s, and where there is no form the comparison is with nothing and never holds. It holds only for a form of another day.
- **For the owner:** Is there a clinical reason for the two halves? The commented-out line 333 had one rule for all: from the month after the transfer.
- **Pair A9.** They differ in a transfer form filled on 5 Mar 2030: there is one, or there is none.
  - A9 in: **counted**. Transferred on 5 March (A8), with a transfer form of that day: out of care from April, so still in care for March.
  - A9 out: **not counted**. Transferred on 5 March (A8), with no transfer form of that day: out of care from March itself.
  - **⚠ The calculator does otherwise** for A9 out: counted. The calculator judges no transfer at all.
  - **⚠ AMPATH’s newer summary gave otherwise** for A9 in: not counted, transferred out. It dated the transfer by ANOTHER patient’s return date (its line 2379). What it gives here depends on which patients share the batch, so another run may give otherwise.
  - **⚠ AMPATH’s newer summary gave otherwise** for A9 out: counted. With no transfer form nobody is transferred.
  - **⚠ AMPATH’s older summary gave otherwise** for A9 out: counted. With no transfer form nobody is transferred.
- **Pair A9-2.** They differ in the day of the transfer form: 5 Mar 2030, or 20 Feb 2030.
  - A9-2 in: **counted**. Transferred on 5 March, by the form of that day: out of care from April.
  - A9-2 out: **not counted**. Transferred on 20 February, by the form of that day: out of care from March.
  - **⚠ The calculator does otherwise** for A9-2 out: counted. The calculator judges no transfer at all.
  - AMPATH’s two summaries, run on both, gave the same.

### A10. Death is looked for first, then transfer, then lateness: a patient both transferred and late is "transferred".

- **Who says it:** AMPATH’s practice says it. The ministry’s wording that could be found says nothing of it.
- **Standing:** choice. Not confirmed by anyone.
- **Rests on:** recorded death date; date of death (1570); kind of visit; return date (5096).
- **In the calculator:** `shared-rules.ts` 478 (death is returned before the return date is looked at).
- **In AMPATH’s programs:** monthly dataset 342, 344, 347.
- **Note:** It can move no count of this line: all three are left out whichever is named. It decides only the reason shown.
- **Pair A10.** They differ in a transfer form filled on 14 Feb 2030: there is one, or there is none.
  - A10 in: **transferred out**. Transferred on 14 February and 49 days late: called transferred, which is looked for first.
  - A10 out: **defaulter**. 49 days late, and nothing else: called a defaulter.
  - Neither patient can be counted, so the pair differs in the reason given and not in the count.
  - **⚠ The calculator does otherwise** for A10 in: not counted, as a defaulter. The calculator judges no transfer at all, so it gives lateness as the reason. The count is the same.
  - AMPATH’s two summaries, run on both, gave the same.
- **Pair A10-2.** They differ in the day of death on the person’s record: 14 Feb 2030, or none.
  - A10-2 in: **dead**. Dead since 14 February and 49 days late: called dead, which is looked for first.
  - A10-2 out: **defaulter**. 49 days late, and nothing else: called a defaulter.
  - Neither patient can be counted, so the pair differs in the reason given and not in the count.
  - AMPATH’s two summaries, run on both, gave the same.

## What the calculator does and no sentence says

- **U2.** Only a return date written at a clinician’s visit is kept for a later visit; one written at an outreach record is not. In the calculator: `shared-rules.ts` 346 (looks at clinician’s visits only). In AMPATH’s programs: newer summary 449.
  - **Pair U2.** They differ in the kind of the January record that gave the return date: an outreach record, or an adult return visit.
    - U2 in: **counted**. The date was given at a record that is no clinician’s visit, so it is not kept; due 30 days after 10 February.
    - U2 out: **not counted**. The date was given at a clinician’s visit, so it is kept: 31 days late.
    - **⚠ AMPATH’s older summary gave otherwise** for U2 in: not counted, a defaulter. It keeps a return date given at a record of any kind, while the date is still ahead.
- **U3.** A person marked dead with no day has no date of death, and nothing else is looked at: such a patient goes on being counted while their return date allows. In the calculator: `shared-rules.ts` 413 (stops there). In AMPATH’s programs: newer summary 740; older summary 579.
  - **Pair U3.** They differ in the person’s record: marked dead with no day, or not marked dead.
    - U3 in: **counted**. Marked dead with no day: the program then has no date of death and looks no further, so the patient is counted.
    - U3 out: **not counted**. Not marked dead: the visit’s "date of death" answer stands, 26 February.
    - AMPATH’s two summaries, run on both, gave the same.
- The day of a visit that records a death is used only where no earlier record has given a day. In the calculator: `shared-rules.ts` 432 (asks only when nothing is held). In AMPATH’s programs: newer summary 742. No pair.
