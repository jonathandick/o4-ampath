# The sorting of the form checker's warnings, as built

Built to ruling B2 of `specs/form-checker-rulings.md` (second sitting), with C1 and C3 (third sitting). The checks: `sorting-checks.md` and `fc24-changed-for-sorting.md`. The sorted view is the default, as the project owner approved, and `--all` prints every warning whole.

## What changed

- **The data.** The reader's warnings that have one cause and one sentence are one fault for a form, with every place, `facts.count`, and at each place the rule quoted there. `meets` comes from the ruling's table by cause; `enginesReading` marks the last shelf. Certain faults and faults against the dictionary are never folded.
- **The words.** Four shelves and "Probably meant"; three places on the first two shelves, one line on the others; the result line says the places and how many may mislead; the table has one column more.
- **The checks.** The 20 sorting checks and `fc24-same-faults` and `fc24-counts` are green and off the pending list. In the same commit the two holds, `fc24-same-faults-before-sorting` and `fc24-counts-before-sorting`, were removed, and nothing else in any check was changed. A comment there still says "the two checks above"; it was left.

## Over the 125 files

|                         | Before | After |
| ----------------------- | -----: | ----: |
| Certain                 |    737 |   737 |
| Against the 2020 export |     50 |    50 |
| Warnings (faults)       |  1,686 |   374 |
| Warnings' places        |        | 1,691 |
| Lines of default words  | 18,430 | 7,853 |

No form's result, no certain fault, no fault against the export and no note changed.

## Chosen in building, where the ruling says nothing

- Where folded findings are worded differently (a name, a figure, `===` or `!==`), the fault's `what` keeps each wording once, joined by `Also:`, so nothing the reader said is lost. The short view shows the first. Over the 125 files 37 warnings have more than one wording, and the longest `what` is 1,310 characters.
- A folded warning's `mend` and setting are kept the same way.
- With `--all`, each place of a folded warning has its rule on a line under it.
- A warning that would say "does not open" is put on the first shelf.

## For whoever lands this

The fourth sitting (D3 of the rulings) puts the sorting **last**: after batch 3 and a sitting that counts the totals again. It was not yet on `main` when this was built. `fc31-totals` holds 1,686 warnings as places and `fc32-table` holds the table's counts; both are now running checks, so a later change that moves those figures on this code will turn them red until they are counted again.

## One large form, before

`node engine/packages/forms/bin/check-form.mjs "forms/files/poc clinical encounter form v1.4.json" --dictionary engine/harness/forms-dictionary/ampath-dictionary.json`: 775 lines. The first 30:

```text
Form check: POC Clinical Encounter Form v1.4 (version 1.4)
File: poc clinical encounter form v1.4.json
Checked against: the 2020 export. Not the form owner's own dictionary.
Result: certain faults: 54 certain faults, 1 fault against the 2020 export, 55 warnings. Not changed: this tool never edits a form.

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

420 lines. The first 30:

```text
Form check: POC Clinical Encounter Form v1.4 (version 1.4)
File: poc clinical encounter form v1.4.json
Checked against: the 2020 export. Not the form owner's own dictionary.
Result: certain faults: 54 certain faults, 1 fault against the 2020 export, 10 warnings (55 places), 4 of them may mislead a user or lose what was entered. Not changed: this tool never edits a form.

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

The first 30 lines are certain faults, so only the result line differs. Its warnings, from `WARNINGS` to `NOTES`:

```text
WARNINGS

May mislead a user or lose what was entered
1. "Provider:": The id "encProvider " has a space at its end or start; it is kept exactly. (1 place)
   Where: page "Visit Details", section "Encounter Details", id encProvider , at /pages/0/sections/0/questions/1
2. "Facility transferring in from:": its list is not kept on this server, so it takes no answer and the place is not recorded. (and in other words) (2 places)
   Where: page "Visit Details", section "Patient Details", id healthFacility, at /pages/0/sections/1/questions/11
   Where: page "Patient Management", section "Management Plan", id admitToLocation, at /pages/3/sections/9/questions/19/questions/1
3. The hide works out the same whatever is entered: it is always yes, so the thing is never shown. (2 places)
   Where: page "Patient History", section "Complaints and History of complaints", id regimenDate, at /pages/1/sections/0/questions/24
   Where: page "Patient Management", section "Diagnosis", id notEstablishedDeliveryModel, at /pages/3/sections/2/questions/14
4. The answers that make the question required are joined by commas as one text, so none can match; it never fires, as today. (2 places)
   Where: page "Patient Management", section "Diagnosis", id pedWhoCriteria, at /pages/3/sections/2/questions/6
   Where: page "Patient Management", section "Diagnosis", id __sq5ELJr7p, at /pages/3/sections/2/questions/8

Shown badly
1. "Patient's adherence on TB preventive therapy:": The rule asks for the last visit's value of concept 3a69cfcf-f129-4702-a8dd-d061d2a16b9d with a second value, so the lookup can never find a value (2 times in this rule). The rule: _.isEmpty(HD.getObject('prevEnc').getValue('3a69cfcf-f129-4702-a8dd-d061d2a16b9d','ebfdb93a-9292-4245-9a27-0faf49545720')) ? undefined : HD.getObject('prevEnc').getValue('3a69cfcf-f129-4702-a8dd-d061d2a16b9d','ebfdb93a-9292-4245-9a27-0faf49545720') (1 place)
   Where: page "Patient History", section "Complaints and History of complaints", id adherenceOnTbProphy, at /pages/1/sections/0/questions/44/questions/0

Nothing a user sees
1. The rule works out the same whatever is entered: it is never yes. (10 places)

How O4 reads this form (nothing to mend; for the record)
1. The rule compares a tick-box list with one answer by `===`: read as "the list holds that answer". Differs from today, where it is never true. (and in other words) (34 places)
2. "LMP:": `allowFutureDate` is not read: read as meant it would accept a date in the future. It does nothing today. (1 place)
3. The section "PEP Type of Exposure" is written as a group. Its questions are saved outside any group, as today. (1 place)
4. "Appointments:": the button is read and not acted on; it is done from the patient's chart. (1 place)
```
