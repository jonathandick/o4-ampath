> Read from the code by an agent. Not confirmed by anyone who knows the report. It may only warn.

# MOH 731, read from AMPATH's code: index

24 Dec 2026. For each line of the report: what it means, the facts it needs, and made-up patients with the answer the code would give. What these pages are and how they were made is in [the README](../README.md). Everything flagged on any page is listed once in [for-the-reports-team.md](for-the-reports-team.md).

| Line (as the code names it)                                               | Number in the code   | Page                                                                   | Made-up patients, for a machine              |
| ------------------------------------------------------------------------- | -------------------- | ---------------------------------------------------------------------- | -------------------------------------------- |
| 3.1 Starting ART                                                          | HV03-01 to HV03-014  | [starting-art.md](starting-art.md)                                     | `starting-art.patients.json`                 |
| 3.2 Currently on ART                                                      | HV03-015 to HV03-028 | [currently-on-art.md](currently-on-art.md)                             | `currently-on-art.patients.json`             |
| 3.3 TB Screening: Screened for TB_<15, Screened for TB_15+                | HV03-029, HV03-030   | [tb-screening.md](tb-screening.md)                                     | `tb-screening.patients.json`                 |
| 3.4 Starting TPT: Start TPT_<15, Start TPT_15+                            | HV03-031, HV03-032   | [starting-tpt.md](starting-tpt.md)                                     | `starting-tpt.patients.json`                 |
| 3.5 Differentiated Service Delivery: Established, Not Established, Community, Facility | HV03-033 to HV03-036 | [differentiated-service-delivery.md](differentiated-service-delivery.md) | `differentiated-service-delivery.patients.json` |
| 3.6 Nutrition and HIV                                                     | HV03-037 to HV03-060 | [nutrition-and-hiv.md](nutrition-and-hiv.md)                           | `nutrition-and-hiv.patients.json`            |

**Not done**, with the name the code gives each: 1.1 HIV Tests (HV01-01 to HV01-05); 1.2 HIV Positive Results (HV01-06 to HV01-18, HV01-47, HV01-48); 1.3 No. Initiated on PrEP (HV01-19 to HV01-31); 1.4 No. on PrEP Diagnosed with STI (HV01-32 to HV01-44); 1.5 No. Seroconverted while on PrEP (HV01-45, HV01-46); 2.1 Known Positive at 1st ANC and Maternal HIV Testing (HV02-01 to HV02-09); 2.2 HIV Positive Results (HV02-10 to HV02-13); 2.3 Maternal HAART (HV02-14 to HV02-16); 2.4 HBV Screening at ANC (HV02-19 and after); 2.5 Adolescent girls and young women (HV02-21 to HV02-28); 2.6 Infant Prophylaxis (HV02-29 to HV02-31); 2.7 Infant Feeding (HV02-32 and after); 5 Post Exposure Prophylaxis (HV05-01 to HV05-04). The 2023 folder holds no file for a section 4. These lines rest on other tables than section 3 does, and each needs its own first reading.

**Where each sentence was read.** Tags in square brackets give the file and its lines. All public, read 24 Dec 2026, never run.

- **[S …]** `AMPATH/etl`, `etl-scripts/stored-procedures/generate_hiv_summary_v15_12.sql`, commit `f2c02d9` (the HIV summary: one row per visit record).
- **[M …]** `AMPATH/etl`, `etl-scripts/stored-procedures/generate_hiv_monthly_report_dataset_v1_4.sql`, commit `f2c02d9` (the monthly dataset: one row per patient per month).
- **[R …]** `AMPATH/etl-rest-server`, under `service/moh-731/ver-2023/`, commit `0321a07` (the report definition, "Ver. July 2023").
- **[O …]** `AMPATH/etl-rest-server`, under `app/reporting-framework/json-reports/moh-731-report/aggregations/`, commit `0321a07` (an older definition of the same line).
- **Forms:** `AMPATH/openmrs-content-amrs`, commit `136a9ba`, as held unchanged in this repository under `forms/files/` (125 files). A form names a concept by a long identifier and the code by a number; on this page the two were tied through a concept dictionary that is not held in this repository.

All made-up patients are for the month of **March 2030** (month end 31 March 2030). They are invented; no record of any person was opened.

## Two rules every one of these lines rests on

Each page repeats them in one sentence and points here.

### Which visit stands for the month

- The summary reads only visit records whose kind (encounter type) is one of forty numbers. [S 314]
- Thirty of those kinds are "clinical", plus kind 186 when its visit type is recorded and is not 24, 25, 80 or 104. [S 297–298]
- For each patient and each month, the monthly dataset takes the one clinical visit that is the patient's last on or before the month's end. [M 817–821]
- Every fact below is that visit's own answer or, where the visit did not answer, the answer carried forward from the patient's earlier records. [S 549, 645, 760, 1162, 1182]

### Who is "active" at the month's end

Tried in this order; the first that fits is the status. [M 341–350]

1. **Dead**, if the date of death is before the first day of the month. [M 342]
2. **Transferred out**, by two rules on the transfer-out date that I could not fully read (see "could not determine" on each page). [M 344–345]
3. **Active**, if the month's end is **no more than 30 days after the return date**. [M 346]
4. **Defaulter**, from 31 to 90 days after it. [M 347]
5. **Lost to follow-up**, over 90 days. [M 348]

- Where the visit has no return date, the visit's date plus 30 days is used in its place. [M 346]
- The return date is the visit's own "return to clinic date" (concept 5096). A visit that did not record one keeps the earlier record's return date only if that date is still after this visit; otherwise it has none. [S 548–550]
- The date of death is the person's recorded death date, else a "date of death" answer (concept 1570), else the date of a visit that records a death. [S 579–587]

### Things in these two rules that look unintended (what the code does; not corrected)

- **A patient who dies during the month is still "active" for that month**, if the return date allows. Death counts only from the following month. [M 342]
- **Visit date plus 30 days is counted from the visit's time of day; the return date, as far as I can tell, from midnight.** Days are counted whole. So a patient seen at 10:00 on 29 January 2030 with no return date is 30 whole days late on 31 March and is active, where a return date of 28 February gives 31 days and a defaulter. Read from how the database counts days; not run. [M 346]
- **Visit kind 34 is on the list of clinical kinds but not on the list of kinds the summary reads**, so it can never be a clinical visit. [S 297, 314]
- **A status of "unknown"** is given when none of the rules fits; I could not find a case that reaches it. [M 349]
- **The procedure is named v1_4, calls its table version "v1.0", and deletes from a table named v1_2.** [M 1, 8, 221]

## What I could not determine, for every line

- **Which definition is served.** The server's code brings in both the "Ver. July 2023" definitions and the older folder; they are not the same for 3.3, 3.4, 3.5 and 3.6. These pages follow the 2023 files and say where the older ones differ. There is a third set as well, also headed "MOH 731 (Ver. July 2023)", under `app/reporting-framework/json-reports/` (files named `moh-731-2023-…`, read by `app/reporting-framework/hiv/moh-731-2023.report.js`); I did not read it.
- **What makes the "frozen" table.** The report reads `etl.hiv_monthly_report_dataset_frozen` [R art/art-monthly-base.json 9]; the procedure writes another table. What copies one to the other is in neither repository.
- **Which form saves under which kind of visit.** A form names its kind by a long identifier; the code uses a number. The tie is in AMPATH's database.
- **Which version of each procedure runs.** The repository holds many versions of the summary and five of the monthly dataset. I read the highest-numbered of each.
- **Which concept number is which form question, for the lines after 3.4.** The first four pages were tied through a concept dictionary. The pages for 3.5 and 3.6 had none: their form questions were found by their wording only, and each page says so.
