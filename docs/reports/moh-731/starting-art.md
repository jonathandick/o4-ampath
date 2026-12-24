> Read from the code by an agent. Not confirmed by anyone who knows the report. It may only warn.

# MOH 731, line 3.1: Starting ART

## 1. The line as the code has it

"MOH 731 (Ver. July 2023) 3.1 Starting ART, HV03-01 to HV03-014: active clients who started ART this month, by age band and sex." [R art/starting-art-aggregate.json 5]. Fourteen cells, the same age bands and sexes as line 3.2. [R art/art-monthly-base.json 173–277]

**Where each sentence was read.** Tags in square brackets give the file and its lines. All public, read 24 Dec 2026, never run.

- **[S …]** `AMPATH/etl`, `etl-scripts/stored-procedures/generate_hiv_summary_v15_12.sql`, commit `f2c02d9` (the HIV summary: one row per visit record).
- **[M …]** `AMPATH/etl`, `etl-scripts/stored-procedures/generate_hiv_monthly_report_dataset_v1_4.sql`, commit `f2c02d9` (the monthly dataset: one row per patient per month).
- **[R …]** `AMPATH/etl-rest-server`, under `service/moh-731/ver-2023/`, commit `0321a07` (the report definition, "Ver. July 2023").
- **[O …]** `AMPATH/etl-rest-server`, under `app/reporting-framework/json-reports/moh-731-report/aggregations/`, commit `0321a07` (an older definition of the same line).
- **Forms:** `AMPATH/openmrs-content-amrs`, commit `136a9ba`, as held unchanged in this repository under `forms/files/` (125 files). A form names a concept by a long identifier and the code by a number; on this page the two were tied through a concept dictionary that is not held in this repository.

All made-up patients are for the month of **March 2030** (month end 31 March 2030). They are invented; no record of any person was opened.

## 2. What it means

The month's visit and the meaning of **active** are in [the index](index.md): the patient's last clinical visit on or before the month's end; active means not dead before the month, not transferred out, and the month's end no more than 30 days after the return date (visit date plus 30 where there is none). [M 341–350, 817–821]

- A patient is counted if they are **active** at the month's end and their **first-regimen start date** falls from the first to the last day of the month. [M 373; R art/art-monthly-base.json 440, 173]
- The first-regimen start date is set once, at the patient's earliest record where one of these fits, tried in this order: [S 715–757]
  1. "ART start date" (concept 1499) is answered: **that date**; [S 716–720]
  2. "patient-reported past treatment" (2157) is answered and is not "No": **1 January 1900**; [S 722–726]
  3. the ART plan (1255) is "Start ARVs" (1256), or "ART regimen started" (1250) is answered: **the visit's date**; [S 728–732]
  4. "current regimen" (1088) is answered and is not "None", the visit is not a transfer in (7015), and the visit is the first clinical one or comes under 90 days after the previous return date: **1 January 1900**; [S 735–742]
  5. the same for "patient-reported current treatment" (2154): **1 January 1900**; [S 744–751]
  6. a regimen is on record by any route (line 3.2's rule): **1 January 1900**. [S 753–757]
- A date of 1 January 1900 is replaced only by a later visit that answers both "taken HIV medicine in the past" (1633) and "ART start date" (1499): then that date. [S 758–759]
- Any other date, once set, is never changed. [S 760]
- So a patient with the 1900 date is never a new start in any month, and is on ART (line 3.2) all the same.

## 3. The facts it needs, and the form questions that supply them

| Fact                            | Concept           | On AMPATH's adult return form v2.1                                                                             | In how many of the 125 forms |
| ------------------------------- | ----------------- | -------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| Treatment started               | 1255, answer 1256 | "ART plan:", required; answer "Start ARVs"                                                                     | 24                           |
| Regimen started                 | 1250              | "ART regimen started, adult:", shown under a condition                                                         | 28                           |
| ART start date                  | 1499              | "If patient started ART since last visit, enter start date:", shown only when the patient is said to be on ART | 23                           |
| Taken HIV medicine in the past  | 1633              | not on this form                                                                                               | 14                           |
| Patient-reported past treatment | 2157              | not on this form; on the adult, youth and paediatric initial forms and antenatal forms                         | 14                           |
| Current regimen                 | 1088              | "Patient's ART regimen, adults:"                                                                               | 28                           |
| Transfer in from another centre | 7015              | not traced                                                                                                     | 9                            |
| Return date (for "active")      | 5096              | "Return to clinic date:", required                                                                             | 54                           |

## 4. What looks unintended (what the code does; not corrected)

- **A start date of 1 January 1900** for a patient whose first sign of treatment is a regimen answer and no start. The code's own comments beside two of these show the visit's date was used before. [S 742, 751]
- **A report of past treatment is tried before "Start ARVs".** A patient who says at the first visit that they once took antiretrovirals (for example to protect a baby) and is started on treatment the same day gets 1 January 1900 and is never a new start. [S 722–732]
- **A start recorded after the month it happened in is counted in no month.** The start date is set at the visit that records it; the month it falls in was worked out from an earlier visit that did not have it, and the later month does not contain it. (This rests on each visit's row holding only what was known at that visit, which is how I read the summary.) [S 716–720; M 373]
- **A new start must be active at the month's end.** A patient started on the 3rd who dies or is lost before the end is judged by the return date like anyone else. [M 373]

## 5. Made-up patients (March 2030)

| Patient | The facts                                                                                                                           | New start in March 2030? | Why                                                                                     |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------ | --------------------------------------------------------------------------------------- |
| A       | First visit 3 Mar 2030; plan "Start ARVs"; return date 17 Mar 2030                                                                  | **Yes**                  | Start date 3 Mar; 31 Mar is 14 days after the return date: active                       |
| B       | Seen 31 Mar 2030; plan "Start ARVs"; return date 14 Apr 2030                                                                        | **Yes**                  | The last day of the month is inside it                                                  |
| C       | Seen 1 Apr 2030; plan "Start ARVs"                                                                                                  | **No** (April)           | No visit in March has a start                                                           |
| D       | Seen 3 Mar 2030; plan "Start ARVs"; return date typed as 28 Feb 2030 by mistake                                                     | **No**                   | 31 days after the return date: a defaulter, so not counted                              |
| E       | First visit 5 Mar 2030; says they took antiretrovirals in the past (2157 answered); plan "Start ARVs"; return date 19 Mar 2030      | **No**, in any month     | Past treatment is tried first: 1 January 1900                                           |
| F       | First visit 12 Mar 2030, arriving on treatment; current regimen answered; no start date; return date 9 Apr 2030                     | **No**, in any month     | 1 January 1900. Counted on line 3.2                                                     |
| G       | Seen 20 Feb 2030, not on treatment, return date 2 Apr 2030. Seen 2 Apr 2030: "started ART since last visit", start date 28 Mar 2030 | **No**, in any month     | March's row is the February visit, with no start; April's row has a start date in March |
| H       | Seen 3 Mar 2030; plan "Start ARVs". Seen 20 Mar 2030: ART start date entered as 1 Feb 2030; return date 17 Apr 2030                 | **Yes**                  | The date set on 3 Mar is never changed                                                  |

## 6. What I could not determine

- The items at the foot of [the index](index.md).
- **What concept 7015 and concept 1633 look like on the forms that have them**, and so how often rules 4 and the 1900 replacement apply.
- **Whether the summary is ever rebuilt so that an earlier visit's row learns a later visit's start date.** If it is, patient G is counted in March.
- **Whether "ART start date" (1499) can be saved on a visit that also says "Start ARVs" with a different date.** If so, rule 1 wins and the typed date decides the month.
