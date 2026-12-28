# Forms engine: a fault of the form is told, and nothing is saved round it (issues 8 and 9)

24 Dec 2026. Written before the build, for the forms architect to review afterwards. It restates four rows: S9-Ma (`specs/o4-forms-s9-amendment.md`) and S10-Ga, S10-Ca and S10-Cb (`specs/o4-forms-s10-amendment.md`). Where those pages differ from this one on these rows, this one holds.

**The rule** (the project owner, 24 Dec 2026, the decisions record): a form with a fault in its own design is not saved at all; the specific error is shown for the user to report; the entry engine offers no way round. Two entries of that day there name the eleven checks that change. The rulings behind the rows are in the design note, section 22k, item 3.

## The rows

| Row    | Example                                                                                                                                                      | What must be true                                                                                                                                                                                                                                                                                                   |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S9-Ma  | ANC initial v1.0, "Hepatitis B prophylaxis" answered, saved                                                                                                  | The server refuses, and nothing is recorded. The question is named (words 1), and at it are words 2 and nothing else. The answers are kept                                                                                                                                                                          |
| S10-Ga | "Urine microscopy" (ANC initial v1.0) answered with a text; "Time Done" (pre-operation checklist) with a date; "Duration of fever?" (newborn admission v1.0) | The same, in the same words, whatever kind of answer the server wanted and whatever it says the listed answers are                                                                                                                                                                                                  |
| S10-Ca | Inpatient discharge v1.0, sent to another facility, "Name of facility" answered                                                                              | The form opens, the question is asked and can be answered, and nothing is said at it before Save. Save sends nothing. The question is named (words 3), and at it are words 4 and nothing else. The answers are kept. Not answered, the form is as before: held as required if it is asked, saved if it is not asked |
| S10-Cb | Post-mortem v1.0, "Signed by" answered                                                                                                                       | The same, with "provider" for "place" (words 5). Not answered, the form saves as before, with the provider at the top                                                                                                                                                                                               |

**Note, 28 December 2026, on S10-Ga and words 1.** For an edit of a saved encounter the save is not one
request. The answers go first and a new date or place goes last and alone, and the saving function
refuses a request that holds both (`docs/forms/shape-refused.md`, at the top of the repository). So
where the server refuses an answer on an edit, the screen reads the encounter and says what it shows;
it does not take for granted that nothing was recorded (`docs/misses.md`, entry 1, there too). No check
here opens a saved form to hold S10-Ga on an edit.

- **No way round is told, anywhere on the panel, before Save or after:** not to clear, empty or leave out the answer, not to save the rest, not to write it in the notes or on paper, not to choose another.
- **An answer that is taken away is an ordinary empty question.** The form then saves, if nothing requires that question. The engine does nothing special there and does not suggest it (section 22k, item 3, which keeps it as no way round).
- **Refused at Save, not at opening.** A patient who is not sent elsewhere is discharged on inpatient discharge v1.0 as before.
- **What a clinic loses, told to the owner before his yes:** a patient sent to another facility cannot be discharged on that form until its file is mended. "Name of facility" is required there, so empty it is held, and answered it is refused.
- **S10-Gb is dropped.** It gave better words to the advice, and there is no advice now.

## The words

| #   | Where                             | Words                                                                                                                                                  |
| --- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | Above the buttons, S9-Ma, S10-Ga  | Not saved. Nothing was recorded. The server refused “Hepatitis B prophylaxis”. Your answers are still here. _(as today)_                               |
| 2   | At the question, S9-Ma, S10-Ga    | The server does not take an answer here. Tell your administrator.                                                                                      |
| 3   | Above the buttons, S10-Ca, S10-Cb | Not saved. Nothing was recorded. This form cannot keep an answer to “Name of facility”. Your answers are still here. Tell your administrator.          |
| 4   | At the question, S10-Ca           | This form can keep one place only, so this answer cannot be kept. Tell your administrator.                                                             |
| 5   | At the question, S10-Cb           | This form can keep one provider only, so this answer cannot be kept. Tell your administrator.                                                          |
| –   | Gone                              | "Clear this answer to save the rest, write the medicine in the notes"; "the one at the top. What you choose here is not saved. Write it in the notes." |

Words 2 are today's with the two clauses of advice taken out, as section 22k rules. They say "an answer here" and not "this answer", because on these questions no other answer would be taken either. The label is as the form writes it; its own last colon may stay.

## The hooks

None is new. Words 1 and 3 are `[data-o4-outcome="notSaved"]`; words 2, 4 and 5 are the one `[data-o4-refusal]` at the question, read out with its box. `[data-o4-not-kept]` is drawn nowhere.

## The screens

Text mockups. Boxes, colours and places are those of mockups S9 107 and S10 117, unchanged.

```
ANC Initial Visit v1.0
  Urine microscopy
  [ no growth                          ]  (marked as refused)
  The server does not take an answer here. Tell your administrator.

  Not saved. Nothing was recorded. The server refused “Urine microscopy”.
  Your answers are still here.
                                              [ Discard ] [ Save ]
```

```
Inpatient Discharge v1.0: before Save
  Referred to?          [ Another Health Facility  v ]
  Name of facility *    [ Made-up Ward             v ]
                                              [ Discard ] [ Save ]

after Save
  Name of facility *    [ Made-up Ward             v ]  (marked as refused)
  This form can keep one place only, so this answer cannot be kept.
  Tell your administrator.

  Not saved. Nothing was recorded. This form cannot keep an answer to
  “Name of facility”. Your answers are still here. Tell your administrator.
                                              [ Discard ] [ Save ]
```

Post-mortem v1.0 is the second, with "Signed by" and "provider".

## What this assumes of the backend

Nothing new. That the server refuses the answers of S9-Ma and S10-Ga, whole, was tried when those rows were written (sprint 9's trial 1; sprint 10's trials) and is held by `s9-Ma-refused` and `s10-Ga-refused`. For S10-Ca and S10-Cb nothing reaches the server.

## The checks

Eleven that were green, changed by the owner's leave, by name; each is pending until the build. Two that were never green, `s10-screen-Gb-answer` and `s10-Gb-medicines`, go with S10-Gb.

| Check                                                          | Now requires                                                                                                                                                                                 |
| -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `s9-screen-Ma`; `s10-screen-Ga-text`, `-Ga-date`, `-Ga-number` | Words 1 and 2, each whole; no way round anywhere on the panel; nothing recorded; the answers kept. For all but the number, which is required: taken away, the form saves, as before          |
| `s10-screen-Gb-medicine`                                       | The same words when the server says that every listed answer is a medicine                                                                                                                   |
| `s10-browser-Ga`                                               | The same on the real server, for "Urine microscopy": it holds nothing; taken away, the rest is saved                                                                                         |
| `s10-screen-Ca`                                                | Discharge opens; the question is asked and answered, and nothing is said before Save; Save sends nothing; words 3 and 4, each whole; no other question refused; not sent elsewhere, it saves |
| `s10-screen-Ca-required`                                       | Empty, it is held as required; answered, with another place or the one at the top, it is refused as in Ca                                                                                    |
| `s10-screen-Cb`                                                | As Ca, on post-mortem v1.0 whole, with words 5                                                                                                                                               |
| `s10-screen-Cb-saved`                                          | "Signed by" not answered, the form saves with the provider at the top; answered, it does not; taken away, it does                                                                            |
| `s10-browser-Cb`                                               | As Cb on the real server: no write leaves the browser, and it holds no encounter; taken away, the form saves with the provider at the top alone                                              |

"No way round" is read by a list of the usual ways of saying it, over the whole panel, and by comparing the two messages whole. **Advice in words not on the list, in a third place, would pass.**

**Tried, nothing of it committed.** On today's engine the eleven are red. With a crude stand-in for the build they all pass. Then twelve wrong builds were tried on the screen's nine, one at a time:

| Wrong build                                                        | Checks that turned red                        |
| ------------------------------------------------------------------ | --------------------------------------------- |
| "Clear this answer, and tell your administrator" stays at question | `s9-screen-Ma`, the three `Ga`, `Gb-medicine` |
| "Clear it to save the rest" moved above the buttons                | the same five                                 |
| The refused question is not named                                  | the same five                                 |
| Nothing is said at the refused question                            | the same five                                 |
| The old line still drawn at the second question                    | `Ca`, `Ca-required`, `Cb`, `Cb-saved`         |
| The old line drawn only once the question is answered              | the same four                                 |
| The rest is saved without the answer, and nothing is said          | the same four                                 |
| The second question is not named above the buttons                 | the same four                                 |
| It is told as an answer that "needs attention"                     | the same four                                 |
| "Leave it empty" beside the new line                               | the same four                                 |
| The form is refused though "Signed by" is not answered             | `Cb-saved` only                               |
| The same place as at the top is let through                        | `Ca-required` only                            |

**Not tried:** a wrong build under the two browser checks; a form refused at opening (by reading, `Ca`, `Cb` and `Cb-saved` wait for it to open).

## Decided here, for the architect to overturn

1. **Words 3 are `notSaved` and not `needs`.** Nothing is missing that she could give, so "1 answer needs attention" and "Next" would send her back to a question she cannot put right.
2. **Any answer to the second question is refused, also the same place or person as at the top.** Opened again, that question would stand empty, so the answer would be lost there too. `s10-screen-Ca-required` holds this.

## Not stated, so not held

- **Something else also holds Save** (a required answer is missing). Nothing is sent either way; whether the fault is told at the same press is the architect's. I would tell it at once, so that she does not fill in the rest first.
- **The same on an edit.** It should be refused in the same words. No check here opens a saved form of these two.
- **A second question of the date.** No AMPATH form has one. The words would be "one date only".
- **Three other forms ask for a second provider** (nutrition assessment v1.0 and v1.1, the WHO labour care guide v1.0). They do not open today; if they do, S10-Cb reaches them.
