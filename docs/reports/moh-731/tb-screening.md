> Read from the code by an agent. Not confirmed by anyone who knows the report. It may only warn.

# MOH 731, line 3.3: TB Screening

## 1. The line as the code has it

"MOH 731 (Ver. July 2023) 3.3 TB Screening, HV03-029 Screened for TB_<15" and "HV03-030 Screened for TB_15+". [R tb-tpt-dsd/tb-screen-under-15-aggregate.json 5; R tb-tpt-dsd/tb-screen-15-plus-aggregate.json 5]

**Where each sentence was read.** Tags in square brackets give the file and its lines. All public, read 24 Dec 2026, never run.

- **[S …]** `AMPATH/etl`, `etl-scripts/stored-procedures/generate_hiv_summary_v15_12.sql`, commit `f2c02d9` (the HIV summary: one row per visit record).
- **[M …]** `AMPATH/etl`, `etl-scripts/stored-procedures/generate_hiv_monthly_report_dataset_v1_4.sql`, commit `f2c02d9` (the monthly dataset: one row per patient per month).
- **[R …]** `AMPATH/etl-rest-server`, under `service/moh-731/ver-2023/`, commit `0321a07` (the report definition, "Ver. July 2023").
- **[O …]** `AMPATH/etl-rest-server`, under `app/reporting-framework/json-reports/moh-731-report/aggregations/`, commit `0321a07` (an older definition of the same line).
- **Forms:** `AMPATH/openmrs-content-amrs`, commit `136a9ba`, as held unchanged in this repository under `forms/files/` (125 files). A form names a concept by a long identifier and the code by a number; on this page the two were tied through a concept dictionary that is not held in this repository.

All made-up patients are for the month of **March 2030** (month end 31 March 2030). They are invented; no record of any person was opened.

## 2. What it means

The month's visit and the meaning of **active** are in [the index](index.md): the patient's last clinical visit on or before the month's end; active means not dead before the month, not transferred out, and the month's end no more than 30 days after the return date (visit date plus 30 where there is none). [M 341–350, 817–821]

- A patient is counted if they are **active**, **started ART this month** (line 3.1's rule), and have **a TB screening dated in the month**. [R tb-tpt-dsd/tb-screen-15-plus-base.json 201–213; M 623–627]
- So the line counts patients new on treatment this month who were screened, not everyone screened. The file's own description says "Clients of 3.1 Starting ART". [R tb-tpt-dsd/tb-screen-15-plus-base.json 5]
- The screening date is the date of the patient's latest visit record at which any one of these was saved: [S 1146–1163]
  - the TB symptoms question (concept 6174) with any answer, "None" included; [S 1146]
  - a sputum result (307) or a chest X-ray finding (12); [S 1148–1149]
  - a sputum test or chest X-ray among "tests ordered" (1271) or test results (1866), or in the visit's orders; [S 1150–1152]
  - a TB treatment plan (1268) of "Start" or "Restart"; [S 1157]
  - "TB treatment started" (1270) answered, unless the plan is "Continue"; [S 1161]
  - eight other answers under concepts 2022, 2020, 2021, 2028, 5958, 5959, 5971 and 1492. [S 1147, 1153–1160]
- HV03-029 takes those under 15 at the month's end, HV03-030 those 15 and over. [R tb-tpt-dsd/tb-screen-under-15-base.json 217; R tb-tpt-dsd/tb-screen-15-plus-base.json 217]
- Only patients whose sex is recorded as M or F are counted. [R tb-tpt-dsd/tb-screen-15-plus-base.json 209]

## 3. The facts it needs, and the form questions that supply them

| Fact                                        | Concept                                | On AMPATH's adult return form v2.1                                     | In how many of the 125 forms |
| ------------------------------------------- | -------------------------------------- | ---------------------------------------------------------------------- | ---------------------------- |
| TB symptoms reviewed                        | 6174                                   | "TB symptoms:", required, shown under a condition; "None" is an answer | 29                           |
| TB treatment plan                           | 1268, answers 1256 and 1850            | "TB Treatment plan:", required; "Start induction", "Restart"           | 24                           |
| TB treatment started                        | 1270                                   | not traced on this form                                                | 24                           |
| Sputum, chest X-ray                         | 307, 12                                | not traced on this form                                                | 18, 24                       |
| Tests ordered, test result                  | 1271, 1866                             | not traced on this form                                                | 2, 8                         |
| Cough questions                             | 5958, 5959                             | not traced                                                             | 1 each                       |
| Concepts 2022, 2020, 2021, 2028, 5971, 1492 |                                        | in none of the 125 forms, by the dictionary's numbers                  | 0                            |
| Everything line 3.1 needs                   | see [starting-art.md](starting-art.md) |                                                                        |                              |

The form's "TB status:" question (concept 8292, in 29 forms) is read for the screening's result, not for whether screening happened. [S 1140]

## 4. What looks unintended (what the code does; not corrected)

- **Only new starts are counted.** A patient years on treatment and screened this month is not on this line. Whether the ministry's line means that, I cannot say. [R tb-tpt-dsd/tb-screen-15-plus-base.json 205]
- **The older definition of the under-15 row asks for "started TPT this month", not "started ART this month".** The 2023 file says it is a copy with the same filters; it is not the same as the older file I found. [O tb-screen-less-15-base.json 60; R tb-tpt-dsd/tb-screen-under-15-base.json 5, 205]
- **The search of the visit's orders looks for the digits 12, 307, 8064, 2311 or 2323 anywhere in the orders text**, so an order numbered, say, 1212 or 3120 would match. I did not find what the orders text holds. [S 1151]
- **Six of the concepts the rule reads are in none of the 125 forms.** They may belong to older forms. [S 1147, 1154–1156, 1159–1160]

## 5. Made-up patients (March 2030)

All are seen on 3 Mar 2030 with plan "Start ARVs" and return date 17 Mar 2030, unless said.

| Patient | The facts                                                                                 | Counted in March 2030? | Why                                         |
| ------- | ----------------------------------------------------------------------------------------- | ---------------------- | ------------------------------------------- |
| A       | Aged 30. TB symptoms answered "None" at the visit                                         | **Yes**, 15+           | New start, active, screening dated 3 Mar    |
| B       | Aged 30. On treatment since 2027. TB symptoms answered on 10 Mar 2030                     | **No**                 | Not a new start this month                  |
| C       | Aged 30. No TB answer on 3 Mar; TB symptoms last answered on 20 Feb 2030, before starting | **No**                 | The screening date is 20 Feb, outside March |
| D       | Born 31 Mar 2015. TB symptoms answered                                                    | **Yes**, 15+           | Aged 15 on the month's last day             |
| E       | Born 1 Apr 2015. TB symptoms answered                                                     | **Yes**, under 15      | Aged 14 on the month's last day             |
| F       | Aged 30. No symptoms question saved; a chest X-ray finding recorded at the visit          | **Yes**, 15+           | An X-ray finding counts as screening        |
| G       | Aged 30. TB symptoms answered. Sex recorded as neither M nor F                            | **No**                 | Only M and F are counted                    |

## 6. What I could not determine

- The items at the foot of [the index](index.md). For this line the first matters most: the older and newer definitions differ.
- **What the six concepts found in no form are.**
- **What the orders text holds**, and so whether the loose match ever fires.
- **When the TB symptoms question is hidden on the form**, and so which visits can save no screening at all.
