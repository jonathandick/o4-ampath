> Read from the code by an agent. Not confirmed by anyone who knows the report. It may only warn.

# MOH 731, line 3.5: Differentiated Service Delivery

## 1. The line as the code has it

"MOH 731 (Ver. July 2023) 3.5 Differentiated Service Delivery, HV03-033 Established and HV03-034 Not Established" [R tb-tpt-dsd/dsd-established-aggregate.json 5] and "HV03-035 Community and HV03-036 Facility" [R tb-tpt-dsd/dsd-community-facility-aggregate.json 5]. Four cells, made by two separate counts that do not start from the same patients.

**Where each sentence was read.** Tags in square brackets give the file and its lines. All public, read 24 Dec 2026, never run.

- **[S …]** `AMPATH/etl`, `etl-scripts/stored-procedures/generate_hiv_summary_v15_12.sql`, commit `f2c02d9` (the HIV summary: one row per visit record).
- **[M …]** `AMPATH/etl`, `etl-scripts/stored-procedures/generate_hiv_monthly_report_dataset_v1_4.sql`, commit `f2c02d9` (the monthly dataset: one row per patient per month).
- **[R …]** `AMPATH/etl-rest-server`, under `service/moh-731/ver-2023/`, commit `0321a07` (the report definition, "Ver. July 2023").
- **[O …]** `AMPATH/etl-rest-server`, under `app/reporting-framework/json-reports/moh-731-report/aggregations/`, commit `0321a07` (an older definition of the same line).
- **Forms:** `AMPATH/openmrs-content-amrs`, commit `136a9ba`, as held unchanged in this repository under `forms/files/` (125 files). A form names a concept by a long identifier and the code by a number. **For this page I had nothing that ties the two**, so the form questions below were found by their wording only.

All made-up patients are for the month of **March 2030** (month end 31 March 2030). They are invented; no record of any person was opened.

## 2. What it means

The month's visit and the meaning of **active** are in [the index](index.md): the patient's last clinical visit on or before the month's end; active means not dead before the month, not transferred out, and the month's end no more than 30 days after the return date (visit date plus 30 where there is none). [M 341–350, 817–821]

### Established and Not Established (HV03-033, HV03-034)

- The patients looked at are those of line 3.2: **active** and **on ART** at the month's end, at the report's locations, whose person record is not voided. [R tb-tpt-dsd/dsd-established-base.json 301, 305, 309, 314, 319]
- For each, the code reads two answers saved **at the month's visit itself**, and at no other visit: the latest answer to concept 12108, and the latest answer to concept 12127. Voided answers are left out. [R tb-tpt-dsd/dsd-established-base.json 23, 31, 39]
- **Established (HV03-033):** the answer to 12108 is 12106. [R tb-tpt-dsd/dsd-established-base.json 125]
- **Not Established (HV03-034):** [R tb-tpt-dsd/dsd-established-base.json 133]
  - if the month's visit saved neither 12108 nor 12127: **counted**;
  - if it saved either: counted when 12108 is answered 12107, or 12127 is answered 9070 or 12266.
- Nothing carries an answer forward from an earlier visit. [R tb-tpt-dsd/dsd-established-base.json 31, 39]
- There is no split by age or sex. [R tb-tpt-dsd/dsd-established-aggregate.json 22–34]
- The same file makes five more counts for a summary screen, which are not cells of the ministry's form: "recorded as not established", "not categorized", and the on-ART patients split by model. [R tb-tpt-dsd/dsd-established-base.json 5, 138–149, 241–260]

### Community and Facility (HV03-035, HV03-036)

- The patients looked at are **everyone who has ever had a service delivery model saved at the report's locations**, on or before the month's end. The count does not ask that the patient be active, on ART, or alive. [R tb-tpt-dsd/dsd-latest-obs.json 41–59; R tb-tpt-dsd/dsd-community-facility-base.json 195–200]
- A model is an answer saved under concept 11931, 11932 or 10988. Voided answers and voided patients are left out. [R tb-tpt-dsd/dsd-latest-obs.json 41, 45, 49]
- For each patient the single latest such answer is taken, by its date and time, and among equals the one saved last. [R tb-tpt-dsd/dsd-latest-obs.json 32]
- **Community (HV03-035):** that answer is saved under 11932, or is 10988 answered 11932, 10993, 11937 or 11936. [R tb-tpt-dsd/dsd-community-facility-base.json 151]
- **Facility (HV03-036):** that answer is saved under 11931, or is 10988 answered 11931, 10991, 10992, 11940, 11938, 10989 or 10990. The file's description names 10989 as standard care and 10990 as fast track care. [R tb-tpt-dsd/dsd-community-facility-base.json 5, 159]
- A latest answer that fits neither is in neither cell. [R tb-tpt-dsd/dsd-community-facility-base.json 151, 159]
- A person whose record is voided is left out. [R tb-tpt-dsd/dsd-community-facility-base.json 200]

## 3. The facts it needs, and the form questions that supply them

Found by wording, not by number (see section 1). The count is of the 125 files in `forms/files/`.

| Fact                              | Concept in the code                    | Form question that looks like it                                                                                                                              | In how many of the 125 forms |
| --------------------------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| Established or not                | 12108, answers 12106 and 12107         | "Patient categorization:" or "Patient establishment categorization:", answers "Established", "Not Established"; required; hidden under a condition on most forms | 18                           |
| A second sign of not established  | 12127, answers 9070 and 12266          | not found by wording                                                                                                                                          | not known                    |
| Service delivery model            | 10988                                  | "Service delivery model:", answers "Facility", "Community"; required, shown under a condition                                                                 | 12                           |
| Facility model                    | 11931                                  | "Facility ART refill model:" (fast track, facility ART distribution group), "Facility standard care:", "Facility model:"                                      | 13                           |
| Community model                   | 11932                                  | "Community model:", "Community ART refill model:" (five community models)                                                                                     | 13                           |
| Everything line 3.2 needs         | see [currently-on-art.md](currently-on-art.md) |                                                                                                                                                       |                              |

On AMPATH's adult return form v2.1 (`forms/files/poc adult return encounter form v2.1.json`): "Patient categorization:" is required and always shown; "Service delivery model:", "Facility ART refill model:" and "Community model:" are shown under conditions. The same form has "DSD plan:" with the answers "Continue in DSD" and "Exit from DSD"; no rule on this page reads it. The medication refill form v1.6 has "Community ART refill model:" and, by its wording, no categorization question.

## 4. What looks unintended (what the code does; not corrected)

- **A patient whose month's visit did not answer the categorization question is counted as Not Established.** The answer is read from that one visit only. A patient categorized as established in February, whose last visit in March was on a form without the question (or with it hidden), is Not Established for March. [R tb-tpt-dsd/dsd-established-base.json 31, 133]
- **A patient can be counted in both cells.** Established looks only at 12108. Not Established also looks at 12127. A visit that answers 12108 as established and 12127 as 9070 or 12266 is in both. [R tb-tpt-dsd/dsd-established-base.json 125, 133]
- **A patient can be in neither cell.** A visit that saved 12127 with some other answer, and no 12108, is in neither; so is a 12108 answer other than the two named. The two cells together need not equal line 3.2. [R tb-tpt-dsd/dsd-established-base.json 125, 133]
- **Community and Facility count patients who are dead, transferred, lost or not on ART.** The only conditions are a model saved at the locations on or before the month's end, and a record that is not voided. The file's own description says "on ART or not". [R tb-tpt-dsd/dsd-established-base.json 5; R tb-tpt-dsd/dsd-latest-obs.json 41–59]
- **A model once saved is counted every month after, for good.** Nothing ends it: not "Exit from DSD", not a later answer of Not Established. Only a newer model answer replaces it. [R tb-tpt-dsd/dsd-latest-obs.json 32, 53]
- **A model saved at another facility is not seen.** The latest answer is the latest at the report's locations; a patient moved to a community model elsewhere stays under the old model here. And one patient can be counted at two facilities. [R tb-tpt-dsd/dsd-latest-obs.json 58]
- **So Community plus Facility is a different crowd from Established plus Not Established.** A reader of the form would expect the four cells to describe the same patients.
- **The patient's age in the list of names is their age today, not at the month's end.** It does not change a count. [R tb-tpt-dsd/dsd-community-facility-base.json 130]
- **The list of names takes the two patient numbers from identifier kinds 28 and 45 in one file, and from a table of identifiers in the other.** It does not change a count. [R tb-tpt-dsd/dsd-community-facility-base.json 85, 93; R tb-tpt-dsd/dsd-established-base.json 108, 113]

### Where the older definition differs

- **Established:** the older file reads the two answers from another table of the visit's answers as text, not the latest saved answer; the rules on the answers are the same. [O established-base.json 63, 71]
- **Community and Facility:** the older file has no step that keeps one latest answer per patient, does not leave out voided answers, and does not count 10989 and 10990 as facility. By my reading it counts answers, so a patient with three saved answers is three. [O community-facility-base.json 50, 58, 66–80]

## 5. Made-up patients (March 2030)

All are adults, active and on ART at 31 March 2030, seen at the one facility the report is run for, unless said.

| Patient | The facts                                                                                                                                                          | Counted in March 2030?                           | Why                                                                                         |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------ | ------------------------------------------------------------------------------------------- |
| A       | Seen 10 Mar 2030; "Patient categorization" answered "Established"; "Service delivery model" answered "Facility", fast track; return date 10 Jun 2030                | **Yes**, HV03-033 Established and HV03-036 Facility | Both answers are at the month's visit                                                    |
| B       | Seen 10 Mar 2030; categorization answered "Not Established"; no model ever saved; return date 7 Apr 2030                                                           | **Yes**, HV03-034 Not Established                | In neither Community nor Facility: no model on record                                       |
| C       | Seen 10 Feb 2030, "Established". Seen again 12 Mar 2030 on a form with no categorization question; return date 12 Apr 2030                                         | **Yes**, HV03-034 Not Established                | The month's visit is 12 Mar; it saved no answer, and no answer is counted as not established |
| D       | Seen 10 Feb 2030, "Established"; return date 10 Mar 2030; no visit in March                                                                                        | **Yes**, HV03-033 Established                    | The month's visit is the February one; 31 Mar is 21 days after the return date: active      |
| E       | Seen 10 Mar 2030; categorization "Established", and concept 12127 answered 9070 at the same visit; return date 10 Apr 2030                                         | **Yes**, HV03-033 Established and HV03-034 Not Established, by my reading | Each cell has its own test; this visit passes both                  |
| F       | "Community model" saved on 4 May 2028. Died 9 Sep 2029                                                                                                             | **Yes**, HV03-035 Community                      | The community count does not ask whether the patient is alive, active or on ART             |
| G       | Seen 10 Mar 2030, "Established"; return date 10 Apr 2030. "Service delivery model" first answered, "Community", on 1 Apr 2030                                      | **Yes**, HV03-033 Established                    | The model is dated after the month's end, so neither Community nor Facility in March        |
| H       | "Community model" saved here in 2029. Since January 2030 seen at another facility, where "Facility ART refill model" was saved on 3 Mar 2030. Report run for here  | **Yes**, HV03-035 Community                      | Only answers saved at the report's locations are read; here the latest is the community one. Not in HV03-033 or HV03-034 here: the month's visit is at the other facility |

## 6. What I could not determine

- The items at the foot of [the index](index.md).
- **Which form questions concepts 12108, 12127, 10988, 11931 and 11932 are.** Section 3 is by wording. If "Service delivery model:" is not 10988, the table is wrong.
- **What concept 12127 and its answers 9070 and 12266 are**, and so whether patient E can happen.
- **What the answers 10991, 10992, 10993, 11936, 11937, 11938 and 11940 are.** By their place in the rules they are kinds of facility and community model; I did not find their names.
- **Whether a visit on the medication refill form is ever the month's visit.** If it is a clinical kind of visit, patient C is common: every refill visit would make the patient Not Established.
- **Whether the older Community and Facility count is of answers or of patients.** I read the older file's conditions, not how its result is summed.
