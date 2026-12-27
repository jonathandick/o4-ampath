> Read from the code by an agent. Not confirmed by anyone who knows the report. It may only warn.

# Term sheet: on ART

Written from [`on-art.json`](on-art.json) by `reports/3b.sh --pages`; change that file and not this page. What it is and how it was made: [step 3b](../../steps/3b.md).

- **Answers:** whether the patient has antiretroviral treatment, as at a visit.
- **As of:** a visit: carried forward from record to record.
- **AMPATH’s column for it:** cur_arv_meds is not null in the HIV summary.
- **The ministry’s wording:**
  - MOH 731 (July 2011 form): “Starting ART”; “Revisits on ART (from the tally sheet- this month only and from last 2 months )”; “Currently on ART [All] - (Add 3.4 and 3.5 e.g. HV03-34 = HV03-20 + HV03-28)” (the July 2011 form, first-hand (etl-scripts/moh_reports/MOH_731.pdf)).
  - Key-populations tool, 2019: “Currently on ART includes all patients who made a visit to the facility under the following circumstances” (the key-populations manual of 2019, second-hand: a search tool’s summary, not opened).
  - MOH 731 (Ver. July 2023): none (not found; not filled in from memory).

Numbers in brackets after a fact are AMPATH’s for the question; [`facts.json`](facts.json) has each with its identifier and a form that asks it. Numbers after a program or a file are its lines. The pairs are invented patients, for March 2030.

## The sentences

### R1. If the ART plan at a visit is "Not on ARVs" or "Stop all", the patient is off treatment from that visit, whatever else that visit records.

- **Who says it:** AMPATH’s practice says it. The ministry’s wording that could be found says nothing of it.
- **Standing:** choice. Not confirmed by anyone.
- **Rests on:** ART plan (1255).
- **In the calculator:** `currently-on-art.ts` 144 (asked before any regimen question).
- **In AMPATH’s programs:** newer summary 796; older summary 635.
- **Pair R1.** They differ in the ART plan: "Continue", or "Stop all".
  - R1 in: **counted**. The plan does not stop treatment, and a regimen is recorded.
  - R1 out: **not counted**. "Stop all": off treatment, although the same visit records a regimen.
  - AMPATH’s two summaries, run on both, gave the same.
- **Pair R1-2.** They differ in the ART plan: "Continue", or "Not on ARVs".
  - R1-2 in: **counted**. The plan does not stop treatment, and a regimen is recorded.
  - R1-2 out: **not counted**. "Not on ARVs": off treatment, although the same visit records a regimen.
  - AMPATH’s two summaries, run on both, gave the same.

### R2. A visit that records a regimen started puts the patient on treatment.

- **Who says it:** the ministry’s wording says it; AMPATH’s practice says it. The ministry’s wording says the same: “Currently on ART [All] - (Add 3.4 and 3.5 e.g. HV03-34 = HV03-20 + HV03-28)” (the July 2011 form, first-hand (etl-scripts/moh_reports/MOH_731.pdf)).
- **Standing:** choice. Not confirmed by anyone.
- **Rests on:** regimen started (1250).
- **In the calculator:** `currently-on-art.ts` 114 (the first of the four questions).
- **In AMPATH’s programs:** newer summary 797; older summary 636.
- **Note:** The 2011 form adds the month’s starts to those currently on ART. That "started" is read from a regimen answer is AMPATH’s.
- **Pair R2.** They differ in "ART regimen started": answered with a regimen, or not answered.
  - R2 in: **counted**. A regimen started is recorded.
  - R2 out: **not counted**. No regimen is recorded; the plan "Start ARVs" does not by itself put the patient on treatment.
  - AMPATH’s two summaries, run on both, gave the same.

### R3. A visit that records the regimen the patient is on puts the patient on treatment.

- **Who says it:** AMPATH’s practice says it. The ministry’s wording that could be found says nothing of it.
- **Standing:** choice. Not confirmed by anyone.
- **Rests on:** current regimen (1088).
- **In the calculator:** `currently-on-art.ts` 115 (the second).
- **In AMPATH’s programs:** newer summary 800; older summary 639.
- **Pair R3.** They differ in "current regimen": answered with a regimen, or not answered.
  - R3 in: **counted**. The regimen the patient is on is recorded.
  - R3 out: **not counted**. No regimen is recorded; the plan "Continue" does not by itself put the patient on treatment.
  - AMPATH’s two summaries, run on both, gave the same.

### R4. A visit at which the patient reports the treatment they are taking puts the patient on treatment.

- **Who says it:** AMPATH’s practice says it. The ministry’s wording that could be found says nothing of it.
- **Standing:** choice. Not confirmed by anyone.
- **Rests on:** reported current treatment (2154).
- **In the calculator:** `currently-on-art.ts` 116 (the third).
- **In AMPATH’s programs:** newer summary 802; older summary 641.
- **Pair R4.** They differ in "patient-reported current treatment": answered with a regimen, or not answered.
  - R4 in: **counted**. The patient reports the treatment they are taking.
  - R4 out: **not counted**. Nothing about treatment is recorded.
  - AMPATH’s two summaries, run on both, gave the same.

### R5. A visit at which the patient reports treatment taken in the past, other than "none", puts the patient on treatment.

- **Who says it:** AMPATH’s practice says it. The ministry’s wording that could be found says nothing of it.
- **Standing:** in doubt. Not confirmed by anyone.
- **Rests on:** reported past treatment (2157).
- **In the calculator:** `currently-on-art.ts` 117 (the fourth); `currently-on-art.ts` 180 (set aside by the answer "No").
- **In AMPATH’s programs:** newer summary 804; older summary 643.
- **Note:** The "none" of the sentence is the answer "No" (1066). The answer named "None" (1107) is another matter: see U1.
- **For the owner:** Oddity 12 of the reports team’s list: is a report of PAST treatment meant to make a patient currently on it?
- **Pair R5.** They differ in "patient-reported past treatment": a regimen, or "No".
  - R5 in: **counted**. The patient reports treatment taken in the past.
  - R5 out: **not counted**. The patient reports none.
  - AMPATH’s two summaries, run on both, gave the same.

### R6. A visit that says nothing about treatment leaves the patient as they were: once on treatment, on treatment until a visit says stop.

- **Who says it:** AMPATH’s practice says it. The ministry’s wording that could be found says nothing of it.
- **Standing:** choice. Not confirmed by anyone.
- **Rests on:** ART plan (1255); regimen started (1250); current regimen (1088); reported current treatment (2154); reported past treatment (2157).
- **In the calculator:** `currently-on-art.ts` 206 (nothing is changed).
- **In AMPATH’s programs:** newer summary 806; older summary 645; monthly dataset 418.
- **Note:** The program’s own comment calls it a liberal definition. "Until a visit says stop" is not the whole of it: see U1.
- **Pair R6.** They differ in "current regimen" at the January visit: answered with a regimen, or not answered.
  - R6 in: **counted**. The March visit says nothing about treatment, so the patient is as January left them: on treatment.
  - R6 out: **not counted**. The March visit says nothing about treatment, so the patient is as January left them: on none.
  - AMPATH’s two summaries, run on both, gave the same.
- **Pair R6-2.** They differ in the ART plan at the March visit: not answered, or "Stop all".
  - R6-2 in: **counted**. No visit has said stop: still on the treatment of January.
  - R6-2 out: **not counted**. The March visit says stop.
  - AMPATH’s two summaries, run on both, gave the same.

### R7. Being on treatment is a matter of what the clinician recorded. Whether medicine was dispensed or collected is not asked.

- **Who says it:** **OUR READING, for the owner**. The ministry’s wording that could be found says nothing of it.
- **Standing:** choice. Not confirmed by anyone.
- **Rests on:** none.
- **In the calculator:** `currently-on-art.ts` 113 (the four questions; none is of medicine given out).
- **In AMPATH’s programs:** newer summary 795; older summary 634.
- **Note:** An absence: no line says it. A pair can show that a dispensing record does not put a patient on treatment; it cannot show that nothing of the kind is ever read.
- **For the owner:** Should a patient who collected medicine between visits, and whose visits record no regimen, be on treatment?
- **Pair R7.** They differ in "current regimen": answered with a regimen, or not answered; medicine was dispensed to both.
  - R7 in: **counted**. The clinician recorded a regimen.
  - R7 out: **not counted**. The clinician recorded no regimen; that medicine was dispensed is not asked.
  - AMPATH’s two summaries, run on both, gave the same.

### R8. After "Stop all", a later plan of "Restart" does not by itself put the patient back; only a regimen answer does.

- **Who says it:** **OUR READING, for the owner**. The ministry’s wording says otherwise: “restarting after an interruption, listed among the circumstances of "currently on ART"” (the key-populations manual of 2019, second-hand: a search tool’s summary, not opened).
- **Standing:** probable mistake. Not confirmed by anyone.
- **Rests on:** ART plan (1255); regimen started (1250); current regimen (1088); reported current treatment (2154); reported past treatment (2157).
- **In the calculator:** `currently-on-art.ts` 144 (only two answers of the plan are asked for, and "Restart" is neither); `currently-on-art.ts` 206 (so what "Stop all" left stays).
- **In AMPATH’s programs:** newer summary 795, 806.
- **Note:** It follows from R1 to R6 and no arm says it. AMPATH’s forms insist on a regimen at "Restart", so it should not arise from them.
- **For the owner:** Oddity 13 of the reports team’s list.
- **Pair R8.** They differ in "ART regimen started" at the restart: answered with a regimen, or not answered.
  - R8 in: **counted**. A regimen is recorded at the restart.
  - R8 out: **not counted**. The plan says "Restart" and no regimen is recorded: still off treatment since "Stop all".
  - AMPATH’s two summaries, run on both, gave the same.

## What the calculator does and no sentence says

- **U1.** A regimen question answered "None", or with a regimen that is not one of the 46 AMPATH’s program knows, takes the patient off treatment from that visit, whatever they had before. In the calculator: `currently-on-art.ts` 183 (false for such an answer, and it replaces what was held). In AMPATH’s programs: newer summary 800; regimen routine 2.
  - **Pair U1.** They differ in "current regimen" at the March visit: not answered, or "None".
    - U1 in: **counted**. No visit has said stop: still on the treatment of January.
    - U1 out: **not counted**. "None" is not a regimen, and it wipes the one of January.
    - AMPATH’s two summaries, run on both, gave the same.
- **U4.** Where past treatment is answered with a regimen and with "No" at one visit, the "No" sets the whole question aside. In the calculator: `currently-on-art.ts` 180 (one "No" is enough). In AMPATH’s programs: newer summary 804.
  - **Pair U4.** They differ in a second answer to "patient-reported past treatment": none, or "No".
    - U4 in: **counted**. Treatment in the past is reported.
    - U4 out: **not counted**. A regimen and "No" are both ticked: the "No" sets the question aside.
    - AMPATH’s two summaries, run on both, gave the same.
- Of the four regimen questions, only the first that is answered at a visit is looked at. So "current regimen" answered "None" beside a reported regimen means none. In the calculator: `currently-on-art.ts` 202 (stops at the first answered). In AMPATH’s programs: newer summary 797. No pair.
- THE CALCULATOR ALONE: a regimen with no public number is taken as a regimen. Of the 69 answers the forms offer, 51 have none, the first-listed regimen with dolutegravir among them; AMPATH’s program would know its number, and whether it is one of the 46 cannot be told from public files. In the calculator: `currently-on-art.ts` 127 (refuses only an answer whose number is known not to be one of the 46). In AMPATH’s programs: nowhere. No pair.
