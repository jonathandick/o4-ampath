> Read from the code by an agent. Not confirmed by anyone who knows the report. It may only warn.

# MOH 731, read from AMPATH's code: index

24 Dec 2026; this page and the pages of lines 3.1 and 3.2 put right on 25 Dec 2026 ([pages-mended.md](../steps/pages-mended.md)). For each line of the report: what it means, the facts it needs, and made-up patients with the answer the code would give. What these pages are and how they were made is in [the README](../README.md). What was flagged on 24 Dec is listed once in [for-the-reports-team.md](for-the-reports-team.md); what was found on 25 Dec is not yet there, and is worded for it in [pages-mended.md](../steps/pages-mended.md). The kinds of visit are kept as plain data in [`kinds-of-visit.json`](kinds-of-visit.json).

| Line (as the code names it)                                                            | Number in the code   | Page                                                                     | Made-up patients, for a machine                 |
| -------------------------------------------------------------------------------------- | -------------------- | ------------------------------------------------------------------------ | ----------------------------------------------- |
| 3.1 Starting ART                                                                       | HV03-01 to HV03-014  | [starting-art.md](starting-art.md)                                       | `starting-art.patients.json`                    |
| 3.2 Currently on ART                                                                   | HV03-015 to HV03-028 | [currently-on-art.md](currently-on-art.md)                               | `currently-on-art.patients.json`                |
| 3.3 TB Screening: Screened for TB_<15, Screened for TB_15+                             | HV03-029, HV03-030   | [tb-screening.md](tb-screening.md)                                       | `tb-screening.patients.json`                    |
| 3.4 Starting TPT: Start TPT_<15, Start TPT_15+                                         | HV03-031, HV03-032   | [starting-tpt.md](starting-tpt.md)                                       | `starting-tpt.patients.json`                    |
| 3.5 Differentiated Service Delivery: Established, Not Established, Community, Facility | HV03-033 to HV03-036 | [differentiated-service-delivery.md](differentiated-service-delivery.md) | `differentiated-service-delivery.patients.json` |
| 3.6 Nutrition and HIV                                                                  | HV03-037 to HV03-060 | [nutrition-and-hiv.md](nutrition-and-hiv.md)                             | `nutrition-and-hiv.patients.json`               |

**Not done**, with the name the code gives each: 1.1 HIV Tests (HV01-01 to HV01-05); 1.2 HIV Positive Results (HV01-06 to HV01-18, HV01-47, HV01-48); 1.3 No. Initiated on PrEP (HV01-19 to HV01-31); 1.4 No. on PrEP Diagnosed with STI (HV01-32 to HV01-44); 1.5 No. Seroconverted while on PrEP (HV01-45, HV01-46); 2.1 Known Positive at 1st ANC and Maternal HIV Testing (HV02-01 to HV02-09); 2.2 HIV Positive Results (HV02-10 to HV02-13); 2.3 Maternal HAART (HV02-14 to HV02-16); 2.4 HBV Screening at ANC (HV02-19 and after); 2.5 Adolescent girls and young women (HV02-21 to HV02-28); 2.6 Infant Prophylaxis (HV02-29 to HV02-31); 2.7 Infant Feeding (HV02-32 and after); 5 Post Exposure Prophylaxis (HV05-01 to HV05-04). The 2023 folder holds no file for a section 4. These lines rest on other tables than section 3 does, and each needs its own first reading.

## Where each sentence was read

Tags in square brackets give the file and its lines. All public.

- **[N …]** `AMPATH/etl`, `etl-scripts/stored-procedures/build_flat_hiv_summary.sql`, commit `f2c02d9` (**the newer HIV summary**: one row per visit record). The public evidence points to this one as the one in use ([step 2b](../steps/2b.md)); nobody at AMPATH has said so. This page and the pages of lines 3.1 and 3.2 follow it.
- **[S …]** the same folder, `generate_hiv_summary_v15_12.sql`, same commit (**the older HIV summary**). Kept beside [N …]; where the two differ the sentence says so. **The pages of lines 3.3 to 3.6 still cite this one alone and have not been read against the newer.**
- **[M …]** the same folder, `generate_hiv_monthly_report_dataset_v1_4.sql`, same commit (the monthly dataset: one row per patient per month). One file, run after either summary.
- **[R …]** `AMPATH/etl-rest-server`, under `service/moh-731/ver-2023/`, commit `0321a07` (the report definition, "Ver. July 2023"). Read on 24 Dec 2026, and not again since.
- **[O …]** `AMPATH/etl-rest-server`, under `app/reporting-framework/json-reports/moh-731-report/aggregations/`, commit `0321a07` (an older definition of the same line).
- **Forms:** `AMPATH/openmrs-content-amrs`, commit `136a9ba`, as held unchanged in this repository under `forms/files/` (125 files). A form names a concept by a long identifier and the code by a number; the two are tied through the public 2020 dictionary export, `engine/harness/forms-dictionary/`.

**Two marks**, used on this page and those of 3.1 and 3.2:

- **Read:** the words of the program say so. No patient has shown it.
- **Read and run:** the words say so, and a made-up patient turns on it, and AMPATH's programs, run unchanged on that patient's records ([steps 2](../steps/2.md) and [2b](../steps/2b.md)), gave what the sentence says. The patient is named. Letters A to H on this page are [line 3.2's](currently-on-art.md). Run is not confirmed: the replica is not shown equal to what AMPATH runs.

All made-up patients are for the month of **March 2030** (month end 31 March 2030). They are invented; no record of any person was opened. They were run with every date moved back four years.

## Two rules every one of these lines rests on

Each page repeats them in one sentence and points here.

### Which visit stands for the month

- **The summary reads only visit records whose kind (encounter type) is on a list.** Newer: 48 numbers, and kind 186 unless the kind of whole visit is 80 or 104. [N 357–358] Older: 40 numbers, 186 among them. [S 314] The newer adds 214, 218, 220, 225, 226, 243, 253, 265 and 266. **Read and run** for the adult return kind, 2 (A to G), and for the antenatal form's kind taken as 10 or as 265 (H: read by the newer under both, by the older only as 10); the rest read.
- **Some of those kinds are "clinical".** Newer: 34 numbers. [N 334] Older: 30. [S 297] The newer adds 225, 226, 265 and 266. Under both, kind 186 is clinical too when the kind of whole visit is recorded and is not 24, 25, 80 or 104. [N 335; S 298] The newer has a further condition for kind 158 [N 336], which decides nothing: 158 is already on its list. **Read and run** as above.
- The lists themselves, with what is known of each number and each form's identifier, are in [`kinds-of-visit.json`](kinds-of-visit.json). **The antenatal form's number is unknown.**
- **Some records are left out whatever their kind:** those where "child's current HIV status" (5303) is answered exposure, negative or unknown, or "patient care status" (9082) is "HIV negative, no longer at risk". [N 359–360; S 315–316] **Read.** So are all records of a person carrying a certain mark (attribute 28 set to "true"); what the mark means the code does not say. [N 272–277; S 234–239] **Read.**
- For each patient and each month, the monthly dataset takes the one clinical visit that is the patient's last on or before the month's end. [M 817–821] **Read and run: A to H.** The month's last day counts whole: a visit at any time on it is in the month. [M 819–820] **Read.**
- **Several records on one day:** our own programs follow two rules the project owner decided on 27 December 2026, for every line. Records that are not clinical come first in their day, whatever the hour; of two clinical visits the later by the clock is taken, and at the same clock time the one saved later. They are on [line 3.2's page](currently-on-art.md#the-order-of-records-within-a-day), with where AMPATH's program does otherwise.
- Every fact is that visit's own answer or, where the visit did not answer, one carried forward from the patient's earlier records. How it is carried is stated with each fact: the return date below; the regimen [N 806; S 645]; the date ART began [N 921; S 760]; the last TB screening [N 1327; S 1162]; the start of TB preventive treatment [N 1348; S 1182]. The last two are read only here, for lines 3.3 and 3.4.

### Who is "active" at the month's end

Tried in this order; the first that fits is the status. [M 341–350]

1. **Dead**, if the date of death is before the first day of the month. [M 342] **Read and run: G,** whose April row is "dead" and March row "active".
2. **Transferred out**, by two rules on the transfer-out date; see below. [M 344–345] **Read.**
3. **Active**, if the month's end is **no more than 30 days after the return date**. [M 346] **Read and run: A** (30 days) **and B** (31).
4. **Defaulter**, from 31 to 90 days after it. [M 347] **Read and run: B** (31), and H's June row (89).
5. **Lost to follow-up**, over 90 days. [M 348] **Read and run:** A's May row (91).

- Where the visit has no return date, the visit's date plus 30 days is used in its place. [M 346] **Read and run: C and D.**
- **How days are counted.** Whole days, rounded down, from the due moment to the midnight that begins the month's last day. [M 346] A return date is held as a day alone (`flat_tables/flat_obs_v1.3.sql` 120, 162, 217), so it counts from midnight. **Read and run: A and B.** "Visit plus 30 days" keeps the visit's time of day. **Read;** C and D do not turn on it (they come out the same at any hour), N of line 3.2 does.
- The time of day is the one the database holds. Which clock AMPATH's database keeps, the code does not say.

### The return date

The visit's own "return to clinic date" (concept 5096). [N 444–447; S 548] **Read and run: A, B, E, F, G, H.** Where a visit recorded none, **the two programs differ:**

- **Newer:** the visit takes the return date of the patient's most recent earlier **clinical** visit that recorded one, **even if that date has already passed.** If there is none, it has no return date. It is made in two passes over the records in order of time: the first notes each record's own date and, beside it, the last date a clinical visit gave [N 439–456]; the second puts the noted date where a record's own is missing [N 466–478]; the summary then takes it as it is [N 709–712]. **Read.** Patient I of line 3.2 turns on it.
- **Older:** the visit keeps the previous record's date, that record being of any kind, only if the date is still after this visit; otherwise it has none, and visit plus 30 days is used. [S 547–551] **Read.**

They part for a patient who comes late, after the return date has passed, and is given no new one. By the older they are due 30 days from that visit; by the newer they were due on the old date, and may be a defaulter on the day they are seen.

If one visit holds two return dates, the first in the visit's text is taken [N 445; S 548], and the program does not say which that will be. **Read.**

### The date of death

The first of these that is there: [N 739–749; S 578–588, the same words]

1. the death date on the person's record; [N 740; S 579] **read and run: G.** If the record says dead and gives no date, there is no date of death, and the rest is not looked at. **Read.**
2. a "date of death" answer (1570); [N 741; S 580] **read**
3. **the date of a visit that records a death**, only where no earlier record has given one. Such a visit is one with: [N 742–747; S 581–586] **read**
   - any answer to "death reported by" (1734) or "cause for death" (1573); or
   - the answer "deceased" (159) to "patient care status" (9082), to "outcome at end of tuberculosis treatment" (6206), or to 1733 (a number our dictionary does not name).
   - Kind of visit 31 is also named, but it is on neither program's list of kinds read, so it never counts.

A date from 2 or 3 is known from the record that gives it onward, so it counts only if that record is no later than the month's visit; and that record need not be clinical.

### Transferred out

**Read,** not run: no made-up patient is a transfer. What the code does, as read, under both programs unless said:

- **Only a patient with a record of kind 116 (named "transfer form" in one of AMPATH's files, `calculated_tables/labs_and_imaging_v2.6.sql` 11) after the month's visit and before their next clinical visit can be "transferred out".** Both status rules compare the transfer-out date with that record's date, and where there is no such record neither can be met. [M 344–345; N 2182–2193; S 1729–1740]
- So **answering "Transfer care to other centre" (1285) at a visit does not by itself make the status "transferred out"**: the patient stays active or not by the return date.
- With such a record (the last, if several), and no transfer answered at the month's visit, the transfer-out date is:
  - older: the day of that record [S 1891]; the patient is transferred out from the month after it. [M 344]
  - newer: the same, if the return date is not after that record or there is none [N 2383]; otherwise the return date plus 28 days [N 2383], and then the patient is transferred out once the month's last day is past that date [M 345], that is, from 29 days after the return date.
- With such a record **and** a transfer answered at the month's visit (newer: 1285 with one of four answers, 1596 "patient transferred out", or 9082 with one of five [N 2353–2359]; older: the last two only, for its pattern for 1285 matches no answer that has a value [S 1872–1878]) and no later clinical visit:
  - older: the date is the visit's own return date. [S 1889]
  - newer: the date is made from a return date that **is not the patient's own**. The program names a value left over from an earlier pass (`@cur_rtc_date`) and not the patient's column (`cur_rtc_date`), so it is the return date of the last record of the last patient in the same batch. [N 2379–2380; the value was last set at N 709–712] Read twice; not run. It looks like a slip of one character.

Step 2b took lines 2370 to 2374 of the newer program for its transfer-out rule. They are inside a comment (lines 2368 to 2376); the rule in force is lines 2378 to 2386.

### Things in these two rules that look unintended (what the code does; not corrected)

- **A patient who dies during the month is still "active" for that month**, if the return date allows. Death counts only from the following month. [M 342] **Read and run: G.**
- **A return date that has passed is kept when a later visit records none.** Newer only. [N 439–478, 709–712] **Read.**
- **A transfer answered on a form is not enough to be "transferred out",** and with a transfer record the newer program may use another patient's return date. [M 344–345; N 2379–2380] **Read.**
- **Visit date plus 30 days is counted from the visit's time of day; the return date from midnight.** So a patient seen at 10:00 on 29 January 2030 with no return date is 30 whole days late on 31 March and is active, where a return date of 28 February gives 31 days and a defaulter. [M 346] **Read.** (The second half run: B.)
- **Visit kind 34 is on the list of clinical kinds but not on the list of kinds the summary reads**, so it can never be a clinical visit. [N 334, 357; S 297, 314] **Read.**
- **A status of "unknown"** is given when none of the rules fits; I could not find a case that reaches it. [M 349]
- **The procedure is named v1_4, calls its table version "v1.0", and deletes from a table named v1_2.** [M 1, 8, 221]

## What I could not determine, for every line

- **Which HIV summary program AMPATH runs.** The pages of 3.1 and 3.2 follow the newer because the monthly program reads fifteen columns that only the newer makes, and because its public history is the later. That is evidence, not an answer; the question is in [for-the-reports-team.md](for-the-reports-team.md).
- **Which definition is served.** The server's code brings in both the "Ver. July 2023" definitions and the older folder; they are not the same for 3.3, 3.4, 3.5 and 3.6. These pages follow the 2023 files and say where the older ones differ. There is a third set as well, also headed "MOH 731 (Ver. July 2023)", under `app/reporting-framework/json-reports/` (files named `moh-731-2023-…`, read by `app/reporting-framework/hiv/moh-731-2023.report.js`); I did not read it.
- **What makes the "frozen" table.** The report reads `etl.hiv_monthly_report_dataset_frozen` [R art/art-monthly-base.json 9]; the procedure writes another table. What copies one to the other is in neither repository.
- **Which form saves under which kind of visit.** A form names its kind by a long identifier; the code uses a number. The tie is in AMPATH's database. Four are tied by name (adult and paediatric, initial and return: 1 to 4); the antenatal form's is unknown, and so is every other.
- **Which concept number is which form question, for the lines after 3.4.** The first four pages were tied through a concept dictionary. The pages for 3.5 and 3.6 had none: their form questions were found by their wording only, and each page says so.
