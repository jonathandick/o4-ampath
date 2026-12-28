# The forms in use that fail the count: whose fault each one is

28 December 2026, on main at `e67bc5c`. Made-up patients only, on the engine's test server, reset
just before. Nothing was fixed: no product code, check, list or form file was changed.

## The answer

The count fills every form in use that opens, saves it and reads it back. **42 of 62 pass and 20
fail** (72 forms are in use; the 10 that do not open are not looked at here).

| Verdict                                            | Forms | Of them HIV |
| -------------------------------------------------- | ----- | ----------- |
| **A** The form file is defective                   | 12    | 4           |
| **B** The engine lacks something the form asks for | 1     | 0           |
| **C** Cannot tell                                  | 0     | 0           |
| **T** None of the three: the fault is in our test  | 7     | 4           |

- **Building every B would turn one form green**, the pre-operation checklist, and only if the test
  dictionary is mended for it too (cause T2 below). So: **43 of 62**. With the engine work alone the
  count stays at 42.
- **No HIV form is waiting on the engine.** Of the 8 HIV forms that fail, 4 have a defect in the
  file and 4 fail only because of how the test fills them in.
- **T was added to the three verdicts asked for.** These 7 saved once the test's own fault was
  taken away, so calling them A, B or C would be wrong.

**Note, later on 28 December 2026.** The figures above, and the table below, are the run at `e67bc5c`.
**The count is now 50 of 62, and 12 fail** (`engine/README.md`; `engine/e2e/forms-count/failing.json`).
The 12 are rows 1 to 12. Rows 13 to 20 pass: the test's own faults were mended, and B1, the time of day,
is built (row 13). So nothing under "B" or for rows 13 to 20 under "T" is still to be done to turn those
forms green. What a form of rows 1 to 12 fails on today is what `failing.json` says, which for some is not
the message below (row 7's "older message" is one). The forms of rows 1 to 4 have since been taken off the
site's list, and `forms/SOURCE.md` now lists the faults of rows 1 to 12.

## How to read this

- **HIV form** means a form on the site's list, `forms/forms.json`.
- **Message** is what the count printed. Where a second fault was hiding behind the first, it is
  marked "behind it".
- **How the verdicts were tested.** In a throwaway copy of the engine and the forms, the suspect
  questions were taken out, or the test's way of answering was changed, and the count run again.
  Every one of the 20 then saved and read back. None of those changes is in the repository.
- **The dictionary is our test copy** (`engine/harness/forms-dictionary/ampath-dictionary.json`),
  mostly from AMPATH's 2020 export. Nothing was checked against AMPATH's server of today.
- A "concept" is the dictionary entry an answer is filed under.

## One row for each form

| #   | Form and version                             | HIV | Message                                                                                                                                                                                                                                                                               | Verdict | Evidence                                                                                                                                                                                                                                                                            |
| --- | -------------------------------------------- | --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Cancer screening v1.1                        | Yes | The server refuses what is entered at “Cervical cancer screening test/examination result:”: its concept takes no answer.                                                                                                                                                              | **A**   | `currentVia` files its result (Negative, Positive, Suspicious) under "VISUAL INSPECTION WITH ACETIC ACID", which names a procedure and holds no value. The form also uses it as a choice of screening method. Choosing VIA requires a result, so **a VIA screen cannot be saved**.  |
| 2   | Mental health screening v1.5                 | Yes | The server refuses what is entered at “Have you ever felt you should cut down on drinking?”: its concept takes no answer.                                                                                                                                                             | **A**   | `cutDown` files Yes/No under "REDUCE ALCOHOL USE", which holds no value. Required when the patient drinks, so **no drinker's screening can be saved**.                                                                                                                              |
| 3   | Pre-exposure prophylaxis (PrEP) initial v1.4 | Yes | “Medically eligible to start PrEP:” takes none of the answers tried: Patient's HIV test marked as positive, therefore should not be enrolled to PrEP. Behind it: the server refuses “Kidney disease:”: its concept takes no answer. Also behind it: “… set as the value of boolean …” | **A**   | `kidney`, "Kidney disease:", files Yes/No under "RENAL DISEASE", which holds no value. The first message and the last are the test's (T1, T3). See also the question for the owner below on a positive HIV test.                                                                    |
| 4   | PrEP follow-up v1.4                          | Yes | “PrEP plan:” takes none of the answers tried: Patient HIV test results marked as positive. Therefore PrEP status can only be discontinue. Behind it: the same two as row 3.                                                                                                           | **A**   | The same `kidney` question. The PrEP plan rule is sound (Discontinue is the fourth choice; the test tries three).                                                                                                                                                                   |
| 5   | ANC initial v1.0                             | No  | The server refuses what is entered at “Urine microscopy:”: its concept holds a list of answers. So too “Hepatitis B prophylaxis:” (its concept takes no answer).                                                                                                                      | **A**   | `urineMiscroscopy` is a text box on a list-of-answers concept. `hpvProphy`, a list of two drugs, is filed under "FOURTH POLYMERASE CHAIN REACTION", which takes no answer. Already listed in `forms/SOURCE.md`.                                                                     |
| 6   | ANC return v1.0                              | No  | As row 5.                                                                                                                                                                                                                                                                             | **A**   | As row 5.                                                                                                                                                                                                                                                                           |
| 7   | PNC initial v1.0                             | No  | As row 5 (the failing list still gives an older message, about the TB treatment plan).                                                                                                                                                                                                | **A**   | As row 5.                                                                                                                                                                                                                                                                           |
| 8   | PNC return v1.1                              | No  | As row 5.                                                                                                                                                                                                                                                                             | **A**   | As row 5.                                                                                                                                                                                                                                                                           |
| 9   | Mental health screening v1.4                 | No  | As row 2.                                                                                                                                                                                                                                                                             | **A**   | As row 2.                                                                                                                                                                                                                                                                           |
| 10  | Newborn admission v1.0                       | No  | The server refuses what is entered at “Duration of fever?” (1): its concept holds a list of answers.                                                                                                                                                                                  | **A**   | `durationOfFever` is a number box on "FEVER DURATION, CODED", which takes a choice. Required when the baby has fever, so **no febrile newborn's admission can be saved**.                                                                                                           |
| 11  | Maternity labour and delivery v1.0           | No  | “Duration of labour (Total hours):”: Save is held: must be at most 96. Behind it: must be a whole number.                                                                                                                                                                             | **A**   | `durLabour` is worked out as all the hours and minutes divided by 60, so it has a fraction, but "LENGTH OF LABOR IN HOURS" takes whole numbers only. Required, so **a labour with odd minutes cannot be saved**. The "96" message is the test's (it entered 48 hours twice).        |
| 12  | Post mortem v1.0                             | No  | The test backend has no “Cadre:”, which the form names. Behind it: this form can keep one provider only, so the answer to “Signed by:” cannot be kept; and the server refuses “Police station:”: its concept holds a list of answers.                                                 | **A**   | `signedBy` is a second "provider of this visit" question with no role to tell it from "Provider:". `policeStation`, a text box, uses the concept the MNCH clinical forms use for "MNCH Program:" (ANC or PNC). The first message is the test's (T2).                                |
| 13  | Pre-operation checklist v1.0                 | No  | The test backend has no “SURGICAL SAFETY SIGN-IN VERIFICATION ITEMS” and no “URINALYSIS RESULTS, FREE TEXT”. Behind it: the server refuses “Time Done” and “Time emptied:”: its concept holds a time of day.                                                                          | **B**   | `timeDone` and `timeEmptied` say `"rendering": "date"` with `"datePickerFormat": "timer"`, on time-of-day concepts. The form asks for a time; the engine ignores `"timer"` and draws a date. The first message is the test's (T2). **Since built: this form now passes the count.** |
| 14  | Adult return v2.1                            | Yes | “TB Treatment plan:” takes none of the answers tried: Patient marked as on TB Prophylaxis. Therefore cannot start TB treatment.                                                                                                                                                       | **T**   | T1. The test ticked "on prophylaxis" and "on treatment" together, then could not return to the answer that had become right.                                                                                                                                                        |
| 15  | Paediatric return v2.1                       | Yes | As row 14.                                                                                                                                                                                                                                                                            | **T**   | T1. Already saved by hand in the browser (`reopened-forms-look.md`).                                                                                                                                                                                                                |
| 16  | Youth return v2.2                            | Yes | As row 14.                                                                                                                                                                                                                                                                            | **T**   | T1.                                                                                                                                                                                                                                                                                 |
| 17  | Mental health review v1.1                    | Yes | “TCA:” takes none of the answers tried: Return to clinic date should be greater than the encounter date.                                                                                                                                                                              | **T**   | T1. The test offers only past dates and today for a return date. The rule is right.                                                                                                                                                                                                 |
| 18  | Non-communicable disease encounter v1.1      | No  | “Treatment supporter contact number:” takes none of the answers tried: Enter a valid phone number, with an optional country code.                                                                                                                                                     | **T**   | T1. The test offers a sentence and "30". Worth telling the owner: the number is filed under "ADDRESS OF TREATMENT SUPPORTER". It saves, but under the wrong name.                                                                                                                   |
| 19  | Surgical safety checklist (sign in) v1.0     | No  | The test backend has no “SURGICAL SAFETY SIGN-IN VERIFICATION ITEMS”, which the form names.                                                                                                                                                                                           | **T**   | T2. Passed once the test could load the concept. The server also took "haemoglobin" and "platelets" as ticks.                                                                                                                                                                       |
| 20  | Surgical safety checklist (sign out) v1.0    | No  | As row 19.                                                                                                                                                                                                                                                                            | **T**   | T2.                                                                                                                                                                                                                                                                                 |

## B: the engine work, by cause

There is one, and it affects no HIV form.

| Cause                                                                                  | Forms it turns green                                  | Where it would go                                                                                                                                                                                                      | Size  |
| -------------------------------------------------------------------------------------- | ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- |
| **B1. A "date" question marked `timer` on a time-of-day concept is not drawn as time** | 1: pre-operation checklist (row 13), together with T2 | The form reader, `engine/packages/forms/src/reader/read.ts`: make it the time-of-day kind of question, which the engine already has. `datePickerFormat` is listed in `key-table.ts` as acted on, but nothing reads it. | Small |

Eight form files use `timer`. Whoever builds this should look at all eight, as some may use it on a
date with a time.

## T: the test's own faults

Not asked for, but each is a cause a builder could take. HIV forms first.

| Cause                                                                                                                                                                                                                        | Forms it turns green                                                 | Where                                      | Size  |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- | ------------------------------------------ | ----- |
| **T1. How the test answers.** It tries only the first three choices, never goes back, offers no future date and no phone number.                                                                                             | 5: rows 14 to 18 (4 HIV). Rows 3, 4 and 11 need it too, once mended. | `engine/e2e/forms-count/support/answer.ts` | Small |
| **T2. What the test loads into its server.** It leaves out three dictionary entries the server refuses or that have no kind of answer.                                                                                       | 2: rows 19 and 20. Rows 12 and 13 need it too.                       | `engine/harness/forms-count-concepts.mjs`  | Small |
| **T3. Some yes/no concepts are already on the test server as true/false** (family planning, in school, drug side effects), against the project's ruling to load them as lists (`engine/specs/o4-forms-s5-amendment.md`, Q4). | None alone. Rows 3 and 4 need it, once mended.                       | The test data loaded before the count      | Small |

The answering rule is part of a check, so changing it is a change to what the count holds, not only
a repair.

**T3 matters beyond the test.** A real server must be set so that its own "true" and "false" are the
Yes and No the forms send. Otherwise it refuses these questions on many forms. Whether AMPATH's
server is set so is not known.

## For the forms' owner

Rows 1 to 12 are not worked around. `forms/SOURCE.md` already has the faults of rows 5 to 8. **The
others are not yet on its list**, and this page does not add them: rows 1, 2 (and 9), 3 (and 4),
10, 11 and 12.

One more question for the owner, on **PrEP initial v1.4**: when the HIV test is Positive,
`medicalEligible`, "Medically eligible to start PrEP:", is still required and refuses both Yes and
No. The form cannot then be saved at all, so the positive result is not recorded through it. Is that
meant?
