> Read from the code by an agent. Not confirmed by anyone who knows the report. It may only warn.

# MOH 731, line 3.6: Nutrition and HIV

## 1. The line as the code has it

"MOH 731 (Ver. July 2023) 3.6 Nutrition and HIV, HV03-037 to HV03-060: SAM and MAM clients on ART by age band and pregnant & lactating, and of them those receiving therapeutic (SAM) or supplemental (MAM) foods." [R nutrition/nutrition-aggregate.json 5]

Twenty-four cells: four groups of six. The code names the cells, and does not say which HV number each has. [R nutrition/nutrition-aggregate.json 22–209]

| Group, as the code names it                    | Its six cells                                                                             |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `has_sam_…` (severe acute malnutrition)        | 0–5 months, 6–59 months, 5–9 years, 10–17 years, 18 years and above, pregnant & lactating |
| `has_smm_…` (moderate acute malnutrition)      | the same six                                                                              |
| `severe_acute_supp_…` (SAM, given food)        | the same six                                                                              |
| `severe_moderate_supp_…` (MAM, given food)     | the same six                                                                              |

**Where each sentence was read.** Tags in square brackets give the file and its lines. All public, read 24 Dec 2026, never run.

- **[S …]** `AMPATH/etl`, `etl-scripts/stored-procedures/generate_hiv_summary_v15_12.sql`, commit `f2c02d9` (the HIV summary: one row per visit record).
- **[M …]** `AMPATH/etl`, `etl-scripts/stored-procedures/generate_hiv_monthly_report_dataset_v1_4.sql`, commit `f2c02d9` (the monthly dataset: one row per patient per month).
- **[R …]** `AMPATH/etl-rest-server`, under `service/moh-731/ver-2023/`, commit `0321a07` (the report definition, "Ver. July 2023").
- **[O …]** `AMPATH/etl-rest-server`, under `app/reporting-framework/json-reports/moh-731-report/aggregations/`, commit `0321a07` (an older definition of the same line).
- **Forms:** `AMPATH/openmrs-content-amrs`, commit `136a9ba`, as held unchanged in this repository under `forms/files/` (125 files). A form names a concept by a long identifier and the code by a number. **For this page I had nothing that ties the two**, so the form questions below were found by their wording only.

All made-up patients are for the month of **March 2030** (month end 31 March 2030). They are invented; no record of any person was opened.

## 2. What it means

The month's visit and the meaning of **active** are in [the index](index.md): the patient's last clinical visit on or before the month's end; active means not dead before the month, not transferred out, and the month's end no more than 30 days after the return date (visit date plus 30 where there is none). [M 341–350, 817–821]

- The code first gathers every visit record **of any kind**, at the report's locations, dated from the first to the last day of the month, that saved at least one of: nutrition status (concept 7369), nutrition support (5484), or one of two questions on pregnancy and breastfeeding (5272, 5632). Voided records, voided answers and voided persons are left out. [R nutrition/nutrition-encounters.json 17, 25, 111–126]
- Of those, it keeps the ones that saved a nutrition status, and for each patient takes **the latest of them in the month**. [R nutrition/nutrition-latest.json 85, 94; R nutrition/nutrition-base.json 461]
- A patient is counted if that latest status is **severe acute malnutrition (9471)** or **moderate acute malnutrition (9472)**, and the patient is **active and on ART** at the month's end (line 3.2's rule). [R nutrition/nutrition-base.json 465, 31]
- **Given food:** a patient with SAM is counted as receiving therapeutic food if the same visit record saved nutrition support (5484) answered 8301; a patient with MAM as receiving supplemental food if it saved 5484 answered 2355. Only that one record is looked at. [R nutrition/nutrition-encounters.json 86, 94; R nutrition/nutrition-base.json 332, 380]
- **Pregnant & lactating:** the patient is female and the same visit record saved 5272 or 5632 answered "Yes" (1065). Such a patient is in the pregnant & lactating cell and in no age cell. [R nutrition/nutrition-encounters.json 102; R nutrition/nutrition-base.json 236, 276]
- **Age** is in whole months at the month's end: 0–5, 6–59, 60–119 (5–9 years), 120–215 (10–17 years), 216 and over (18 and above). [R nutrition/nutrition-encounters.json 70; R nutrition/nutrition-base.json 236–268]
- There is no split by sex. [R nutrition/nutrition-aggregate.json 22–209]
- A patient whose name contains the letters "test" is left out. [R nutrition/nutrition-base.json 469]

## 3. The facts it needs, and the form questions that supply them

Found by wording, not by number (see section 1). The count is of the 125 files in `forms/files/`.

| Fact                      | Concept in the code            | Form question that looks like it, on AMPATH's adult return form v2.1                                                                                                                           | In how many of the 125 forms |
| ------------------------- | ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| Nutrition status          | 7369, answers 9471 and 9472    | "Nutrition status:", not required: Normal, Overweight, Obese, Severe acute malnutrition, Moderate acute malnutrition                                                                            | 22                           |
| Food given                | 5484, answers 8301 and 2355    | "Nutrition intervention:", not required: Nutrition counselling, Supplementary feeding program, Outpatient therapeutic program, Inpatient management, Weight management                          | 22                           |
| Pregnant                  | 5272, answer 1065 ("Yes")      | "Pregnancy status:", hidden under a condition. Its answers are "Pregnant" and "Not pregnant", which are not the form's usual "Yes" and "No" answers                                             | 25                           |
| Breastfeeding             | 5632, answer 1065 ("Yes")      | "Child breastfeeding?", required, hidden under a condition; answers "Yes", "No"                                                                                                                 | 12                           |
| Date of birth, sex, name  | the person's record            | not a form question                                                                                                                                                                            |                              |
| Everything line 3.2 needs | see [currently-on-art.md](currently-on-art.md) |                                                                                                                                                                            |                              |

The nutrition status question is also on the three triage forms and on `poc nutrition assessment form v1.1.json`. The code takes the status from a visit of any kind, so a triage record counts.

## 4. What looks unintended (what the code does; not corrected)

- **Food given at any other visit is not seen.** A patient found with SAM at triage, and put on therapeutic food at the clinician's visit an hour later, is counted with SAM and not as receiving food, unless that second record also saved a nutrition status. And if it did, it becomes the latest and is the one read. [R nutrition/nutrition-encounters.json 86, 130; R nutrition/nutrition-latest.json 85]
- **Pregnancy and breastfeeding are read from that one record too.** A woman recorded as pregnant at the clinician's visit and weighed at triage is put in an age cell, not the pregnant & lactating cell. [R nutrition/nutrition-encounters.json 102]
- **A pregnant woman may never reach the pregnant & lactating cell through the HIV forms.** The code asks for the answer "Yes" (1065). On the adult return form the pregnancy question's answer is "Pregnant", a different answer from the "Yes" that the form's yes-or-no questions use. This rests on the wording tie in section 3; if the form's pregnancy question is not concept 5272, it falls. [R nutrition/nutrition-encounters.json 102]
- **Only the latest status in the month counts.** A patient with SAM on the 3rd and "Normal" on the 20th is not counted; one with SAM in February and no status in March is not counted, though still malnourished. [R nutrition/nutrition-latest.json 85; R nutrition/nutrition-encounters.json 116–121]
- **Where one record holds two status answers, the one with the higher concept number wins**, so SAM (9471) and MAM (9472) together are MAM. [R nutrition/nutrition-encounters.json 78]
- **A patient whose name contains "test" is left out**, anywhere in any of the three names and in any letter case; a real name can contain those letters. Lines 3.1 to 3.5 have no such rule. [R nutrition/nutrition-base.json 469]
- **The status must be saved at the report's locations; the "active and on ART" row may be from anywhere.** A patient in care elsewhere and weighed here once is counted here. [R nutrition/nutrition-encounters.json 111; R nutrition/nutrition-base.json 31]
- **Pregnant & lactating is tested before age**, so a girl of 16 who is breastfeeding is not in the 10–17 cell. This may be the ministry's meaning. [R nutrition/nutrition-base.json 260, 276]

### Where the older definition differs

The older files count saved answers, not patients; do not ask that the patient be active or on ART; take the age today, not at the month's end; have no pregnant & lactating cell and no "latest status" step; and count food given (answer 2355 only, in both the SAM and the MAM file) in one cell without age bands. [O 731-nutrition-base.json 50–117; O nutrition-mam-base.json 50–90]

## 5. Made-up patients (March 2030)

All are active and on ART at 31 March 2030 and seen at the one facility the report is run for, unless said. Cells are given by the code's names.

| Patient | The facts                                                                                                                                                                  | Counted in March 2030?                                        | Why                                                                                    |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| A       | Man aged 30. Seen 10 Mar 2030: nutrition status "Severe acute malnutrition"; nutrition support answered 8301 (therapeutic) on the same record                               | **Yes**, has_sam_18_and_above_years and severe_acute_supp_18_and_above_years | Latest status in March is SAM; food is on the same record               |
| B       | Man aged 30. Status SAM on 3 Mar 2030; status "Normal" on 20 Mar 2030                                                                                                       | **No**                                                        | The latest status in the month is Normal                                               |
| C       | Man aged 30. Status SAM on 28 Feb 2030; seen 14 Mar 2030 with no nutrition status saved                                                                                     | **No**                                                        | No status dated in March                                                               |
| D       | Man aged 30. Triage record 10 Mar 2030 at 09:00: status SAM. Clinician's record 10 Mar 2030 at 10:00: nutrition support 8301, no status                                    | **Yes**, has_sam_18_and_above_years only                      | Food is read only from the record that holds the status                                |
| E       | Woman aged 25. Seen 10 Mar 2030: status "Moderate acute malnutrition"; breastfeeding answered "Yes" and nutrition support 2355 (supplemental) on the same record            | **Yes**, has_smm_preg_lact and severe_moderate_supp_preg_lact | Pregnant & lactating, so in no age cell                                                |
| F       | Child born 1 Oct 2029. Seen 10 Mar 2030: status SAM                                                                                                                         | **Yes**, has_sam_0_5_months                                   | 5 whole months old on 31 Mar 2030                                                      |
| G       | Child born 30 Sep 2029. Seen 10 Mar 2030: status SAM                                                                                                                        | **Yes**, has_sam_6_59_months                                  | 6 whole months old on 31 Mar 2030                                                      |
| H       | Man aged 30. Seen 10 Feb 2030 with return date 28 Feb 2030; came on 10 Mar 2030 to triage only: status SAM                                                                  | **No**                                                        | The month's clinical visit is the February one; 31 days after the return date: a defaulter. This rests on a triage record not being a clinical kind of visit |

## 6. What I could not determine

- The items at the foot of [the index](index.md).
- **Which form questions concepts 7369, 5484, 5272 and 5632 are, and which form answers are 8301 and 2355.** Section 3 is by wording. I took "Outpatient therapeutic program" for therapeutic food and "Supplementary feeding program" for supplemental food without proof.
- **Which HV number each of the twenty-four cells has.** The code names cells, not numbers.
- **Whether a triage visit is a clinical kind of visit.** If it is, patient H's month's visit is the triage one and the answer may change.
- **Whether the month's last day is whole.** The visit record is taken up to the end of the last day; I did not check how the date reaches the query.
- **Whether the older definition counts a patient once.** I read its conditions, not how its result is summed.
