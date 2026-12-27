# Held back from the rebuild: what could not be said plainly, and what looks like a defect

**A sitting that is rebuilding the form from the owner's document must not open this page.** It
says things about AMPATH's file that the rebuild has to find, or fail to find, for itself. It is
for the sitting that compares the two files afterwards, and for the project's owner.

Written at step F1 from AMPATH's published file, "POC Enhanced Adherence Encounter Form v1.1",
read and not changed. Row numbers are the rows of sheet 2 of
[the owner's document](../enhanced-adherence-owner-document/README.md). Dictionary names are from
the copy of AMPATH's 2020 dictionary export held in this repository. Whether anything below was
meant by the form's owner is not known; nobody was asked.

## 1. What could not be said in an owner's plain words: 2 of 24 rows

| Row | What                                                          | Why it could not be said                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| --- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 24  | "Please enter the assessment below:" (the assessment note)    | The file records it under the dictionary's THERAPEUTIC PLAN NOTES, an entry 50 of the 125 forms use. The label says assessment; the entry says plan. No honest wording of the question leads from one to the other: to say it, the document would have to name the entry. The row is written as the label reads                                                                                                                                                                                                                                                                                  |
| 8   | "Do referral and networking as guided by the session:" (list) | The question itself is plain. Four of its seven choices are not: the file records "Support group" as PSYCHOSOCIAL SUPPORT, "Psychological counseling" as MENTAL HEALTH SERVICES, "Medical clinics" as MEDICAL EXAMINATION, ROUTINE, and "LACE" as LEGAL OFFICE ("Nutrition" is NUTRITIONAL SUPPORT, "Social work" and "Other" are as they read). The labels are written as published. "LACE" was glossed as "the legal aid service", which an owner would have known and which here was learnt from the dictionary entry: the one place where something from the dictionary reached the document |

Counted as the design's measure asks: a row that cannot be said without an identifier. Row 24 is
one wholly. Row 8 is one in part (its choices, not its question). The other 22 were said plainly.

## 2. Said plainly, but the words alone will probably not lead to AMPATH's entry

Not failures of the template. They are where the comparison at F2 should expect a difference
that is nobody's mistake.

- **Rows 10, 15, 21 and 23, the four session dates.** Their dictionary entries are not in the
  2020 export, in the content package or in CIEL: in the dictionary held here they are stand-ins
  named from the label. A rebuild from public sources cannot find them and should call them new,
  or "to confirm".
- **Rows 4 to 7, the four barriers of session 1.** The file uses entries that are not particular
  to a session (COGNITIVE, BEHAVIORAL, EMOTIONAL and SOCIO ECONOMIC BARRIERS ASSESSMENT). The
  first three are also asked by the psychosocial counselling form v1.1 and the fourth by the
  mental health screening form (v1.4 and v1.5). The column "Same as on another form?" says "I
  don't know" for these rows, because whether the owner knew cannot be told from the file.
- **Row 16, session 3's review of the adherence plan,** is also on the clinical summary form
  v1.0. The same "I don't know".
- **Rows 9, 11 to 14 and 16 to 19** have entries named for their session ("ENHANCED ADHERENCE
  SESSION 2, ADHERENCE PLAN" and so on). The document says they are kept separately for each
  session, which is the fact; the names are the dictionary's.
- **Row 8's question** is REFERRALS ORDERED, used by 43 forms, with 151 answers in the
  dictionary. All seven choices are among them.
- **Rows 20 and 22** are ENHANCED ADHERENCE SESSION, VIRAL LOAD TEST and VIRAL LOAD RESULT, both
  free words. Neither holds a test or a result.

## 3. What was said plainly but with a doubt about what the file does

- **"The previous visit of this kind."** The file's rules ask for the "previous encounter". That
  this means the patient's last visit of the same kind, and not the last visit of any kind, was
  not checked in AMPATH's own engine.
- **"Less than 180 days ago, counted from today."** The rule compares the date of the earlier
  answer with the day the form is open, not with the visit date. A visit entered late is judged
  by the day of entry.
- **Row 1, the visit date.** The file asks only that it be a date. Whether AMPATH's engine also
  refuses a date in the future under that check was not read; the document says only "a date".
- **Rows 2 and 3** are drawn as searches of the server's providers and locations. The document
  says "from the clinic's list".

## 4. What looks like a defect an owner would not have meant

Kept out of the document, except where it says "as published".

1. **Row 20: the help and the grey text inside the box differ.** The help ends "If the client is
   not ready depending on the counselors assessment or if adherence is not adequate, plan for
   one more EAC session"; the grey text leaves out "or if adherence is not adequate". Everywhere
   else the two are the same words, bar spaces. The document gives the fuller one.
2. **Row 22 is the only session answer that does not start filled in.** The other nineteen have
   a rule for it; row 22 has the earlier answer but no such rule. It may be meant: an answer
   there closes the course, and the next visit then starts empty. The document describes what
   the file does.
3. **Once row 22 is filled, nothing is brought forward at the next visit, and a second course of
   sessions for the same patient starts from nothing.** Likely meant; an owner should be asked.
4. **The section for session 1 is not marked to start open; the other five sections are.** It
   reads as an omission.
5. **Misspellings in what the user reads:** "Shoud" (the heading of session 2), "barries" (row
   17), and in the guidance "wasnt", "implementating", "perharps", "dosclosure" (row 12),
   "asist" (row 19), "incase" (row 5), "partner's" (row 7). Kept in the document as published.
6. **The same question worded two ways:** "Identify any new barriers:" (row 12) and "Identify
   new barries:" (row 17); "Referral and networking:" (row 13) and "Referrals and networking:"
   (row 18).
7. **Row 20, "Repeat viral load?", is free words** though it reads as yes or no, and the guidance
   describes a decision. Nothing can be counted from it.
8. **Row 8 has an "Other" with nowhere to say what,** and is the only session question with no
   guidance.
9. **A session's date is not tied to its session.** No session date must be filled, and a
   session's notes can be saved with no date, or a date with no notes. The only check is that
   the date is not after the visit date.
10. **Session 4's heading gives no timing,** where the other three do.
11. **Inside the file, not seen by a user:** the question in session 4 is named as though it
    belonged to session 3; the form's own identifier is empty; "required" is written as the word
    "true" in quotation marks and not as true; every question carries an empty default; the
    label of row 3 carries an instruction in brackets, "(site/satellite clinic required)".
12. **This repository's own list of forms** says the test server lacks 19 of the entries this
    form needs, so the form does not open there today. That is about the test server, not the
    form.

## 5. What the file holds that the document does not

So that the comparison is not surprised: the question identifiers; the dictionary identifiers;
the kind of visit's identifier and its short name; the rules as written; the number of lines of
each box (ten); which sections start open; the form's description ("POC EAC Encounter Form") and
its published and retired marks.
