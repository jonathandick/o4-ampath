> Read from the code by an agent. Not confirmed by anyone who knows the reminders. It may only warn.

# The reminders AMPATH's own system shows when a chart is opened

27 Dec 2026. A reading. Nothing was built. It answers Question 1 of [the chart design](../design/chart-from-the-replica.md): which alerts are AMPATH's own, by what rule, in what words and in what colour. Made-up patients only; no AMPATH server was contacted.

## In short

- **Found, all of them, in AMPATH's public report server.** One program file holds every rule's last step and every word (`service/patient-reminder.service.js`); one report file holds the query beneath it (`clinical-reminder-report.json`). A second, small pair serves patients on PrEP.
- **25 reminders by title, 51 messages** (49 for HIV patients, 2 for PrEP).
- **They do rest on the HIV summary table,** `etl.flat_hiv_summary_v15b`, the one our replica builds. Most also need something it lacks: laboratory results, programme enrolments, screening tables, predictions.
- **None of the design's five rules is AMPATH's.** Two have a relative there, with another rule and other words. Three have none.
- **Recommended first slice: "Contraception start reminder"** (light blue). It needs only what the replica holds, touches no column known to be faulty, and has no date in it, so it shows the same on any day. **Patient A shows it; patient C (a man) and patient H (a pregnant woman) do not.** AMPATH's own query was put to our replica to check this.
- **The largest change to the design:** the always-there line ("What these reminders rest on") and every "(demonstration rule)" are sent through AMPATH's module as if they were reminders. They are not predefined, so they must leave the list. The freshness line needs another place on the screen: one question for the owner, at the end.
- **Five places where AMPATH's code, as read, does not do what its words say.** Two reminders can never be shown. One is worked out from any patient's row and not only this one's. See "What looks unintended".

## Where this was read

| Short name | File                                                                                          | Repository, commit                                     |
| ---------- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| **S**      | `service/patient-reminder.service.js`: the messages and the last conditions                   | `AMPATH/etl-rest-server` at `e2db4e4` (27 Dec 2026)    |
| **R**      | `app/reporting-framework/json-reports/clinical-reminder-report.json`: the query               | the same                                               |
| **D**      | `app/reporting-framework/json-reports/labs-and-imaging-dataset-base.json`: a part of it       | the same                                               |
| **P**      | `service/prep-reminder/prep-reminder.service.js`: the PrEP messages                           | the same                                               |
| **Q**      | `app/reporting-framework/json-reports/prep-clinical-reminder-report.json`: their query        | the same                                               |
| **C**      | `service/cervical-cancer-screening-service.js`                                                | the same                                               |
| **T**      | `etl-routes.js`, lines 875 to 1006: the address `patient/{uuid}/hiv-clinical-reminder/{date}` | the same                                               |
| **B**      | `etl-scripts/stored-procedures/build_flat_hiv_summary.sql`: what fills the summary            | `AMPATH/etl` at `f2c02d9`                              |
| **M**      | the reminders module, `src/`                                                                  | `@ampath/esm-clinical-reminders-app` 4.0.0-next.7, npm |
| **N**      | the older Angular app, `src/app/patient-dashboard/common/patient-reminders/`                  | `AMPATH/ng2-amrs` at `01f6f21`: read, never run        |

A line number after a short name is a line of that file. Marks: **[read]** is the default; **[run]** means AMPATH's query, put together from **R**, was asked of our replica in this sitting.

- An older copy, `reports/clinical-reminder-report.json`, lies beside **R**. The address does not use it: the report "clinicalReminderReport" loads **R** and **D** (`base-mysql.report.js`, 96, 99, 1394 to 1400).
- The report pages under [`moh-731/`](moh-731/index.md) were already read from this repository, at `0321a07`. The reminders were not looked at then.
- The repository was fetched without its contents, and files were then taken one by one and tested before being shown. **One was not shown:** `service/openmrs-rest/obs.service.js` (counts below). Nothing here rests on it.

## How a reminder comes about

1. The chart asks for `patient/{uuid}/hiv-clinical-reminder/{the browser's date}`. The user needs AMPATH's right to view patients (**T** 877 to 882).
2. **If the patient has an open enrolment in the PrEP programme** (asked of the record, **P** 5 to 23), only the two PrEP reminders are considered (**T** 893).
3. Otherwise the laboratory systems are asked for unfinished viral loads (**T** 933), then the query **R** is run. It gives **one row: the patient's newest clinical visit on or before the date** (**R** 597 to 624; "clinical" is `is_clinical_encounter = 1`; one row by **T** 890).
4. **Nothing is shown if the visit's care status is one of 10502, 1287, 9068, 1593, 159, 5622, 9083** (**R** 488 to 494, **T** 961).
5. Each rule in **S** looks at that row and adds its message or not.

**Two rows of the summary are read, not one.** Below, **visit** is the newest clinical visit (**R** calls it `t1`), and **last** is the patient's newest row of any kind, laboratory rows included (`ls`: the row with no later HIV visit record, **R** 43 to 49). "The day" is the date in the address, taken to its end (23:59:59, **T** 939). **Some rules use the server's own clock instead;** each says so.

**The order on the screen is the order of the program** (**S** 1150 to 1179), whatever the colour. The numbers 1 to 24 below are in that order. Reminder 4, were it to turn on, would replace all but 23 and 24.

## What each kind looks like

The module draws every reminder twice: as a banner line at the top of the chart, with the title in bold, a colon, the message and an "x"; and as a pop-up at the bottom right for ten seconds, title above message (**M** `banner-alert.tsx` 18 to 31, `toaster.component.tsx` 13, 28 to 42). The `type` is used as the name of a colour and nothing else.

| Type      | Banner (background, words)       | Pop-up, where it differs                 | Contrast, reckoned  |
| --------- | -------------------------------- | ---------------------------------------- | ------------------- |
| `danger`  | pale red `#ffd7d9`, `#a2191f`    | dark red `rgb(189, 54, 47)`, white words | 5.9 (pop-up 5.6)    |
| `warning` | gold `#FFD700`, `#8a6d3b`        | the same                                 | 3.5, below 4.5      |
| `info`    | light blue `#d0e2ff`, `#1855d3`  | the same                                 | 4.9                 |
| `success` | light green `#a7f0ba`, `#23743b` | the same                                 | 4.4, just below 4.5 |
| `ml`      | **no colour at all**             | no colour at all                         |                     |

- `success` has a colour though the module's own list of types leaves it out (`src/reminders/types/index.ts` 1). **The design allows only `danger`, `warning` and `info`: it must allow all five.**
- **No action or link is drawn.** Three messages carry one (6, 9 and 14: `action`, `auto_register`, `addContacts`, `updateContacts`); the module reads none of them. The older app drew buttons for them: "Enroll", "Add Contacts", "Yes" and "No" (**N** `patient-reminder-custom.component.html` 30 to 72).
- `display` is always `{ banner: true, toast: true }` and is never read by the module.
- **The older app looked different.** Its banner showed the message without the title, showed `ml` in red, and showed no `info` line at all (**N** `patient-reminders.components.html`); its pop-ups showed `ml` in bright yellow; and it showed nothing for a patient who has died (**N** `patient-reminders.component.ts` 88). "AMPATH's exact styling" is taken here to mean the new module's.

## The list

"Ours today" asks whether the replica holds what the rule reads.

| #   | Title, as written                         | Type                | Messages | Reads beyond the summary                            | Ours today                                   |
| --- | ----------------------------------------- | ------------------- | -------- | --------------------------------------------------- | -------------------------------------------- |
| 1   | `New Viral Load present`                  | `success`           | 1        | laboratory table                                    | No                                           |
| 2   | `Lab Error Reminder`                      | `danger`            | 1        | laboratory table                                    | No                                           |
| 3   | `Overdue Viral Load Order`                | `danger`            | 1        | laboratory table                                    | No                                           |
| 4   | `Pending Lab Order Result`                | `info`              | 1        | the laboratory systems, live                        | No; **can never be shown**                   |
| 5   | `TPT Treatment Reminder`                  | `danger`            | 1        | nothing                                             | Columns yes, one **faulty**; no such patient |
| 6   | `TPT Initiation Reminder`                 | `danger`            | 1        | person                                              | **Yes, with a care** (below)                 |
| 7   | `Differentiated Care Reminder`            | `warning`           | 1        | person, programmes, relationships, laboratory table | No                                           |
| 8   | `Viral Load Reminder`                     | `danger`            | 10       | person, relationships, laboratory table             | No: results, and a **faulty** column         |
| 9   | `CD4 Reminder`                            | `success`           | 7        | laboratory table, summary extension                 | No: the same                                 |
| 10  | `Viremia Program`                         | `warning`           | 3        | programmes                                          | No                                           |
| 11  | `DNA/PCR Reminder`                        | `warning`           | 4        | person, programmes, laboratory table                | No                                           |
| 12  | `DRT/DST Reminders`                       | `success`           | 1        | laboratory table                                    | No                                           |
| 13  | `GeneXpert Reminders`                     | `success`           | 1        | laboratory table                                    | No                                           |
| 14  | `TPT Completion Reminder`                 | `danger`            | 1        | nothing                                             | Columns yes, one **faulty**; no such patient |
| 15  | `Contact Elicitation Reminder`            | `warning`, `info`   | 2        | the record, live; family testing tables             | No; the first **can never be shown**         |
| 16  | `OVC Transition Reminder`                 | `info`              | 1        | person; programmes, live                            | No                                           |
| 17  | `Cervical Cancer Screening Reminder`      | `danger`            | 1        | laboratory table, answers                           | No                                           |
| 18  | `Modern Contraception screening reminder` | `warning`           | 1        | nothing                                             | Columns yes; no such patient                 |
| 19  | **`Contraception start reminder`**        | `info`              | 1        | person                                              | **Yes. The first slice**                     |
| 20  | `Contraception discontinuation reminder`  | `danger`            | 1        | nothing                                             | Columns yes; no such patient                 |
| 21  | `HPV Test Reminder`                       | `warning`, `danger` | 2        | cervical screening table                            | No                                           |
| 22  | `VIA/VILI Test Reminder`                  | `warning`, `danger` | 3        | cervical screening table                            | No                                           |
| 23  | `Appointment no show risk reminder`       | `warning`, `danger` | 2        | predictions                                         | No                                           |
| 24  | `Appointment reschedule request`          | `ml`                | 1        | predictions, calls before the appointment           | No                                           |
| 25  | `HIV Rapid Test Reminder` (PrEP only)     | `warning`           | 2        | PrEP summary table, programmes                      | No                                           |

**What is missing, once for all:**

- **Laboratory table** `etl.flat_labs_and_imaging`: not built here. AMPATH's public program for it, `generate_flat_labs_and_imaging.sql`, makes every column the reminders read (viral load, its error, antibody, VIA or VILI, HPV, the two images). The later-numbered `…_v4_4.sql` makes neither the antibody nor the screening columns, so it is not the one to take.
- **Results in the summary** (`vl_1`, `cd4_1`): the columns are there and empty. The way in was tried once in a scratch copy and is not in place (the design, part 3).
- **Programme enrolments and relationships** (`patient_program`, `relationship`): tables of the record that our copy leaves out. No made-up patient was given an enrolment under AMPATH's programmes.
- **Cervical screening and PrEP tables:** public programs exist (`generate_flat_cervical_cancer_screening_v1_2.sql`, `generate_prep_summary_v1_1_prod.sql`); not run here.
- **No public program was found** for the predictions (`predictions.ml_weekly_predictions`), `pre_appointment_summary`, `flat_hiv_summary_ext`, or the two family testing tables.
- **Faulty columns:** `arv_start_date`, `ipt_start_date` and `tb_tx_start_date` depend on which patient was built before ([the replica's page](steps/replica-on-mysql.md); on [the reports team's list](moh-731/for-the-reports-team.md)).

## Each reminder

Words between `<` and `>` stand for a value. **Odd spacing and spelling are AMPATH's and are kept.** Dates are written DD-MM-YYYY. A viral load of 0 is written `LDL` in 1, 7 and 8. A browser draws two spaces as one: the CD4 messages have two after "Latest CD4 is", and those without a first sentence begin with one.

Three ways of saying a viral load come back often:

- **VL** (`viral_load`) and **VL date** (`last_vl_date`): the newest result in the laboratory table (**R** 19, 322 to 336).
- **Months since VL** (`months_since_last_vl_date`): whole months from the **last** row's `vl_1_date` to the day (**R** 207 to 213).

### 1. New Viral Load present (**S** 523 to 542)

- **Shown when** the **last** row's `vl_1_date` plus 90 days is after the server's present time (**R** 165 to 171).

```text
New viral load result: <VL> (collected on <VL date>).
```

### 2. Lab Error Reminder (**S** 483 to 501)

- **Shown when** the laboratory row met has `vl_error = 1` (**D** 25 to 31). The date is that row's `test_datetime`. No rule picks the newest of several laboratory rows: they are joined on the patient alone (**R** 66 to 73) and one row is kept.

```text
Viral load test that was ordered on: (<date>) resulted in an error. Please re-order.
```

### 3. Overdue Viral Load Order (**S** 503 to 521)

- **Shown when** the **last** row's `vl_order_date` is 14 days or more before the day; there is no `vl_1_date`, or the order is later than it; and the laboratory row of the visit's own day has a `vl_error` other than 1 (**R** 156 to 163). The date shown is the **visit**'s `vl_order_date`. See "What looks unintended".

```text
No result reported for patient's viral load test drawn on (<vl_order_date>) days ago Please follow up with lab or redraw new specimen.
```

### 4. Pending Lab Order Result (**S** 544 to 576)

- **Meant to show when** a laboratory system lists a viral load of this patient with the status "Incomplete". It can never be shown: see "What looks unintended".

```text
The patient's Lab Order No.<order number> is currently being processed. Sample collected on <date collected>).
```

### 5. TPT Treatment Reminder (**S** 404 to 461)

- **Shown when** the **last** row has an `ipt_start_date`, and the days left are 1 to 59 if the visit's `tb_prophylaxis_duration` is 3, otherwise 1 to 149. Days left: the **visit**'s `ipt_start_date` plus 90 days (duration 3) or 180, less today by the server's clock (**R** 230 to 237, 400 to 407).
- `<6 months INH>` below is `3 months 3HP` when the duration is 3. The end date is the start plus 90 or 180 days (**R** 387 to 394; an earlier column of the same name, 271 to 275, is taken to be overwritten).

```text
Patient started <6 months INH> treatment on (<ipt_start_date>). Expected to end on (<end date>). <days left> days remaining.
```

### 6. TPT Initiation Reminder (**S** 462 to 479)

- **Shown when all hold:** the patient is 1 year or older by the server's clock; the **visit**'s `ipt_start_date` is empty; the **last** row's `on_tb_tx` is not 1; and the **last** row does not have a `tb_tx_start_date` without a `tb_tx_end_date`.

```text
Patients aged one year and above, who have never used TPT and are not on TB treatment, should be initiated on TPT
```

- **Ours: yes.** [run] It shows for **every one** of our made-up patients with a visit, 23 of 23 on 31 March 2026: none has a TPT start. So there is no one here who would not show it.
- **The care:** `ipt_start_date` can be lost for a patient whose plan is "Continue" because of the patient built before (**B** 1342 to 1349). Such a patient, already on TPT, would be told to begin. Not to be shown for a patient whose `on_ipt` is 1 and start is empty, until the column is mended. That guard would be ours, and silent.

### 7. Differentiated Care Reminder (**S** 359 to 402)

- **Shown when all hold** (all of the **visit** row; **R** 238 to 245, 408 to 423): `vl_1` under 200; aged 20 or over; 3 months or more since `ipt_start_date` (for a finished course of 3 months: 3 to its end, or 6 to the day); `vl_1_date` 11 months ago or less by the server's clock; `arv_start_date` 12 months ago or more; no open enrolment in programmes 9 or 4; `prev_rtc_date` is the day of the visit (came on the day given); not pregnant; no child of 24 months or less among the relationships; and reminder 10 is not on.
- Carries `action: true` and `auto_register: '334c9e98-173f-4454-a8ce-f80b20b7fdf0'`: enrol in that programme. Not drawn by the module.

```text
Patient qualifies for Differentiated Care. Viral load is <= 200 and age >= 20. Last viral load: <VL> on (<VL date>) <months since VL> months ago.
```

### 8. Viral Load Reminder (**S** 24 to 195)

The query gives a code (`needs_vl_coded`, **R** 148 to 155), **the first line that holds**, all of the **last** row but where said:

| Code | Holds when                                                                                              |
| ---- | ------------------------------------------------------------------------------------------------------- |
| 0    | `cur_arv_meds` is empty                                                                                 |
| 1    | `vl_1_date` more than 3 months ago, `vl_1` over 1000, `arv_start_date` before it                        |
| 2    | `vl_1` over 200, `vl_1_date` more than 3 months ago                                                     |
| 3    | `arv_start_date` 12 months ago or more, and `vl_2` is empty                                             |
| 4    | pregnant, or a child of 24 months or less among the relationships; and `vl_1_date` 6 months ago or more |
| 5    | the same (pregnant by the **visit** row); `vl_1` 200 or more; `vl_1_date` 3 months ago or more          |
| 6    | `arv_start_date` exactly 3 whole months ago, and no `vl_1_date`                                         |
| 7    | `cur_arv_meds` differs from `prev_arv_meds`, and that is not empty                                      |
| 8    | `vl_1` under 200, `vl_1_date` 12 months ago or more                                                     |

Then the first of these that holds is the one message. "Young" is 24 or less by the server's clock, "adult" 25 or more. `<LAST>` is `Last viral load: none`, or `Last viral load: <VL> on (<VL date>) <months since VL> months ago.`

| Shown when                                                                            | Message, as written                                                                                                                           |
| ------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| young, code 6                                                                         | `Patient requires viral load test.Patients who are between 0-24 years old and 3 months after ART initiation require a viral load test.<LAST>` |
| young, months since VL 6 or more, any code                                            | `Patient requires viral load test.Patients who are between 0-24 years old require a viral load test every 6 months. <LAST>`                   |
| young, code 2                                                                         | `Patient requires viral load test.A Patient with Viral Load that is more than 200 requires a viral load test every 3 months. <LAST>`          |
| adult, code 3, and VL over 200 with more than 3 months, or under 200 with more than 6 | `Patient requires viral load test.Patients older than 25 years and newly on ART require a viral load test after 12 months. <LAST>`            |
| adult, code 8, months since VL 12 or more                                             | `Patient requires viral load test.Patients older than 25 years and on ART for more than 1 year require a viral load test every year. <LAST>`  |
| adult, code 6                                                                         | `Patient requires viral load test.Patients older than 25 years and 3 months after ART initiation require a viral load test. <LAST>`           |
| adult, code 2                                                                         | the same words as "young, code 2"                                                                                                             |
| code 5, and gender F                                                                  | `Patient requires viral load test.A pregnant or breastfeeding patient with vl > 200 requires a viral load test every 3 months. <LAST>`        |
| code 4, and gender F                                                                  | `Patient requires viral load test.A pregnant or breastfeeding patient requires a viral load test every 6 months. <LAST>`                      |
| code 7                                                                                | `Patient requires viral load test3 months after Regimen Change done on <date of the visit>`                                                   |

When code 3 fails its second test nothing is said: **an adult a year or more on ART who never had a viral load gets no reminder.** Nor does code 1 have words of its own (below).

- **Ours: no.** [run] With results empty, only code 6 could show, and it reads the faulty `arv_start_date`. None shows on 31 March 2026. Asked for 15 June, seven patients turn on, and the choice of them follows the fault.

### 9. CD4 Reminder (**S** 197 to 317)

The code is `get_cd4_count_coded` (**R** 198 to 205), the first that holds, of the **last** row. `<SUSPECT>` is `Suspected Treatment Failure: Viral load is: <VL>.` when VL is 1000 or more, and otherwise nothing, so those messages then begin with a space.

| Code                                                                                             | And                              | Message, as written                                                                                                                                                    |
| ------------------------------------------------------------------------------------------------ | -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1: `arv_start_date` on or after 2023-04-01, and `cd4_1` empty                                    | `rtc_date` 3 months past or more | `<SUSPECT> Patient requires a baseline CD4 test and has missed clinic by more than 3 months.`                                                                          |
| 1                                                                                                | otherwise                        | `<SUSPECT> Patient requires a baseline CD4`                                                                                                                            |
| 2: `vl_1` over 1000                                                                              | CD4 more than 6 months old       | `<SUSPECT> Patient requires CD4 test. Latest CD4 is  <cd4_1>, done (<cd4_1_date>) <months> months ago.`                                                                |
| 2                                                                                                | no CD4, or this month            | `<SUSPECT> Patient requires CD4 test.`                                                                                                                                 |
| 3: `rtc_date` 3 months past or more                                                              | no `cd4_1`                       | `<SUSPECT> Patient requires a baseline CD4 test and has missed clinic by more than 3 months.`                                                                          |
| 3                                                                                                | a `cd4_1`                        | `<SUSPECT> Patient requires CD4 test. Patient missed clinic by more than 3 months. Latest CD4 is  <cd4_1>, and latest CD4 done on (<cd4_1_date>) <months> months ago.` |
| 4: on cryptococcal treatment with no end date (`flat_hiv_summary_ext`), CD4 6 months old or more | the same                         | ` Patient on cryptococcal treatment, requires CD4 test.  Latest CD4 is  <cd4_1>, done (<cd4_1_date>) <months> months ago.`                                             |

- **Ours: no.** [run] Code 1 turns on for A and not for B, who differ in a return date only. **That is the known fault and not a rule:** B's `arv_start_date` is lost to the patient before.

### 10. Viremia Program (**S** 578 to 627)

`qualifies_enhanced` (**R** 440 to 447), of the **visit** row; programme 27 is the viremia programme.

| When                                                            | Message, as written                                                                                                                  |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `vl_1` 200 or more, no open enrolment in 27                     | `The Patient’s viral load is greater than 199. Patients with viral load greater than 199 should be enrolled in the Viremia program.` |
| `vl_1` under 200, enrolled in 27                                | `The patient is eligible to return to the Standard HIV program.`                                                                     |
| enrolled in 27, `vl_1_date` 3 months ago or more, neither above | `Patient requires 3 months repeat VL`                                                                                                |

The first carries `action: true` and `auto_register: 'c4246ff0-b081-460c-bcc5-b0678012659e'`.

### 11. DNA/PCR Reminder (**S** 629 to 690)

- **Shown when** the patient is 0 to 24 months old, has an open enrolment in programme 29, and no `antibody_screen` in the laboratory table (**R** 424 to 439). Which message goes by whole months of age:

| Months   | Message, as written                                                        |
| -------- | -------------------------------------------------------------------------- |
| 0 to 2   | `HIV Exposed Infants require a DNA/PCR test at the age of 0-6 weeks.`      |
| 6        | `HIV Exposed Infants require a DNA/PCR test at the age of 6 months.`       |
| 12       | `HIV Exposed Infants require a DNA/PCR test at the age of 12 months.`      |
| 18 to 24 | `HIV Exposed Infants require an Antibody test at the age of 18-24 months.` |

It does not ask whether the DNA/PCR test was done.

### 12. DRT/DST Reminders, and 13. GeneXpert Reminders (**S** 692 to 730)

- **Shown when** the laboratory row met has a `dst_image` (12) or a `gene_expert_image` (13) (**R** 448 to 463). The date is not that row's: it is the `test_datetime` of a laboratory row on the visit's own day (**R** 372 to 376), and may be missing.

```text
New DRT/DST Image result: (collected on <date>).
New GeneXpert Image result: (collected on <date>).
```

### 14. TPT Completion Reminder (**S** 732 to 760)

- **Shown when** the **visit**'s `ipt_start_date` is more than 90 days ago with a duration of 3, or more than 180 days ago, by the server's clock; and there is no `ipt_completion_date` and no `ipt_stop_date` (**R** 464 to 471). `<6>` is 3 when the duration is 3.

```text
Patient started <6> month TPT on <ipt_start_date> and was supposed to be completed on <start plus that many months>
```

### 15. Contact Elicitation Reminder (**S** 762 to 817, 1195 to 1240)

- **First message** (`warning`; carries `action: true`, `addContacts: true`): meant for a patient with no family testing visit record. It can never be shown: see below.
- **Second** (`info`; `action: true`, `updateContacts: true`): the latest of the dates in the family testing tables (`etl.flat_family_testing_index`, `etl.flat_family_testing`) is more than 12 months ago by the server's clock.

```text
No elicitation has been done for this index, please elicit for contacts
It has been one year since last elicitation. Do you have more contacts to add?
```

### 16. OVC Transition Reminder (**S** 819 to 846)

- **Shown when** the record has an enrolment in programme `781d8768-1359-11df-a1f1-0026b9348838` with no end, and the patient is 20 or older.

```text
Patient is 20 years or older, qualifies to be transitioned out of OVC
```

### 17. Cervical Cancer Screening Reminder (**S** 1255 to 1295, **C** 8 to 50)

- **Shown when** a newest row with a VIA/VILI or HPV result is found; it is not a VIA/VILI of less than 1 year or an HPV of less than 3 years; and no answer in the record is 5276. The words say "Normal" whatever the result was. See "What looks unintended".

```text
Patient is due for a repeat cervical cancer screening test. Last test result was Normal on <date>.
```

`<date>` is read from `last_test_datetime`, a name the query does not give (it gives `test_datetime`), so as read **today's date is printed**.

### 18. Modern Contraception screening reminder (**S** 848 to 882)

- **Shown when,** of the **visit** row (**R** 495 to 502), `on_modern_contraceptive` is empty and either the method is 9510, 9511, 9734 or 9735 with `continue_on_fp` 1 and the visit is outside the 6 months after `modern_contraceptive_reporting_date`; or it is 8300 or 5279 and the visit is outside the 3 months after it. Not shown when the method has run out: over 3 years for 9510, 5 for 9511, 10 for the other two.

```text
Patient was last screened on <modern_contraceptive_reporting_date> and is due for a followup screening
```

### 19. Contraception start reminder (**S** 884 to 900)

- **Shown when all hold** (`not_on_modern_contraception`, **R** 503 to 510): aged 10 to 49 by the server's clock; `person.gender` is F; and in the **visit** row `is_pregnant` is empty, `with_pregnancy_intentions` is empty, and `contraceptive_method` is empty or none of 190, 780, 907, 6218, 6217, 5841, 6717, 6718, 6725, 8134, 5274, 8300, 5279, 5278, 5275, 5276, 6220, 6700, 6701, 9510, 9511, 9734, 9735, 10817.

```text
Female client within the reproductive age but not started on any contraception
```

- **Type** `info`: light blue, blue words, banner and pop-up alike. No action, no value, no date.
- Where the summary takes them from: `is_pregnant` **B** 1238 to 1248, `contraceptive_method` 1692 to 1701, `with_pregnancy_intentions` 1740 to 1745. **Each is emptied for a new patient before anything is carried over,** so none has the fault of the start dates.
- **Ours: yes.** See "The first slice".

### 20. Contraception discontinuation reminder (**S** 902 to 942)

- **Shown when,** from the **visit** row, the time from `modern_contraceptive_method_start_date` to the visit is over 36 months for method 9510, 60 for 9511, 120 for 9734 and 9735 (**R** 539 to 546).
- `<name>` is `3-year implant` (9510), `5-year implant` (9511), and for the other two the word `null` (**R** 531 to 538). `<expiry>` is the start plus 3, 5 or 10 years; for 9735 it is the word `undefined`, since line 937 misspells the field.

```text
Patient started <name> on <start date> and needs discontinuation since it expired on <expiry>
```

### 21. HPV Test Reminder, and 22. VIA/VILI Test Reminder (**S** 1008 to 1096)

From the newest row of `etl.flat_cervical_cancer_screening` with either result (**R** 138 to 145, 552 to 589). Years by the server's clock. The confirming conditions of 22's last two: the screening method holds 9434, 10420 or 7383, and the treatment method is 2, 3 or 4.

| Title                    | Type      | When                                     | Message, as written                                                                                                                                              |
| ------------------------ | --------- | ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `HPV Test Reminder`      | `warning` | `hpv_test_result` 1, 3 years ago or more | `Patient is due for a repeat HPV test. Last test result was Negative on <date>.`                                                                                 |
| `HPV Test Reminder`      | `danger`  | `hpv_test_result` 2                      | `HPV result is Positive (<date>). Refer the client for a confirmatory test (VIA/ Villi , Colposcopy or Pap smear).`                                              |
| `VIA/VILI Test Reminder` | `warning` | VIA/VILI result 1, 1 year ago or more    | `Patient is due for a repeat VIA/VILI test. Last test result was Negative on <date>.`                                                                            |
| `VIA/VILI Test Reminder` | `danger`  | VIA/VILI result 2, confirmed             | `Refer Client For Treatment. The Confirmatory test result was Positive (Cryotherapy, LEEP or Thermocoagulation) on <date>.`                                      |
| `VIA/VILI Test Reminder` | `danger`  | VIA/VILI result 3, confirmed             | `Refer client for Approriate Diagnosis and Treatment. The Confirmatory test result was Suspected For Cancer (Cryotherapy, LEEP or Thermocoagulation) on <date>.` |

### 23. Appointment no show risk reminder, and 24. Appointment reschedule request (**S** 944 to 1006)

From the newest prediction for the patient (**R** 74 to 97, 347 to 371), and only when it was made after the visit. `<risk>` is the predicted chance times 100, to two places.

| Title                               | Type      | When                              | Message, as written                                                                                       |
| ----------------------------------- | --------- | --------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `Appointment no show risk reminder` | `warning` | `predicted_risk` is "Medium Risk" | `Appointment no-show risk is <risk>% (generated on <date>). Please call to confirm upcoming appointment.` |
| `Appointment no show risk reminder` | `danger`  | "High Risk"                       | `Appointment no-show risk is <risk>% generated on <date>. Please call to confirm upcoming appointment.`   |
| `Appointment reschedule request`    | `ml`      | `reschedule_appointment` is "YES" | `Promised to come date is <rescheduled_date>`                                                             |

### 25. HIV Rapid Test Reminder, for patients on PrEP (**P** 36 to 89)

From the newest PrEP visit on or before the date (**Q**). Both can show at once.

| When                                                   | Message, as written                                                                                                                                                   |
| ------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `hiv_rapid_test_date` more than 90 days before the day | `Patient is due for repeat HIV test on <test date plus 90 days>. Patient on PrEP requires a HIV test after 3 months. Last HIV test done on <test date> was <result>.` |
| no `hiv_rapid_test_result`                             | `Patient requires HIV test done. Patient on PrEP for the last <days> days with no HIV test results.`                                                                  |

`<result>` is positive, negative, indeterminate, poor sample quality or unknown (**Q** 87 to 115). `<days>` counts from the enrolment, or from the first PrEP visit when the enrolment is 1900-01-01.

## The shape of the answer

For an HIV patient with a row (**T** 951 to 971; `base-mysql.report.js` 867 to 871; **S** 1101 to 1105, 1181):

```text
{
  "schemas":  { … },                    the report files themselves
  "sqlQuery": "select …",               the query as run
  "results":  { "results": [ { one row of the query } ], … },
  "result": {
    "person_id":   <number>,
    "person_uuid": "<the patient's long identifier>",
    "reminders": [
      { "message": "Female client within the reproductive age but not started on any contraception",
        "title":   "Contraception start reminder",
        "type":    "info",
        "display": { "banner": true, "toast": true } }
    ]
  }
}
```

- `action`, `auto_register`, `addContacts` and `updateContacts` stand beside `display`, only on the messages named above.
- **No row, or a hidden care status:** `"result": { "reminders": [] }`, status 200. `person_uuid` is given no value there and so drops out (**T** 973 to 976). For PrEP it is given (**T** 917 to 920).
- **A failure of the query:** status 500 (**T** 980 to 990). The module then says "Error Getting Reminders", "An error occurred while fetching patient reminders" (**M** `banner-reminders.tsx` 34 to 38).
- **The module reads only `result.reminders`, and of each `title`, `message` and `type`.** The stand-in should send `result` whole and leave out `schemas`, `sqlQuery` and `results`. The design already never sends a query's text.

## What looks unintended

What the code does, as read. For the owner to pass on or not. **Nothing here should be copied without a word.**

1. **"Pending Lab Order Result" can never be shown, and its patient may get no answer at all.** When it turns on, line 1148 of **S** joins it to `inh_reminders`, a name that exists nowhere in the file. The program stops there, and **T** 968 has nothing to catch that, so no reply is sent.
2. **The first "Contact Elicitation Reminder" can never be shown.** With no visit records found, the helper gives "nothing" (**S** 1227 to 1228), while the rule asks for a list that is there and empty (765).
3. **The cervical screening query is not held to the patient.** Its condition reads "VIA is not null **or** HPV is not null **and** this patient" (**C** 37 to 38), and "and" binds first: the newest VIA row **of any patient** can answer. Two made-up rows on MySQL 5.7: asked for the second patient, it returned the first's [run]. As a recent VIA result switches the reminder off, one recent test anywhere would switch it off for everyone. **A stand-in must not copy this.**
4. **"Overdue Viral Load Order" may never be shown.** It needs `vl_error <> 1`, and the public laboratory program writes 1 or nothing (`generate_flat_labs_and_imaging.sql` 334). "Nothing" is not "other than 1" to the database.
5. **An adult whose viral load was over 1000 more than 3 months ago gets no "Viral Load Reminder".** That is code 1 (the result being later than the regimen's start), tried first, and no message answers to it. Over 200 and up to 1000 does get one.

Smaller: the date in 17 is today's; `null` and `undefined` in 20; reminder 8's code 7 says "3 months after" and tests no months; the viral load line in 7 says "<= 200" and tests under 200; "older than 25" includes 25; `Approriate`, `Villi` and the missing space in `test3 months` are spelled so.

## The design's five rules beside AMPATH's

| Ours (part 3 of the design) | At AMPATH                                    | How it differs                                                                                                                                                                                                                                                                      |
| --------------------------- | -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Return date passed       | **None.**                                    | Nothing speaks of a return date by itself. "CD4 Reminder" mentions a missed clinic, only from 3 months and only in asking for a CD4. "Appointment no show risk reminder" looks forward, from a prediction                                                                           |
| 2. No return date recorded  | **None.**                                    |                                                                                                                                                                                                                                                                                     |
| 3. No ART regimen on record | **None.**                                    | An empty `cur_arv_meds` only switches the viral load reminder off                                                                                                                                                                                                                   |
| 4. No viral load on record  | A relative: "Viral Load Reminder", code 6    | Ours: yellow, no result more than 6 months after the first ART start. AMPATH's: red, no result and the **current** regimen begun **exactly 3** whole months ago; it falls silent in the fourth month. Another start date too (`arv_start_date`, not `arv_first_regimen_start_date`) |
| 5. Last viral load high     | A relative: "Viremia Program", first message | Ours: red, 1,000 or more. AMPATH's: gold, **200** or more and not in the viremia programme, and it tells the clinician to enrol. "Suspected Treatment Failure: Viral load is: …" at 1000 or more is only a beginning of the green "CD4 Reminder"                                    |

**All five leave the plan.** Their numbers (30 days, 6 months, 1,000) are not AMPATH's reminder numbers.

## The first slice: "Contraception start reminder"

**Why this one:**

- It reads five facts of the visit row and two of the person, all in the replica today: `is_clinical_encounter`, `encounter_datetime`, `is_pregnant`, `with_pregnancy_intentions`, `contraceptive_method`; `birthdate`, `gender`; and `patient_care_status` for step 4 of "How a reminder comes about".
- None is a column known to be faulty, and it needs no result.
- **It holds on any day.** No date is counted but age, and the visit need only be in the past. The design's difficulty with A and B (30 days on the day of loading, 31 the next) goes away: a new copy on a later day changes nothing.
- The other reminder the replica could feed today, "TPT Initiation Reminder", shows for everyone, so it could not be seen to be off.

**How it was checked** [run]. `reports/1a.sh`, `reports/4.sh --records` and `reports/2b.sh` made the replica on MySQL 5.7.44 (24 made-up patients). The query of **R** was put together from the file, its columns and joins word for word (of two columns with one name, the later), and asked for each patient with the day and the clock at 31 March 2026. The seven tables we lack were stood in **empty**. The messages' last conditions were applied by a script of this sitting; AMPATH's server program was not run.

| Patients                               | Contraception start reminder | Why                                                 |
| -------------------------------------- | ---------------------------- | --------------------------------------------------- |
| **3.2: A** (F, 39), B, E, I, L (F, 15) | **shown**                    | women of 10 to 49, not pregnant, no method recorded |
| **3.2: C** (M, 45), D, F, G, K, M, N   | not shown                    | men and boys                                        |
| **3.2: H** (F, 31)                     | not shown                    | pregnant, from her antenatal visit                  |
| 3.2: J (F, 9)                          | not shown                    | too young: she is ten on 1 April 2026               |
| 3.1: A, G, I, J (F, 11)                | shown                        | as 3.2's A; A and I answered "none" (1107)          |
| 3.1: B, D, F, H; E (F, 8)              | not shown                    | men; too young                                      |
| 3.1: C                                 | no row that day              | first seen on 1 April; shown from then              |

- **To show the owner: A has it, C has not, and H, a woman of the same age range, has not.** B no longer differs from A.
- **The edge of ten, as AMPATH's arithmetic has it:** age is read from a count of days and lags on the birthday itself: 9 on the tenth birthday, 10 the day after [run]. In the same way a woman is still 49 on her fiftieth.
- **What AMPATH's screen would show for A is three lines, not one:** "TPT Initiation Reminder" (red), "CD4 Reminder" (green), "Contraception start reminder" (blue), in that order, by the query over our replica. The slice shows one of them. The page "What this is" must say which reminders the demonstration works out, and that a chart without a line is not a chart AMPATH would leave empty.
- **What to know about the words:** they say "not started on any contraception" where the table holds no method. For A the made-up record holds no answer. That is AMPATH's rule as it stands.
- **Not checked:** the site's own five patients (another backend); the module drawing this message; the antenatal visit under kind 10 (it was built last as 265; by reading, 10 alone also counts as pregnant, **B** 1242).

**After it, in order of what each needs:** 6 "TPT Initiation Reminder" with its guard and a made-up patient who has begun TPT ([line 3.4's](moh-731/starting-tpt.md) A would do); 18, 20, 5 and 14 with a made-up patient each (5 and 14 after the TPT start date is mended); then, once results arrive and the laboratory table and enrolments are there, 10, 1, 8 and 9. The last two also wait for `arv_start_date`.

## What must change in the design, so that only predefined reminders are shown, word for word

Nothing was edited. By part of [`chart-from-the-replica.md`](../design/chart-from-the-replica.md):

| Where                                            | Change                                                                                                                                                                                                                                                                                                                                    |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| In short; part 3's options                       | "Both, in that order" becomes AMPATH's rules only. The rules are known; their source is this page                                                                                                                                                                                                                                         |
| Part 2, the shape                                | `title` and `message` exactly as here: no "(demonstration rule)", no "Our rule, not AMPATH's. Not clinical advice." `type` one of AMPATH's five, `ml` included. The evidence may stay in the `o4` part, which the module does not read; its `ours: true` becomes AMPATH's file, line and commit                                           |
| Part 2, what is sent when there is nothing       | An empty list, as AMPATH's. **No table built: status 500,** as AMPATH's server answers a failed query, so that the module's own notice shows and nothing reads as "none"                                                                                                                                                                  |
| Part 2, the login                                | It must also read `person_id`, `uuid`, `birthdate` and `gender` of the replica's person table, and nothing more of it. Today's design lets it read the summary only                                                                                                                                                                       |
| Part 3, the form of a rule                       | A rule takes two rows (the newest clinical visit, the last row) and the person, not the summary's rows alone. **"The sentences state facts and do not tell anyone what to do" falls:** AMPATH's do                                                                                                                                        |
| Part 3, the five; the pairs; results; two faults | The five go, with their pairs and their guidelines. The table of columns against the faults is made again for AMPATH's reminders ("Ours today" above is a beginning). "A rule speaks only where it can judge" stays as our silence, never as added words                                                                                  |
| Part 4, the always-there line                    | **Out of the reminders list.** It is not a reminder of AMPATH's. Where it goes is the question below                                                                                                                                                                                                                                      |
| Part 4, the day counted as of                    | AMPATH uses the date in the address for some rules and the server's clock for others. For the first slice it makes no difference. "As of the day of the copy" can stay, listed as a difference                                                                                                                                            |
| Part 4, when the command is run again            | For this slice a later copy is harmless; `reports/chart.sh` need not stop for it. The shifted dates are still needed so that no visit lies in the future                                                                                                                                                                                  |
| Part 5, the mockups                              | States 1, 2, 3 and 5 are drawn again. 1: patient A, one light blue line, AMPATH's words. 2: several of AMPATH's in **AMPATH's order** and not by colour. 3: patient C, no line. 5, 5b, 5c: without lines of ours in the module's style. State 4 stands. The pop-up of a `danger` reminder is dark red with white words, unlike its banner |
| Part 7                                           | The slice, its tests (A, B, C, E, H, I, J, L; a patient with no row; a hidden care status) and step 1's checks are for this reminder. "Rule 1" goes                                                                                                                                                                                       |
| Part 10, Question 1                              | Answered: read, with one file not shown                                                                                                                                                                                                                                                                                                   |
| Part 12                                          | "Whether the alerts at AMPATH rest on the summary table at all": they do, with the additions listed here                                                                                                                                                                                                                                  |

**The ten scenarios of part 8:**

| #   | Change                                                                                                                                                                                                                                                 |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | Patient **A**. On a light blue line: "**Contraception start reminder:** Female client within the reproductive age but not started on any contraception". The same words pop up at the bottom right and go by themselves. No date and no visit is named |
| 2   | Patient **C** has no line; nor has **H**, who is pregnant. Nothing says "No reminder for this patient". The sentence on later copies goes                                                                                                              |
| 3   | The line on what the reminders rest on is not one of the reminders. Said again once its place is chosen                                                                                                                                                |
| 4   | "Every reminder's own words say that the rule is ours" goes: the words are AMPATH's. That the server is a stand-in on made-up data is said outside the reminders, and the "What this is" page lists which predefined reminders are worked out          |
| 5   | Stands, for patient A                                                                                                                                                                                                                                  |
| 6   | An old copy is said in the place chosen for 3, not as a yellow reminder                                                                                                                                                                                |
| 7   | With no table, the module's own error notice shows. A patient with no HIV visit has no line, as at AMPATH                                                                                                                                              |
| 8   | Stands, for patient A                                                                                                                                                                                                                                  |
| 9   | Stands                                                                                                                                                                                                                                                 |
| 10  | Stands                                                                                                                                                                                                                                                 |

**The question this leaves for the owner: where does the chart say that the data is made up, and how old the copy is?** AMPATH's module can draw reminders and nothing else.

- _A small module of ours, one plain grey line at the top of the chart, unlike a reminder in colour and shape._ The reminders are then purely AMPATH's, and the age is on every chart. It is one more thing to build.
- _The site's own header or "What this is" page only._ Nothing to build on the chart; but an old copy is then not said where the reminder is read.

**Recommended: the first.** Without it the screen would show AMPATH's words over old data and not say so.

## What I am unsure of

- **Whether AMPATH's server runs this code.** It is the newest public commit; what is installed is not public.
- **All of it is read by one agent in one pass.** Only the query was run, over 24 made-up patients whose missing tables were empty. No message was drawn by the module.
- **Two columns of the query share a name twice over** (`ipt_start_date`, `ipt_completion_date`). I take the later one, of the **visit** row, to win, as is usual for the database library; not tried. Reminders 5 and 6 rest on it.
- **What the programme numbers stand for.** 9, 4, 27 and 29 are named here only as far as the words of the reminders tell.
- **Whether other AMPATH screens add alerts of their own.** Only the chart's reminders were looked for.

## What was not shown

| File in `AMPATH/etl-rest-server`      | Why, by counts only                                                                                                                                                                                                                          |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `service/openmrs-rest/obs.service.js` | 381 lines, 12,800 bytes. "mock" and its like: 0. A name beside an identifier or date: 0. A date of birth: 0. **A long number in quotation marks: 1.** Deleted unread. It fetches the identifiers sent to the laboratory systems (reminder 4) |

Seventeen other files of that repository were tested in the same way, every count was 0, and they were read in whole or in part. No test, sample, upload or settings file was fetched. Nothing met looked like a real person's data. Nothing fetched from AMPATH is kept in this repository.
