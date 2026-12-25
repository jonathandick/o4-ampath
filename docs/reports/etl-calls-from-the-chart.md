# What the chart asks of AMPATH's ETL server

25 Dec 2026. A survey, documents only. No code was written or run, no AMPATH server was contacted, and AMPATH's report server repository was not cloned or opened: everything here is read from the **calling** side. Where this page says "judgement", it is an opinion, not something the code states.

**Words.** The _ETL server_ is a second server, beside the patient record, that holds flattened tables and answers questions from them. A _call_ is one question a screen asks it. The _HIV summary_ is the flat table with one row per HIV visit.

## In short

- **This distribution includes none of the modules that call the ETL server.** Its 34 modules are OpenMRS's own (`site/modules.json` at `fec2cec`); every module below is in AMPATH's list (`site/ampath-spa-assemble-config.json` at `fec2cec`) and left out (`site/LEFT-OUT.md` at `fec2cec`).
- **95 calls in 11 modules**, counting one row for each path a module asks for.
- **The clinical alerts are one call**, made by the clinical reminders module when a chart is opened. The words of each alert come ready-made from the server; the module holds no clinical rule.
- **The HIV summary** is asked for by two screens (the HIV summary page and the "post to EID" box for a viral load order). The name of the alerts' address suggests they rest on the same table, and field names suggest several reports do; from the calling side neither can be shown.

## Where the code was read

AMPATH's list asks for moving tags ("latest", "next"), so "the version it pins" cannot be told exactly. Read: the package the tag pointed to on 25 Dec 2026, at the Git commit the package says it was built from. Two modules' commits are not in any public repository; for those the published package itself (from the public npm registry, not from GitHub) was read, and the line numbers are the package's.

| Short name | Module (package, version)                            | Repository and commit                               | Section its server address is set under                     |
| ---------- | ---------------------------------------------------- | --------------------------------------------------- | ----------------------------------------------------------- |
| rem        | `@ampath/esm-clinical-reminders-app` 4.0.0-next.7    | published package; built from `4e831d6`, not public | `@openmrs/esm-template-app` (`src/index.ts:4`)              |
| poc        | `@ampath/esm-poc-features-app` 1.0.0-next.10         | `AMPATH/ampath-esm-poc-features-app` `cf4c34f`      | its own                                                     |
| lab        | `@ampath/esm-laboratory-app` 1.6.1                   | `openmrs/openmrs-esm-laboratory-app` `07434eb`      | `@ampath/esm-dha-workflow-app` (`src/eid/eid.constants.ts`) |
| dha        | `@ampath/esm-dha-workflow-app` 4.0.0-next.463        | `AMPATH/ampath-esm-dha-workflow-app` `98306c0`      | its own                                                     |
| rep        | `@ampath/esm-reports-app` 1.0.0-next.120             | `AMPATH/ampath-esm-reports` `35130ca`               | `@ampath/esm-reporting` (`src/index.ts:18`)                 |
| login      | `@ampath/esm-login-app` 8.0.0-next.37                | `ampath/ampath-esm-login-app` `5ba895b`             | its own                                                     |
| disp       | `@ampath/esm-dispensing-app` 1.11.2-next.50          | `openmrs/openmrs-esm-dispensing` `0e4530c`          | dha's (`src/utils.ts:662`)                                  |
| proc       | `@ampath/esm-procedures-app` 4.1.0                   | `ampath/ampath-esm-procedures-app` `613259b`        | dha's (`src/utils/utils.ts:9`)                              |
| rad        | `@ampath/esm-radiology-app` 4.0.0-next.26            | `ampath/ampath-esm-radiology-app` `a711e85`         | dha's                                                       |
| sup        | `@ampath/ampath-esm-medical-supply-app` 4.0.1-next.9 | `ampath/ampath-esm-medical-supply-app` `8e78607`    | dha's (`src/utils/utils.ts:9`)                              |
| hie        | `@ampath/esm-hie-registry-manager-app` 4.0.0-next.22 | published package; built from `4782d14`, not public | its own                                                     |

Counted as modules with calls: 11 rows above. The setting is named `etlBaseUrl` in every one. Its default differs: `etl` (rem, `src/config-schema.ts:6`), `/etl` (rep, `src/config-schema.ts:5`), empty (poc `src/config-schema.ts:27`, dha `src/config-schema.ts:88`, login `src/config-schema.ts:109`).

## The calls

**Every row: not in the distribution.** Paths are after the server address. `P` is the patient's identifier, `L` a location's. Fields are those the screen reads.

### In and around one patient's chart

| #   | Code (file:line)                                                                        | Call                                                                                              | When                                                                                                                  | What the user sees                                                                                           | Fields read                                                                                                                                                           | If the server does not answer                                                                                |
| --- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| 1   | rem `src/reminders/reminders.resource.ts:10`                                            | `patient/P/hiv-clinical-reminder/{today}`                                                         | On opening a chart; asked twice, by the banner and by the pop-up (`src/routes.json`)                                  | Alert banner, closable, and a pop-up that goes after 10 s (`src/shared/ui/toaster/toaster.component.tsx:13`) | `result.reminders[]`: `title`, `message`, `type` (danger, warning, info)                                                                                              | Error notice "Error Getting Reminders" (`src/reminders/patient-banner/banner-reminders.tsx:33`); no alerts   |
| 2   | poc `src/hiv-summary/hiv-summary-resource.ts:7`                                         | `patient/P/hiv-summary?startIndex=0&limit=20&includeNonClinicalEncounter=false&isHEIActive=false` | Opening the "Hiv Summary" page of the chart                                                                           | Latest summary table and visit history                                                                       | `result[]`; fields listed under (c)                                                                                                                                   | Spinner ends; latest tab empty; history says "No Summary". No error message (`hiv-summary.component.tsx:36`) |
| 3   | poc `src/hiv-summary/medication-change-history/medication-change-history.resource.ts:8` | `patient/P/medical-history-report`                                                                | Same page                                                                                                             | Table of treatment changes                                                                                   | `encounter_datetime`, `previous_vl`, `previous_vl_date`, `current_regimen`, `cur_arv_line`                                                                            | Says **"No medication Change History"**, as if there were none                                               |
| 4   | poc `src/clinical-notes/clinical-notes.resource.ts:7`                                   | `patient/P/clinical-notes?startIndex=0&limit=10…`                                                 | Opening "Clinical Notes"                                                                                              | One card per visit                                                                                           | `notes[]`: `visitDate`, `scheduled`, `providers`, `lastViralLoad`, `lastCD4Count`, `vitals`, `artRegimen`, `tbProphylaxisPlan`, `rtcDate`, `assessment`, `eacSession` | Says **"No Data to display"** (`clinical-notes.component.tsx:38`)                                            |
| 5   | poc `src/clinical-summary/clinical-summary.resource.ts:36`                              | `patient/P/clinical-summary`                                                                      | On the chart's summary page (`src/routes.json`); headed "Patient Visit Summary" (`clinical-summary.component.tsx:80`) | Panel: TB status, diagnoses, visits, allergies                                                               | `result`: `tbStatus`, `diagnoses`, `encounters`, `allergies`                                                                                                          | **Silently** asks the patient record instead (`clinical-summary.resource.ts:40`)                             |
| 6   | lab `src/eid/eid.resource.ts:82`                                                        | `patient/P/hiv-summary?…&isHEIActive={true or false}`                                             | Opening "Post to EID" for a viral load order                                                                          | Nothing shown from it: it fills the order sent to the national laboratory system                             | `arv_first_regimen_start_date`, `arv_start_date`, `cur_arv_meds_id` (`post-to-eid-modal.component.tsx:99`)                                                            | Warning "HIV summary unavailable" (line 253), but **the order can still be sent**, without them (line 161)   |
| 7   | lab `src/eid/eid.resource.ts:113`                                                       | POST `eid/order/{lab}`                                                                            | Button in that box                                                                                                    | The order reaches the national system                                                                        | success or error message                                                                                                                                              | Error message                                                                                                |
| 8   | poc `src/user-feedback/user-feedback.resource.ts:7`                                     | POST `user-feedback`                                                                              | "Feedback" in the app menu                                                                                            | A thank-you notice                                                                                           | any body                                                                                                                                                              | Nothing shown                                                                                                |

Found in passing, in rows 2 and 4: the latest-summary table labels the HPV result "RTC Date" (`latest-hiv-summary.component.tsx:49`); the history calls any gap under 4 days "missed", counting early visits as gaps too (`historical-hiv-summary.component.tsx:35`); and clinical notes print oxygen saturation as "Temperature" (`clinical-notes.component.tsx:68`). Copying these modules would copy these.

### Login

| #   | Code (file:line)                         | Call                                      | When                                   | What the user sees         | Fields read       | If the server does not answer |
| --- | ---------------------------------------- | ----------------------------------------- | -------------------------------------- | -------------------------- | ----------------- | ----------------------------- |
| 9   | login `src/resources/otp.resource.ts:27` | `otp` (with the user's name and password) | Logging in, when one-time codes are on | A code is sent to the user | `data`, `message` | Login stops with an error     |
| 10  | login `src/resources/otp.resource.ts:49` | POST `verify-otp`                         | Entering the code                      | Logged in or refused       | whole answer      | Login stops                   |

### Queues (home page lists)

| #   | Code (file:line)                                                  | Call                                                         | When                                 | What the user sees                    | Fields read                                                                          | If the server does not answer                                |
| --- | ----------------------------------------------------------------- | ------------------------------------------------------------ | ------------------------------------ | ------------------------------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------ |
| 11  | dha `src/service-queues/service-queues.resource.ts:173`           | `queue-entry?locationUuid=L&serviceUuid=`                    | Queue, triage and consultation pages | Waiting and attended lists and counts | `data[]`                                                                             | Service queue page: error notice; the count tiles: none seen |
| 12  | lab `src/laboratory.resource.ts:283`                              | same                                                         | Laboratory order list                | Which patients are queued             | `data.data[]`, `patient_uuid`                                                        | Treated as an empty queue                                    |
| 13  | disp `src/medication-request/medication-request.resource.tsx:313` | same                                                         | Pharmacy list                        | same                                  | Treated as an empty queue; an error flag is passed on (same file, a few lines below) |
| 14  | proc `src/resources/procedures.resources.ts:57`                   | same                                                         | Procedures list                      | same                                  | Treated as an empty queue; an error flag is passed on (same file, a few lines below) |
| 15  | rad `src/resources/radiology.resources.ts:57`                     | same                                                         | Radiology list                       | same                                  | Treated as an empty queue; an error flag is passed on (same file, a few lines below) |
| 16  | sup `src/resources/medical-supply.resources.ts:59`                | same                                                         | Supply order list                    | same                                  | Treated as an empty queue; an error flag is passed on (same file, a few lines below) |
| 17  | dha `service-queues.resource.ts:314`                              | `service-queue-daily-report?serviceUuid=&locationUuid=`      | Service queue page                   | Day's counts                          | report rows                                                                          | Error notice                                                 |
| 18  | dha `service-queues.resource.ts:325`                              | `service-queue-daily-report/patient-list?…`                  | A button there                       | List of patients                      | rows                                                                                 | Error notice                                                 |
| 19  | dha `service-queues.resource.ts:380`                              | `queue-entry/registration?locationUuid=&startDate=&endDate=` | Registration list page               | List of patients                      | rows                                                                                 | not checked                                                  |

### Money, admissions, bookings and other hospital work (dha, sup, hie)

None of these is asked on opening a clinical chart, except as part of billing screens. Failure behaviour was spot-checked only: the facility bills, patient bill, visit details and daily bookings screens show an error notice; the cash clearance screen writes only to the browser console; no handling was seen in the dashboard, embedded charts, admissions dashboard, awaiting-discharge, discharge summary or registration list screens; the rest were not checked. Fields are bill, admission and booking rows; none is an HIV summary field by name (judgement).

| #   | Code (file:line)                                                                                 | Call                                                                      | Screen and what it shows                            |
| --- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------- | --------------------------------------------------- |
| 20  | dha `billing/billing-claims.resource.ts:52`                                                      | `facility/facility-bills?locationUuid=&billingDate=`                      | Accounting: list of bills                           |
| 21  | dha `billing/billing-claims.resource.ts:67`                                                      | `facility/patient/bill?locationUuid=&billingDate=&patientUuid=`           | One patient's bill                                  |
| 22  | dha `billing/billing-claims.resource.ts:78`, `:705`                                              | `facility/pre-auth-bills?locationUuid=&billingDate=`                      | List awaiting insurer approval                      |
| 23  | dha `billing/billing-claims.resource.ts:488`                                                     | `bill/patient/payment?billingDate=&patientUuid=`                          | Payments made                                       |
| 24  | dha `billing/billing-claims.resource.ts:653`                                                     | `patient/diagnosis?visitDate=&patientUuid=&locationUuid=`                 | Diagnoses for a claim                               |
| 25  | dha `billing/billing-claims.resource.ts:663`                                                     | `maternity-diagnosis-doctor?patientUuid=&billingDate=`                    | Maternity diagnosis for a claim                     |
| 26  | dha `billing/billing-claims.resource.ts:720`                                                     | `facility/active-cash-visits?locationUuid=&billingDate=`                  | Cash clearance list                                 |
| 27  | dha `billing/billing-claims.resource.ts:732`                                                     | `facility/bill-line-item?locationUuid=&billingDate=`                      | Cash clearance lines                                |
| 28  | dha `billing/billing-claims.resource.ts:749`                                                     | `patient/encounter-diagnosis?visitDate=&patientUuid=&locationUuid=`       | Diagnoses for a claim                               |
| 29  | dha `billing/billing-claims.resource.ts:927`                                                     | `patient/patient-visits?patientUuid=&locationUuid=&billingDate=`          | Visits on a bill                                    |
| 30  | dha `billing/billing-claims.resource.ts:945`, `:962`                                             | `facility/patient/bill?visitUuid=`                                        | Bill for one visit                                  |
| 31  | dha `billing/billing-claims.resource.ts:997`                                                     | `claims-dashboard?startDate=&endDate=&locationUuids=`                     | **No screen calls it**                              |
| 32  | dha `billing/billing-claims.resource.ts:1025`                                                    | `claims-dahsboard-patient-list?indicator=… (spelled so)`                  | **No screen calls it**                              |
| 33  | dha `billing/maternity-discharge.resource.ts:9`                                                  | `discharge-summary?crId=&amrsId=`                                         | Discharge summary attached to a claim               |
| 34  | dha `billing/workspaces/create-order-bill-form-workspace/create-order-bill-form.resource.ts:201` | `odoo/inventory/batches?openmrs_drug_uuid=&company_external_id=`          | Drug batches when billing an order                  |
| 35  | sup `src/resources/inventory.resource.ts:33`                                                     | `odoo/inventory/batches?openmrs_drug_uuid=&company_external_id=`          | Stock batches when dispensing supplies              |
| 36  | dha `registry/emergency/emergency.resource.ts:118`                                               | `providers/licensed`                                                      | Choosing a clinician in an emergency registration   |
| 37  | hie `src/hie/hie-resource.ts:80`                                                                 | `facility-providers?locationUuid=`                                        | Health worker registry list                         |
| 38  | dha `resources/dashboard.resource.ts:6`                                                          | `dashboard-summary`                                                       | Home dashboard counts                               |
| 39  | dha `resources/superset.resource.ts:8`                                                           | `superset-token`                                                          | Opens embedded charts from another tool             |
| 40  | dha `bookings/daily/daily-bookings.resource.ts:24`                                               | `daily-appointments/{date}?department=&locationUuids=&startIndex=&limit=` | Bookings: list of expected patients                 |
| 41  | dha `bookings/daily/daily-bookings.resource.ts:24`                                               | `daily-visits/{date}?…`                                                   | Bookings: who came                                  |
| 42  | dha `bookings/daily/daily-bookings.resource.ts:24`                                               | `daily-has-not-returned/{date}?…`                                         | Bookings: **who has not returned** (a tracing list) |
| 43  | dha `admissions/admissions.resource.ts:68`                                                       | `admissions/requests?locationUuid=`                                       | Admission requests                                  |
| 44  | dha `admissions/admissions.resource.ts:205`                                                      | `facility/encounter-bills?locationUuid=&billingFrom=&encounterTypeUuid=`  | Bills by kind of visit                              |
| 45  | dha `admissions/admissions.resource.ts:221`                                                      | `admissions/admitted?locationUuid=`                                       | Admitted patients                                   |
| 46  | dha `admissions/admissions.resource.ts:229`                                                      | `admissions/awaiting-dicharge?locationUuid= (spelled so)`                 | Awaiting discharge                                  |

### Reports screens (rep)

All are under "Reports" on the home page, shown to users with the privilege "O3 View Reports Dashboard" (`src/routes.json`). Each is asked when the user generates the report or opens its list of patients; the answer is a table of counts or a list, whose columns the screen reads by name. When the server does not answer, the MOH 731 screen shows "Could not generate …" (`src/reports/moh-731/moh-731.component.tsx:141`, `src/common/report-error/show-report-error.ts:18`); report screens generally use the same notice, but each was not checked. With no address set, the module refuses before asking (`src/utils/get-base-url.ts:17`). Parameters are location(s), start and end date, and for lists the indicator and the page wanted. Files are under `src/resources/` unless said.

| #   | Code (file:line)                                    | Call                                   | What it is                                 |
| --- | --------------------------------------------------- | -------------------------------------- | ------------------------------------------ |
| 47  | `care-and-treatment.resource.ts:23`                 | `care-and-treatment`                   | Care and treatment totals                  |
| 48  | `care-and-treatment.resource.ts:51`                 | `care-and-treatment-patient-list`      | Patients behind a figure                   |
| 49  | `moh-267.resource.ts:16`                            | `moh-267-register`                     | Register                                   |
| 50  | `moh-362.resource.ts:16`                            | `moh-362-register`                     | Register                                   |
| 51  | `moh-505.resource.ts:29`                            | `moh-505`                              | Counts                                     |
| 52  | `moh-505.resource.ts:55`                            | `moh-505/patient-list`                 | List                                       |
| 53  | `moh-643.resource.ts:20`                            | `moh-643-report`                       | Counts                                     |
| 54  | `moh-643.resource.ts:40`                            | `moh-643-report/patient-list`          | List                                       |
| 55  | `moh-645.resource.ts:20`                            | `moh-645-report`                       | Counts                                     |
| 56  | `moh-645.resource.ts:40`                            | `moh-645-report/patient-list`          | List                                       |
| 57  | `moh-705.resource.ts:23`                            | `moh-705a`                             | Counts                                     |
| 58  | `moh-705.resource.ts:50`                            | `moh-705a-patient-list`                | List (or `moh-717-patient-list`, row 73)   |
| 59  | `moh-705.resource.ts:75`                            | `moh-705b`                             | Counts                                     |
| 60  | `moh-705.resource.ts:102`                           | `moh-705b-patient-list`                | List                                       |
| 61  | `moh-706.resource.ts:33`                            | `lab-706`                              | Laboratory counts                          |
| 62  | `moh-706.resource.ts:59`                            | `lab-706/patient-list`                 | List                                       |
| 63  | `moh-710.resource.ts:22`                            | `moh-710`                              | Immunisation counts                        |
| 64  | `moh-710.resource.ts:43`                            | `moh-510-patient-list`                 | List                                       |
| 65  | `moh-710.resource.ts:68`                            | `moh-413-patient-list`                 | List                                       |
| 66  | `moh-710.resource.ts:94`, `moh-711.resource.ts:116` | `moh-511-register`                     | Register                                   |
| 67  | `moh-711.resource.ts:20`                            | `moh-711`                              | Counts                                     |
| 68  | `moh-711.resource.ts:41`                            | `moh-406-patient-list`                 | List                                       |
| 69  | `moh-711.resource.ts:66`                            | `moh-405-patient-list`                 | List                                       |
| 70  | `moh-711.resource.ts:91`                            | `moh-333-patient-list`                 | List                                       |
| 71  | `moh-711.resource.ts:141`                           | `tb-patient-list`                      | TB register                                |
| 72  | `moh-711.resource.ts:166`                           | `moh-512-patient-list`                 | List                                       |
| 73  | `moh-711.resource.ts:191`                           | `moh-407-patient-list`                 | List                                       |
| 74  | `moh-711.resource.ts:216`                           | `moh-405-register`                     | Register                                   |
| 75  | `moh-711.resource.ts:241`                           | `moh-406-register`                     | Register                                   |
| 76  | `moh-711.resource.ts:266`                           | `moh-333-register`                     | Register                                   |
| 77  | `moh-713.resource.ts:20`                            | `moh-713`                              | Counts                                     |
| 78  | `moh-713.resource.ts:41`                            | `moh-368-register`                     | Register                                   |
| 79  | `moh-713.resource.ts:67`                            | `moh-409-register`                     | Register                                   |
| 80  | `moh-717.resource.ts:18`, `:40`                     | `moh-717`                              | Counts and nutrition register              |
| 81  | `moh-717.resource.ts:62`                            | `moh-717-patient-list`                 | List                                       |
| 82  | `moh-729b.resource.ts:15`                           | `moh-729b`                             | List of patients with treatment details    |
| 83  | `moh-731.resource.ts:20`                            | `moh-731-monthly-summary`              | MOH 731 monthly HIV return                 |
| 84  | `moh-731.resource.ts:41`                            | `moh-731-monthly-summary-patient-list` | Patients behind a figure                   |
| 85  | `moh-731.resource.ts:67`                            | `prep-patient-list`                    | PrEP register                              |
| 86  | `moh-733.resource.ts:13`                            | `moh-733`                              | Counts                                     |
| 87  | `moh-745.resource.ts:20`                            | `moh-745`                              | Counts                                     |
| 88  | `moh-745.resource.ts:36`, `:61`                     | `moh-412-patient-list`                 | Register                                   |
| 89  | `quality-improvement.resource.ts:26`                | `quality-improvement`                  | Quality measures                           |
| 90  | `quality-improvement.resource.ts:57`                | `case-surveillance`                    | Case surveillance                          |
| 91  | `quality-improvement.resource.ts:79`                | `quality-improvement-patient-list`     | List to follow up                          |
| 92  | `presumptive-tb.resource.ts:16`                     | `presumptive-tb-register`              | Register                                   |
| 93  | `odoo-inventory-report.resource.ts:66`              | `odoo/inventory/reports/{name}`        | Stock figures (from the accounting system) |

| #   | Code (file:line)                             | Call                          | What it is         |
| --- | -------------------------------------------- | ----------------------------- | ------------------ |
| 94  | `src/reports/moh-740/moh-740.resource.ts:17` | `moh-740-report`              | Counts             |
| 95  | `src/reports/moh-740/moh-740.resource.ts:44` | `moh-740-report/patient-list` | List and registers |

## (a) Count by kind of use

| Kind                                               | Rows             | How many |
| -------------------------------------------------- | ---------------- | -------- |
| Alerts in the chart                                | 1                | 1        |
| Patient summary panels                             | 2 to 5           | 4        |
| Forms and orders (the national lab order)          | 6, 7             | 2        |
| Login                                              | 9, 10            | 2        |
| Queue lists and counts                             | 11 to 19         | 9        |
| Billing, claims, stock                             | 20 to 35, 44     | 17       |
| Provider lists, dashboards                         | 36 to 39         | 4        |
| Bookings and admissions lists                      | 40 to 43, 45, 46 | 6        |
| Reports screens (counts, registers, patient lists) | 47 to 95         | 49       |
| Feedback                                           | 8                | 1        |
| Program enrolment or visit-type decisions          | none found       | 0        |
| **All**                                            |                  | 95       |

A "row" is one path for one module; the same queue path asked by six modules is six rows. Two rows (31, 32) are written but no screen calls them.

## (b) What a clinician would miss first (judgement)

1. **The alerts** (row 1).
2. **The HIV summary page** (row 2): last viral load, regimen, return date, TPT and TB dates on one screen.
3. **The patient visit summary** (row 5). It half survives, because it falls back to the record.
4. **Clinical notes** (row 4): past visits as short notes, including adherence counselling sessions.
5. **The treatment-change history** (row 3).

Close behind, for the clinic more than the consulting room: the "has not returned" list (row 42) and MOH 731 with its patient lists (rows 56 onward). For a laboratory: sending viral load orders (rows 6, 7).

## (c) Which calls read the HIV summary

**Plainly (by name and by fields):** rows 2 and 6. Row 2 reads `encounter_datetime`, `encounter_type_name`, `rtc_date`, `prev_rtc_date`, `med_pickup_rtc_date`, `vl_1`, `vl_1_date`, `vl_order_date`, `cd4_1`, `cd4_1_date`, `cd4_order_date`, `cur_arv_meds`, `arv_start_date`, `arv_first_regimen_start_date`, `enrollment_date`, `ipt_start_date`, `ipt_completion_date`, `cur_who_stage`, `tb_tx_start_date`, `tb_tx_end_date`, `hpv`, `hpv_test_date`, `mdt_session_number` (`latest-` and `historical-hiv-summary.component.tsx`).

**Probably (field names match, table not visible):** row 3 (`cur_arv_line`, `previous_vl`); and the reports screens for MOH 731, care and treatment, MOH 729b and quality improvement (names such as `rtc_date`, `cur_arv_meds`, `vl_1`, `arv_first_regimen_start_date`, `ipt_start_date` appear under `src/reports/`).

**Cannot be told:** row 1. The path says "hiv-clinical-reminder", but the answer is only finished sentences. Rows 4 and 5 use their own field names.

**Something else:** login, queues, billing, stock, admissions, providers, feedback. The other reports were not checked field by field.

## (d) What already stands in

Nothing in the distribution asks the ETL server, and nothing replaces its answers as such. Nearest:

- OpenMRS's own modules show vitals, results (the viral load and CD4 lists set in `site/site-config.json`), medications, conditions, allergies, visits, programs and queues from the record itself. These cover parts of rows 2, 4, 5 and 11. They compute no alert, no regimen line and no "has not returned".
- `@openmrs/esm-patient-flags-app` is included. It shows flags the backend raises, not these reminders; whether any flag is set up on the test backend was not checked.
- `docs/reports/` holds definitions read from report code. They are pages, not a server.

## (e) What could not be determined, and what was read

- What the server does with any call, which tables it reads, and what rules make an alert. That needs the server, which was not opened.
- Which module versions AMPATH runs. Its list uses moving tags; only dha is fixed (4.0.0-next.463).
- Whether AMPATH turns each panel on. Its public settings repository (`AMPATH/openmrs-distro-referenceapplication` `e31bdab`, which this distribution does **not** point to) gives `etlBaseUrl` for the reminders, HIV summary, login, reports and dha modules (`frontend/configuration/config.json`, `frontend/prod-config.json`). The reminders module reads the setting under a different section name (above), so an address set under its package name would not reach the published code.
- The older browser application AMPATH used before these modules was **not** read. Program enrolment and visit-type rules that may live there, or in the server, would not show here: no call of that kind was found in these modules.
- No call to the ETL server was found in the packages of the critical care, admin, patient care workflows, labour care, morgue, registration, supply orders, billing admin, theatre or emergency-medicine-record modules, searched by the setting's name and by `/etl/` (the versions their tags pointed to on 25 Dec 2026, published packages).
- AMPATH's copy of the patient chart (`AMPATH/openmrs-esm-patient-chart` `ad6ddbd`), of patient management (`AMPATH/openmrs-esm-patient-management` `7057ae2`) and of the core (`AMPATH/openmrs-esm-core` `a20c547`): a search found no ETL call. An older repository, `ampath/ampath-esm-3.x` `72d0fe9`, has an earlier reports package, not counted.
- The OpenMRS modules in the distribution are not AMPATH's and were not searched.
- AMPATH's form files (`AMPATH/openmrs-content-amrs` `136a9ba`, held here) were searched for the word ETL: none found.

Also read: `ampath/ampath-esm-labour-care-app` `36e5b1b`, `AMPATH/ampath-esm-morgue-app` `1952b9c`, `AMPATH/openmrs-esm-patient-medical-supply-orders-app` `9cd4934`, `AMPATH/ampath-esm-billing-admin-app` `6cabb3f`, `AMPATH/openmrs-esm-emar-app` `585ec14`. No real patient's data was seen.
