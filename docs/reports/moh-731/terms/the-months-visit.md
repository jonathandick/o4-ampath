> Read from the code by an agent. Not confirmed by anyone who knows the report. It may only warn.

# Term sheet: the month’s visit

Written from [`the-months-visit.json`](the-months-visit.json) by `reports/3b.sh --pages`; change that file and not this page. What it is and how it was made: [step 3b](../../steps/3b.md).

- **Answers:** which contact with the clinic speaks for the patient this month.
- **As of:** a month.
- **AMPATH’s column for it:** the row the monthly dataset joins to: is_clinical_encounter, next_clinical_datetime_hiv.
- **The ministry’s wording:**
  - MOH 731 (July 2011 form): “from the tally sheet- this month only and from last 2 months” (the July 2011 form, first-hand (etl-scripts/moh_reports/MOH_731.pdf)).
  - MOH 731 (Ver. July 2023): none (not found; not filled in from memory).

Numbers in brackets after a fact are AMPATH’s for the question; [`facts.json`](facts.json) has each with its identifier and a form that asks it. Numbers after a program or a file are its lines. The pairs are invented patients, for March 2030.

## The sentences

### V1. Only records of certain kinds of visit count as contact with HIV care at all; a patient seen only on a form of another kind has not been seen.

- **Who says it:** AMPATH’s practice says it. The ministry’s wording that could be found says nothing of it.
- **Standing:** choice. Not confirmed by anyone.
- **Rests on:** kind of visit.
- **In the calculator:** `shared-rules.ts` 269 (keeps the records whose kind is read; handed no list, it keeps every kind); `handed.ts` 31 (hands over no list of kinds that are read).
- **In AMPATH’s programs:** newer summary 357; older summary 314.
- **For the owner:** The lists are of numbers. Which of today’s forms save under a kind on no list, so that their patients "have not been seen", nobody has been able to say.
- **Pair V1.** They differ in the kind of visit: an adult return visit, or a triage record.
  - V1 in: **counted**. Seen on a kind of visit that is on the list; 26 days late: active, with a regimen.
  - V1 out: **not counted**. Seen only on a triage record, which is not on the list: not seen at all.
  - AMPATH’s two summaries, run on both, gave the same.
- **Pair V1-2.** They differ in the kind of the earlier record: an outreach record, or a triage record.
  - V1-2 in: **counted**. The outreach record is of a kind that is read, so the regimen it holds is known at the March visit.
  - V1-2 out: **not counted**. A triage record is of a kind that is not read, so its regimen is not known and the March visit has none.
  - **⚠ The calculator does otherwise** for V1-2 out: counted. The calculator is handed the list of clinical kinds and no list of kinds that are read (handed.ts, "read: null"), so it reads every kind: it takes the regimen from a triage record.
  - AMPATH’s two summaries, run on both, gave the same.

### V2. Of those, some kinds are a clinician’s visit and the rest (a transfer form, an outreach record) only add information; only a clinician’s visit can speak for the month.

- **Who says it:** AMPATH’s practice says it. The ministry’s wording that could be found says nothing of it.
- **Standing:** choice. Not confirmed by anyone.
- **Rests on:** kind of visit.
- **In the calculator:** `shared-rules.ts` 273 (the last record whose kind is clinical).
- **In AMPATH’s programs:** newer summary 334; older summary 297; monthly dataset 821.
- **Note:** "Only add information" holds for the regimen and for a death, and not for the return date: see U2 on the sheet of "active".
- **Pair V2.** They differ in the kind of the later record: an outreach record, or an adult return visit.
  - V2 in: **counted**. The later record is not a clinician’s visit: the February visit speaks for March, and it has a regimen.
  - V2 out: **not counted**. The later record is a clinician’s visit: it speaks for March, and it says "Stop all".
  - AMPATH’s two summaries, run on both, gave the same.

### V3. What is true of a patient at the month’s end is what was true at their last clinician’s visit on or before that day, however long ago it was.

- **Who says it:** AMPATH’s practice says it. The ministry’s wording says otherwise: “from the tally sheet- this month only and from last 2 months” (the July 2011 form, first-hand (etl-scripts/moh_reports/MOH_731.pdf)).
- **Standing:** choice. Not confirmed by anyone.
- **Rests on:** day of the visit.
- **In the calculator:** `shared-rules.ts` 267 (keeps the records up to the end of the month’s last day; no earliest day); `shared-rules.ts` 277 (what is on record up to that visit, and nothing after it).
- **In AMPATH’s programs:** monthly dataset 819, 820.
- **For the owner:** The 2011 form counts people seen in three months; this sentence has no limit. A patient seen six months ago with six months of medicine is in by this sentence and on no tally sheet of the last three months.
- **Pair V3.** They differ in the day of the second visit: 1 Apr 2030, or 31 Mar 2030.
  - V3 in: **counted**. On 31 March the last visit was that of September, six months before: 21 days late, with a regimen.
  - V3 out: **not counted**. The visit of 31 March is on the month’s last day, so it speaks for March, and it says "Stop all".
  - AMPATH’s two summaries, run on both, gave the same.

### V4. A record that says the child’s HIV status is exposed, negative or unknown, or that the patient is HIV negative and no longer at risk, is left out altogether.

- **Who says it:** AMPATH’s practice says it. The ministry’s wording that could be found says nothing of it.
- **Standing:** choice. Not confirmed by anyone.
- **Rests on:** child's HIV status (5303); patient care status (9082).
- **In the calculator:** `shared-rules.ts` 252 (finds an answer that leaves the record out); `shared-rules.ts` 267 (and leaves the record out).
- **In AMPATH’s programs:** newer summary 359, 360; older summary 315, 316.
- **The design’s words were:** A record carrying one of two particular answers is left out altogether.
- **Note:** The design had not traced the two answers; they are filled in here from the lines cited. The earlier records of the same patient still count: a patient found HIV negative goes on being judged by the visit before, and is counted while that one allows.
- **For the owner:** Should a finding of "HIV negative, no longer at risk" take the patient out of the count, and not only its own record?
- **Pair V4.** They differ in the child's HIV status: positive, or negative.
  - V4 in: **counted**. The record is read: not yet due back, with a regimen.
  - V4 out: **not counted**. The record says the child is HIV negative, so it is left out, and there is no other.
  - AMPATH’s two summaries, run on both, gave the same.
- **Pair V4-2.** They differ in patient care status: not answered, or "HIV negative, no longer at risk".
  - V4-2 in: **counted**. The record is read: not yet due back, with a regimen.
  - V4-2 out: **not counted**. The record says the patient is HIV negative and no longer at risk, so it is left out, and there is no other.
  - AMPATH’s two summaries, run on both, gave the same.

## What the calculator does and no sentence says

- Of two clinician’s visits on one day, the calculator takes the later by the clock and, at the same clock time, the one with the higher record number; a record of another kind on that day comes before them, whatever its hour (the project owner’s rules of 27 December 2026). Between two clinician’s visits of one day the programs state no order. In the calculator: `shared-rules.ts` 271 (orders by day, then other kinds before clinician’s visits, then the clock, then the record number). In AMPATH’s programs: nowhere. No pair.
- THE CALCULATOR ALONE: a visit record that saved no answer at all still counts as a visit. AMPATH’s programs never see it, for their flat table is made from the answers. In the calculator: `shared-rules.ts` 275 (the record is taken by its kind and day alone). In AMPATH’s programs: nowhere. No pair.
- A person whose record has been voided is left out. In the calculator: `currently-on-art.ts` 267 (asked first). In AMPATH’s programs: nowhere. No pair.
