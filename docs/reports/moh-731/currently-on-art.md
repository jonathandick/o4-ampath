> Read from the code by an agent. Not confirmed by anyone who knows the report. It may only warn.

# MOH 731, line 3.2: Currently on ART

Put right on 25 Dec 2026 against AMPATH's newer HIV summary program; every change is listed in [pages-mended.md](../steps/pages-mended.md).

## 1. The line as the code has it

"MOH 731 (Ver. July 2023) 3.2 Currently on ART, HV03-015 to HV03-028: active clients on ART this month, by age band and sex." [R art/currently-on-art-aggregate.json 5]. Fourteen cells: seven age bands (under 1, 1–4, 5–9, 10–14, 15–19, 20–24, 25 and over) for each of male and female. [R art/art-monthly-base.json 285–389]

**Where each sentence was read.** The tags in square brackets ([N …], [S …], [M …], [R …]) and the two marks, **read** and **read and run**, are explained in [the index](index.md#where-each-sentence-was-read). In short: this page follows the newer summary program, [N …]; the older one, [S …], stands beside it; "read and run: A" means that made-up patient A turns on the sentence and AMPATH's programs, run on invented records, gave the page's answer.

All made-up patients are for the month of **March 2030** (month end 31 March 2030). They are invented; no record of any person was opened.

## 2. What it means

The month's visit and the meaning of **active** are in [the index](index.md): the patient's last clinical visit on or before the month's end; active means not dead before the month, not transferred out, and the month's end no more than 30 days after the return date (visit date plus 30 where there is none). [M 341–350, 817–821] **Read and run**, but for "transferred out", which is read.

- A patient is counted if, at the month's visit, they are **active** and have **a regimen on record**. [M 421–425; R art/art-monthly-base.json 440, 285] **Read and run: A to H.** (Run as far as the monthly dataset's column "on ART this month"; that the report counts that column is read.)
- A regimen on record is worked out visit by visit, the first of these that fits: [N 795–808; S 634–647, the same words]

  | Step | What the visit says                                                                          | The regimen on record            | Newer   | Older   |                                         |
  | ---- | -------------------------------------------------------------------------------------------- | -------------------------------- | ------- | ------- | --------------------------------------- |
  | 1    | the ART plan (concept 1255) is "Not on ARVs" (1107) or "Stop all" (1260)                     | **none**, whatever else is said  | [N 796] | [S 635] | read and run: E ("Stop all"); 1107 read |
  | 2    | "ART regimen started" (1250) is answered                                                     | that                             | [N 797] | [S 636] | read                                    |
  | 3    | "current regimen" (1088) is answered                                                         | that                             | [N 800] | [S 639] | read and run: A, C, G                   |
  | 4    | "patient-reported current treatment" (2154) is answered                                      | that                             | [N 802] | [S 641] | read                                    |
  | 5    | "patient-reported past treatment" (2157) is answered, and none of its answers is "No" (1066) | that                             | [N 804] | [S 643] | read and run: H                         |
  | 6    | none of these                                                                                | whatever the previous record had | [N 806] | [S 645] | read and run only for "none" kept: F    |

- **"Answered" means answered with a regimen the program knows.** The answer goes through a routine that knows 46 of AMPATH's numbers (listed below). If the first question that fits was answered with any other number, "None" (1107) included, the patient has **no regimen from that visit on**, whatever they had before. [N 795–804; `functions/normalize_arvs.sql` 1–160] **Read.**
- **Decided, 27 December 2026, by the project owner, for our own count: a regimen with no public concept number counts as a regimen.** This departs from the letter of the sentence above, which knows 46 numbers and no others: whether AMPATH's number for such a regimen is one of the 46 cannot be told from public files (part 6). An answer whose number is known and is not one of the 46 is still no regimen.
- Several answers to one of these questions at one visit are taken together, as the drugs of them all. [the same routine] **Read.**
- **"The previous record"** is the one before in time, of any kind the program reads, clinical or not. [N 482–486, 806, 2032] **Read.** Two records of one day are ordered by their kind; two clinical ones of one day are in no stated order.
- **Decided, 27 December 2026, by the project owner, for our own count.** (1) Records that are not clinical come first in their day: when a clinic visit and a record of another kind fall on one day, the other record counts towards that visit whatever the hour, as AMPATH's program does. (2) When two clinical visits of one day disagree, the later by the clock stands; if the clock is the same, the one saved later. AMPATH's code states no order for (2). Our calculators and walk do both; [below](#the-order-of-records-within-a-day) is how, with an example of each and where AMPATH's program does otherwise.
- So a regimen once recorded stays until a visit says "Not on ARVs" or "Stop all", or names one the program does not know. The code's comment calls this a "liberal definition". [M 418–420]
- The patient is counted in the cell for their sex and their age at the month's end. [R art/art-monthly-base.json 285–389; M 258–262] The age is in whole years, or under one year in months divided by twelve. The ages of the eight were as expected in the run; the cells were not run.
- The place is the month's visit's, with two exceptions: a patient whose first-regimen start date falls in the month is placed where that start was recorded [M 295–299]; and where the kind of whole visit is one of eleven (23, 24, 43, 80, 118, 119, 120, 123, 124, 129, 140) and the patient has an earlier month, the last place not of such a visit is used [M 895–898, 978; N 680–684]. That the report counts by that place: [R art/art-monthly-base.json 435]. **Read.**
- A person whose record has been voided is left out. [R art/art-monthly-base.json 448] **Read.**

**The 46 numbers the regimen routine knows:** 625, 628, 630, 631, 633, 635, 749, 791, 792, 794, 795, 796, 797, 802, 814, 817, 1400, 5424, 5811, 6095, 6156, 6157, 6158, 6159, 6160, 6180, 6467, 6679, 6964, 6965, 8435, 8587, 8588, 9026, 9050, 9051, 9052, 9053, 9055, 9435, 9615, 9759, 9905, 10090, 10268, 12053.

### The order of records within a day

**Two rules, decided by the project owner on 27 December 2026.** They are what our own calculators and walk do, for every line. They are not a reading of AMPATH's code, and they say nothing of what the ministry means.

1. **A record that is not a clinic visit comes first in its day, whatever its hour.** So it counts towards a clinic visit of the same day even if it was written after that visit: a regimen written down at 14:00 is on record at the clinic visit of 10:00. This is what AMPATH's program does; five kinds (129, 212, 214, 218 and 220) have a place of their own in its order of a day, and those were not tried.
2. **Of two clinic visits on one day that disagree, the later by the clock stands. If the clock is the same, the one saved later stands,** which is the one with the higher record number. The first half is what AMPATH's program gave on made-up patients. **The second half is not:** at the same clock time AMPATH's program took the lower record number ([step 3](../steps/extraction-step-3.md)). For such patients our answer can differ from AMPATH's summary, on purpose.

Example of 1: seen in the clinic on 5 March at 10:00 with no regimen written down; at 14:00 the same day another kind of record has it. On treatment at the end of March: yes. Example of 2: two clinic visits on 5 March, both at 10:00, the first saved says "Stop all", the second continues a regimen. On treatment at the end of March: yes by our programs, no by AMPATH's.

- "Stands" means it is taken last: a question it does not answer keeps what the visit before it said.
- The clock is read to the minute, as our programs hold it. Two visits in one minute have the same clock.
- Several records of one day that are not clinic visits are taken among themselves by the clock and then by record number. AMPATH's program orders them by their kind; nobody has decided this for ours.
- A record number is needed for the second half of rule 2. The walk reads it from the copy of the record. The calculators' own reader asks the backend's ordinary interface, which gives a long identifier and no number: at the same clock time it takes a fixed one of the two, and cannot say which was saved later.

## 3. The facts it needs, and the form questions that supply them

| Fact                                    | Concept                                                            | On AMPATH's adult return form v2.1                                                     | In how many of the 125 forms |
| --------------------------------------- | ------------------------------------------------------------------ | -------------------------------------------------------------------------------------- | ---------------------------- |
| Return date                             | 5096                                                               | "Return to clinic date:", required                                                     | 54                           |
| Treatment started, continued or stopped | 1255, answers 1107 and 1260                                        | "ART plan:", required; "Not on ARVS" and "Stop all" are two of nine answers            | 24                           |
| Regimen started                         | 1250                                                               | "ART regimen started, adult:", shown under a condition                                 | 28                           |
| Regimen the patient arrived on          | 1088                                                               | "Patient's ART regimen, adults:", shown under a condition                              | 28                           |
| Patient-reported current treatment      | 2154                                                               | not on this form                                                                       | 1                            |
| Patient-reported past treatment         | 2157                                                               | not on this form; on the adult, youth and paediatric initial forms and antenatal forms | 14                           |
| Date of death                           | the person's record, 1570, or a visit that records a death         | not on this form as a date; see [the index](index.md#the-date-of-death)                | 8 for 1570                   |
| Transferred out                         | a record of kind 116; 1285, 1596 and 9082 only beside one          | "Transfer care to other centre:"                                                       | 16 for 1285                  |
| Date of birth, sex                      | the person's record                                                | not a form question                                                                    |                              |
| Kind of visit                           | encounter type: one of 34 clinical kinds, or 186 under a condition | set by the form, by an identifier                                                      |                              |

The kinds of visit are plain data: [`kinds-of-visit.json`](kinds-of-visit.json).

## 4. What looks unintended (what the code does; not corrected)

- **A report of past treatment counts as a current regimen.** A patient whose only treatment answer is "patient-reported past treatment" is on ART from that visit on. [N 804; S 643] **Read and run: H.**
- **A restart with no regimen answer does not put the patient back.** After "Stop all", a visit whose plan is "Restart" (1850) but which saves no regimen answer leaves the patient with no regimen. [N 795–808; S 634–647] **Read and run: F.** By AMPATH's forms it should not arise: all 24 forms that ask the ART plan insist on the regimen started at "Restart" (step 1a).
- **A return date that has passed is kept when a later visit records none.** The patient is then judged by a day before they were last seen. New in the newer program: see [the index](index.md#the-return-date). [N 439–478, 709–712] **Read.** Patient I.
- **A regimen the program does not know takes the patient off ART,** and wipes the earlier one. [N 795–804; `functions/normalize_arvs.sql`] **Read.**
- **"Transfer care to other centre" does not by itself take the patient out of the count:** see [the index](index.md#transferred-out). [M 344–345; N 2182–2193, 2378–2386] **Read.**
- **A patient who died during the month is counted**, if their return date keeps them active. [M 342] **Read and run: G.**
- **A patient whose sex is recorded as neither M nor F is in no cell.** [R art/art-monthly-base.json 285–389] **Read.**

## 5. Made-up patients (March 2030)

All have a clinical visit as their last visit before the month's end, and are adults unless said. The answer is the newer program's. **Run** is what AMPATH's programs gave in steps 2 and 2b, every date moved back four years. A time of day is the time the database holds for the visit record. A regimen is any of the 46 the program knows; steps 1a to 3 used 6964.

| Patient | Sex, age at the month's end | The facts                                                                                                                                                                                                | Counted in March 2030?            | Why                                                                                                                               | Run                                           |
| ------- | --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| A       | F, 39                       | Seen 10 Feb 2030; plan "Continue"; current regimen answered; return date 1 Mar 2030                                                                                                                      | **Yes**                           | 31 Mar is 30 days after the return date: active                                                                                   | Yes                                           |
| B       | F, 39                       | As A, but return date 28 Feb 2030                                                                                                                                                                        | **No**                            | 31 days: a defaulter                                                                                                              | No                                            |
| C       | M, 45                       | Seen 30 Jan 2030 at 10:00; no return date; no ART plan answer; current regimen answered                                                                                                                  | **Yes**                           | Visit plus 30 days is 1 Mar at 10:00; 29 whole days: active                                                                       | Yes                                           |
| D       | M, 45                       | Seen 28 Jan 2030 at 10:00; no return date; no ART plan answer; current regimen answered                                                                                                                  | **No**                            | Visit plus 30 days is 27 Feb at 10:00; 31 whole days: a defaulter                                                                 | No                                            |
| E       | F, 35                       | Seen 10 Mar 2030; plan "Stop all"; current regimen is also answered; return date 10 Apr 2030                                                                                                             | **No**                            | Active, but "Stop all" means no regimen                                                                                           | No                                            |
| F       | M, 47                       | Seen 15 Jan 2030: plan "Stop all", current regimen also answered, return date 12 Mar 2030. Seen 12 Mar 2030: plan "Restart", no regimen answer saved, return date 12 Apr 2030                            | **No**                            | Nothing at the visit sets a regimen                                                                                               | No                                            |
| G       | M, 56                       | Seen 1 Mar 2030; plan "Continue"; current regimen answered; return date 29 Mar 2030; died 15 Mar 2030, on the person's record                                                                            | **Yes**                           | Death counts only from April                                                                                                      | Yes                                           |
| H       | F, 31                       | First visit 5 Mar 2030 on the antenatal encounter form, which left the ART plan unasked; "patient-reported past treatment" answered with a regimen; "first began ART" 2 Jun 2029; return date 2 Apr 2030 | **Yes**                           | The past-treatment answer is taken as a regimen                                                                                   | Yes; the older program No, if the kind is 265 |
| I       | F, 41                       | Seen 8 Jan 2030: plan "Continue", current regimen answered, return date 5 Feb 2030. Seen 10 Mar 2030: plan "Continue", current regimen answered, no return date recorded                                 | **No.** By the older program: Yes | The March visit keeps the January visit's return date, 5 Feb: 54 days, a defaulter. Older: none kept; 10 Mar plus 30 days: active | Not yet                                       |
| J       | F, 9 (10 on 1 Apr 2030)     | Seen 4 Mar 2030 (paediatric return); plan "Continue"; current regimen answered; return date 1 Apr 2030                                                                                                   | **Yes**, female 5–9               | Active, with a regimen                                                                                                            | Not yet                                       |
| K       | M, 5 (since 31 Mar 2030)    | Seen 6 Mar 2030 (paediatric return); plan "Continue"; current regimen answered; return date 3 Apr 2030                                                                                                   | **Yes**, male 5–9                 | Active, with a regimen; the age is the month's end's, not the visit's                                                             | Not yet                                       |
| L       | F, 15 (since 31 Mar 2030)   | Seen 12 Mar 2030; plan "Start ARVs"; "ART regimen started" answered; return date 26 Mar 2030                                                                                                             | **Yes**, female 15–19             | 5 days after the return date: active; the regimen started is the regimen on record                                                | Not yet                                       |
| M       | M, 19 (20 on 1 Apr 2030)    | Seen 18 Mar 2030; plan "Continue"; current regimen answered; return date 15 Apr 2030                                                                                                                     | **Yes**, male 15–19               | Active, with a regimen                                                                                                            | Not yet                                       |
| N       | M, 23                       | Seen 29 Jan 2030 at 10:00; no return date; current regimen answered                                                                                                                                      | **Yes**, male 20–24               | Visit plus 30 days is 28 Feb at 10:00; 30 whole days: active. From midnight it would be 31                                        | Not yet                                       |

**Counted: 9 of 14** (A, C, G, H, J, K, L, M, N), in 7 of the 14 cells: male and female 25 and over (A and H; C and G), male and female 5–9 (K; J), male and female 15–19 (M; L), male 20–24 (N). No made-up patient reaches under 1, 1–4, 10–14 or female 20–24.

**On which question gives the regimen, and on the plan of C and D:** the code settles neither, for they are facts of a made-up patient. The answers above are what step 1a chose, and any of the four regimen questions, or a plan other than "Not on ARVs" and "Stop all", would give the same answer. C and D are the same at any time of day: C is 29 or 30 whole days late, D 31 or 32. Only a visit of 29 January turns on the time: N.

**The return dates that are missing** (C, D, I, N) and F's restart cannot be entered through the forms that were tried; such records are written directly.

## 6. What I could not determine

- The items at the foot of [the index](index.md#what-i-could-not-determine-for-every-line).
- **Which clock AMPATH's database keeps.** The code takes a visit record's time as it finds it. Only a patient like N turns on it.
- **How often a form's answer is a regimen the routine does not know.** The four regimen questions offer 69 different answers over the 125 forms; the public 2020 dictionary gives a number for 18, of which the routine knows 16 (the other two are "None" and "Other"). The other 51, the first-listed regimen with dolutegravir among them, have no public number. (Decided, 27 December 2026: our own count takes these as regimens; see part 2.)
- **What happens at two clinical visits on one day.** The code orders records of a day by their kind and gives no further order. (Decided, 27 December 2026, for our own count: see [the order of records within a day](#the-order-of-records-within-a-day).)
- **The report definition's own lines, [R …],** were not read again in this sitting.

Settled since the page was first written: the return date carries no time of day (the flattening program keeps the date alone, `flat_tables/flat_obs_v1.3.sql` 120, 162, 217; read and run: A and B); "Restart" always brings the regimen question on AMPATH's forms (step 1a); the transfer-out rules are now read ([the index](index.md#transferred-out)); and a regimen recorded at a non-clinical record after the month's last clinical visit is not seen until the next clinical visit, since the month's row is the clinical visit's own ([N 806; M 817–821], read).
