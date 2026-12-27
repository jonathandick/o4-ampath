# Form building: from an owner's document to a published form

27 Dec 2026. A design sitting. Documents only: no program was written, nothing was built, and no
check was written. No patient's record was met; every patient, line and question in the worked
example is invented. AMPATH's public form builder was read from a copy fetched by `git clone`
(`AMPATH/ngx-openmrs-formbuilder`, commit `991e115`) and never run. No AMPATH server was
contacted, nobody at AMPATH was asked anything, and nobody is named. The 125 form files were read
and not touched.

This page is for the project owner to judge. The three questions of part 9 were decided on
27 December 2026, and the answers are written there. Nothing else in it is decided, and nothing is
built from it before the owner has seen it. Mockups are beside it:
[form-building/mockups.html](form-building/mockups.html), made-up content only.

It stands beside [semantic-layer.md](semantic-layer.md), [reports-and-etl.md](reports-and-etl.md)
and `specs/form-checker.md`, and edits none of them. What it would change in them is gathered in
part 3 and part 6 as proposals.

**What the owner has said, in paraphrase.** A form at AMPATH began as a document, in a word
processor or a spreadsheet, in which the form's owner described the questions. A forms team
turned that document into a schema with a builder program. One step of that work was semantic:
finding each question's concept in the dictionary, or having one created. With agents, the
builder program is not wanted: the agent is handed the document. The schema stays as what a form
is (a form is not written as a program). Most of what forms are for at AMPATH is reporting,
though every form also serves the clinician; a form's owner often does not know that a question
feeds a report, and yet the reports depend on particular forms supplying particular answers.
Some forms feed no report. Sub-forms shared between forms were harder than expected and of
doubtful worth: a set of questions used in many forms is to be handled while a form is built,
not by passing sub-forms between published forms. A faulty form is never worked round in the
entry engine; it is mended in its file, ideally before publishing, and the tool that finds
faults stands apart from the entry engine. An existing concept comes before a new one: CIEL
first, then other standard dictionaries, and a site's own concept with its CIEL match recorded
where it has one. There is one forms engine, which a distribution may extend.

**Words used.** A form's _owner_ is the clinician or programme lead who asks for the form and
answers for what it asks. The _document_ is what the owner writes. The _schema_ is the form's
file, in AMPATH's JSON shape, which the entry engine draws. The _builder_ is whoever turns the
document into the schema: here an agent. The _build record_ is a second file, kept beside the
schema, saying for each question where it came from and why its concept was chosen. A _concept_
is the dictionary's entry for one thing that can be recorded. A _term_ is a word a report uses
about a patient ("active", "on ART"), and a _sentence_ is one numbered statement of how recorded
answers are taken to answer a term; both are from the semantic layer design. The _register_ is
that design's register of terms and recorded facts. The _checker_ is the form checker of
`specs/form-checker.md`. The _weave_ is the tie between a form's questions and the terms that
read them.

## In short

- **The process** (part 1): the owner fills a document from a template; an agent reads it and
  writes back what it understood and what it must ask; the agent builds the schema and a build
  record; the checker and the weave tool each print a report; the owner reads a packet that puts
  the built form beside their own document; a second reader checks the concepts; IT publishes
  through a step that runs the checker against the site's own dictionary. **Three things stop a
  form:** an unanswered question from the agent, no owner's signature on the packet, and a fault
  the checker shows would stop the form opening or saving (the two kinds already decided).
- **An agent decides what changes nothing that is recorded, and asks about everything that
  does.** Identifiers, order within a section, the drawing of a question: decided. Number or
  list, units, required or not, what an empty answer means, a concept that fits only nearly, a
  question a report reads: asked.
- **Concepts** (part 2): look first in the site's own dictionary, then CIEL, then other standard
  dictionaries; create only when none fits. Every question's record keeps the concept, where it
  was found, the CIEL match, the candidates turned down and why. A new concept is drafted by the
  agent and created by a named dictionary keeper at the site, never by the agent. A match found
  in the 2020 export is marked "to confirm" until the same check has been run against the site's
  own dictionary, which the publishing step does.
- **The weave with reporting** (part 3): the link is kept **once, on the report's side**, in the
  register's list of recorded facts, in the dictionary's own terms. The schema carries no mark.
  The form's owner is not asked to tag questions; the document has one column, "who uses this
  answer", where "I don't know" is an allowed answer. A tool compares a form with the register
  and prints, for the owner, the few questions that feed a term and the many that feed none.
  Checked before publishing: a sentence no form in use can answer; a question a term reads that
  has changed; a change of version that would move a count with nobody having said so. Today
  these only warn, because no term is confirmed.
- **Reuse** (part 4): a library of question sets in this repository. The builder copies from it;
  the build record keeps each copy's origin and the library's version; the checker reports a
  copy that has drifted. A change to a library entry changes no published form.
- **Versions** (part 5): a published file is never edited. Any change is a new version with a
  new file. Saved records stay as saved and are opened with the version that saved them. Reports
  read by concept and so span versions; the version report says which terms would see something
  different, and from when.
- **The checker** (part 6) stays one file, one dictionary, one list. It is asked for four new
  kinds. Findings about reports are not the checker's: they come from the weave tool, as the
  reports design already ruled.
- **Kept and dropped** (part 7): the schema's shape is kept whole. The builder program is
  dropped as the place where forms are made. Sub-forms named inside a published form are
  dropped. A site that wants a builder screen can have one, on three conditions.
- **The plan** (part 8): seven steps, about $185 of reported cost if each takes its whole
  budget. The first ends in a document the owner can read: one real AMPATH form written
  backwards into the document its owner might have sent. The second is the cheapest proof: a
  sitting that has never seen the form's file rebuilds it from that document, and the two are
  compared question by question. Predicted: the same concept for at least 19 of 24 questions.
- **Three questions for the owner** are in part 9, each with the answer given on
  27 December 2026.

## The worked example, used throughout

All of this is invented. No such line exists in the definition pages of this repository.

> The ministry revises its monthly report and adds a line: **3.8, On ART and given three months
> of medicine or more**. It counts each patient currently on ART whose last visit in the month
> gave medicine to last 84 days or longer. The HIV programme's clinical lead, who owns the adult
> return visit form, sends a document asking for one new question, "Medicine given today, to
> last how long?", with the choices 1, 2, 3 and 6 months, and a second, "If less than three
> months, why?".

The example is carried through every part, in boxes like this one, and through the five mockups.

## 1. The process

### What exists today, as read

- **AMPATH's builder** is a web program. It signs in to an OpenMRS server, lets a person add
  pages, sections and questions through screens or by typing the JSON directly, searches the
  server's dictionary for a concept by name or identifier, shows the form as it would be drawn,
  and saves the schema to the server with a name, a version and a published mark. It has screens
  for sub-forms ("reference forms") and a wizard for updating the forms that use a sub-form when
  the sub-form changes. As read from its folders; it was not run.
- **What the builder does not do, as far as could be read:** it does not keep the owner's
  document, does not record why a concept was chosen, does not know of any report, and does not
  check a form against the dictionary beyond showing what a search returns.
- **What that process left behind,** measured by the checker over the 125 files: 737 certain
  faults, 50 against the 2020 dictionary export, 1,686 warnings; 100 of the 125 forms have at
  least one certain fault; 3 of the 29 forms in use cannot be opened as written. One form has 84
  questions whose concept is the words `concept needed`. These are not a judgement of the people
  who built them; they are what any process gives when nothing reads the file before it is
  published.

### Alternatives considered

| #   | Way                                                                                                                                              | For                                                                                                             | Against                                                                                                                                                  |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A   | **AMPATH's way:** a forms team with a builder program                                                                                            | Known. A person sees the form as they make it                                                                   | Needs a trained team. The document and the reasons are lost. Nothing checks before publishing                                                            |
| B   | **The agent alone:** document in, published form out                                                                                             | Fastest                                                                                                         | An agent's guess about meaning is published unseen. A concept chosen wrongly is found a year later, in a report                                          |
| C   | **A spreadsheet that is the form:** the owner fills a strict sheet, one row a question, with fixed column values, and a program turns it to JSON | No agent, no judgement, the same result every time. A known idea outside OpenMRS                                | The owner must learn the strict sheet, which is the builder program again in another dress. It cannot find a concept. Owners wrote prose, and will again |
| D   | **The agent with stops:** document in; the agent's reading and questions back; a built form with its record; two reports; a packet signed        | The owner writes as they always did. Every judgement is either asked or written down. Faults stop before a ward | Slower than B by one round of questions. Needs the template, the record and the packet to be built                                                       |

**Recommended: D, borrowing C's table.** The template's middle is a table with one row for each
question, because most of a form is said best in rows; but any cell may hold plain prose, and
the agent, not a program, reads it. Nothing in the template needs an identifier, a concept
number or a rule written in code.

### The steps

| #   | Step                   | Who                                     | Takes in                                                   | Puts out                                                                                                                                                                 |
| --- | ---------------------- | --------------------------------------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | **Write the document** | The form's owner                        | The template; for a change, the last version's packet      | The document (mockup 1)                                                                                                                                                  |
| 2   | **Read it back**       | An agent                                | The document, the dictionary, the library, the register    | "What I understood": every question numbered in plain words; "what I decided" with reasons; "what I must ask", each with choices and a recommendation (mockup 2)         |
| 3   | **Answer**             | The form's owner                        | The agent's questions                                      | Answers, kept with the document. An answer that changes the document changes the document                                                                                |
| 4   | **Find the concepts**  | An agent; the dictionary keeper for new | The answered document, the dictionaries                    | For each question a concept with its record (part 2); for each gap, a drafted proposal for a new concept                                                                 |
| 5   | **Build**              | An agent                                | Steps 3 and 4; the library                                 | The schema, in AMPATH's JSON shape; the build record beside it                                                                                                           |
| 6   | **Check**              | The checker and the weave tool          | The schema, the dictionary, the register, the last version | Two lists: the form's own faults; what each term would receive and what changed (mockup 4). Faults of the build go back to step 5 without troubling the owner            |
| 7   | **Review**             | The owner; then a second reader         | The packet: the built form beside the document (mockup 3)  | The owner's signature that the form asks what they meant. The second reader's signature on the concepts and on anything the weave tool raised                            |
| 8   | **Publish**            | IT at the site                          | The signed packet                                          | The checker is run once more against the site's own dictionary. If it passes, the file is published under a new version; the packet and record are kept with it for good |
| 9   | **Look again**         | The owner; the report's keeper          | The first month's records                                  | For a form that feeds a term: the count before and after, with the patients who make the difference. No sitting; a page                                                  |

**The second reader** is a person who knows the dictionary and the programme: at AMPATH, what
the forms team's most experienced member was. It may be helped by an agent that did not build
the form. It is never the builder.

**IT** does not judge a form. IT runs the publishing step and owns the server.

### What stops a form from being published

| What                                                                                                                         | Whose rule                                                                                                                                                                                                               |
| ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A question from the agent that the owner has not answered                                                                    | This design. The agent may not answer for the owner, and may not build round the gap                                                                                                                                     |
| The owner has not signed the packet                                                                                          | This design                                                                                                                                                                                                              |
| The checker shows the form **would not open** or **could not be saved**, run against the site's own dictionary               | Already decided for the checker, for a new version only. A concept the site's dictionary does not hold is of this kind: the answer could not be saved. So a new concept not yet created stops the form, with no new rule |
| A second reader has not signed the concepts                                                                                  | This design, and the one stop that could be dropped for a form that changes no concept                                                                                                                                   |
| _Not a stop today:_ anything about a report. The weave tool warns only, as decided, while no term's sheet has been confirmed | Question 1 in part 9 asks what should happen once one is                                                                                                                                                                 |

Everything else the checker finds is shown to the publisher and the owner and stops nothing.
Nothing already published is taken down.

### What the document must contain

Three sheets (mockup 1 shows them filled):

1. **The front sheet.** The form's name. Who fills it and at what kind of visit. Whether it is
   new, or a change to a form in use, and which. Why it is wanted, in a sentence. Which reports
   or registers the owner knows it must serve, or "none that I know". Who to ask.
2. **The questions,** one row each: the section it sits in; the question as the nurse reads it;
   the kind of answer (a date, a number with its unit and its sensible limits, one choice, many
   choices, yes or no, free words); the choices, in order; whether it must be answered; when it
   is shown; **who uses the answer** (the clinician at the next visit, a named report, the
   pharmacy, "I don't know"); and "same as on" another form, if the owner knows it is.
3. **For a change only: what changes.** Each row marked new, changed or removed, with the
   reason. Rows not mentioned stay as they are.

A document that is not in this shape is not refused. The agent reads what it is given, puts it
into the template's shape as "what I understood", and asks for what is missing. The template is
how to be asked fewer questions, not a gate.

### What an agent may decide, and what it must ask

The line is drawn at **what is recorded and what it means**.

| The agent decides, and writes down                                                             | The agent must ask                                                                                                          |
| ---------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| A question's identifier inside the file                                                        | Number or list, where the document and the concept disagree                                                                 |
| The order of questions inside a section, where the document gives none                         | The unit, or the limits, where the document gives none or differs from the concept                                          |
| How a question is drawn, among drawings that record the same thing                             | Whether a question must be answered, where the document does not say **and** a term reads it                                |
| The exact wording of a rule in the schema's own language, from the owner's plain words         | Any rule the owner's words leave open ("shown for women": of what age?)                                                     |
| A concept, where one in the site's dictionary has the same meaning, kind of answer and answers | A concept that fits only nearly: broader, narrower, a different kind of answer, or answers that do not match the choices    |
| Taking a set of questions from the library, where the document says "same as on"               | Departing from the library's entry in anything but wording                                                                  |
| Spelling and capitals in labels, shown to the owner as changes                                 | Anything that would have two questions of the form share a concept                                                          |
|                                                                                                | Anything the weave tool raises: a question a term reads is changed, removed, or can be left empty where it could not before |
|                                                                                                | Whether a new concept is wanted at all, when none fits                                                                      |

Where a question is required but no term reads it and the document is silent, the agent decides
"not required" and says so in "what I decided". A wrongly optional question loses an answer; a
wrongly required one stops a nurse saving.

> **The example.** The agent decides the identifier, and that the new questions go after the
> regimen question because the document says "with the medicines". It asks four things (mockup
> 2). The first: the site's dictionary already has a concept for the number of days of medicine
> given, used by a pharmacy form, and the document asks for a list of months. One fact kept two
> ways would give two answers to one report. It offers three choices and recommends the number
> of days, with the nurse shown the common amounts.

## 2. The semantics step

### Finding a concept

**The order,** for each question and each choice in a list:

1. **The site's own dictionary.** If the site already records this fact, the new question must
   record it the same way, or last year's records and next year's will not be read together.
   Its CIEL match is noted where it has one.
2. **CIEL.** If the site has none and CIEL has one, CIEL's concept is brought into the site's
   dictionary as it stands, with CIEL's identifier. Nothing is created.
3. **Other standard dictionaries** held on Open Concept Lab (a national dictionary where there
   is one, then other implementers' published ones). Brought in the same way, with its source.
4. **None fits:** a new concept, in the site's dictionary, by the steps below.

This is the owner's stated order with one thing said aloud: the site's own concept is looked
for first because the data is already recorded under it, and CIEL is the first place to look
for anything the site does not have. Of the 2,622 concepts the 125 forms take from the 2020
export, 1,364 carry a CIEL mapping there; so for about half, "the site's own" and "CIEL's" are
already the same concept.

**Alternatives considered.** (a) _CIEL first even where the site has its own:_ cleaner on
paper, and it would split every fact's history in two at the day of the change. (b) _Search by
name alone, as the builder program does:_ quick, and it is how "one choice of four" came to be
drawn as a number: the name matched and the kind of answer did not. (c) _Let the owner pick from
a list:_ the owner knows the meaning and not the dictionary; they are asked about meaning, in
plain words, and never shown identifiers to choose from.

**A match is judged on four things, not on the name:** the meaning (from the concept's
description, not only its name); the kind of answer; for a list, that every choice in the
document is among the concept's answers; for a number, the unit and the limits.

### What is recorded for each question

In the build record, one entry for each question and each choice:

```yaml
question: artDaysGiven # the identifier in the schema
document_row: 14 # the row of the owner's document it came from
concept: '…' # the long identifier the schema uses
name: 'DAYS OF MEDICINE GIVEN' # made up
source: site # site | CIEL | another dictionary, named | new
ciel: 'CIEL:…' # the match, or "none found"
match: same # same | narrower | broader | new
kind_of_answer: number, whole, days, 1 to 366
why: 'Already recorded by the pharmacy refill form; same meaning and unit.'
turned_down:
  - concept: 'MONTHS OF MEDICINE GIVEN (list)' # made up
    why: 'Does not exist; would have been new, and a second way to record one fact.'
looked_in: [site (2020 export), CIEL (dated)]
confirmed_against: "the 2020 export; to confirm on the site's own dictionary"
decided_by: "the owner's answer to question 1"
```

The second reader signs this list, not the JSON. It is what the builder program never kept.

### Creating a concept where none exists

| Alternative                                                         | Judged                                                                                                                                                                        |
| ------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The agent creates it on the server                                  | No. A dictionary is shared by every form and report, and a concept once used cannot be taken back                                                                             |
| A placeholder goes into the form, to be filled later                | No. This is the `concept needed` of today's files: 84 questions on one form that can save nothing                                                                             |
| Ask CIEL for it and wait                                            | Right for the long run and too slow for a form wanted this quarter                                                                                                            |
| **The agent drafts; a named dictionary keeper at the site creates** | **Decided, 27 December 2026.** The draft is offered to CIEL at the same time; if CIEL takes it, the site's concept gains the CIEL match later, and the records need no change |

- **Who:** the site's dictionary keeper, a named role. One person may hold it together with
  second reader.
- **The draft** (a file, kept in this repository under the form's folder): the name, a
  description a clinician would accept, the kind of answer, the answers or the unit and limits,
  the class, the nearest concepts in the site's dictionary and in CIEL, and why each will not
  do.
- **Where it is created:** in the site's own dictionary, by the keeper, by the site's usual
  means. The keeper writes the new identifier into the draft; the agent puts it into the schema
  and the record.
- **For AMPATH:** the record says `source: new`, the date, the role that approved it (never a
  person's name in this public repository), the draft's file, and "offered to CIEL: yes or no".
- **Until it exists on the site's dictionary, the form cannot be published,** by the rule
  already decided: its answer could not be saved.

### Answer sets, units and kinds of answer

- **A list's choices are the concept's answers,** or some of them. A choice the concept does
  not have is a change to the dictionary (the keeper adds the answer), never a quiet reuse of
  another concept for the list.
- **Each choice is a concept too,** found by the same order. "Other" and "Unknown" have long
  had concepts; a new one is never made for them.
- **The concept's kind of answer rules.** If the document says a list and the only concept is a
  number, that is a question to the owner, not a thing to draw one way and save another.
- **Units are said in the document and compared with the concept.** Days are never turned into
  months by a rule in the form without the owner being asked; a report that reads "84 days or
  more" and meets a 3 counts nobody.
- **Limits** come from the concept. The owner may ask for narrower ones on the form, never
  wider.

### The age of the 2020 export

The only copy of AMPATH's dictionary that is public is from October 2020. The forms are newer.

| Alternative                                                               | Judged                                                                              |
| ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Treat the export as the dictionary                                        | No. A concept made in 2022 would be called missing, and a new one made in its place |
| Do nothing until a fresh copy is had                                      | No. Most of the dictionary has not changed, and a first search is worth having      |
| **Search it first; mark every match "to confirm"; confirm at publishing** | **Recommended**                                                                     |

- A match in the export is written `confirmed_against: the 2020 export`. It is good enough to
  build and review with.
- "None fits" found in the export is **never** enough to draft a new concept. Before a draft,
  the keeper searches the site's live dictionary. This is the one place the export's age could
  do lasting harm: a duplicate concept.
- The publishing step runs the checker against the site's own server, stated to be the owner's
  own (the checker's existing `--owners-own`). Only then is any dictionary finding certain, and
  the record's entries are re-marked with that date.
- A fresh export of the concept tables alone would remove most of this; it is asked for in the
  plan (step F7), and nothing waits on it.

## 3. The weave with reporting

### What must be true, and where it could be written

For a line to count a patient from a form, the reports design names six things: the kind of
visit, the concept, the answer, that the concept is asked once, what an empty answer is read as,
and the kind of answer. The semantic layer design moved these to the term: each term's sentences
read named recorded facts, kept as data in the dictionary's own terms.

The question here is the direction of the link between a form's question and a term.

| #   | Direction                                                                                                                                             | For                                                                                                           | Against                                                                                                                                                                                                              |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A   | **Form to term:** each question in the schema carries a mark, "feeds line 3.8"                                                                        | Whoever opens the file sees it                                                                                | The owner often does not know. A mark is a second copy of what the report already says, and the two part. A new report would mean editing every published form. The report finds answers by concept, never by a mark |
| B   | **Term to form:** each term lists the forms and questions it reads                                                                                    | The report's keeper sees their sources                                                                        | A form is added and the term's list is stale. The pipeline does not read by form, so the list is a claim nothing enforces                                                                                            |
| C   | **One register both read:** each term's sentences name recorded facts by concept, answers and kinds of visit. A tool finds where forms and facts meet | One place. True to how a report really finds an answer. A new form or a new report needs no edit to the other | Nobody can read the link off the form's file or off the term's sheet; it must be printed                                                                                                                             |

**Recommended: C, with two additions that give A and B their use without their copy.**

1. **The owner states intent in the document, not in the schema.** The column "who uses this
   answer" may name a report. That is a request to be checked, not a fact to be stored: if the
   document says a question is for the monthly report and no term reads its concept, the build
   stops and asks. Either the term lacks a sentence (the report's keeper has work to do) or the
   concept is the wrong one.
2. **The register states what it expects to be supplied.** For each recorded fact: under which
   kinds of visit, and that at least one form in use must ask it. That is B's list turned from a
   claim into a check.

What "feeds" each question is then **printed, never typed**: by the weave tool, from the schema
and the register, each time. It is printed into the packet and kept there with the register's
version, as a record of what was true when the form was signed.

Most questions feed no term, and the print says so in one line ("343 of 348 questions feed no
report") and not 343 times.

> **The example.** The owner's document says the new question is "for the new ministry line".
> When the document arrives, the register has no term for it. The agent's reading says so
> (mockup 2, question 4): the question can be built, but nothing will count it until the
> report's keeper writes the term **given three months or more**, with its sentences: M1, "a
> patient was given three months or more if the days of medicine given at the month's visit are
> 84 or more"; M2, "where the days were not written, the patient is taken not to have been".
> Once that term exists, the packet shows the new question feeding M1 and M2 and, through them,
> line 3.8; and shows that the form's return date goes on feeding **active**.

### What is checked before publishing

By the weave tool, which is the "second, separate tool" of the reports design: it uses the
checker's reading of a form, and is not part of the checker or of the entry engine.

| #   | Finding                                                                  | How it is found                                                                                                                                                                                                                                         | Example                                                                                                                                     |
| --- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| W1  | **A sentence no form in use can answer**                                 | For each sentence, look for a form in use that saves under a kind of visit the term accepts and asks the fact, with the answers the sentence names. Run over all forms in use, not only the new one                                                     | M1 before the new version is published: no form asks the days given at an HIV return visit                                                  |
| W2  | **A question a term reads has changed**                                  | The old and new versions compared on the six things, fact by fact: concept, answers offered, required, when shown, kind of answer, kind of visit                                                                                                        | The new version no longer requires the return date; sentence A2 will now apply to more patients                                             |
| W3  | **A change that would move a count with nobody having said so**          | W2, read through the sentences: for each changed fact, which sentence now decides, and in which direction the count moves. And: each sentence's pair of made-up patients is tried against the new version: can both still be entered through this form? | The unit changes from days to months: sentence M1 compares with 84, every answer is now 6 or less, and line 3.8 falls to nothing (mockup 5) |
| W4  | **The owner's stated purpose is not met**                                | The document names a report for a question, and no term reads its concept                                                                                                                                                                               | The example, before the term is written                                                                                                     |
| W5  | **A fact a term reads is asked twice, or under the wrong kind of visit** | The checker's shared-concept finding, read against the register: shared and read by a term is graver than shared                                                                                                                                        | A second "ART plan" question on a new page; the report would take whichever it meets                                                        |
| W6  | **A question the form no longer asks was the last source of a fact**     | W1 run as if the old version were withdrawn                                                                                                                                                                                                             | The only form that asked "patient-reported current treatment" is retired                                                                    |

**The trial of the made-up patients in W3 is the strongest of these and the cheapest.** Every
sentence in the register already has a pair of invented patients, one recorded fact apart, with
opposite answers. If a new version of a form can no longer record the fact that separates them
(the question is gone, the answer is no longer offered, the unit has changed), the sentence can
no longer be met through that form, and the tool can say so with the patient's name.

**All six warn and none refuses,** as decided, while the terms' sheets are unconfirmed. Each
warning says so. _Decided, 27 December 2026: once a term is confirmed, it may hold a new version
back until the report's keeper has written "seen" (part 9, question 1)._

### What the form's owner is shown

- **On the packet's page** (mockup 3), beside each question: the terms it feeds, or nothing.
  For a question that feeds a term: the sentence in full, the lines of the reports that use the
  term, and what must stay true for the count to stay as it is ("asked at every return visit;
  in days; cannot be left empty").
- **At the head of the packet,** three plain lines: how many questions feed a report; which
  reports; and what, if anything, this version changes for them.
- **For a change of version** (mockup 5): each term touched, the sentence that will now decide,
  the direction, and the made-up patient who shows it.
- **Never:** a concept number, a column's name, or a request to tag a question.

### What the semantic layer design must change

Proposed; that page is not edited here.

1. **A recorded fact's entry gains the kind of answer, the unit, and the kinds of visit it is
   read under.** Today it has the concept, the answers and what empty means. Without the unit
   and kind of answer, W3's plainest case cannot be found.
2. **A recorded fact gains "must be asked by at least one form in use".** With it, W1 and W6
   are checks, run whenever a form is published or retired and whenever a sentence is added.
3. **"A form's owner marks nothing" is kept for the schema and loosened for the document.** The
   owner may say what a question is for. Nothing is stored from it but the question asked back.
4. **A sentence's pair of made-up patients gains, for each, the form they would be entered
   through.** The pairs then test forms as well as rules.
5. **Each term's sheet names a keeper by role** (the report's keeper). Someone must be asked
   when W4 fires, and question 1 of part 9 needs someone to acknowledge.
6. **The tool's print "what would each term receive"** is named as part of the packet and of the
   pre-publish report, in this design's words.
7. **Its plan** gains nothing new: the fact lists are its step, and the reports design's step 6
   is the weave tool's first slice. This design's step F4 is that step, with W1 added.

## 4. Reuse without sub-forms

### What was read

AMPATH's builder lets one form name others as sub-forms and draw pages or sections from them.
Among the 125 published files, **one** still names sub-forms (the MDT form v1.3, which names
three), and it is one of the three forms in use that cannot be opened here: the entry engine's
reader refuses a file that names sub-forms. Every other file holds its questions written out in
full. So in what is published, shared sets are already copies, and copies with no record: the
return date is asked in 54 forms, and nothing says which of the 54 were meant to be the same.

### Alternatives considered

| #   | Way                                                                                                                             | Judged                                                                                                                                                                                           |
| --- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A   | Sub-forms named in the published form and joined when the form is opened                                                        | AMPATH's way. A change to the sub-form changes every form that names it, on a ward, with no new version and nobody having signed. The owner's judgement: harder than expected, of doubtful worth |
| B   | Sub-forms joined when the form is built, and every form rebuilt and republished when one changes                                | Better: what is published is whole. But a change still reaches forms whose owners did not ask for it                                                                                             |
| C   | Copy by hand, no record                                                                                                         | What the 125 files are in fact                                                                                                                                                                   |
| D   | **A library the builder copies from; the copy's origin recorded; drift reported; no change reaches a published form by itself** | **Recommended**                                                                                                                                                                                  |

### The library

- **Where:** in this repository, one file for each set of questions (the visit's date, place
  and provider; the return date; the ART plan with its regimen questions; a TB screen). Each has
  a name, a version, the questions in the schema's own shape, their concepts with the same
  record as part 2, and a line on what each is for. The engine never reads the library. Only
  the builder does.
- **Copying:** the builder writes the set's questions into the form's schema in full. The build
  record notes, for each copied question, the set, its version, and a fingerprint of the
  question as copied.
- **Departing:** a form may differ from the set where its owner asks: another label, a narrower
  list. The record says which differences were asked for, and by which answer.
- **Drift,** reported by the checker (part 6, kind 17): a copied question that differs from its
  origin in a way the record does not explain. Differences in what is recorded (concept,
  answers, kind of answer, required, rules) are put on the checker's gravest shelf of warnings;
  differences in wording on its lightest.
- **Seeding it:** not by writing sets from nothing. Step F3 counts what recurs across the 125
  files, and the first entries are the sets that already recur and that a term reads.

### When a library entry changes

1. The entry gets a new version, by the same process as a form: a document, a reading, a
   packet, a signature. Its owner is the programme that owns the fact (the HIV programme owns
   the ART plan).
2. **No published form changes.** Each form that copied the old version is listed as "one
   version behind", with what differs.
3. Each such form's owner decides, at that form's next version, to take the change or to stay,
   and the record says which.
4. Where a term reads the changed question, the weave tool raises it on every form listed, so
   that "stay" is a choice made knowing what the report will see.
5. A change that must reach every form at once (a concept withdrawn) is a round of new versions,
   each published by its own packet. It is slow on purpose.

> **The example.** The new question is first built for the adult return form alone. When the
> youth return form's owner asks for the same question a month later, it is moved into the
> library as "months of medicine given, v1", the adult form's record is amended to say its
> questions are a copy of it, and the youth form copies it. Nothing published changes.

## 5. Versions

**A published file is never edited.** Any change, however small, is a new version: a new file,
a new number, a new packet. The 125 files here are already held so, by a fingerprint of each.

| Alternative                                                                             | Judged                                                                                                                                           |
| --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Mend small things in place                                                              | No. "Small" is exactly what nobody checks, and a record saved last month could no longer be shown as it was entered                              |
| Rewrite old records to fit the new version                                              | No. A saved record is what a clinician wrote that day                                                                                            |
| Two grades of number, one for changes to wording and one for recording                  | Tempting, and it turns on a judgement that the number then hides. Not recommended                                                                |
| **Every change is the next number; the version report says what kind of change it was** | **Recommended.** The report's first line is one of: _wording and layout only_; _what is recorded has changed_; _what a report reads has changed_ |

- **What a new version is.** A new file, with AMPATH's own naming kept (the name ends in the
  version). Its packet includes the version report: every question added, removed or changed,
  the six things for each changed question, and the weave tool's findings.
- **Records saved under the old version** stay exactly as saved. Each record says which form
  saved it. It is shown, and corrected, with the version that saved it; so an old version's file
  is kept for good and stays openable for its own records, though it is no longer offered for a
  new visit.
- **Reports** read by concept, not by form, so a count runs across versions without being told.
  That is why a version can change a count silently, and why the version report exists. Where a
  version changes what a term receives, the term's sheet gains a dated note ("from the adult
  return form v2.3, the days given may be left empty"), and the first month's count is shown
  before and after with the patients who make the difference. A month already sent stays as
  sent, as decided.
- **A form no longer in use** is withdrawn: not offered, file kept, records kept and readable.
  Withdrawing is an act with its own small report: the weave tool's W6, run as if the form were
  gone. A form is never deleted.
- **The versions kept side by side today.** Among the 125 files, nine forms are present in more
  than one version (the clinical encounter form in five). The site's list names the one
  offered. The others are the withdrawn versions above, and they are why this rule costs
  nothing new.

> **The example.** The question is published in v2.2. A year on, the owner asks that it be
> asked in months, because nurses think in months (v2.3). The version report's first line is
> "what a report reads has changed". Sentence M1 compares the answer with 84. Under v2.3 the
> made-up patient who was given three months is recorded as 3, and is no longer counted; the
> line would fall to nothing in the month the form changes, and no program would have failed.
> The report offers three ways out: keep days and show the nurse months beside the box; change
> the term to read both, with a date; or go ahead knowing. Mockup 5.

## 6. Where the checker sits

The checker is run three times in the process, on the same file, by the same command:

| When                      | By whom    | Against                                             | A finding means                                                            |
| ------------------------- | ---------- | --------------------------------------------------- | -------------------------------------------------------------------------- |
| After each build (step 6) | The agent  | The dictionary held here                            | The build is mended before the owner sees anything                         |
| In the packet (step 7)    | The reader | The same                                            | The owner and second reader see what is left                               |
| At publishing (step 8)    | IT         | The site's own server, stated to be the owner's own | The two stopping kinds refuse. Dictionary findings are now certain or gone |

**What stops and what warns** is as already decided, and this design changes none of it:

- **Stops a new version:** a fault the checker says a user would meet as _does not open_ or
  _cannot be saved_, at the grade certain. At publishing, the dictionary findings are graded
  certain too, because the dictionary is then the owner's own. In today's kinds that is, for
  example, a question with no identifier, one identifier on two questions, a list with no
  entries and no source, a concept the dictionary does not have, a number asked of a concept
  that holds a list.
- **Warns:** everything else, on the four shelves already ruled, gravest first.
- **Never touched:** a form already published.

**Four new kinds are asked of it.** Each reads the file, the dictionary and (for 17 and 20) the
build record; none reads the register.

| #   | Kind                                                                                   | Grade                                                                                                                            | Why                                                                                                                        |
| --- | -------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| 17  | A copied question has drifted from its library origin (`library-drift`)                | Warning; gravest shelf where what is recorded differs, lightest where wording does                                               | Part 4                                                                                                                     |
| 18  | A choice offered that is not among its concept's answers (`answer-not-in-concept`)     | Against the dictionary; whether a server refuses it has not been tried, and must be before a grade of "cannot be saved" is given | Part 2. The checker's spec lists this assumption as not tried                                                              |
| 19  | The form's unit or limits disagree with the concept's (`unit-or-limits`)               | Against the dictionary, as a warning                                                                                             | Part 2. The triage form's z-scores, held as whole numbers in the 2020 export, are a real case                              |
| 20  | The build record and the file disagree, or a question has no entry (`record-mismatch`) | Certain; nothing a user sees                                                                                                     | The record is only worth signing if it is the file's. AMPATH's 125 files have no record, and for them this kind is not run |

**What is not asked of it.** Findings W1 to W6 belong to the weave tool. The reports design
ruled that the tool which speaks of reports "adds nothing to the checker's sixteen kinds", and
the reason holds: the checker's findings are true of a file and a dictionary; the weave tool's
are true only of a register that today nobody has confirmed. Printed together in the
pre-publish report (mockup 4), under two headings, they read as one page and stay two tools.

## 7. What is kept from AMPATH's way, and what is dropped

| From AMPATH                                                                                          |                   | Why                                                                                                                                                                                       |
| ---------------------------------------------------------------------------------------------------- | ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The owner writes a document                                                                          | **Kept**          | It is how clinicians say what they want, and it was never the weak point                                                                                                                  |
| The schema's shape: pages, sections, questions, concepts by identifier, rules written as expressions | **Kept whole**    | The engine draws all 125 files unchanged. A new form is a file of the same shape, so AMPATH's own tools can read it. Not one key is added to the schema                                   |
| The semantics step, and concepts before anything                                                     | **Kept**          | And given a record                                                                                                                                                                        |
| The version in the form's name; the published and retired marks                                      | **Kept**          |                                                                                                                                                                                           |
| A forms team                                                                                         | **Changed**       | From builders to readers: the second reader and the dictionary keeper. The knowledge is kept; the clicking is not                                                                         |
| The builder program as the place a form is made                                                      | **Dropped**       | The owner's steer. Honestly: what is lost is seeing the form grow as it is made. The packet's drawn form (mockup 3) gives that back, later in the process and to the owner instead        |
| Sub-forms named inside a published form                                                              | **Dropped**       | Part 4. One file of 125 still uses them and it cannot be opened here. The engine goes on refusing such a file with a specific error; that is not a way round, it is the fault being named |
| Publishing with nothing having read the file                                                         | **Dropped**       | Part 1                                                                                                                                                                                    |
| A placeholder for a concept                                                                          | **Dropped**       | Part 2                                                                                                                                                                                    |
| Typing JSON by hand into the builder's editor                                                        | **Not forbidden** | A file from any source goes through the same publishing step. Its record then says "no document", and the packet says so on its first line                                                |

**What is honestly uncertain in dropping the builder.** A forms team with a builder could mend
a label in a minute. Here the smallest change is a document, a reading, a packet and a
signature. For a one-word change that is heavier. The process must make that round take
minutes, not days, or people will ask for the old way back; step F6 measures it.

**A site that still wants a builder screen** can have one, and AMPATH's own is public. It would
need three things to live inside this process and not beside it:

1. **It writes the build record as well as the schema:** for each question, the concept's
   source and match, and the library entry it was taken from. AMPATH's builder writes neither.
2. **It takes shared sets from the library and writes them out in full,** and never writes a
   sub-form's name into a file.
3. **Its "publish" is the publishing step:** the same checker, the same two stops, the same
   packet for the owner. A screen that can publish past the checker is the old process.

As the checker's spec already says, such a screen is specified when it is wanted, with mockups,
and not before.

## 8. The plan

Each step is one or two sittings. No step starts until the one before has reported its number
beside the prediction. Budgets are in minutes and dollars of reported cost; a step that reaches
its budget stops and reports, finished or not. As elsewhere in this project, checks are written
by a sitting that is not the builder, from this page, before the build. "Top" and "middle" say
which grade of agent a sitting needs; a middle sitting is given a page to follow and judges
little.

**The cheapest experiment that shows whether the process works** is steps F1 and F2 together:
one real AMPATH form is written backwards into the document its owner might have sent; a
sitting that has never opened that form's file rebuilds it from the document and the public
dictionary; the rebuilt file and AMPATH's are compared question by question. The form proposed
is the enhanced adherence form v1.1: 24 questions, in use, small enough for one sitting. The
adult return form (346 questions) is not a first experiment.

| Step   | What is done                                                                                                                                                                                                             | What the owner sees at the end                                                                                                                                   | Measure, predicted beforehand                                                                                                                                                                                                                                                       | Budget and grade                                              | Stop                                                                                                                                               |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| **F1** | The template, as a page. The enhanced adherence form v1.1 written backwards into a filled template, in plain words: no identifier, no concept number, no rule in code                                                    | **The document.** The owner, who has seen real ones, can say whether it reads like what owners sent, and what real ones lacked                                   | All 24 questions have a row. At most 3 cannot be said without an identifier                                                                                                                                                                                                         | 60 min, $15. Top                                              | More than 6 cannot be said plainly: the template is wrong; back to a design sitting                                                                |
| **F2** | A comparison script is written first, by a separate sitting. Then a sitting given only the document, the dictionary and this page builds the schema and the build record, and lists its questions back                   | A table: 24 rows, AMPATH's question beside the rebuilt one, same or different in concept, kind of answer, choices, required, rule. The questions the agent asked | Same concept for at least 19 of 24. Same kind of answer for at least 22. At most 6 questions asked back. The checker finds nothing certain in the rebuilt file                                                                                                                      | 45 min, $10 for the script, middle. 90 min, $25 to build, top | Fewer than 14 the same: finding concepts from plain words does not work as designed; the semantics step needs a person leading it. Stop and say so |
| **F3** | Measured, nothing built: which sets of questions recur across the 125 files, in how many shapes each, and which of them a term reads                                                                                     | A page: the ten most repeated sets, each with its count and how many different shapes it takes ("the return date: 54 forms, n shapes")                           | At least 5 sets recur in 10 forms or more. The return date takes more than 3 shapes                                                                                                                                                                                                 | 45 min, $10. Middle                                           | Fewer than 3 recurring sets: the library is not worth building yet; part 4 waits                                                                   |
| **F4** | The weave tool's first slice (the reports design's step 6, with W1 added): the facts of lines 3.1 and 3.2 as data; the print "what each term receives" for the 29 forms in use                                           | For the adult return form v2.1: the handful of questions that feed a term, and one line for the rest. For each sentence, which forms in use can answer it        | Reproduces the pages' own counts (return date in 54 forms, ART plan in 24, regimen started in 28). 3 of 3 planted breaks warned. At least one sentence found that no form in use can answer                                                                                         | 45 min, $10 for checks, middle. 90 min, $25, top              | The counts not reproduced: the fact lists or the pages are wrong; mend those first. Waits on the semantic layer's own first step                   |
| **F5** | The checker's kinds 17 to 20: checks first, then the build. Kind 18's assumption (a server refuses an answer its concept does not hold) is tried before the kind is graded                                               | The rebuilt form of F2 with one planted fault of each kind, and the checker's list naming each                                                                   | 4 of 4 planted faults found. No new finding on any of the 125 files from kinds 17 and 20 (they have no record). Kind 18 finds between 20 and 200 across the 125: a guess, to be proved wrong                                                                                        | 45 min, $10 for checks, middle. 90 min, $20, middle           | Kind 18 finds more than 500: it is noise as written; grade it lower before it is shown to anyone                                                   |
| **F6** | The version report, on two real versions of one AMPATH form (the triage form v1.1 and v1.2), then the worked example of this page built end to end from a made-up document on the test backend, publishing step included | The packet for a real change of version. Then the example's five pages, real and not mocked, and a refused publish                                               | Every difference between the two triage files appears in the report and nothing else does. The example: 4 questions asked back; the publishing step refuses once and passes once. Time from a one-word change in a document to a signed packet: under 15 minutes of an agent's work | Two sittings, 90 min and $25 each. Top                        | The one-word change takes over an hour: the process is too heavy for small changes; redesign the small-change path before anything else            |
| **F7** | Not a sitting. Asked of AMPATH through the owner: a fresh export of the concept tables alone, or one run of the checker against the site's own server by someone there                                                   | How many of the 50 findings against the 2020 export are still true                                                                                               | None made                                                                                                                                                                                                                                                                           | None                                                          | None. Nothing waits on it                                                                                                                          |

All told: about nine sittings and $185 of reported cost if every step takes its whole budget.
F1 to F3 depend on nothing else and can begin at once. F4 waits on the register's first facts.
F5 and F6 wait on F2.

**What is in no step:** a library with entries in it (after F3 says it is worth it); a
publishing step on a real server (it needs a site); a builder screen.

## 9. Three questions for the owner

**1. Once someone who knows a report has confirmed a term, may the report hold a form back?**

Today the weave tool only warns, because every definition page is unconfirmed. Suppose the term
"given three months or more" has been confirmed, and a new version of the adult return form
drops the question it reads. The ministry's line would fall to nothing the month the form
changes. Should the new version be:

- (a) published with a warning to its owner, as now;
- (b) held until the report's keeper has written "seen", which is not agreement and cannot be
  withheld for more than a stated number of days;
- (c) refused until the term or the form is changed?

**Decided, 27 December 2026, by the project owner: (b).** "Seen" is not agreement, and it has a
limit of days; the number of days is not yet fixed. The form's owner keeps the last word on their
form, and the one person who would otherwise find out from a wrong count finds out before.

**2. Who creates a new concept for AMPATH?**

Suppose no concept exists for "the reason fewer than three months of medicine were given". The
agent can draft it: a name, a description, the answers, the nearest concepts and why they will
not do. Then:

- (a) the agent creates it in the site's dictionary;
- (b) a named dictionary keeper at the site reads the draft and creates it, and the draft is
  offered to CIEL at the same time;
- (c) it goes to CIEL, and the form waits until CIEL has it?

**Decided, 27 December 2026, by the project owner: (b).** Still to be said: whether AMPATH has, or
would name, such a keeper, and whether the same person may be the second reader of forms.

**3. Should a form's owner be asked what each question is for?**

The earlier designs say an owner marks nothing, because owners often do not know that a
question feeds a report. This design adds one column to the owner's document: "who uses this
answer". For the example, the owner writes "the new ministry line" beside the new question and
"I don't know" beside many others. Should that column be:

- (a) left out, so the owner is never asked;
- (b) there, with "I don't know" always allowed, and used only to ask a question back when the
  owner names a report that nothing in the register reads;
- (c) there and required for every question?

**Decided, 27 December 2026, by the project owner: (b).** It catches the one case no
tool can find from the report's side: an owner who believes a question is being counted, when it is
not.

## 10. What I am unsure of

- **What a real owner's document looked like.** The template is reasoned, not copied from one.
  F1's document is written backwards from a finished form and will be tidier than any real one.
  If a real one, with names removed, could ever be shown, the template should be redrawn from
  it. The owner's eye on F1 is the nearest thing to that.
- **Whether a sitting can truly rebuild blind.** In F2 the form's file is in the same
  repository as the builder. The sitting is told not to open it, and the comparison is made by
  another. That is a rule, not a wall.
- **Whether finding a concept from plain words works at AMPATH's scale.** The site's dictionary
  has many near-duplicates, as any old dictionary does. My 19 of 24 is a guess. Where two
  concepts fit equally, the right one is the one last year's records used, and only the site's
  data can say which; no public source can.
- **How records saved under an old version are opened for correction** in the entry engine
  today. Part 5 says "with the version that saved them". I did not read whether the engine does
  so, and it is a requirement on it if it does not.
- **Whether a server refuses a choice its concept does not hold.** The checker's spec lists it
  as not tried. Kind 18's grade waits on it.
- **The count of forms in use.** The site's list has 29 entries; the page of sources says 27
  HIV forms. I used 29, as the checker reports.
- **How heavy the process is for a one-word change.** Part 7 says so; F6 measures it. If it is
  heavy, a short path for "wording and layout only" is the first thing to design, and it must
  still end in the same publishing step.
- **Whether AMPATH's builder truly keeps nothing of why a concept was chosen.** I read its
  folders and its concept search, not every screen.
- **Open Concept Lab as the place to look for "other standard dictionaries".** CIEL is there
  and this repository already reads it from there. Which other dictionaries on it are worth a
  site's trust is a judgement for the dictionary keeper, not made here.
- **The made-up line 3.8** is only an example. Whether the ministry's real report has anything
  like it, I do not know and did not look.

## Where this was read

- In this repository: `docs/design/semantic-layer.md` (the register of terms; part 7 on forms),
  `docs/design/reports-and-etl.md` (part 10, the six things and the tool that tells a form's
  owner), `docs/design/indicator-and-dataset-definitions.md` ("In short"), `specs/form-checker.md`
  and `specs/form-checker-rulings.md` (both sittings), the decisions page,
  `docs/reports/moh-731/currently-on-art.md` and `starting-art.md` (part 3 of each),
  `forms/SOURCE.md`, `forms/forms.json`, `engine/harness/forms-dictionary/README.md`.
- Counted at this sitting, by a short script over files held here, and checked by nobody else:
  1,364 of the 2,622 concepts taken from the 2020 export carry a CIEL mapping; one of the 125
  form files names sub-forms; nine forms are present in more than one version; the enhanced
  adherence form v1.1 has 24 questions and the adult return form v2.1 has 346, counting a
  group and its members each as one.
- The checker's figures over the 125 files (737, 50, 1,686; 100 forms; 3 of 29) are as given to
  this sitting, not run by it.
- `AMPATH/ngx-openmrs-formbuilder` at commit `991e115`: its README and the names of its folders
  and services (the form editor, the concept search, the reference-forms screens, the wizard
  for updating forms that use a sub-form, the save dialog). Read, not run.
- Not read: AMPATH's report server repository, any AMPATH server or wiki.
