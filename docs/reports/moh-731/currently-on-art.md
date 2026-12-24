> Read from the code by an agent. Not confirmed by anyone who knows the report. It may only warn.

# MOH 731, line 3.2: Currently on ART

## 1. The line as the code has it

"MOH 731 (Ver. July 2023) 3.2 Currently on ART, HV03-015 to HV03-028: active clients on ART this month, by age band and sex." [R art/currently-on-art-aggregate.json 5]. Fourteen cells: seven age bands (under 1, 1–4, 5–9, 10–14, 15–19, 20–24, 25 and over) for each of male and female. [R art/art-monthly-base.json 285–389]

**Where each sentence was read.** Tags in square brackets give the file and its lines. All public, read 24 Dec 2026, never run.

- **[S …]** `AMPATH/etl`, `etl-scripts/stored-procedures/generate_hiv_summary_v15_12.sql`, commit `f2c02d9` (the HIV summary: one row per visit record).
- **[M …]** `AMPATH/etl`, `etl-scripts/stored-procedures/generate_hiv_monthly_report_dataset_v1_4.sql`, commit `f2c02d9` (the monthly dataset: one row per patient per month).
- **[R …]** `AMPATH/etl-rest-server`, under `service/moh-731/ver-2023/`, commit `0321a07` (the report definition, "Ver. July 2023").
- **[O …]** `AMPATH/etl-rest-server`, under `app/reporting-framework/json-reports/moh-731-report/aggregations/`, commit `0321a07` (an older definition of the same line).
- **Forms:** `AMPATH/openmrs-content-amrs`, commit `136a9ba`, as held unchanged in this repository under `forms/files/` (125 files). A form names a concept by a long identifier and the code by a number; on this page the two were tied through a concept dictionary that is not held in this repository.

All made-up patients are for the month of **March 2030** (month end 31 March 2030). They are invented; no record of any person was opened.

## 2. What it means

The month's visit and the meaning of **active** are in [the index](index.md): the patient's last clinical visit on or before the month's end; active means not dead before the month, not transferred out, and the month's end no more than 30 days after the return date (visit date plus 30 where there is none). [M 341–350, 817–821]

- A patient is counted if, at the month's visit, they are **active** and have **a regimen on record**. [M 422; R art/art-monthly-base.json 440, 285]
- A regimen on record is worked out visit by visit, the first of these that fits: [S 635–646]
  1. the ART plan (concept 1255) is "Not on ARVs" (1107) or "Stop all" (1260): **no regimen**, whatever else the visit says; [S 635]
  2. "ART regimen started" (1250) is answered: that regimen; [S 636]
  3. "current regimen" (1088) is answered: that regimen; [S 639]
  4. "patient-reported current treatment" (2154) is answered: that; [S 641]
  5. "patient-reported past treatment" (2157) is answered and is not "No" (1066): that; [S 643]
  6. otherwise whatever the patient's previous record had. [S 645]
- So a regimen once recorded stays until a visit says "Not on ARVs" or "Stop all". The code's comment calls this a "liberal definition". [M 418–420]
- The patient is counted at the location of the month's visit, in the cell for their sex and their age at the month's end. [R art/art-monthly-base.json 435, 285–389; M 258–261]
- A person whose record has been voided is left out. [R art/art-monthly-base.json 448]

## 3. The facts it needs, and the form questions that supply them

| Fact                                    | Concept                                          | On AMPATH's adult return form v2.1                                                     | In how many of the 125 forms |
| --------------------------------------- | ------------------------------------------------ | -------------------------------------------------------------------------------------- | ---------------------------- |
| Return date                             | 5096                                             | "Return to clinic date:", required                                                     | 54                           |
| Treatment started, continued or stopped | 1255, answers 1107 and 1260                      | "ART plan:", required; "Not on ARVS" and "Stop all" are two of nine answers            | 24                           |
| Regimen started                         | 1250                                             | "ART regimen started, adult:", shown under a condition                                 | 28                           |
| Regimen the patient arrived on          | 1088                                             | "Patient's ART regimen, adults:", shown under a condition                              | 28                           |
| Patient-reported current treatment      | 2154                                             | not on this form                                                                       | 1                            |
| Patient-reported past treatment         | 2157                                             | not on this form; on the adult, youth and paediatric initial forms and antenatal forms | 14                           |
| Date of death                           | 1570, or the person's record                     | not traced                                                                             | 8                            |
| Date of birth, sex                      | the person's record                              | not a form question                                                                    |                              |
| Kind of visit                           | encounter type, one of the thirty clinical kinds | set by the form, by an identifier                                                      |                              |

## 4. What looks unintended (what the code does; not corrected)

- **A report of past treatment counts as a current regimen.** A patient whose only treatment answer is "patient-reported past treatment" is on ART from that visit on. [S 643]
- **A restart with no regimen answer does not put the patient back.** After "Stop all", a visit whose plan is "Restart" (1850) but which saves no regimen answer leaves the patient with no regimen. [S 635–646]
- **A patient who died during the month is counted**, if their return date keeps them active. [M 342]
- **A patient whose sex is recorded as neither M nor F is in no cell.** [R art/art-monthly-base.json 285–389]

## 5. Made-up patients (March 2030)

All have a clinical visit as their last visit before the month's end, and are adults unless said.

| Patient | The facts                                                                                                                                     | Counted in March 2030? | Why                                                               |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- | ----------------------------------------------------------------- |
| A       | Seen 10 Feb 2030; plan "Continue"; current regimen answered; return date 1 Mar 2030                                                           | **Yes**                | 31 Mar is 30 days after the return date: active                   |
| B       | As A, but return date 28 Feb 2030                                                                                                             | **No**                 | 31 days: a defaulter                                              |
| C       | Seen 30 Jan 2030 at 10:00; no return date; regimen answered                                                                                   | **Yes**                | Visit plus 30 days is 1 Mar; active                               |
| D       | Seen 28 Jan 2030 at 10:00; no return date; regimen answered                                                                                   | **No**                 | Visit plus 30 days is 27 Feb at 10:00; 31 whole days: a defaulter |
| E       | Seen 10 Mar 2030; plan "Stop all"; the regimen question is also answered; return date 10 Apr 2030                                             | **No**                 | Active, but "Stop all" means no regimen                           |
| F       | "Stop all" in Jan 2030; seen 12 Mar 2030, plan "Restart", no regimen answer saved; return date 12 Apr 2030                                    | **No**                 | Nothing at the visit sets a regimen                               |
| G       | Seen 1 Mar 2030; plan "Continue"; regimen answered; return date 29 Mar 2030; died 15 Mar 2030                                                 | **Yes**                | Death counts only from April                                      |
| H       | First visit 5 Mar 2030 on a form with no ART plan question; "patient-reported past treatment" answered with a regimen; return date 2 Apr 2030 | **Yes**                | The past-treatment answer is taken as a regimen                   |

## 6. What I could not determine

- The items at the foot of [the index](index.md).
- **The transfer-out rules.** Two rules compare the transfer-out date with a second date kept from "non-clinical" records [M 344–345; S 1889–1891]. I did not read how that second date is made, so no made-up patient here is a transfer.
- **Whether the return date carries a time of day.** If it does, patient A's and B's edge moves by a day, as C's and D's does.
- **Whether "Restart" on the form always brings a regimen question with it.** If it does, patient F cannot happen through that form.
- **Whether a regimen recorded at a non-clinical record after the month's last clinical visit is seen.** By my reading it is not, until the next clinical visit.
