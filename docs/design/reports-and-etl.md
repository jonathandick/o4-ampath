# Reports and the ETL: a design and a plan

25 Dec 2026. A design sitting. Documents only: no program was written, nothing was built, and
nothing was run. No patient's record was met; every patient spoken of here is invented. AMPATH's
public code was read from a copy and never run, and no AMPATH server was contacted.

This page is for the project owner to judge, and for later sittings to build from, one step at a
time. Nothing in it is decided until the owner says so, except the tooling choices in part 10,
which are made here and are the owner's to overturn.

**Words used.** A _report_ is a set of counts a clinic sends each month. A _line_ is one count,
such as "Currently on ART". _ETL_ is the name AMPATH's programmers give the programs that copy
what the forms saved into large flat tables, from which reports are counted. A _definition page_
is one of the pages under `docs/reports/`: what a line means in plain sentences, the facts it
needs, and invented patients with the right answer for each.

## In short

- **What exists at AMPATH** is four steps of programs on a separate server, whose rules are
  written nowhere but in the programs. As read: no report has a single test.
- **Problem 1, starting from scratch.** Recommended: the definition page comes first and is the
  thing a person approves; the count is computed straight from the visits as the forms saved
  them; every count can be opened into its patients, each with the reason they are in or out;
  the invented patients are the check. Flat tables come later, only for speed, and only when
  shown to give the same answers.
- **Problem 2, given what exists.** Recommended: leave AMPATH's programs alone and put two
  things beside them. First, the same definition pages and invented patients, used to test
  AMPATH's own programs on invented data. Second, an independent calculator that works each line
  out from the definition page and is laid beside the existing report: a second opinion, which
  lists the patients on whom the two disagree. That calculator is the same one problem 1 needs,
  so the work on problem 2 is the first half of problem 1.
- **The first step** is the one the coordinating session proposed, kept small and with its
  limits said: a calculator for one line, "Currently on ART", over that line's eight invented
  patients on the test backend. Predicted: five of the eight can be entered through the real
  forms, and the calculator agrees with the page on all eight. It will show whether a page is
  clear enough to build from and whether the forms can record what the line needs. **It will not
  show that the page is right.** Step 3 does that.
- **Three questions for the owner** are in part 9.

## 1. What exists today at AMPATH

### As read

Read at fixed points of AMPATH's public repositories: `AMPATH/etl` at commit `f2c02d9` (last
changed 10 Nov 2026) and `AMPATH/etl-rest-server` at commit `0321a07` (15 Dec 2026).

1. **The clinic's forms save into the patient record** (OpenMRS). A visit record holds its
   answers, each under a concept, some inside groups.
2. **A second server reads a copy of that database.** The programs are written in the database's
   own language (SQL). They read the record's tables directly and write into a database of their
   own, named `etl`.
3. **Step one, flattening.** For each visit record, one row: every answer packed into a single
   piece of text as "concept number = value". Answers that were struck out are left out. Groups
   are not kept: all the answers of a visit lie side by side. The repository's own instructions
   say this runs every five minutes on weekdays from early morning to evening; a newer scheduler
   in the same repository runs the same programs one after another and then starts again.
4. **Step two, the HIV summary.** One program of 2,133 lines. One row for each visit record whose
   kind is on a list of forty numbers. It searches the packed text for the concept numbers it
   knows. Where a visit did not answer, most columns carry the answer forward from the patient's
   earlier visit.
5. **Step three, the monthly dataset.** One program of 1,156 lines, set to run each night at
   22:30. One row for each patient for each month, taken from the patient's
   last clinical visit on or before the month's end. Here the patient is given a status for the
   month: active, defaulter, lost to follow-up, transferred out, dead.
6. **Step four, the report server.** A separate program that answers the clinic app's request for
   a report. It holds 689 report definition files. Each says which table to read, which rows to
   keep and how to count them by age and sex. For the monthly HIV report (MOH 731) it holds three
   sets of definitions.
7. **Released months are frozen.** The newest MOH 731 code asks the database for "the last
   released month". A report for that month or an earlier one is read from a frozen copy of the
   monthly table; a later month is read from the live table. So a month's numbers stop moving
   once it is released. (This is new since the trial pages, which could not say what the frozen
   table was for.)
8. **Many versions lie side by side.** The repository holds 17 versions of the HIV summary program
   and six of the monthly dataset. The scheduler names which one it calls.
9. **Tests.** The report server has eight files of tests. All are about logging in and
   permissions. None tests a report. The ETL repository has none. Its instructions ask a
   contributor to try a changed program on a test server by hand.
10. **Written definitions.** I found no page that says what a line means or why a rule was
    chosen. The rules (30 days late and still active; the visit date plus 30 where no return date
    was given; the placeholder date of 1 January 1900; the list of forty kinds of visit) are in
    the programs only. The repository has a folder of older indicator definitions as statistical
    programs and a spreadsheet of concepts; I did not open either.

The six definition pages already here (`docs/reports/moh-731/`) are a reading of steps two to
four for section 3 of MOH 731, with 38 things flagged that look unintended.

### Not verified

- **What runs in production:** which scheduler, which version of each program, which of the
  three sets of MOH 731 definitions a clinic's report comes from.
- **What makes the frozen copy and sets the released month.** Neither repository writes them.
  Presumably a person does, each month.
- **How the report reaches the ministry** after the clinic sees it.
- **Anything about behaviour.** Nothing was run, today or in the trial. Every statement above
  is what the text of the programs says.
- **How long the programs take** on AMPATH's data, and what they cost the server.

## 2. The worked example

One line is carried through the whole page: **MOH 731 line 3.2, Currently on ART**, as its
definition page has it.

- A patient is counted for a month if, at their last clinical visit on or before the month's
  end, they are _active_ and have _a regimen on record_.
- _Active:_ not dead before the month began, not transferred out, and the month's end no more
  than 30 days after the return date. Where no return date was saved, the visit date plus 30
  days stands in.
- _A regimen on record:_ any regimen ever recorded, until a visit's ART plan says "Not on ARVs"
  or "Stop all".

The page has eight invented patients, A to H, for March 2030. Two of them:

- **A** was seen on 10 February with a return date of 1 March and did not come back. 31 March is
  30 days late: still active, counted.
- **B** is the same but for a return date of 28 February. 31 days late: a defaulter, not counted.

One day's difference in a typed date moves a patient in or out of the ministry's count. That is
the kind of rule a physician can judge and a form owner never sees.

## 3. Problem 1: in an ideal world, starting from scratch

The owner's starting point, in paraphrase: most of what the forms are for is reporting; a form
serves care and reporting at once; a form's owner may never know which questions feed a report.
So the report's side must state what it needs, and the forms must be able to answer.

### Alternative A: the definition first, counted straight from the record

- **Written first, approved by a person:** for each line, the definition page (meaning, facts,
  invented patients with right answers). The person who answers for the report approves the
  meaning and the answers. Nobody is asked to approve a program.
- **Then a calculator,** written from the page by someone who was not shown the right answers'
  reasoning beyond the page. It reads each patient's visits as the forms saved them, groups
  included, and says for each patient: counted or not, in which cell, and why ("active: 31 March
  is 30 days after the return date of 1 March; regimen on record since 10 February").
- **Every count opens into its patients.** A clinic that doubts a number can see who is in it
  and why, and who just fell out and why.
- **The check** is the invented patients, entered through the real forms, counted by the
  calculator, and compared with the approved answers. It runs whenever a form, the page or the
  calculator changes.
- **Flat tables** are added only when the calculator is too slow on real numbers of patients,
  and each must give the same answers on the invented patients before it is used.
- _For:_ the rule lives in one readable place; a wrong count can be traced to a patient and a
  sentence; nothing is lost on the way (groups are kept); a form's owner needs to know nothing.
- _Against:_ counting from the record patient by patient is slow at AMPATH's size (hundreds of
  thousands of patients, by public accounts; I have no figure), so the speed work is put off,
  not avoided. And it is new: nobody at AMPATH works this way today.

### Alternative B: flat tables as today, done properly

- Keep the shape AMPATH has: flatten, summarise, a row per patient per month, count rows. Add
  what is missing: a definition page for each column, tests with invented patients, one version
  of each program.
- _For:_ it is fast, it is what AMPATH's programmers know, and reports that share a table are
  cheap to add. More than fifty report definition files already read the monthly dataset.
- _Against:_ the rule for one line is spread over three programs (what the summary carried
  forward, what the monthly step made of it, what the definition counted), so "why is this
  patient not counted" has no single answer. The flattening has already lost the groups, and a
  dose of one vaccine can be read as the dose of another. From scratch, this builds the fast
  version before knowing what it must compute.

### Alternative C: the record system's own reporting tools

- OpenMRS has a reporting module, and there is a health-data standard for writing a measure as
  a computable rule. Lines would be written in one of those.
- _For:_ shared with other OpenMRS sites; other people keep the machinery.
- _Against:_ the rule is still a program a physician cannot read, so the definition page and the
  invented patients are needed all the same. It means adding software to the backend, which this
  project has ruled out as a first step. And how well either fits AMPATH's rules (carry forward,
  "the month's visit") is unknown to me; I did not study them.

### Recommendation

**A.** The page is the home of a line; the calculator is written from it and is checked by
invented patients whose answers a person approved; flat tables are a later speed-up that must
prove itself. C is worth a look only once two or three lines exist to try it on. B is what A
grows into where speed demands it, table by table.

Two things A leaves open, both in the owner's questions (part 9): whether a line's page says
what today's code does or what is meant, and what happens to a month's count when a visit is
typed in late.

## 4. Problem 2: given how it is done today

The owner's description, in paraphrase: flat tables built by SQL on a separate server, the logic
in code, with no checks and no record of how it was arrived at. The server is separate because
it is not strictly part of the frontend; the distribution needs reports all the same.

### Alternative A: rewrite the programs table by table

- Port each table to a cleaner program, old and new side by side, until they agree.
- _For:_ ends with a maintainable ETL.
- _Against:_ "agree" needs known answers, and there are none today. It changes AMPATH's server,
  which is not this project's to change. It is the largest piece of work on this page. It is
  where a project goes in circles.

### Alternative B: leave the programs alone and test them from outside

- Use the definition pages and invented patients as a test of AMPATH's own programs: load the
  invented patients into an empty throwaway database, run AMPATH's programs unchanged, and
  compare what they count with what the page says.
- _For:_ it finds out whether the pages read the code rightly, which nothing so far has. After
  that, any change to a program that moves a count on an invented patient is seen the same day.
  It needs no patient data and no change at AMPATH.
- _Against:_ its size is not known. The programs read by AMPATH's own numbers for concepts and
  kinds of visit, and expect AMPATH's database. It tests only the cases somebody thought of.

### Alternative C: a second opinion beside the report

- The calculator of problem 1 is run over the same patients as the existing report, and the two
  are compared line by line. Where they differ, it lists the patients and its reason for each.
- _For:_ it catches what tests do not: real patients in situations nobody invented. It replaces
  nothing; the clinic's report is still AMPATH's. And it is the first half of problem 1: when the
  two have agreed for long enough on a line, that line can move.
- _Against:_ two answers for one line can confuse; who sees a disagreement must be settled
  (question 3). At AMPATH it would need leave to read records, which is far off and not this
  project's to arrange now.

### Alternative D: only warn when a form changes

- Keep, for each line, a list of what it reads (concepts, answers, kinds of visit). When a form
  changes, a tool compares the old and new form against the list and warns.
- _For:_ cheapest; catches the silent breaks before a form is published.
- _Against:_ sees nothing when the report's programs change.

### Recommendation

**B and C together, with D as their by-product; not A.** In order: the pages (begun); the
calculator on invented patients (the first step); AMPATH's programs run over the same invented
patients (B), which settles whether the pages are right; the form warning (D), which falls out
of the pages' lists of facts. C in production waits for a real backend and the owner's word. A
is AMPATH's to choose; if it is ever done, the invented patients are the tests it lacks today.

**How this joins problem 1.** The page, the facts and the invented patients are the same things
in both. They differ in one sentence at the head of a page: "what the code does" or "what is
meant".

## 5. The first step

### The proposal, judged

The coordinating session proposed: a small calculator that works out one section 3 line from
its definition page, over the invented patients, on the Docker test backend, and compares its
answers with the page's.

**What it would tell us:**

1. Whether a definition page is clear enough to build from. If a builder who sees only the page
   must ask what a sentence means, the page is not yet a definition.
2. Whether the forms can record what the line needs. The invented patients are today sentences
   ("seen 10 February, plan Continue, return date 1 March"). Entering them through the real
   forms shows which facts a form can save and which it cannot.
3. Whether the record can be read back well enough to count from, through the backend's
   ordinary interface, with no change to the backend.

**What it would not tell us:** whether the page is right. The page and the calculator rest on
the same reading of AMPATH's code. If the reading is wrong, they agree and are both wrong.
Agreement here must never be reported as "the report is correct".

### A different first step, considered

**Run AMPATH's programs on the invented patients first** (alternative B above). It answers the
larger doubt: is the reading right? But its size is unknown, it needs a database made to look
like AMPATH's, and if it stalls, nothing has been learned. The proposed step is small and of
known size, and what it makes (the invented patients as records, the reading of the record) is
needed by the larger step anyway.

**Judgement: keep the proposed first step, with four changes.**

1. **The line is 3.2, Currently on ART.** It rests on the two rules every section 3 line shares
   ("the month's visit" and "active"), so the dear part is done once.
2. **Its limits are printed with its result:** every output carries the mark of the page it
   came from, "not confirmed; it may only warn".
3. **The patients become records before the calculator is written, by a different sitting**
   (step 1a below), so that the builder cannot shape the test.
4. **The month is moved.** The patients are for March 2030, and as I understand it the backend
   refuses a visit dated in the future. They are entered for March 2026, every date moved back
   exactly four years. No leap day falls in the stretch used, so every count of days is the same.

### Its predicted measure

- **Entered through the real forms: 5 of 8** (A, B, E, G, H). Predicted not enterable: C and D
  (no return date, and the adult return form makes that question required) and F (a restart that
  saves no regimen). Those three are written to the backend directly, and marked so.
- **The calculator agrees with the page on 8 of 8.**
- **The builder brings back at most two questions** about what the page means.

Fewer than five through the forms is a finding about the forms, not a failure. Fewer than six
of eight agreeing, or more than four questions, means the page cannot yet be built from: stop,
and mend the page in a document sitting before any more building.

## 6. The plan, step by step

Each step is one or two sittings. No step starts until the one before has reported its number
beside the prediction. Budgets are in minutes and in dollars of reported cost. **A step that
reaches its budget stops and reports, finished or not.**

**Who writes the checks: never the builder.** The right answers come from the definition pages,
which were written before any calculator and by a sitting that builds nothing. For each step a
check-writing sitting turns the page into checks without seeing the builder's work; the builder
may not change a page, a patient file or a check. Where builder and check disagree, the
coordinating session rules which is wrong, and writes it down. A page's own truth is checked
twice more: by step 3, and at last by a person who knows the report.

| Step | What is done | What it proves | Measure, predicted beforehand | Budget | Stop | What would change course |
| --- | --- | --- | --- | --- | --- | --- |
| **1a** | A check-writing sitting turns line 3.2's eight patients from sentences into records: which form, which question, which answer, which dates (March 2026). No calculator | The forms can record what the line needs, or which facts they cannot | 5 of 8 through the forms; 3 written directly and marked | 60 min, $15 | At budget | Fewer than 3 through the forms: the test backend cannot carry this work as it is; say what it lacks and stop |
| **1b** | A builder writes the calculator for line 3.2 from the page alone. It reads the backend through its ordinary interface and prints, for each patient, counted or not and why | A page can be built from | 8 of 8 agree; at most 2 questions back | 90 min, $25 | At budget | Fewer than 6 agree, or more than 4 questions: mend the page first |
| **2** | Line 3.1, Starting ART (eight patients), on the same shared rules | A second line is cheap once the shared rules exist | 8 of 8 agree; the builder's cost under half of 1b's | 60 min, $15 | At budget | Cost not under half: the shared rules were not really shared; redesign before a third line |
| **3** | AMPATH's own programs, unchanged and fetched at the fixed commit, run over the same sixteen patients in an empty throwaway database with invented rows only | Whether the pages read the code rightly. The only step that tests the reading | AMPATH's programs agree with the pages on at least 13 of 16. Predicted misses: the two time-of-day edges (3.2 C and D) and one I cannot name | Two sittings, 90 min and $25 each | At the end of the second sitting, running or not | Not running after two sittings: stop, write down exactly what blocked it, and ask the owner whether to go on. Fewer than 10 of 16 agree: the reading method is not good enough; stop adding lines and re-read |
| **4** | The form warning. Each line's facts as a list a machine can read; a tool that compares a form with the lists | A tool can tell a form's owner that a change touches a report | It reproduces the pages' own counts over the 125 forms exactly (return date in 54, ART plan in 24, regimen started in 28). Three planted breaks on a copy of the adult return form: 3 of 3 warned. The 125 forms compared with themselves: 0 warnings | 90 min, $25, after a check-writing sitting of 45 min, $10 | At budget | Counts not reproduced: the lists or the pages' counts are wrong; find which before going on |
| **5** | The other four section 3 lines (3.3 to 3.6, thirty patients) in the calculator, then through step 3's run | The method holds for lines with harder rules (groups, places, food) | At least 26 of 30 agree with the pages; under 45 min a line | Four sittings of 60 min, $15 | Each at budget | Two lines in a row over budget: stop and report |
| **6** | Documents only. For one line, the ministry's own published wording beside the code's rule, and the patients on whom they differ | What "as meant" would change, in patients | Not a build; no number | 60 min, $15 | At budget | Waits on question 1 |
| **7** | Documents only. What a reports server for this distribution would be, and where it would live | Nothing yet; it is the point at which the owner is asked about a separate repository | None | 60 min, $15 | At budget | Not before steps 1 to 5 have reported |

All told, steps 1 to 5: about eleven sittings and $205 of reported cost, if every step takes
its whole budget.

**Sections 1, 2 and 5 of MOH 731** (testing, mothers and infants, post-exposure prophylaxis) are
not in this plan. They rest on other tables and each needs its own first reading. They come
after step 5, and only if steps 1 to 3 held.

## 7. What must be mocked, and what production would need

| The test backend lacks | For now | Production would need |
| --- | --- | --- |
| AMPATH's dictionary. It has invented copies of the concepts of the forms that open here, from the 2020 export | The calculator names a concept by its long identifier, as the forms do, never by AMPATH's number | AMPATH's own dictionary |
| The tie from a form's kind of visit to AMPATH's number for it, and so the list of "clinical" kinds | A small invented table in this repository, marked made-up, for the forms used | The tie, from AMPATH's database or its people |
| Forms that can save every fact. Twelve forms open and save here | Facts no form here can save are written directly and marked | Every form the line reads, opening and saving |
| A month in the future | March 2026 in the place of March 2030 | Nothing |
| Transfers out | Left out; no invented patient is a transfer, because the rule was not fully read | The rule read and confirmed |
| Laboratory results arriving from the laboratory | Not needed for lines 3.1 to 3.6 | The laboratory's feed |
| A released month and a frozen copy | Not mocked. Every run counts the record as it stands | A rule for late entries (question 2) |
| AMPATH's size | Eight to forty-six patients | A copy of the database to read, so the clinic's server is not slowed; a place to run each night; speed work, perhaps flat tables |
| Anyone who knows the report | The mark on every page and every output | A person who confirms each page |
| AMPATH's programs running (step 3 only) | An empty throwaway database with invented rows under AMPATH's numbers, apart from the test backend. AMPATH's programs are fetched at the fixed commit each time and not kept here | Not this project's: AMPATH's own server |

**No change to any backend's software is proposed** in steps 1 to 5. The calculator reads what
the backend already offers; step 3's database is a plain empty one with nothing of OpenMRS in it
but the shape of seven of its tables.

## 8. How this meets the form checker and form building

### The facts a form must record for a line

A report at AMPATH finds an answer by numbers alone, never by the form or the question's name.
For a line to count a patient seen on a form, six things must hold:

1. **The kind of visit** the form saves under is on the line's list.
2. **The concept** of the question is one the line reads.
3. **The answer,** for a question with a list, is one the line names ("Start ARVs", "Stop all").
4. **The concept is asked once** in the visit. Asked twice, the report takes whichever it meets.
5. **An empty answer means what the form's owner thinks.** For many columns, "not answered" is
   read as "same as last visit". So whether a question is required matters to the report.
6. **The kind of answer** is what the report expects: a date as a date, a number as a number.

For line 3.2 on the adult return form these are: the return date (required today), the ART plan
with its two stopping answers, and the two regimen questions.

### What is kept, and where

Beside each definition page, a short list a machine can read: for each fact, the concept, the
answers that matter, the kinds of visit, and what an empty answer is read as. It is taken from
part 3 of the page and carries the page's mark. This is step 4.

### How a tool tells a form's owner

- The form checker already reads a form's file and knows what it would save: which concepts,
  which answers, whether required, under which kind of visit. One of its sixteen kinds of fault
  is two questions sharing a concept, and its words already say that a report would read the
  second as the first.
- A second, separate tool takes the old and the new version of a form and every line's list,
  and prints what the change would do to each line. It is not part of the entry engine and adds
  nothing to the checker's sixteen kinds; it uses the checker's reading of the form.
- Its warning names the form, the question, the line, and what a clinic would see. For example:
  "The new version of the adult return form no longer requires 'Return to clinic date'. Line 3.2
  (Currently on ART) reads it. Where it is left empty, the report uses the visit date plus 30
  days, so a patient given three months of medicine would leave the count after two. The page
  for this line is not confirmed: this is a warning only."
- **It warns and never refuses,** as long as the line's page is unconfirmed. That is already
  decided. Whether it may ever hold a form back is not asked now.
- **A form's owner marks nothing.** They are never asked which questions are for a report. The
  report's side states what it reads; the tool finds the meeting points.
- **When a form is built** from an owner's written brief, the same tool run on the draft gives
  the "what would each report receive" sheet for the owner's packet.

## 9. Three questions for the owner

**1. When the code's count and the line's plain meaning differ, which number does the
distribution's report show?**

Example: a patient was seen on 1 March with a return date of 29 March, and died on 15 March.
AMPATH's code, as read, counts them as "currently on ART" for March; death counts only from
April. The line's name suggests they should not be counted.

- _The code's number:_ a clinic's count matches what it reports today and what the ministry has
  from earlier months. But a rule nobody may have chosen goes on as if it were official.
- _The meant number:_ the count says what its name says. But the day a clinic changes over, its
  numbers shift for no clinical reason, the ministry sees a step in the trend, and somebody must
  first say what is meant, line by line.

**Recommended: the code's number is the count, and where a meaning has been confirmed and
differs, the other number is shown beside it with the patients who make the difference.** A
correction then becomes a visible, dated choice for each line, not a side effect.

**2. A visit is typed in after the month's report has gone. Does that month's count change?**

Example: a patient is seen on 28 March on paper during a power cut, and the visit is typed in on
9 April. March's report went on 5 April. With the visit, the patient was active at the end of
March; without it, a defaulter.

- _The month stays as sent:_ what the clinic sees for March always equals what the ministry
  holds, and a clinic can answer for its number. But that patient was on treatment in March and
  is never counted for it. AMPATH's code, as read, works this way once a month is released.
- _The month is always recounted:_ March becomes truer over time. But the number on the screen
  no longer equals the number sent, and nobody can say afterwards why they differ.

**Recommended: the month stays as sent, and beside it the report shows what it would be if
counted today, with the patients who make the difference.** The clinic keeps a number it can
answer for and can see how much late entry costs it.

**3. When the second opinion disagrees with the report about a patient, who is shown the
disagreement?**

Example: for March the existing report says 418 currently on ART at a clinic; the independent
calculator says 412. Six patients differ, each with a reason ("return date 28 February, 31 days
late").

- _The clinic sees the six before it sends the report:_ the people who can open the chart and
  know the patient find the typing mistake or the real defaulter that month. But it is more work
  at every clinic every month, and while the pages are unconfirmed, some of the six will be the
  calculator's own mistakes.
- _Only whoever keeps the reports sees them:_ no clinic is troubled by a tool that may be wrong.
  But the people best placed to say which answer is right never see the question.

**Recommended: only whoever keeps the reports, until a line's page is confirmed; after that, the
clinic.** It follows the rule already made that an unconfirmed page may only warn.

## 10. Tooling choices, made here; the owner's to overturn

- The calculator is an ordinary small program written from the page. **No language for writing
  rules is invented**, and the page is not turned into a program by machine.
- It reads the backend through the interface the backend already has. It does not read the
  database and adds nothing to the backend.
- It is written in the language the distribution's checks are already written in, and is run by
  the session that changes it, as the other checks are. Nothing runs on GitHub.
- It lives in this repository in a folder of its own beside the forms. No new repository and no
  server until step 7, when the owner is asked.
- It names concepts by their long identifiers, as forms do.
- Each line's list of facts is a small file beside its page, with the page's mark.
- The invented patients' records are loaded by the same scripts that load the five patients the
  demonstration already has, into the same test backend, under names that say they are made up.
- For step 3, AMPATH's programs are fetched at the fixed commit when the step runs and are not
  copied into this repository. No licence file was found with them.
- The first line is 3.2. The month is March 2026.
- Every output of the calculator and of the form warning begins with the mark of the page it
  rests on.

## 11. The risks, and how the plan guards against them

**Going in circles on something bigger than it looks.** This is the chief risk. An ETL is the
kind of work where each answer opens two questions and a month passes. The guards:

- Every step has a number predicted before it starts, a budget, and a stop. A step at its budget
  stops and reports; it is not given "a little more".
- No step starts until the one before has reported its number beside its prediction.
- The step of unknown size (step 3) is boxed at two sittings, with the instruction to stop and
  say what blocked it.
- Nothing general is built first: one line, then a second, and only then anything shared. No
  rule language, no server, no new repository, no rewrite of AMPATH's programs.
- The builder never writes the checks, so "done" cannot be declared by the one who did it.
- Two steps in a row over budget, or a prediction missed by half, sends the work back to a
  document sitting like this one, not to another build.

**False comfort.** The calculator agreeing with a page proves nothing about the page. Guard: the
mark on every output; step 3; a person's confirmation as the only thing that removes the mark.

**The reading goes stale.** AMPATH's programs change; the pages are of fixed commits. Guard:
each page names its commit; a later sitting re-reads only what changed between commits.

**An oddity made official.** Writing down "dies in the month, still counted" can make it look
chosen. Guard: every page keeps "what looks unintended" apart from the rule; question 1.

**Two numbers for one line** confuse the people the report is for. Guard: questions 1 and 3; one
number is always "the count", the other always labelled.

**Real data.** None is needed for any step here. Guard: the repository's rule; and any sitting
that meets what looks like a real patient's record stops and says so.

**The test backend is not AMPATH's.** Its concepts are invented copies from a 2020 export and
most forms do not open on it. Something true there may be false at AMPATH. Guard: step 1a counts
what could be entered; the pages say what was not tied.

**Speed.** A calculator that takes a second a patient is useless at AMPATH's size. Guard: none
in steps 1 to 5; it is left open on purpose and is step 7's first subject.

## 12. What I am unsure of

- **Whether the pages are right.** Nothing has been run. This is the largest doubt and step 3
  is the first thing that touches it.
- **How large step 3 is.** I counted the tables the three programs read (seven of the record's,
  and a handful of their own), not what else they assume: the database's version, settings,
  other programs they call.
- **Whether AMPATH's programs may be run** on invented data by this project. They are public
  and I found no licence file. The plan fetches and does not copy; whether that is enough is not
  mine to say.
- **My prediction of 5 of 8 through the forms.** I read the form's file for the return date
  only. Whether "Stop all" can be saved with a regimen (patient E), and whether the initial form
  saves a past-treatment answer here (patient H), I did not check.
- **That the backend refuses future dates** for a visit. Believed, not tried.
- **The released month.** I read that the report server chooses the frozen table by it. Who sets
  it, when, and whether the frozen copy is the whole table or a part, I do not know.
- **Alternative C of problem 1.** I did not study OpenMRS's reporting module or the measure
  standard; my reasons against are general ones.
- **AMPATH's size and the programs' running time.** No figure read.
- **Which of the three sets of MOH 731 definitions is served,** as the trial already said.
- **Whether question 2 is settled law.** A ministry may have its own rule on correcting a month
  already sent. I did not look.
- **The budgets.** They are guesses from the trial's cost (about an hour for four lines of
  reading) and from this sitting. Building has not been tried.

## Where this was read

- This repository: the README, the decisions page, `docs/reports/` whole, `specs/form-checker.md`
  in outline, the test backend's files, the adult return form's file for one question.
- `AMPATH/etl` at `f2c02d9`: the instructions; the names of the scheduler's jobs and what each
  calls; the flattening program for the tables it reads; the two large programs for the tables
  they read; the count of versions. Not their rules again: those are from the trial's pages.
- `AMPATH/etl-rest-server` at `0321a07`: the instructions; the list of tests; the count of
  definition files; the part of the newest MOH 731 program that chooses the frozen table. No
  settings file was opened.
- Earlier design pages on forms and reports and on form building, for background. What is
  relied on from them is restated here.
