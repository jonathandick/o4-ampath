# Form building: the design of one small authoring trial

28 December 2026. A design note. Nothing was built for it: no program, no check, and no form
file was changed. It plans one trial and stops. Nothing in it is built until the project's
owner has read it.

**The trial in one sentence.** An agent is given a form owner's document for one real, modest
AMPATH form. It produces a form file that the form checker passes and that the engine opens,
fills, saves and reads back, and the form's owner can check the result without reading code.

## Where this stands

Three steps of [the form-building design](../design/form-building.md) are done.

- **[F1](f1/README.md)** made the owner's document: a template of three sheets, and the
  enhanced adherence form written backwards into it.
- **[F2](f2/README.md)** had a sitting that had not seen the form rebuild it from that
  document. The layout came out right, and 20 of 24 questions were filed in the same place in
  the dictionary. But [the comparison](f2/comparison.md) found the test too easy: the
  dictionary given to the builder listed only what AMPATH's forms use, so there was seldom a
  wrong entry to pick. The form had no number, no skip rule and one list. Nobody answered the
  builder's questions. The form was never opened or saved.
- **[F3](f3/README.md)** measured how much of AMPATH's forms is the same questions asked again.

This trial is the fair second run that the comparison asked for, carried to the end: a whole
dictionary, a form with numbers, lists and skip rules, questions that are answered, a file
that is opened, saved and read back, and a packet that a form owner reads.

## 1. Which form

**The psychosocial counselling form, v1.1** (its file is named "POC Counseling Visit Form").

- **It is modest:** 19 questions on one page.
- **It has what the first trial lacked:** three numbers, two yes-or-no questions, one list of
  eight choices where several may be ticked, two skip rules, and one check on a date.
- **Its dictionary step is a real test.** "Yes", "No", "Mother", "Father", "Other" and the
  return date are words that a whole dictionary holds many times over. Eight boxes of free
  words have labels that may or may not match an entry's name.
- **It shares entries with other forms.** The date of the next session and the "other,
  specify" box are kept where many forms keep theirs. The rule "look up how the site's other
  forms record the same words" is tried.
- **It is on the site's list, and neither page of faults names it**
  ([forms in use that fail](../forms/in-use-forms-triage.md),
  [forms that do not open](../forms/forms-not-opening-triage.md)). So AMPATH's own file should
  open and save, and the rebuilt one can be held to the same. The trial's first act is to
  confirm that; if AMPATH's file does not pass, the trial stops and another form is chosen.
- **Its owner's document can be honestly written from its file.** Every question, choice and
  rule can be said in plain words. What cannot be read from a file is said to be unknown.

Forms considered and set aside: the post-exposure form (it orders tests and medicines, which
is more than a form's questions); the mental health review form (9 questions, too little); the
triage form (kept for the version step, F6); the defaulter tracing form (its file has a fault).

**The from-scratch second trial,** if this one passes: a form that AMPATH never had. The
project's owner, or a clinician he asks, writes one page in the template for a small form of
10 to 15 questions, with at least one number with a unit, one list, one skip rule and one
answer a report needs. There is no file to compare with. It is judged by the round trip on the
test server and by its writer reading the packet. It tests the one thing a backward-written
document cannot: a document that is untidy, incomplete, and written by someone who has never
seen the file.

## 2. What the owner's document contains

The template of F1, unchanged in shape, with two lines that F2 asked for.

- **Sheet 1, about the form:** its name; new or a change; who fills it and at what kind of
  visit; why it is wanted; the reports or registers it must serve; who to ask; anything true
  of many questions. **Added: a line "for IT"**, where the kind of visit is named. The owner
  writes "a kind of its own" or names an existing one; IT supplies the identifier.
- **Sheet 2, the questions,** one row each: section; the question as read on screen; the kind
  of answer; the choices in order; must it be answered; shown when; who uses the answer;
  "same as on another form?"; guidance; anything else. **Added: for a choice whose word is
  local or an abbreviation, what it means.**
- **Sheet 3** (what changes) is not used: the form is written as new.

"Which answers a report needs" is the column "who uses this answer". "I don't know" is always
allowed, as decided.

### A worked page: the counselling form, sheet 2

Written backwards from AMPATH's file, in words only. Where the file cannot say, the row says
"not known from the file". A real owner would know more and write less tidily.

| Row | Question                                  | Kind of answer                         | Choices                                                              | Must be answered | Shown when                    | Who uses it                                            |
| --- | ----------------------------------------- | -------------------------------------- | -------------------------------------------------------------------- | ---------------- | ----------------------------- | ------------------------------------------------------ |
| 1   | Provider                                  | The visit's provider                   |                                                                      | Yes              | Always                        |                                                        |
| 2   | Visit date                                | The visit's date                       |                                                                      | Yes              | Always                        |                                                        |
| 3   | Facility name                             | The visit's place                      |                                                                      | Yes              | Always                        |                                                        |
| 4   | Reason for referral to counseling         | Free words, several lines              |                                                                      | No               | Always                        | I don't know                                           |
| 5   | Are your parents alive?                   | One choice                             | Yes; No                                                              | No               | Always                        | I don't know                                           |
| 6   | Which birth order are you?                | A whole number; limits not known       |                                                                      | No               | Always                        | I don't know                                           |
| 7   | Whom do you live with?                    | Many choices                           | Mother; Father; Guardian; Aunt; Grandparent; Neighbor; Friend; Other | No               | Always                        | I don't know                                           |
| 8   | Whom do you live with, other              | Free words, one line                   |                                                                      | No               | When row 7 has "Other" ticked | I don't know                                           |
| 9   | Are you in a sexual relationship?         | One choice                             | Yes; No                                                              | No               | Always                        | I don't know                                           |
| 10  | If yes, what type of sexual relationship? | Free words, several lines              |                                                                      | No               | When row 9 is "Yes"           | I don't know                                           |
| 11  | Cognitive                                 | Free words, several lines              |                                                                      | No               | Always                        | The counsellor at the next session; any report unknown |
| 12  | Emotional                                 | Free words, several lines              |                                                                      | No               | Always                        | The same                                               |
| 13  | Social/Behavioral                         | Free words, several lines              |                                                                      | No               | Always                        | The same                                               |
| 14  | Assessment                                | Free words, several lines              |                                                                      | No               | Always                        | The same                                               |
| 15  | Plan                                      | Free words, several lines              |                                                                      | No               | Always                        | The same                                               |
| 16  | Further referral suggestions              | Free words, several lines              |                                                                      | No               | Always                        | I don't know                                           |
| 17  | Counseling session number                 | A whole number; limits not known       |                                                                      | No               | Always                        | I don't know                                           |
| 18  | Minutes counseled                         | A number, in minutes; limits not known |                                                                      | No               | Always                        | I don't know                                           |
| 19  | Date of next session                      | A date; may be in the future           |                                                                      | No               | Always                        | The clinic's appointment list; any report unknown      |

Other columns, for the rows that have something in them:

- **Guidance shown with the question.** Rows 11 to 15 each carry a line of prompts in the
  label. Row 11: "What do parent/child know about HIV disease or treatment? Where in the
  disclosure process are they? What questions is the child asking?" Rows 12 to 15 likewise.
- **Anything else.** Row 19: must be after the visit date; if not, say "Date of next session
  should be greater than the encounter date."
- **Same as on another form?** Row 19: the return date of the clinic visit forms. Row 8: the
  usual "other, specify" box. The rest: I don't know.
- **Sheet 1, "for IT":** a kind of visit of its own, counselling.
- **Sections:** rows 1 to 3 "Encounter details"; rows 4 to 19 "Patient details".

Three numbers have no unit or limit in the file. That is left as it is, on purpose: the agent
must ask, and the trial sees whether it does.

## 3. The steps the agent takes, and what it may decide alone

**Before the agent starts, a separate sitting prepares the wall.** It makes a working copy
without the counselling form's file and without any list that marks which entries the forms
use. (The worked page above may stay: it is the document the builder is given.) It gives the builder: the document; the template's guide; the
whole 2020 export of the site's dictionary with descriptions where it has them; the site's
other forms; and one page of what a form's rules can say, which F2 found missing. It also
fixes the counting script of part 6. Whether the whole export is kept in this repository, or
only the list of entries in use, I did not establish; that sitting finds out first, and if the
whole export cannot be had, the trial waits.

Then the builder, in this order:

1. **Reads the document back.** Every question in plain words, numbered as the owner's rows;
   every rule; what it decided; what it must ask.
2. **Finds a dictionary entry for each question and each choice** (below).
3. **Asks its questions, once, together.** Each has the choices and a recommendation.
4. **Waits for the answers.** It does not build round a gap.
5. **Builds the form file** in AMPATH's way of writing a form, in the spelling both engines
   read where that costs nothing, and a build record: for each question and choice, the entry,
   where it was found, the standard dictionary's match, what was turned down and why.
6. **Runs the form checker** and mends its own mistakes of building without troubling the
   owner. A fault it cannot mend without a decision becomes a question.
7. **Runs the round trip** on the test server with a made-up patient (part 5).
8. **Makes the packet** for the owner (part 4).

### Finding the entry: how it searches

For each question, and separately for each choice of a list:

1. The site's own dictionary, by the question's words and by its meaning.
2. **How the site's other forms record the same words.** Twenty forms with a choice "Support
   group" all record it one way; F2's builder did not look, and got it wrong.
3. The standard dictionary (CIEL). A site entry's match to it is recorded.
4. Other dictionaries: looked at, never taken without asking.

An entry is a match only if four things hold: its meaning by its description (or, where there
is none, the record says "judged on the name"); its kind of answer; for a list, that it holds
every choice; for a number, its unit and limits.

### What it decides alone, and what a person decides

| The agent decides and writes down                                                             | The agent asks the form's owner                                                             | A person other than the owner                                                              |
| --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| An entry that passes all four tests and has no rival                                          | Two entries that fit equally ("Yes" is in the dictionary more than once)                    | A new entry is created by the site's dictionary keeper, from the agent's draft, as decided |
| A choice that every other form of the site records the same way                               | An entry that fits only nearly: broader, narrower, another kind of answer, a choice missing | The kind of visit's identifier is IT's                                                     |
| Identifiers inside the file, order, how a question is drawn among drawings that save the same | A unit or a limit the document does not give                                                | A second reader looks at every entry the agent marked "not plain"                          |
| The spelling of a rule, from the owner's words                                                | A rule the words leave open; a rule it cannot write                                         |                                                                                            |
| "Not required", where the document is silent and no report is named                           | Whether two questions may share one entry                                                   |                                                                                            |

**When nothing matches.** The agent drafts a new entry (name, description, kind of answer,
the nearest entries and why they will not do) and asks whether one is wanted. It never invents
an identifier and never borrows a near one in silence. The question is left without an entry,
the build record says so, and the form does not pass the gate. In this trial no keeper exists,
so such a form ends "stopped, waiting for an entry", and that is a result, not a failure of
the trial.

## 4. What comes back to the form's owner

One packet, read on a screen or printed. No code and no identifier in it.

1. **The read-back.** Each of the owner's rows beside what was built, in sentences. Every rule
   is said in full: "Row 10 is shown only when row 9 is Yes. Otherwise it is hidden and
   nothing is saved for it." Anything that differs from the document is marked.
2. **Pictures of the form as the engine draws it:** the page as first opened, and each skip
   rule in both states. They are taken with the browser tool the checks already use.
3. **One filled example:** what was typed for the made-up patient, and what the server gave
   back when the saved form was opened again, side by side.
4. **Where each answer is filed, in words:** "Date of next session is filed under the site's
   'return visit date', where the clinic visit forms file theirs." Rows the agent was unsure
   of come first.
5. **The questions that were asked, with the answers given,** and anything decided alone.

The owner is asked three things: does the form ask what you meant; are the filings listed
first under item 4 right; will you sign. The signature is one line. No new tool is proposed: the packet
is a page, the pictures come from the existing browser tool, and the engine already has a
command that prints a form's rules as a sheet, which the trial uses if it serves (I did not
read it in this sitting).

## 5. The gate before publishing

Nothing is published in this trial; the gate is tried as if it were. A form passes when all of
these hold:

1. **The form checker lists no fault** of either stopping grade: certain, or against the
   dictionary. Its warnings are shown in the packet, each with one line of explanation, and
   stop nothing.
2. **Every question that saves an answer has an entry, and the form names its kind of
   visit.** F2 showed the checker says nothing of either today. Until it does, the build
   record is read for it. This is a gap in the checker to be closed there, not a second
   checker.
3. **No question from the agent is unanswered.**
4. **The round trip passes:** the form opens; a made-up patient's form is filled so that each
   skip rule is met both ways and the date check is tried both ways; it saves; opened again,
   every answer reads back as typed. The engine's existing count of forms does this for
   AMPATH's files and is used on this one file.
5. **The owner has signed the packet,** and a second reader has signed the entries marked
   "not plain".

## 6. How the trial is judged

Written now, before it runs. The form has 19 questions; 16 need a dictionary entry; the lists
have 12 choices in all; there are 2 skip rules and 1 date check.

| Measure                                                                                 | Predicted                 | The trial fails if              |
| --------------------------------------------------------------------------------------- | ------------------------- | ------------------------------- |
| Opens, saves and reads back, every answer as typed                                      | 16 of 16                  | Any answer is lost or changed   |
| Checker: stopping faults in the finished file                                           | None                      | Any                             |
| Same entry as AMPATH's file, before the questions are answered                          | At least 12 of 16         | Fewer than 10                   |
| Same entry, after the answers                                                           | At least 14 of 16         | Fewer than 12                   |
| Same entry for each choice, after the answers                                           | At least 11 of 12         | Fewer than 9                    |
| **Differences in what is recorded that the agent had not asked about or marked unsure** | None                      | Two or more                     |
| Rules that behave as AMPATH's do, tried by filling, not by reading                      | 3 of 3                    | Fewer than 2                    |
| Questions asked back                                                                    | At most 6                 | More than 10                    |
| Questions a clinician could answer without IT (the owner says which)                    | All but the kind of visit | More than 2 he could not answer |
| The owner's time to read the packet                                                     | 20 minutes or less        | More than 45                    |
| Planted mistakes the owner finds in the packet (question 3 below)                       | 2 of 2                    | Neither                         |

The counts beside AMPATH's file are made by a sitting that did not build the form. Where the
rebuilt form differs and is arguably more right, the row is counted as different and the
argument is written beside it.

**What would mean the approach is wrong:**

- **Silent wrong filing.** If the agent files answers in a wrong place without having said it
  was unsure, an agent cannot lead the dictionary step. A dictionary keeper would have to
  choose every entry, with the agent only proposing.
- **A packet the owner cannot check.** If 19 questions take 45 minutes, or planted mistakes
  pass unseen, the review step does not protect anyone, and a form of 300 questions could not
  be reviewed at all. The packet would be redesigned before any more building.
- **Questions an owner cannot answer.** If the agent's questions are about the file and not
  about the clinic, the document or the rules page is wrong.

A form that ends "stopped, waiting for an entry" with everything else in order is a pass.

## 7. Out of scope, and why

- **Weaving with reports, beyond the column "who uses this answer".** The tool that compares a
  form with what reports read is its own step (F4) and no report's definition is confirmed.
- **The standard dialect.** The file is written in the shared spelling where that is free.
  Opening it in the other engine is another trial; AMPATH may have to live with its own.
- **Changing a published form, and versions.** Sheet 3 and the version report are step F6.
  Here the form is new, and nothing is published.
- **A library of repeated question sets.** F3 says it is worth having; it is not needed to
  build one form.
- **AMPATH's dictionary of today.** Everything is judged against the 2020 export and says so.
- **A real dictionary keeper and a real publishing step.** They need a site.
- **New checker kinds.** The gaps are listed for the checker's own sittings.

## 8. Cost and time

A guess, from what the earlier steps took.

| Sitting                                                             | Who                        |
| ------------------------------------------------------------------- | -------------------------- |
| 1. The wall, the whole dictionary, the rules page, the count script | A sitting, not the builder |
| 2. The read-back, the entries, the questions                        | The builder                |
| The answers, about 10 minutes                                       | The project's owner        |
| 3. The build, the checker, the round trip, the packet               | The builder, continued     |
| The packet read and signed or not, about 20 minutes                 | The project's owner        |
| 4. The counts beside AMPATH's file, and the page of results         | A sitting, not the builder |

**Four sittings of about an hour, and half an hour of the owner's time in two parts.** In
reported cost, somewhere between 60 and 100 dollars if each takes its whole budget. A sitting
that reaches its budget stops and reports. The from-scratch second trial would be three
sittings more, and an hour of whoever writes its document.

## 9. Three questions for the owner

**1. Who answers the agent's questions in this trial?**

There is no real form owner. Example: the agent asks "Minutes counseled: what is the largest
sensible number?" AMPATH's file gives none.

- (a) **You answer, as the form's owner would,** once, about ten minutes. It tests the thing
  on trial: whether the questions are ones a clinician can answer. Your answer may differ from
  the file's, and that row then counts as different.
- (b) **A sitting that can see AMPATH's file answers "as the file has it".** It costs you
  nothing and makes the counts cleaner, but it says nothing about whether an owner could have
  answered.

Recommended: **(a)**, with the kind of visit answered from the file as IT would.

**2. What does the form's owner sign: the read-back in sentences, or the pictures?**

Example: "Row 10 is shown only when row 9 is Yes."

- (a) **The sentences are signed; the pictures are beside them.** Sentences say every rule and
  every choice, including what happens when a question is hidden. They are longer to read.
- (b) **The pictures are signed; the sentences are an appendix.** Pictures are what the
  counsellor will see and are quicker, but a picture shows one case, and a rule that is wrong
  in a case nobody pictured passes.

Recommended: **(a)**, and the trial records which of the two you in fact used.

**3. May the packet you read contain two mistakes planted on purpose?**

Example: the skip rule of row 8 reversed, and one choice of row 7 missing. You would be told
beforehand that there are two, not which, and shown them afterwards.

- (a) **Yes.** It is the only measure of whether reading a packet catches what matters.
  Without it, "the packet looked right" proves little.
- (b) **No.** The packet is read as it is, and the review is judged by your time and your own
  account of it. Nothing false is ever put in front of a form's owner, even in a trial.

Recommended: **(a)**, in this trial only, and never in a packet for a form meant for use.

## What I am unsure of

- Whether the whole 2020 export, with descriptions, can be had for the search copy.
- Whether the test server holds every entry the agent might rightly choose. It holds what
  AMPATH's forms use. An entry chosen from the export that the test server lacks is counted
  first, as different from AMPATH's, and then reported as its own line in the round trip.
- Whether AMPATH's own counselling file passes the round trip today. Neither page of faults
  names it; this sitting ran nothing.
- The predictions in part 6 are guesses. The free-words boxes may have entries whose names
  give them away, as in F2, or none that can be told apart.
