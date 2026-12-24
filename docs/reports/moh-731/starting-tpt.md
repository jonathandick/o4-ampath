> Read from the code by an agent. Not confirmed by anyone who knows the report. It may only warn.

# MOH 731, line 3.4: Starting TPT

TPT is TB preventive therapy. The code's columns still call it IPT.

## 1. The line as the code has it

"MOH 731 (Ver. July 2023) 3.4 Starting TPT, HV03-031 Start TPT_<15 and HV03-032 Start TPT_15+". [R tb-tpt-dsd/starting-tpt-aggregate.json 5]

**Where each sentence was read.** Tags in square brackets give the file and its lines. All public, read 24 Dec 2026, never run.

- **[S …]** `AMPATH/etl`, `etl-scripts/stored-procedures/generate_hiv_summary_v15_12.sql`, commit `f2c02d9` (the HIV summary: one row per visit record).
- **[M …]** `AMPATH/etl`, `etl-scripts/stored-procedures/generate_hiv_monthly_report_dataset_v1_4.sql`, commit `f2c02d9` (the monthly dataset: one row per patient per month).
- **[R …]** `AMPATH/etl-rest-server`, under `service/moh-731/ver-2023/`, commit `0321a07` (the report definition, "Ver. July 2023").
- **[O …]** `AMPATH/etl-rest-server`, under `app/reporting-framework/json-reports/moh-731-report/aggregations/`, commit `0321a07` (an older definition of the same line).
- **Forms:** `AMPATH/openmrs-content-amrs`, commit `136a9ba`, as held unchanged in this repository under `forms/files/` (125 files). A form names a concept by a long identifier and the code by a number; on this page the two were tied through a concept dictionary that is not held in this repository.

All made-up patients are for the month of **March 2030** (month end 31 March 2030). They are invented; no record of any person was opened.

## 2. What it means

The month's visit and the meaning of **active** are in [the index](index.md): the patient's last clinical visit on or before the month's end; active means not dead before the month, not transferred out, and the month's end no more than 30 days after the return date (visit date plus 30 where there is none). [M 341–350, 817–821]

- A patient is counted if they are **active**, **started ART this month** (line 3.1), **were screened for TB this month** (line 3.3), and have a **TPT start date in the month**. [R tb-tpt-dsd/starting-tpt-base.json 209–225, 66–74]
- So the line counts patients who began treatment and preventive therapy in the same month. The file's description says "Clients of 3.3 TB Screening". [R tb-tpt-dsd/starting-tpt-base.json 5]
- The TPT start date is worked out visit by visit, the first of these that fits: [S 1177–1183]
  1. the TB prophylaxis plan (concept 1265) is "Start" (1256) or "Restart" (1850): **the visit's date**, replacing any earlier one; [S 1178]
  2. the plan is "Continue" (1257), a dose change (981), a substitution (1849) or answer 1406, and the patient has no start date yet: **the visit's date**; [S 1179]
  3. "ever on TB prophylaxis" (10591) is "Yes" and a "historical drug start date" (1190) is saved at the same visit: **that date**; [S 1180]
  4. otherwise the patient's earlier start date. [S 1182]
- "In the month" is from the first to the last day. Unlike the other three conditions, this one does not itself ask that the patient be active. [M 658–662]
- HV03-031 takes those under 15 at the month's end, HV03-032 those 15 and over; only M and F are counted. [R tb-tpt-dsd/starting-tpt-base.json 66, 74, 217]

## 3. The facts it needs, and the form questions that supply them

| Fact                              | Concept                                                                    | On AMPATH's adult return form v2.1                                                                                                                                           | In how many of the 125 forms |
| --------------------------------- | -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| TB prophylaxis plan               | 1265, answers 1256, 1850, 1257                                             | "TB prophylaxis plan:", required: Not on TB prophylaxis, Continue, Start, Restart, Stop                                                                                      | 24                           |
| Ever on TB prophylaxis            | 10591                                                                      | "If no, have you ever used the drugs in the past?", shown when "Is the patient on any TB prophylaxis?" is No                                                                 | 23                           |
| Historical drug start date        | 1190                                                                       | **Not a TB question on this form.** It is "Approximate start date" under family planning. The form's "Start date of past TB prophylaxis treatment:" saves under concept 6984 | 11                           |
| Everything lines 3.1 and 3.3 need | see [starting-art.md](starting-art.md), [tb-screening.md](tb-screening.md) |                                                                                                                                                                              |                              |

## 4. What looks unintended (what the code does; not corrected)

- **A family planning date may be read as a TPT start date.** On the adult return form, concept 1190 is the start date of a family planning method. The code takes any 1190 saved at a visit where "ever on TB prophylaxis" is Yes. The summary reads a visit's answers as one flat line, without their groups, so it cannot tell whose start date it is. The form's own past-TPT start date (6984) is not read at all. My reading; not run. [S 1180]
- **"Continue" with no earlier start counts as a start that day.** [S 1179]
- **A restart replaces the start date**, so a patient restarting is "starting". [S 1178]
- **Only patients who start ART and TPT in the same month, and were screened in it, are counted.** A patient who starts TPT a month after starting ART is on this line in no month. Whether the ministry's line means that, I cannot say. [R tb-tpt-dsd/starting-tpt-base.json 213–225]
- **The older definition asks less:** started TPT and started ART this month, with no screening condition and no "active" condition of its own. [O 731-tpt-base.json 59–63]

## 5. Made-up patients (March 2030)

All are aged 30, seen on 3 Mar 2030 with plan "Start ARVs", TB symptoms answered, return date 17 Mar 2030, unless said.

| Patient | The facts                                                                                                                          | Counted in March 2030?      | Why                                                                 |
| ------- | ---------------------------------------------------------------------------------------------------------------------------------- | --------------------------- | ------------------------------------------------------------------- |
| A       | TB prophylaxis plan "Start" at the visit                                                                                           | **Yes**, 15+                | New start, screened, TPT start date 3 Mar                           |
| B       | TB prophylaxis plan "Not on" on 3 Mar; "Start" at a visit on 2 Apr 2030                                                            | **No**, in any month        | March has no TPT start; in April the patient is not a new ART start |
| C       | On ART since 2027. TB prophylaxis plan "Start" on 10 Mar 2030                                                                      | **No**                      | Not a new ART start                                                 |
| D       | TB prophylaxis plan "Continue"; no earlier start on record                                                                         | **Yes**, 15+                | "Continue" with no start date sets it to the visit's date           |
| E       | TB prophylaxis plan "Start", but no TB symptoms or other screening answer saved in March                                           | **No**                      | Not screened this month                                             |
| F       | Plan "Not on TB prophylaxis"; "ever used the drugs in the past" Yes; a family planning start date of 10 Mar 2030 on the same visit | **Yes**, 15+, by my reading | The family planning date is taken as the TPT start date             |
| G       | Aged 14. TB prophylaxis plan "Start"                                                                                               | **Yes**, under 15           |                                                                     |

## 6. What I could not determine

- The items at the foot of [the index](index.md). For this line the first matters most: the older and newer definitions differ.
- **Whether patient F happens.** It needs the flat line of a visit to hold the family planning date under 1190 and no other; I read the rule, not the flattening step.
- **What answer 1406 of the TB prophylaxis plan is.** It is not in the dictionary here by that number.
- **Whether other forms save a TPT start date under 1190.** I traced the adult return form only.
