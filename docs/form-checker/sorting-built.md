# The sorting of the form checker's warnings, as built

Built to ruling B2 of `specs/form-checker-rulings.md` (second sitting), with C1 and C3 (third sitting). The checks: `sorting-checks.md` and `fc24-changed-for-sorting.md`. The sorted view is the default, as the project owner approved, and `--all` prints every warning whole.

## What changed

- **The data.** The reader's warnings that have one cause and one sentence are one fault for a form, with every place, `facts.count`, and at each place the rule quoted there. `meets` comes from the ruling's table by cause; `enginesReading` marks the last shelf. Certain faults and faults against the dictionary are never folded.
- **The words.** Four shelves and "Probably meant"; three places on the first two shelves, one line on the others; the result line says the places and how many may mislead; the table has one column more.
- **The checks.** The 20 sorting checks and `fc24-same-faults` and `fc24-counts` are green and off the pending list. In the same commit the two holds, `fc24-same-faults-before-sorting` and `fc24-counts-before-sorting`, were removed, and nothing else in any check was changed. A comment there still says "the two checks above"; it was left.

## Over the 125 files

Landed on `main` as brief 5 (fifth sitting, E6, with F2, F4 and F5), after batches 3 and 4, the mends and the recount (`recount.md`). "Before" is `main` at 83b8db0.

|                             | Before |  After |
| --------------------------- | -----: | -----: |
| Certain                     |    737 |    737 |
| Against the 2020 export     |     50 |     50 |
| Warnings (faults)           |  2,044 |    732 |
| Warnings' places            |  2,702 |  2,702 |
| Warnings on the first shelf |        |    515 |
| "Probably meant"            |      7 |      7 |
| Lines of default words      | 21,576 | 11,167 |
| Lines with `--all`          |        | 15,440 |

No form's result, no certain fault, no fault against the export and no note changed. Shared concepts are never cut, so they are now a large part of the default words.

## Chosen in building, where the ruling says nothing

- Where folded findings are worded differently (a name, a figure, `===` or `!==`), the fault's `what` keeps each wording once, joined by `Also:`, so nothing the reader said is lost. The short view shows the first. Over the 125 files 37 warnings have more than one wording, and the longest `what` is 1,310 characters.
- A folded warning's `mend` and setting are kept the same way.
- With `--all`, each place of a folded warning has its rule on a line under it.
- A warning that would say "does not open" is put on the first shelf.
- A shared concept is printed whole, as before, on whichever shelf it is (rule 5 and C1).
- A place for an answer says which answer after the question's line (F5).
- Under `--server`, the folded words say "the server" where the reader says "the dictionary file", as the unfolded ones do on `main`.

## One large form, before

`node engine/packages/forms/bin/check-form.mjs "forms/files/poc clinical encounter form v1.4.json" --dictionary engine/harness/forms-dictionary/ampath-dictionary.json`: 1029 lines. The first 30:

```text
Form check: POC Clinical Encounter Form v1.4 (version 1.4)
File: poc clinical encounter form v1.4.json
Checked against: the 2020 export. Not the form owner's own dictionary.
Result: certain faults: 54 certain faults, 1 fault against the 2020 export, 86 warnings. Not changed: this tool never edits a form.

CERTAIN
1. Does not open: "Other (specify):"
   Kind:  reader (the reader's cause H4)
   Where: page "Visit Details", section "Patient Details", id otherChronicIllness, at /pages/0/sections/1/questions/6
   Key:   pages.sections.questions.validators.failsWhenExpression
   What:  The rule reaches outside what a rule may do: `myValue.trim(…)` is not a helper in the vocabulary. The rule: ((typeOfService !== 'a89c2cae-1350-11df-a1f1-0026b9348838' && typeOfService !== '5771e408-a5e5-402b-9f29-b76106dfc71a' && typeOfService !== 'e8ec4f6b-ed6c-4d5f-8228-7e52b109ca12') && typeOfService !== 'eb111184-414f-40ae-b8f0-8d52116de72a' && hasChronicIllness === 'a899b35c-1350-11df-a1f1-0026b9348838' && !isEmpty(chronicIllnesses) && chronicIllnesses.indexOf('a8aaf3e2-1350-11df-a1f1-0026b9348838') !== -1) && (isEmpty(myValue) || myValue.trim().length === 0)
   Why:   The engine holds a form that has this in it: the form does not open until it is mended.
   Mend:  Correct the rule.
2. Does not open: "Complaint:"
   Kind:  reader (the reader's cause H5)
   Where: page "Patient History", section "Complaints and History of complaints", id cOmplaIntField, at /pages/1/sections/0/questions/0/questions/0
   Key:   pages.sections.questions.validators.failsWhenExpression
   What:  The rule tests a list or text (`length`) on coded, which has no row in the meaning tables. The rule: !((typeOfService === 'a89c2cae-1350-11df-a1f1-0026b9348838' || typeOfService === '5771e408-a5e5-402b-9f29-b76106dfc71a' || typeOfService === 'e8ec4f6b-ed6c-4d5f-8228-7e52b109ca12') || typeOfService === 'eb111184-414f-40ae-b8f0-8d52116de72a') && (arrayContainsAny(['a899e0ac-1350-11df-a1f1-0026b9348838'], myValue) && myValue.length > 1)
   Why:   The engine holds a form that has this in it: the form does not open until it is mended.
   Mend:  Correct the rule.
3. Does not open: "Specify other complaints:"
   Kind:  reader (the reader's cause H5)
   Where: page "Patient History", section "Complaints and History of complaints", id OtherSpecificComplaints, at /pages/1/sections/0/questions/0/questions/1
   Key:   pages.sections.questions.validators.failsWhenExpression
   What:  The rule tests a list or text (`indexOf`) on coded, which has no row in the meaning tables. The rule: (!(((typeOfService === 'a89c2cae-1350-11df-a1f1-0026b9348838' || typeOfService === '5771e408-a5e5-402b-9f29-b76106dfc71a' || typeOfService === 'e8ec4f6b-ed6c-4d5f-8228-7e52b109ca12') || typeOfService === 'eb111184-414f-40ae-b8f0-8d52116de72a') || (hasChronicIllness !== 'a899b35c-1350-11df-a1f1-0026b9348838')) && !isEmpty(chronicIllnesses) && chronicIllnesses.indexOf('a890a96a-1350-11df-a1f1-0026b9348838') !== -1) && (((tbVisitType === 'ab202fa8-ad2b-487d-83f8-991f8fa109a1' || tbVisitType === 'a8a4812e-1350-11df-a1f1-0026b9348838') && (!isEmpty(cOmplaIntField) && cOmplaIntField.indexOf('a8aaf3e2-1350-11df-a1f1-0026b9348838') !== -1)) && (isEmpty(myValue)))
   Why:   The engine holds a form that has this in it: the form does not open until it is mended.
   Mend:  Correct the rule.
4. Does not open: "Specify other complaints:"
   Kind:  reader (the reader's cause H5)
   Where: page "Patient History", section "Complaints and History of complaints", id OtherSpecificComplaints, at /pages/1/sections/0/questions/0/questions/1
```

## The same, after

674 lines. The first 30:

```text
Form check: POC Clinical Encounter Form v1.4 (version 1.4)
File: poc clinical encounter form v1.4.json
Checked against: the 2020 export. Not the form owner's own dictionary.
Result: certain faults: 54 certain faults, 1 fault against the 2020 export, 41 warnings (147 places), 35 of them may mislead a user or lose what was entered. Not changed: this tool never edits a form.

CERTAIN
1. Does not open: "Other (specify):"
   Kind:  reader (the reader's cause H4)
   Where: page "Visit Details", section "Patient Details", id otherChronicIllness, at /pages/0/sections/1/questions/6
   Key:   pages.sections.questions.validators.failsWhenExpression
   What:  The rule reaches outside what a rule may do: `myValue.trim(…)` is not a helper in the vocabulary. The rule: ((typeOfService !== 'a89c2cae-1350-11df-a1f1-0026b9348838' && typeOfService !== '5771e408-a5e5-402b-9f29-b76106dfc71a' && typeOfService !== 'e8ec4f6b-ed6c-4d5f-8228-7e52b109ca12') && typeOfService !== 'eb111184-414f-40ae-b8f0-8d52116de72a' && hasChronicIllness === 'a899b35c-1350-11df-a1f1-0026b9348838' && !isEmpty(chronicIllnesses) && chronicIllnesses.indexOf('a8aaf3e2-1350-11df-a1f1-0026b9348838') !== -1) && (isEmpty(myValue) || myValue.trim().length === 0)
   Why:   The engine holds a form that has this in it: the form does not open until it is mended.
   Mend:  Correct the rule.
2. Does not open: "Complaint:"
   Kind:  reader (the reader's cause H5)
   Where: page "Patient History", section "Complaints and History of complaints", id cOmplaIntField, at /pages/1/sections/0/questions/0/questions/0
   Key:   pages.sections.questions.validators.failsWhenExpression
   What:  The rule tests a list or text (`length`) on coded, which has no row in the meaning tables. The rule: !((typeOfService === 'a89c2cae-1350-11df-a1f1-0026b9348838' || typeOfService === '5771e408-a5e5-402b-9f29-b76106dfc71a' || typeOfService === 'e8ec4f6b-ed6c-4d5f-8228-7e52b109ca12') || typeOfService === 'eb111184-414f-40ae-b8f0-8d52116de72a') && (arrayContainsAny(['a899e0ac-1350-11df-a1f1-0026b9348838'], myValue) && myValue.length > 1)
   Why:   The engine holds a form that has this in it: the form does not open until it is mended.
   Mend:  Correct the rule.
3. Does not open: "Specify other complaints:"
   Kind:  reader (the reader's cause H5)
   Where: page "Patient History", section "Complaints and History of complaints", id OtherSpecificComplaints, at /pages/1/sections/0/questions/0/questions/1
   Key:   pages.sections.questions.validators.failsWhenExpression
   What:  The rule tests a list or text (`indexOf`) on coded, which has no row in the meaning tables. The rule: (!(((typeOfService === 'a89c2cae-1350-11df-a1f1-0026b9348838' || typeOfService === '5771e408-a5e5-402b-9f29-b76106dfc71a' || typeOfService === 'e8ec4f6b-ed6c-4d5f-8228-7e52b109ca12') || typeOfService === 'eb111184-414f-40ae-b8f0-8d52116de72a') || (hasChronicIllness !== 'a899b35c-1350-11df-a1f1-0026b9348838')) && !isEmpty(chronicIllnesses) && chronicIllnesses.indexOf('a890a96a-1350-11df-a1f1-0026b9348838') !== -1) && (((tbVisitType === 'ab202fa8-ad2b-487d-83f8-991f8fa109a1' || tbVisitType === 'a8a4812e-1350-11df-a1f1-0026b9348838') && (!isEmpty(cOmplaIntField) && cOmplaIntField.indexOf('a8aaf3e2-1350-11df-a1f1-0026b9348838') !== -1)) && (isEmpty(myValue)))
   Why:   The engine holds a form that has this in it: the form does not open until it is mended.
   Mend:  Correct the rule.
4. Does not open: "Specify other complaints:"
   Kind:  reader (the reader's cause H5)
   Where: page "Patient History", section "Complaints and History of complaints", id OtherSpecificComplaints, at /pages/1/sections/0/questions/0/questions/1
```

The first 30 lines are certain faults, so only the result line differs. The first 40 lines from `WARNINGS`:

```text
WARNINGS

May mislead a user or lose what was entered
1. "Provider:": The id "encProvider " has a space at its end or start; it is kept exactly. (1 place)
   Where: page "Visit Details", section "Encounter Details", id encProvider , at /pages/0/sections/0/questions/1
2. A wrong or lost record: "TB visit type:"
   Kind:  shared-concept
   Where: page "Visit Details", section "Patient Details", id tbVisitType, at /pages/0/sections/1/questions/5
   Where: page "Visit Details", section "Patient Details", id hivVisitType, at /pages/0/sections/1/questions/8
   Where: page "Visit Details", section "Patient Details", id prepVisitType, at /pages/0/sections/1/questions/14
   Where: page "Visit Details", section "Patient Details", id pepVisitType, at /pages/0/sections/1/questions/15
   What:  4 questions are saved with one concept (a89ff9a6-1350-11df-a1f1-0026b9348838).
   Why:   The record keeps only the concept, so an answer may be shown again under another of these questions, and a report cannot tell which was asked.
   Mend:  Give each question a concept of its own. Nothing, if only one of them is ever asked.
3. A wrong or lost record: "Other (specify):"
   Kind:  shared-concept
   Where: page "Visit Details", section "Patient Details", id otherChronicIllness, at /pages/0/sections/1/questions/6
   Where: page "Visit Details", section "Patient Details", id occupationOther, at /pages/0/sections/1/questions/17
   Where: page "Patient History", section "Past Medical & Surgical history", id hospReason, at /pages/1/sections/2/questions/2
   Where: page "Patient History", section "Family Social history", id otherRiskAssessment, at /pages/1/sections/3/questions/3
   Where: page "Patient History", section "Pediatric History", id otherNeonatal, at /pages/1/sections/4/questions/14
   Where: page "Patient History", section "Pediatric History", id milestoneDelayed, at /pages/1/sections/4/questions/16
   Where: page "Patient History", section "Pediatric History", id milestoneRegressed, at /pages/1/sections/4/questions/17
   Where: page "Patient History", section "Immunization", id missedImmunizations, at /pages/1/sections/5/questions/2
   Where: page "Patient History", section "Sexual and Reproductive History", id otherFeMale, at /pages/1/sections/8/questions/19
   Where: page "Patient History", section "Sexual and Reproductive History", id otheRmaLe, at /pages/1/sections/8/questions/23
   Where: page "Patient History", section "Sexual and Reproductive History", id stiScreeningFindings, at /pages/1/sections/8/questions/25
   Where: page "Patient History", section "PrEP Transit / Transfer In", id sourceFacility, at /pages/1/sections/9/questions/0
   Where: page "Patient Examination", section "System Examination", id musculoskeletalFindingNotes, at /pages/2/sections/1/questions/6
   Where: page "Patient Examination", section "TB classification", id otherReferralReason, at /pages/2/sections/3/questions/4
   Where: page "Patient Management", section "Plan", id q25OtherToxicity, at /pages/3/sections/4/questions/10
   Where: page "Patient Management", section "Plan", id otherPjpPlan, at /pages/3/sections/4/questions/31
   Where: page "Patient Management", section "Plan", id otherToxo, at /pages/3/sections/4/questions/34
   What:  17 questions are saved with one concept (a8a06fc6-1350-11df-a1f1-0026b9348838).
   Why:   The record keeps only the concept, so an answer may be shown again under another of these questions, and a report cannot tell which was asked.
   Mend:  Give each question a concept of its own. Nothing, if only one of them is ever asked.
4. "Facility transferring in from:": its list is not kept on this server, so it takes no answer and the place is not recorded. (and in other words) (2 places)
   Where: page "Visit Details", section "Patient Details", id healthFacility, at /pages/0/sections/1/questions/11
   Where: page "Patient Management", section "Management Plan", id admitToLocation, at /pages/3/sections/9/questions/19/questions/1
5. A wrong or lost record: "Past ARV regimens used (PrEP / HBV / PEP):"
```
