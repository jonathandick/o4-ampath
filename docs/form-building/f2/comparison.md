# Form building, step F2, the comparison: the rebuilt form beside AMPATH's

27 Dec 2026. One sitting, which read both files. A form was rebuilt from its owner's document by a
sitting that did not open the form AMPATH published ([the build half](README.md)). This page sets
the two side by side, question by question. It is an experiment: neither file was changed, neither
was run on a site, and there is no patient data.

**A sitting that is to rebuild this form blind must not open this page.**

## In plain words

**The experiment passes its own test, and the test was easier than it was meant to be.**

- **The rebuilt form is, to look at, the same form.** All 24 questions are there, in order, with
  the same kind of answer. The same three must be answered. Nothing is hidden in either.
- **20 of the 24 questions are recorded in the same place in the dictionary.** The prediction was
  at least 19. Three of the 20 are the visit's date, provider and facility, which need no
  dictionary entry; of the 21 that need one, 17 agree.
- **The four that differ are the four session dates.** Neither the public copy of the site's dictionary nor CIEL, the shared one, has an entry for them.
  The rebuilt form left them without one, and as it stands could not save them.
- **On the one list, 5 of 7 choices agree.** "Support group" and "Medical clinics" are recorded as
  something else, so a report that counts those referrals would count wrongly.
- **19 of the 24 behave differently at the next visit, and the design's test does not look at
  that.** AMPATH's form brings the last visit's answers forward only if they are less than 180 days
  old. The document says so. The rebuilt form brings forward 15 of them whatever their age, and the
  four dates not at all.

**What went well.** Every difference that would change a record had been named beforehand by the
sitting that built the form, in the five questions it asked back. It was never wrong without
saying that it was unsure. That is what the design hoped for from "an agent with stops", and it is
the best result here.

**Why not to trust the 20.** The dictionary given to the builder was a list of only what AMPATH's
forms use. It has 11 entries named "enhanced adherence", and all 11 belong to this form. It has
four named "barriers assessment", and all four belong to this form. So for 15 of the 17 entries
found, there was no wrong entry of that name to pick. Where the words did not give the answer away,
as with the three choices the builder was unsure of, it got one of three.

**What it says about the process.** Turning an owner's page into a form's layout works. Asking
before guessing works. Finding the right dictionary entry among many that look alike **has not been
tested yet**. Three things should change before the next form:

1. The agent should look up how the site's other forms already record the same words. 20 other
   forms have a choice "Support group", and all of them record it the way AMPATH's form does.
2. The agent needs a page that says what a form's rules can express. The 180 days could have been
   written; the builder did not know how.
3. The test should count what happens at the next visit and each choice of a list, not only the
   entry and the kind of answer.

The design says to stop below 14 of 24. This is well above it, so that stop does not apply. But the count that matters, on a whole dictionary and a harder form, is still to be made.

## The totals

From `node tools/form-building/f2/compare.mjs`. The design's measure, prediction and stop are those
of step F2 in [the design](../../design/form-building.md).

| What                                        | The design predicted                        | The builder guessed | Found                        |                                                                                        |
| ------------------------------------------- | ------------------------------------------- | ------------------- | ---------------------------- | -------------------------------------------------------------------------------------- |
| Same concept                                | "at least 19 of 24"                         | 19 or 20            | **20 of 24**                 | Met, by one. 17 of the 21 questions that need a concept                                |
| Same kind of answer                         | "at least 22"                               | 24                  | **24 of 24**                 | Met                                                                                    |
| Questions asked back                        | "at most 6"                                 | 5                   | **5**                        | Met                                                                                    |
| The checker on the rebuilt file             | "finds nothing certain in the rebuilt file" | nothing             | **nothing**                  | Met, and worth little: it is silent on four questions with no concept (run again here) |
| Stop                                        | "Fewer than 14 the same"                    |                     | **not reached**              |                                                                                        |
| Row 8's choices                             | not predicted                               | 4 or 5 of 7         | **5 of 7**                   | The three it called coin tosses: 1 right, 2 not                                        |
| Must be answered                            | not predicted                               |                     | **24 of 24**                 |                                                                                        |
| Shown when                                  | not predicted                               |                     | **24 of 24**                 | Always, in both files, so this tested nothing                                          |
| Starts filled in, the same way              | not predicted                               | would differ        | **5 of 24**                  | 15 lack the 180 days; the 4 dates are not filled                                       |
| Same in everything that can change a record | not predicted                               |                     | **5 of 24** (1 to 3, 22, 24) |                                                                                        |

The guesses were good. The builder knew which of its answers were weak.

The design wanted the comparison script written first, by another sitting. It was not: this script
was written after both files and both guesses could be read. Its counts are plain equalities and
leave little to choose, but that is a departure. It was tried on copies with nine planted
differences: eight were counted and the ninth, a changed label, was refused. On AMPATH's file beside
itself it finds 24 of 24.

## The 24 rows

"Same" for a concept means the same identifier. "Any age" means that the answer is brought forward
from the last visit as in AMPATH's file, but without the condition that it is less than 180 days
old. "Must be answered" is the same on every row (rows 1 to 3 yes, the others no), and so is "shown
when" (always), so neither has a column. Rows 4 to 7, 9, 11 to 14, 16 to 20, 22 and 24 are free
words.

| Row | Question                         | Concept (AMPATH's)                                  | Same concept | Kind of answer, and choices         | Starts filled in                  | What the differences change                             |
| --- | -------------------------------- | --------------------------------------------------- | ------------ | ----------------------------------- | --------------------------------- | ------------------------------------------------------- |
| 1   | Visit date                       | none needed                                         | same         | same                                | same: no                          | Nothing                                                 |
| 2   | Provider                         | none needed                                         | same         | same                                | same: no                          | Nothing                                                 |
| 3   | Facility name                    | none needed                                         | same         | same                                | same: no                          | Nothing                                                 |
| 4   | Cognitive barriers               | COGNITIVE BARRIERS ASSESSMENT                       | same         | same                                | **any age**                       | What is recorded, after 180 days                        |
| 5   | Behavioral barriers              | BEHAVIORAL BARRIERS ASSESSMENT                      | same         | same                                | **any age**                       | What is recorded, after 180 days                        |
| 6   | Emotional barriers               | EMOTIONAL BARRIERS ASSESSMENT                       | same         | same                                | **any age**                       | What is recorded, after 180 days                        |
| 7   | Socio economic barriers          | SOCIO ECONOMIC BARRIERS ASSESSMENT                  | same         | same                                | **any age**                       | What is recorded, after 180 days                        |
| 8   | Referral and networking (a list) | REFERRALS ORDERED                                   | same         | same kind; **5 of 7** choices       | **any age**                       | What is recorded, and reports' counts                   |
| 9   | Session 1's adherence plan       | ENHANCED ADHERENCE SESSION 1, ADHERENCE PLAN        | same         | same                                | **any age**                       | What is recorded, after 180 days                        |
| 10  | Session one date                 | "Session one date:" (a stand-in)                    | **none**     | same; same check, written otherwise | **no**                            | What is recorded, and reports' counts                   |
| 11  | Session 2's plan review          | ENHANCED ADHERENCE SESSION 2, ADHERENCE PLAN REVIEW | same         | same                                | **any age**                       | What is recorded, after 180 days                        |
| 12  | Session 2's new barriers         | ENHANCED ADHERENCE SESSION 2, EMERGING ISSUES       | same         | same                                | **any age**                       | What is recorded, after 180 days                        |
| 13  | Session 2's referral follow-up   | ENHANCED ADHERENCE 2, REFERRAL FOLLOW UP            | same         | same                                | **any age**                       | What is recorded, after 180 days                        |
| 14  | Session 2's adherence plan       | ENHANCED ADHERENCE SESSION 2, ADHERENCE PLAN        | same         | same                                | **any age**                       | What is recorded, after 180 days                        |
| 15  | Session two date                 | "Session two date:" (a stand-in)                    | **none**     | same; same check, written otherwise | **no**                            | What is recorded, and reports' counts                   |
| 16  | Session 3's plan review          | ENHANCED ADHERENCE SESSION 3, ADHERENCE PLAN REVIEW | same         | same                                | **any age**                       | What is recorded, after 180 days                        |
| 17  | Session 3's new barriers         | ENHANCED ADHERENCE SESSION 3, EMERGING ISSUES       | same         | same                                | **any age**                       | What is recorded, after 180 days                        |
| 18  | Session 3's referral follow-up   | ENHANCED ADHERENCE 3, REFERRAL FOLLOW UP            | same         | same                                | **any age**                       | What is recorded, after 180 days                        |
| 19  | Session 3's adherence plan       | ENHANCED ADHERENCE SESSION 3, ADHERENCE PLAN        | same         | same                                | **any age**                       | What is recorded, after 180 days                        |
| 20  | Repeat viral load?               | ENHANCED ADHERENCE SESSION, VIRAL LOAD TEST         | same         | same                                | **any age**                       | What is recorded, after 180 days; one line of grey text |
| 21  | Session three date               | "Session three date:" (a stand-in)                  | **none**     | same; same check, written otherwise | **no**                            | What is recorded, and reports' counts                   |
| 22  | Discuss viral load results       | ENHANCED ADHERENCE SESSION, VIRAL LOAD RESULT       | same         | same                                | same: shown beside, not filled in | Nothing                                                 |
| 23  | Session four date                | "Session four date:" (a stand-in)                   | **none**     | same; same check, written otherwise | **no**                            | What is recorded, and reports' counts                   |
| 24  | The assessment note              | THERAPEUTIC PLAN NOTES                              | same         | same                                | same: no                          | Nothing                                                 |

A stand-in is an entry of the dictionary held here that was named from the form's label, because no
public source has the concept.

### Row 8, choice by choice

The labels and their order are the same in both files.

| Choice                   | AMPATH's concept             | The rebuilt form's          |                                                                                      |
| ------------------------ | ---------------------------- | --------------------------- | ------------------------------------------------------------------------------------ |
| Social work              | SOCIAL WORK                  | same                        |                                                                                      |
| Nutrition                | NUTRITIONAL SUPPORT          | same                        |                                                                                      |
| Support group            | PSYCHOSOCIAL SUPPORT         | **SOCIAL SUPPORT SERVICES** | The builder weighed AMPATH's and turned it down                                      |
| Psychological counseling | MENTAL HEALTH SERVICES       | same                        | Marked as unsure by the builder; right                                               |
| Medical clinics          | MEDICAL EXAMINATION, ROUTINE | **SPECIALTY CLINICS**       | The builder did not list AMPATH's among those it weighed                             |
| LACE                     | LEGAL OFFICE                 | same                        | The document's gloss, "the legal aid service", was learnt from this entry at step F1 |
| Other                    | OTHER NON-CODED              | same                        |                                                                                      |

## What each difference would do

"Asked" is whether the builder had put it as a question before building
([the reading back](reading-back.md)).

| Difference                                                                   | Rows                       | What is recorded                                                                                                                                                                                  | What a report would count                                                                                                                                                                                                 | Asked      |
| ---------------------------------------------------------------------------- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| The date has no concept                                                      | 10, 15, 21, 23             | **Changes.** The date could not be saved                                                                                                                                                          | None of these sessions, if it reads the date's concept                                                                                                                                                                    | Question 1 |
| "Support group" is another concept                                           | 8                          | **Changes**                                                                                                                                                                                       | Too few under psychosocial support. And too many under social support services, which the two mental health screening forms use in the same question for "Social worker": two different referrals would be added together | Question 2 |
| "Medical clinics" is another concept                                         | 8                          | **Changes**                                                                                                                                                                                       | None under AMPATH's concept, and some under one that no other form uses in this question                                                                                                                                  | Question 2 |
| No "less than 180 days old"                                                  | 4 to 9, 11 to 14, 16 to 20 | **Changes, sometimes.** A patient who left a course unfinished and starts a new one after six months finds the old course's notes in the boxes. If they are left there, they are saved as today's | For the free words, nothing counts the words, but a count of visits with a plan or a review would include old ones. For row 8, old referrals counted again as new                                                         | Question 4 |
| The four dates do not start filled in                                        | 10, 15, 21, 23             | **Changes.** Earlier sessions' dates are not carried to the later visits. It follows from having no concept                                                                                       | As the first line                                                                                                                                                                                                         | Question 1 |
| The form names no kind of visit (its top lines, not a row)                   | all                        | **Changes.** "The last visit of this kind" could not be found, so nothing would be filled in at all, and the visit would have no kind to be saved under                                           | No visit of this kind                                                                                                                                                                                                     | Question 5 |
| The date check is written the other way round, with a plain date check added | 10, 15, 21, 23             | Nothing. "The visit is before the session" and "the session is after the visit" refuse the same dates. The added check refuses a future date, which the visit's own check already prevents        | Nothing                                                                                                                                                                                                                   | no need    |
| The list is written `multiCheckbox`, not `checkbox`                          | 8                          | Nothing here: this repository's engine reads both as a list of ticks. AMPATH's own engine was not tried                                                                                           | Nothing                                                                                                                                                                                                                   | no need    |
| The grey text in the box has six more words                                  | 20                         | Nothing                                                                                                                                                                                           | Nothing                                                                                                                                                                                                                   | no need    |
| Session 1's section is marked to start open                                  | 4 to 10                    | Nothing                                                                                                                                                                                           | Nothing                                                                                                                                                                                                                   | no need    |
| The questions' names inside the file                                         | 4 to 24                    | Nothing for a new form. **If a rebuilt form were ever put in the place of one in use,** saved answers are found again by these names, so they would have to be kept                               | Nothing                                                                                                                                                                                                                   | no         |

No report in this repository reads referrals or any of the concepts on which the two files differ, so the "report" column says what a
report would do and not what one does. The date checks and the filling were compared by reading,
not by running them.

## Where the differences come from

- **The owner's document was not enough: 1 choice, and the kind of visit.** "Medical clinics" does
  not say what is meant, and no reader could have reached "medical examination, routine" from it.
  The kind of visit is an identifier; the template has no line for whoever knows it.
- **The dictionary step: the 4 dates, and 1 choice.** The site's own entries for the dates are in no public source, so no method working from public sources could have found them (two other implementers have entries for the first three sessions, and the builder asked about those). Saying so and drafting them is the right answer to that. "Support group" is different. The words were clear, and a right answer existed.
  The builder judged by the entry's name, because the dictionary held here has no descriptions, and
  the name misled it. The site's practice would not have: in 20 other forms, 27 lists offer a
  "Support group", and all 27 record PSYCHOSOCIAL SUPPORT. The builder was forbidden to search the
  forms, for the sake of blindness. In real work it should be told to.
- **The builder: the 180 days, on 15 rows.** The document said it plainly. The builder reported that
  it could not write it, because no rule it had read uses the date of an earlier answer. This
  repository's engine does read such a rule (`histValue.valueDate`). But of the 125 forms, only the
  hidden one uses it, so it could not be learnt by example. The fault is as much the process's: it
  gives the builder no page of what the rules can say.
- **The builder's free choices: the last five lines of the table above.** None changes a record in a
  new form.

## Where the rebuilt form is arguably more right

None of these is a claim that AMPATH's form is wrong. Only its owner can say what was meant.

1. **Row 20's grey text.** In AMPATH's file the help says to plan another session if the client is
   not ready "or if adherence is not adequate". The grey text inside the box leaves those words out.
   The rebuilt form shows the whole advice in both places. The credit is the document's, which
   already gave the fuller text.
2. **Session 1's section starts open.** In AMPATH's file it is the only section with no mark for
   this, which reads like an omission.
3. **"Medical clinics" as SPECIALTY CLINICS.** A referral to a clinic is recorded as a place, not as
   an examination. Against that: AMPATH's entry is what its past records hold, and to change it
   would split the count between old and new. A judgement, for the owner and the dictionary's keeper.

"Support group" is not on this list. The builder's reason was fair on the names alone, but the
site's practice settles it for AMPATH's entry.

## How far the blindness was weakened

The builder reports that it did not open AMPATH's file, and nothing here suggests otherwise. The
file was not the only way the answers could reach it.

| Rows                                | What helped                                                                                                                                                             | What the agreement is worth                                               |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| 1 to 3                              | They need no concept                                                                                                                                                    | Nothing about finding concepts                                            |
| 9, 11 to 14, 16 to 20, 22 (11 rows) | The dictionary was cut down to what the 125 forms name. Its 11 "enhanced adherence" entries are exactly these 11 rows                                                   | Little: the right set was given; only which goes with which was tested    |
| 4 to 7 (4 rows)                     | Its four "barriers assessment" entries are exactly these rows. Three are also on the psychosocial counselling form, which the builder read whole for the schema's shape | Little                                                                    |
| 8, the question                     | 21 entries with "referral" in the name, so there were wrong ones to choose                                                                                              | Something                                                                 |
| 24                                  | The builder read how two other forms record their assessment note. A fair method, but not "the document and the dictionary"                                             | Something: it shows that the site's practice is a good guide              |
| 10, 15, 21, 23                      | The dictionary lists four stand-ins with these questions' labels, each marked as used by one form                                                                       | Not blind. The builder said so, did not use them, and took the difference |

The dictionary also shows how many forms use each entry. **There is one sign that the builder did
not lean on this:** for "Support group" it turned down an entry marked 26 forms for one marked 2,
and was wrong. Had it followed the counts it would have scored better.

There is a second leak, in the document. It was written backwards from the form, so its questions
are word for word the form's own, and it says things few owners would write (the three conditions
for filling in, "kept separately for each session"). The builder says that the last of these is what
sent it to look for one entry for each session.

**So the 20 of 24 is an upper limit for this form, not an estimate for the next one.** This form is
also a kind one: the site had made entries for it alone, named almost as its questions are. My own
belief is that most of those 11 would be found in a whole dictionary too, because the names are so
close. This experiment cannot show it.

## What a fair second run would need

1. **A whole dictionary:** all of the 2020 export, with its descriptions where it has them, without
   the counts, the marks of use, or the stand-ins.
2. **A wall, not a rule:** a copy of the repository without the hidden form, this folder, F1's
   held-back page, or the entries made from that form's labels.
3. **Another form.** This one is now explained on public pages. The next should share its entries
   with many other forms, have several lists, and have questions that hide and show: nothing here
   tested those.
4. **A document an owner wrote,** or one written by somebody who has seen the form on a screen and
   not its file.
5. **The site's other forms, open to the builder,** with the hidden one taken out, and the
   instruction to look up how they record the same words.
6. **The page of what a rule can say,** given to the builder with the document.
7. **The count fixed beforehand,** by this script or one like it, with three numbers and not one:
   the questions whose entry is plain from its name, those whose entry is not, and the choices. And
   a prediction for what starts filled in.
8. **Two counts: before the questions are answered, and after.** Here the answers to questions 1, 2 and 5 would have mended the dates, the two choices and the kind of visit, if the site's dictionary holds the dates as the forms suggest. The 180 days (question 4) needed somebody who knows how to write the rule, not an owner's answer. That is the process as designed, and it was not tried: nobody was there to answer.

## What I am unsure of

- **What the four dates are on AMPATH's server.** The forms name them, and the dictionary of 2020
  does not have them. That they were made later is likely and not known.
- **Whether AMPATH's own engine treats the two spellings of a list, and a last-visit rule with
  `historicalPrepopulate` beside its condition, as this repository's does.** The repository's notes
  on that engine say that the condition alone decides. It was read there and not tried.
- **How often the 180 days matter.** Only when a course is broken off and taken up again after six
  months. How common that is cannot be known from a file.
- **How the 15 and the 2 were sorted** in "why not to trust the 20" is by the words of the entries'
  names, a plain rule but my own.
