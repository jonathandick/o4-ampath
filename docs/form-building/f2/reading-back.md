# The reading back: what was understood, what was decided, what must be asked

Step 2 of the process in [the form-building design](../../design/form-building.md), for the
document in
[the owner's document of F1](../f1/enhanced-adherence-owner-document/README.md). Written before
the schema. No owner was here to answer: each question below was written, and the build went on
with the most cautious answer, marked **assumed, not answered**. By the design's own rule a form
with an unanswered question may not be published; this one is an experiment and is not.

## What I understood

A form for a counsellor or case manager, one visit for each enhanced adherence counselling
session after a high viral load. Three pages: the visit's details; the four sessions, a section
each; an assessment note. Twenty-four questions. Nothing is hidden. Only the visit's date,
provider and facility must be answered.

| Row    | Understood as                                                                                                                                                   |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1 to 3 | The visit's date, the provider and the facility: details of the visit itself, not answers kept as observations. All three required                              |
| 4 to 7 | Session 1. Four large boxes of free words, one for each kind of barrier: cognitive, behavioural, emotional, socio-economic. Each with its guidance              |
| 8      | Session 1. A list to tick, several allowed: social work, nutrition, support group, psychological counselling, medical clinics, the legal aid service, other     |
| 9      | Session 1's adherence plan, free words; a different answer from the plans of sessions 2 and 3                                                                   |
| 10     | The date of session 1; not after the visit's date, with the message given                                                                                       |
| 11     | Session 2's review of the plan, free words; its own answer, apart from session 3's                                                                              |
| 12     | Session 2's new barriers, free words; its own answer                                                                                                            |
| 13     | Session 2's follow-up of referrals, free words (not a list, unlike row 8); its own answer                                                                       |
| 14, 15 | Session 2's adherence plan, and its date with the same check                                                                                                    |
| 16-19  | Session 3: the same four as rows 11 to 14, each its own answer                                                                                                  |
| 20     | Session 3: the plan for repeating the viral load, in free words although the label reads as yes or no                                                           |
| 21     | The date of session 3, with the same check                                                                                                                      |
| 22     | Session 4: what was discussed about the viral load result, free words. The last visit's words are shown beside it and not filled in. Filling it ends the course |
| 23     | The date of session 4, with the same check                                                                                                                      |
| 24     | An assessment note, free words; never filled from the last visit                                                                                                |

**Filling from the previous visit** (rows 4 to 21 and 23): the box starts with the previous
visit's answer when the previous visit had one, the previous visit's row 22 was empty, and the
earlier answer is less than 180 days old.

## What I decided without asking

Each changes nothing that is recorded.

1. **Identifiers inside the file** (`encDate`, `s1CognitiveBarriers`, `s2Date` and so on).
2. **Rows 1 to 3 are drawn as another form draws them** (the psychosocial counselling form): the
   visit's own date, provider and place.
3. **How each is drawn:** free words as a box of ten lines; row 8 as a list of boxes to tick;
   dates as a date.
4. **Guidance is written twice,** as help with the question and as grey words in the empty box,
   as sheet 1 asks.
5. **The date check** in the schema's own language, with the document's message word for word.
6. **Labels are kept exactly as written,** misspellings included ("Shoud", "barries"). I would
   show the owner a list of spellings to mend; I mended none.
7. **Not required,** for rows 4 to 24: the document says so.
8. **A concept from the site's dictionary where the meaning and kind are the same:** rows 4 to 7,
   9, 11 to 14, 16 to 20 and 22, and four of row 8's seven choices. Each is in
   [the build record](rebuilt/build-record.yaml) with its reason.
9. **Rows 4 to 7 share their concepts with another form** (the psychosocial counselling form
   records cognitive, emotional and behavioural notes under the same three). That is the site's
   own way of recording the fact, so it is kept; the owner is told, because a report that reads
   "cognitive barriers" will read both forms.

## What I must ask

Five questions. None was answered.

**1. The four session dates (rows 10, 15, 21, 23) have no concept** in the 2020 copy of the
site's dictionary or in CIEL. Choices: (a) the keeper searches the site's own dictionary, which
is newer, and uses what is there; (b) four new concepts, as drafted in
[concept-drafts.md](rebuilt/concept-drafts.md); (c) bring in another implementer's three dates
from Open Concept Lab and make only the fourth. _Recommended:_ (a), then (b).
**Assumed, not answered:** (b), not yet made. The schema holds no concept for the four dates, so
they could not be saved, and their fill from the previous visit is not built.

**2. Three choices of row 8 fit the site's list of referrals only nearly.** The site's question
for referrals has no answer named "support group", "psychological counseling" or "medical
clinics". For each: use the nearest answer it has, or ask the keeper to add an answer?

| Choice                   | Nearest answer the site has | Other candidates                                  |
| ------------------------ | --------------------------- | ------------------------------------------------- |
| Support group            | Social support services     | Psychosocial support; CIEL's "peer support group" |
| Psychological counseling | Mental health services      | Counseling; psychosocial support                  |
| Medical clinics          | Specialty clinics           | Referred to clinic                                |

_Recommended:_ the owner says what each means on the ward; then the nearest, or a new answer.
**Assumed, not answered:** the nearest answer in each case, marked "broader" or "narrower" in
the record.

**3. Row 24, the assessment note.** Other forms' assessment pages (the adult return form, the
multidisciplinary team form) record their note under one concept whose name says "plan notes"
and which holds assessment and plan together. Is this form's assessment the same kind of note,
to be read with those, or a note of its own? _Recommended:_ the same.
**Assumed, not answered:** the same.

**4. "Less than 180 days ago, counted from today."** Two things. Is it today, or the visit's
date, when a visit is entered late? And I could not write this condition: in the forms I read
for the schema's shape, no rule reads the date on which a previous answer was written.
**Assumed, not answered:** counted as the document says; **not built**. The first two conditions
are built. Until the third is, an answer older than 180 days would be brought forward where the
document says it should not be.

**5. For IT, not the owner: the kind of visit.** The document says an enhanced adherence visit
is a kind of its own. The schema names a kind of visit by an identifier that is not in the
dictionary and that I had no blind way to find. **Assumed, not answered:** left empty.

## What I did not ask and might have

- Row 8 has "Other" and no box to say what. The document says so plainly; kept.
- Row 20 reads as yes or no and is free words. The document says so plainly; kept.
- Whether any report reads this form: the document says "I don't know" throughout, so nothing
  was required for a report's sake.
