# Reports and the ETL: a design and a plan

25 Dec 2026. A design sitting. Documents only: no program was written, nothing was built, and
nothing was run. No patient's record was met; every patient spoken of here is invented. AMPATH's
public code was read from a copy and never run, and no AMPATH server was contacted.

This page is for the project owner to judge, and for later sittings to build from, one step at a
time. Nothing in it is decided until the owner says so, except the tooling choices in part 12,
which are made here and are the owner's to overturn.

**Words used.** A _report_ is a set of counts a clinic sends each month. A _line_ is one count,
such as "Currently on ART". _ETL_ is the name AMPATH's programmers give the programs that copy
what the forms saved into large flat tables, from which reports are counted. A _definition page_
is one of the pages under `docs/reports/`: what a line means in plain sentences, the facts it
needs, and invented patients with the right answer for each.

## In short

The owner's steer, in paraphrase: the way AMPATH does reporting today must be replicated in the
distribution; improvements to that same process are welcome and there are many to make; and a
more robust, more efficient and faster way of doing the analytics is wanted beside it. So this
page has **two tracks, in this order of priority**:

- **Track 1, required: today's pipeline, replicated faithfully.** AMPATH's own programs are
  brought unchanged and run beside the distribution's backend; only what is not public is
  rebuilt. It is shown to behave as the definition pages say, on invented patients. Then it is
  improved one change at a time, each change shown either to move no count or to move exactly
  the counts it was meant to (parts 3 and 4).
- **Track 2, beside it and never in its place: a better way of doing the analytics.** Each
  line computed from its definition, patient by patient, with the reason kept; stored as one row
  for each patient for each month; kept fresh by redoing only the patients whose records
  changed, with a nightly full recount to catch drift; a column store for the counting only if
  measurement shows the need (part 5).
- **One set of definitions and one set of invented patients serves both,** so each track checks
  the other, and both are checked against the page (part 6).
- **What exists at AMPATH** is four steps of programs on a separate server, whose rules are
  written nowhere but in the programs. As read: no report has a single test (part 1).
- **The first step** is not the one first proposed. Because replication is required and its
  size is the largest unknown, the first step is its smallest slice: the eight invented patients
  of one line entered as records, and AMPATH's first program (the flattening) run unchanged over
  them. Predicted: 5 of 8 patients can be entered through the real forms, and the flattening
  gives 9 rows for their 9 visit records. The small calculator that was proposed comes third, as
  the start of track 2 (parts 7 and 8).
- **Three questions for the owner** are in part 11. None asks whether to replicate.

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

## 3. Track 1, required: today's pipeline, replicated

This is the owner's second problem (given how it is done today: flat tables built by SQL on a
separate server, the logic in code, no checks, no record of how it was arrived at), with the
answer to "whether" already given: it is replicated. What follows is how.

### What is brought, unchanged

- **AMPATH's programs for steps one to three:** the flattening, the HIV summary, the monthly
  dataset, at the versions AMPATH's own scheduler names, fetched from the fixed commit. Not one
  line is edited. A program that is edited is no longer a replica.
- **AMPATH's report definition files for step four,** the "Ver. July 2023" set for MOH 731, as
  already decided, and the older set beside it.
- **The order and the timing** the scheduler gives: flattening, then the summary, through the
  day; the monthly dataset each night.

### What must be rebuilt, because it is not public or does not fit

| What | Why it is not simply brought | How it is rebuilt |
| --- | --- | --- |
| A database named `amrs` | AMPATH's programs read the record from a database of that name; the distribution's is named otherwise | A thin layer of that name that shows the distribution's record tables as they are. No program changes; no backend software changes |
| AMPATH's numbers for concepts and kinds of visit | The programs find answers by AMPATH's numbers. A backend carrying AMPATH's own dictionary has them. The test backend has invented copies under other numbers | On the test backend only: the same thin layer shows each invented concept under AMPATH's number, from a table of pairs kept here and marked made-up |
| The small tables the programs expect to find (a calendar of dates, a log, queues) | Made once by hand at AMPATH; partly in the repository, partly not | Made by a script kept here, each with a note of where its shape was read |
| The frozen copy and the "last released month" | Nothing in either repository writes them | Written here as an explicit, dated act ("release March"), the first improvement (part 4) |
| The report server | It is a large program that also does AMPATH's login and much else, and wants AMPATH's settings | First tried whole, in a boxed step. If it will not run without AMPATH's own services, only its counting is rebuilt: a small reader of the same definition files, marked "rebuilt, not AMPATH's" |
| Where it runs | AMPATH uses a second server reading a copy of the database | On the demonstration: a second database beside the backend's, on the same machine. In production: a copy of the database on a second server, as AMPATH has |

### How its output is shown to equal today's

There are three things "today's" could mean, and only two can be shown without AMPATH:

1. **Equal to AMPATH's programs:** true by construction, as long as they are brought unchanged.
   The check is that the fetched files match the fixed commit, byte for byte.
2. **Equal to what the definition pages say the programs do:** shown on the invented patients.
   Each patient has an answer on a page. The replica is run over the patient's records and its
   answer laid beside the page's. A difference means the page misread the code (the page is
   mended) or the rebuilt parts are wrong (they are mended). This is the first time the pages
   are tested by anything.
3. **Equal to the report a clinic at AMPATH receives today:** **cannot be shown from here.** It
   would need to be known which versions AMPATH runs, and a count from AMPATH to compare. This
   page promises the first two and says so wherever a result is printed.

### Alternatives considered for the replication itself

- _Rewrite the programs cleanly, table by table, and call that the replica._ Against: "the
  same" then rests on tests that do not exist yet, and every difference is an argument. It is
  also the largest piece of work on this page, and where a project goes in circles. A clean
  rewrite is track 2, checked against the unchanged replica.
- _Replicate only the counts, by a new program written from the definition pages._ Against:
  that replicates this project's reading of AMPATH's code, not AMPATH's code. It is the
  calculator of track 2 and useful as a second opinion; it is not a replica.
- _Bring the programs unchanged_ (recommended, as above). For: it is the only one of the three
  that is faithful without argument. Against: its size is unknown until tried (part 14), and it
  brings every oddity with it, which is what "faithful" means.

## 4. Improvements to that same process

Each improvement is run over every invented patient before and after. They fall in two kinds.

**A limit on how they can be made, for now.** The owner has allowed AMPATH's programs to be
run, on invented patients only, in a throwaway database, never against an AMPATH server and
never with real data. No licence file was found with them, so they are fetched at a fixed commit
when a step runs and are not copied into this repository. Whether they may ever be copied or
changed here is a later question for the owner. So an improvement is of one of two sorts, and
the tables say which: **round** the programs (tests, tables, scripts and tools of this
project's own, with AMPATH's programs untouched), which can be made now; or **inside** a program
(a changed version of AMPATH's SQL), which waits for that answer. In track 2 everything is this
project's own, so nothing there waits.

**Kind 1: must move no count.** Shown by every invented patient giving the same answer before
and after.

| Improvement | What it fixes | What it risks |
| --- | --- | --- |
| A definition page and invented patients for every line, run as tests on every change (round) | No checks; no record of what a line means | False comfort where a page is wrong; guarded by the mark and by a person's confirmation |
| One named version of each program in use; the others set aside (round: the replica fetches only the named ones) | 17 versions of the summary and six of the monthly dataset lying side by side | Something unseen still calls an old one |
| The lists inside the programs (the forty kinds of visit, the concept numbers a line reads) written out beside the programs with a reason for each entry (round), and later read by the programs from tables (inside) | A new form saved under a new kind of visit is silently never read; nobody knows why an entry is there | A slip in copying a list; caught by the patients |
| One set of MOH 731 definitions served, and named on the report (round) | Three sets; nobody can tell which made a number | A clinic that relied on the older set sees a change; so the older set is kept to compare |
| Releasing a month written down as one dated act that makes the frozen copy (round) | The step that is in nobody's code | Freezing at the wrong moment; guarded by showing "as sent" beside "as it would be today" (question 2) |
| Every count opens into its patients, each with the reason (round, through track 2's rows) | "Why is my number 412?" has no answer today short of reading SQL | Shows names to whoever may open the list; it must follow the record's own permissions |
| A warning to a form's owner when a change touches a line (part 10) (round) | Silent breaks when a form changes | Warnings from unconfirmed pages may be wrong, so they only warn |
| A nightly full recount compared with the table kept up through the day (round) | An update missed once stays wrong for ever | Costs the server time each night |

**Kind 2: moves counts, on purpose.** Each is its own dated change, approved by a person, with
the patients it moves listed beforehand. None is made until question 1 is answered. In the
replica every one of them is inside a program, so there it also waits for the owner's answer on
changing AMPATH's code. In track 2 each can be made as soon as it is approved, and the replica
beside it shows exactly which patients it moved.

| Improvement | What it fixes | What it risks |
| --- | --- | --- |
| Keep the groups when flattening | A vaccine's dose read as another's; one concept asked three times in one visit read as one | Every program that reads the packed text must change; counts that leaned on the loss move |
| "Not answered" read as empty unless the line's page says "as at the last visit" | Carry-forward that nobody chose, column by column | Many counts move a little; needs each line's meaning stated first |
| An honest "date unknown" in place of 1 January 1900 | New starts that are never counted in any month | "Starting ART" rises; a step in the ministry's trend |
| Death counted from the day it happens | A patient who died mid-month counted as on treatment | "Currently on ART" falls slightly |
| Each of the 38 flagged oddities, one at a time | As flagged on the pages | As above: each is a visible step in a trend |

## 5. Track 2, beside it: a more robust, more efficient and faster way

This is the owner's first problem (in an ideal world, starting from scratch) taken together
with his wish for better analytics. The starting point, in paraphrase: most of what the forms
are for is reporting; a form serves care and reporting at once; a form's owner may never know
which questions feed a report. So the report's side states what it needs, and the forms must be
able to answer.

### The alternatives for the analytics itself

Judged on three things. **Robustness:** can a wrong number be caught, and how. **Speed:** how
fresh a report is, and how long it takes to make. **Cost:** what it asks of a site with modest
hardware and few staff. Where a judgement is mine and not something read or measured, it says
"judgement".

| Way | Robustness | Speed | Cost at a modest site |
| --- | --- | --- | --- |
| **A. Flat tables rebuilt by batch programs** (today's shape) | As it stands, poor: no tests, rules spread over three programs. With pages and invented patients, fair: a wrong number is caught only if someone invented that case. A full rebuild always starts clean, which is a strength | As read at AMPATH: the summary follows the record within minutes; the monthly table once a night. A full rebuild takes hours by the repository's own instructions | Low. It needs only the kind of database server the site already runs, and a copy of the database so the clinic's server is not slowed |
| **B. Tables kept up to date as visits are saved** | The classic weakness is drift: one missed change stays wrong unseen. It is safe only with a regular full recount to compare (judgement, and common practice) | Freshest: seconds to minutes | Two forms. _A list of changed patients, redone in turn:_ low cost; AMPATH's programs already work this way, as read. _Reading the database's own log of changes with a separate tool:_ its documentation asks for the log to be kept row by row on the main server, and it is usually run with a message system beside it; more parts than a modest site should keep running (judgement) |
| **C. A column store beside the record's database** (a second kind of database, built for counting over many rows) | Adds none by itself. The same rules can be as wrong in a faster place | Counting over millions of rows in well under a second is what such stores are for (their claim and common experience; not measured here). Freshness depends on how it is fed | Two forms. _One that is a single file read by a small program, with no server to keep:_ very low. _One that is a server of its own:_ another service to run, feed and back up |
| **E. OpenMRS's own Reporting module, inside the backend** | Fair. Counts are built from named groups of patients, which can be opened. No tests come with it. Its documentation warns that stored reports may stop working in a later release | Computed when asked, from the live record, so always fresh; slow for wide date ranges by its own troubleshooting page; no figure found for a large site | No new server, but it runs on the clinic's own backend and slows it (the community's notes, and judgement), unless a second backend is kept for reports |
| **D. Each line computed straight from its definition, patient by patient, with checks** | Highest. Every patient has an answer and a reason; a wrong number is traced to a patient and a sentence of the page; the invented patients run on every change | Slowest if done from nothing for every report (judgement: minutes to hours at AMPATH's size; not measured) | Low in machines; it asks for the pages to be kept, which is people's time |

### Recommendation for track 2

**D for the rules, stored in the shape of A, kept fresh in the first form of B, with C held
back until measured.** In plain words:

1. **The rule for a line lives in one place,** written from its definition page, and answers for
   one patient and one month: counted or not, in which cell, and why.
2. **Its answers are stored as one row for each patient for each month,** with the reason
   beside the answer. This keeps the best idea in AMPATH's design (the monthly table) and drops
   the two weakest (answers packed into text with their groups lost; rules spread across three
   programs).
3. **Through the day, only patients whose records changed are redone,** from a list of changed
   patients. Each night everything is recounted from nothing and compared with the day's table;
   any difference is a fault to be reported, not smoothed over.
4. **Counting the rows is plain database work.** Only if step 10 of the plan measures it as too
   slow is a column store added, and then the single-file kind first.
5. **The check is the invented patients,** entered through the real forms, and the replica of
   track 1 run over the same patients.

**Alternatives to this recommendation, argued.**

- _OpenMRS's own Reporting module_ (way E in the table). For: it is the community's standard
  way; reports are built from named building blocks (a group of patients, a count over the
  group, a monthly set of counts), which is close to how a line is defined here; there is a page
  for running reports in the new frontend that others have built on it. Against, from its own
  documentation: a report made in it is stored inside the database, and its keepers do not
  promise that such a report will go on working in later releases; its advice for slow reports
  is shorter date ranges, simpler SQL and running at quiet hours; and the community's own notes
  say reporting on the same server slows the clinic. Against, by judgement: the rule is still a
  program a physician cannot read, so pages and invented patients are needed all the same; it
  runs inside the backend, so it competes with the clinic for the same machine unless a second
  backend is kept for it; and AMPATH's rules (the month's visit, carry-forward) would have to be
  written anew in its terms. It may well be the right home for simple lines later. It is not
  the first thing to build on, because adding to the backend is ruled out as a first step.
- _A standard for writing a measure as a computable rule._ Not studied.
- _A ready-made flattening module of the OpenMRS community, or a pipeline that copies the
  record into analytics files._ For: built for this, by others. Against: each is a second
  flattening with its own rules, so there would be three things to keep equal; the first is a
  backend module. Worth a look after two or three lines exist to try them on.
- _A column store from the start._ For: speed is the owner's wish. Against: speed is not yet the
  thing known to be wrong; unchecked rules are. A fast wrong number is worse than a slow one.

### What was checked in documentation, and what was not

Checked by a search of each tool's current public documentation on 25 Dec 2026; none was
installed or run.

- **DuckDB** (a column store that is a single file and a small program): its documentation
  describes an official extension that reads the tables of a MySQL database directly, read-only
  if asked, and can copy them into its own file. This is the "single file" form of C.
- **ClickHouse** (a column store that is a server): its feature for following a MySQL database
  live was marked experimental in its own documentation and is reported, by others, as removed
  in late 2024. I could not confirm the removal from its makers' own notes. Either way it would
  need separate feeding.
- **Debezium** (the usual tool for reading a database's log of changes): its documentation
  requires the log to be kept in row format with full row images, on the main server as well if
  it reads from a copy.
- **dbt** (a common tool for keeping SQL tables with tests): its own documentation lists its
  MySQL adapter as experimental and not supported by its makers.
- **MambaETL** (a flattening module of the OpenMRS community): its documentation describes it as
  an OpenMRS module that flattens the record into reporting tables. Whether it updates
  incrementally, the search did not show.
- **OpenMRS's Reporting module:** its documentation describes a report as one or more sets of
  data, a count as made over a defined group of patients, and a set made for monthly or
  quarterly counts; it has a set defined by SQL; it warns that reports stored by it may not work
  in later releases; its page on slow reports advises as said above. A companion module offers
  the reports to other programs, and at least one distribution has a reports page for the new
  frontend on it. I found no measurement of its speed on a large site.
- **Not checked:** the measure standard; any tool's speed; whether the Reporting module is among
  the modules this distribution already carries.

## 6. One set of definitions, one set of invented patients, two tracks

- **The definition page** for a line states what today's code does. Where a meaning has been
  confirmed and differs, it states that as well, apart and labelled.
- **The invented patients** have, for each, the answer the code gives; and where it differs,
  the answer that is meant.
- **The replica must give the code's answer,** always.
- **The better way must give the code's answer too,** until a line's change of meaning has been
  approved; from that day it gives the meant answer for that line, and the patients on whom the
  two tracks now differ are exactly the ones listed in the approval.

So every run prints one small table for each line: the page's answer, the replica's, the better
way's. What a disagreement means:

| Page | Replica | Better way | What it means |
| --- | --- | --- | --- |
| Yes | Yes | Yes | Nothing to do |
| Yes | No | Yes or No | The page misread AMPATH's code, or a rebuilt part of the replica is wrong. Find which; mend that |
| Yes | Yes | No | The better way has a fault |
| Yes | No | No | The page is wrong, and the better way copied its mistake. Mend the page, then the better way |

The third and fourth rows are why both tracks are wanted even by someone who cares only for
one: the replica is the only check on the pages, and the better way is the only thing that
explains the replica's number patient by patient.

In production the same comparison runs over real patients each month, and lists those on whom
the tracks differ. Who sees that list is question 3.

## 7. The first step

### The proposal, judged

The coordinating session proposed: a small calculator that works out one section 3 line from
its definition page, over the invented patients, on the Docker test backend, and compares its
answers with the page's.

**What it would tell us:** whether a page is clear enough to build from; whether the forms can
record what the line needs; whether the record can be read back well enough to count from.

**What it would not tell us:** whether the page is right. The page and the calculator rest on
the same reading of AMPATH's code. If the reading is wrong, they agree and are both wrong.

**Judgement: it is a good step and it is not the first.** With replication required, the
largest unknown on this page is whether AMPATH's programs can be made to run beside this
backend at all, and how much must be rebuilt round them. That should be met first, in its
smallest slice, not after two other steps have been built on an untested reading.

### The first step recommended

Two sittings, both for line 3.2, Currently on ART (it rests on the two rules every section 3
line shares).

- **1a. The eight invented patients become records,** by a check-writing sitting: which form,
  which question, which answer, which dates. Through the real forms where a form can save the
  fact; written directly, and marked, where none can. Needed by both tracks.
- **1b. AMPATH's flattening program, unchanged, is run over them.** It is the first and
  smallest of AMPATH's programs (337 lines) and reads only four of the record's tables. To run
  it, the thin layer named `amrs` and the table of number pairs must exist: the two rebuilt
  parts everything later stands on.

**The month is moved.** The patients are for March 2030, and as I understand it the backend
refuses a visit dated in the future. They are entered for March 2026, every date moved back
exactly four years. No leap day falls in the stretch used, so every count of days is the same.

### Its predicted measure

- **Entered through the real forms: 5 of 8 patients** (A, B, E, G, H). Predicted not enterable:
  C and D (no return date, and the adult return form makes that question required) and F (a
  restart that saves no regimen).
- **The flattening gives 9 rows for the 9 visit records** (one for each patient and two for F),
  and in the 6 rows of patients given a return date, the return date appears under AMPATH's
  number for it, 5096.

**What it tells us:** whether AMPATH's programs can read this backend's record through the thin
layer without being changed; whether the number pairs work; what the forms can and cannot
record. **What it does not:** anything yet about a count.

**If it misses:** fewer than 3 patients through the forms means the test backend cannot carry
this work as it is. The flattening not running by the end of 1b means the replica is larger
than it looks: stop, write down exactly what blocked it, and return to a document sitting
before anything else is built.

## 8. The plan, step by step

Each step is one or two sittings. No step starts until the one before has reported its number
beside the prediction. Budgets are in minutes and in dollars of reported cost. **A step that
reaches its budget stops and reports, finished or not.**

**Who writes the checks: never the builder.** The right answers come from the definition pages,
which were written before any program and by a sitting that builds nothing. For each step a
check-writing sitting turns the page into checks without seeing the builder's work; the builder
may not change a page, a patient file, a check, or any of AMPATH's programs. Where builder and
check disagree, the coordinating session rules which is wrong, and writes it down. A page's own
truth is checked by the replica, and at last by a person who knows the report.

| Step | Track | What is done | What it proves | Measure, predicted beforehand | Budget | What would change course |
| --- | --- | --- | --- | --- | --- | --- |
| **1a** | both | Line 3.2's eight patients as records, by a check-writer | The forms can record what the line needs, or which facts they cannot | 5 of 8 through the forms | 60 min, $15 | Fewer than 3: stop; say what the test backend lacks |
| **1b** | 1 | AMPATH's flattening, unchanged, over them, through the thin layer | AMPATH's programs can read this backend's record unchanged | 9 rows for 9 visit records; 5096 present in 6 | 90 min, $25 | Not running at budget: stop; back to a document sitting |
| **2** | 1 | The HIV summary and the monthly dataset, unchanged, over the same records | The replica reaches a status for each patient for the month; the first test of a page | 8 rows for March, one a patient; "active with a regimen" agrees with the page on at least 6 of 8 (doubt: the two time-of-day edges, C and D) | Two sittings, 90 min and $25 each | Not running after two: stop and ask the owner whether to go on. Fewer than 5 agree: the reading is not good enough; re-read before any more lines |
| **3** | 2 | The calculator for line 3.2, from the page alone, reading the backend's ordinary interface, printing each patient's answer and reason | A page can be built from. The start of the better way | Agrees with the page on 8 of 8; at most 2 questions back to the page. The three-way table of part 6 printed for the first time | 90 min, $25 | Fewer than 6, or more than 4 questions: mend the page first |
| **4** | both | Line 3.1, Starting ART (eight patients), through both tracks | A second line is cheap once the shared rules exist | Calculator 8 of 8; replica at least 6 of 8; cost under half of steps 2 and 3 together | 90 min, $25 | Cost not under half: the shared parts were not shared; redesign before a third line |
| **5** | 1 | The counting step: AMPATH's report server tried whole; if it will not run, its counting rebuilt from the same definition files | The replica gives the report's cells, not only rows | For lines 3.1 and 3.2, the cells add up to the patients the page counts: 3.2, 4; 3.1, 3 | Two sittings, 90 min and $25 each | The server not running after the first sitting: rebuild the counting in the second, marked so |
| **6** | both | The form warning (part 10): each line's facts as a list a machine can read; a tool that compares a form with the lists | A tool can tell a form's owner that a change touches a report | Reproduces the pages' own counts over the 125 forms (return date in 54, ART plan in 24, regimen started in 28); 3 of 3 planted breaks warned; 0 warnings on unchanged forms | 45 min, $10 for checks; 90 min, $25 | Counts not reproduced: find whether the lists or the pages are wrong before going on |
| **7** | both | Lines 3.3 to 3.6 (thirty patients), through both tracks | The method holds for harder rules (groups, places, food) | Calculator at least 26 of 30; replica at least 22 of 30 | Four sittings of 90 min, $25 | Two lines in a row over budget: stop and report |
| **8** | 1 | The first improvements of kind 1 that are made round the programs: releasing a month as a dated act; one named version fetched; the lists written out with reasons | The process can be improved without moving a count | 46 of 46 patients give the same answer before and after each change | Three sittings of 60 min, $15 | Any patient moves: the change is undone, not argued with |
| **9** | 2 | The better way's stored rows: one for each patient for each month with its reason; redoing only changed patients; the nightly full recount | Freshness without drift | After 20 scripted changes to the invented patients' records, the day's table and the full recount differ in 0 rows | Two sittings, 90 min and $25 each | Any difference that cannot be explained: stop; incremental upkeep is not safe yet |
| **10** | 2 | Speed, measured. Invented patients made by the thousand (100,000, each with four visits), counted three ways: the replica's tables, the better way's rows in the ordinary database, the same rows in a single-file column store | Whether a column store is needed, and how fresh a report can be | A guess, to be proved wrong: one line's count in under 10 seconds in the ordinary database and under 1 second in the column store; a full recount of the better way's rows in under an hour | Two sittings, 90 min and $25 each | If the ordinary database counts in seconds, no column store is added |
| **11** | both | Documents only: what a reports server for this distribution would be and where it would live | Nothing yet. It is the point at which the owner is asked about a separate repository | None | 60 min, $15 | Not before steps 1 to 7 have reported |

Steps 1 to 7 all told: about seventeen sittings and $400 of reported cost if every step takes
its whole budget; steps 8 to 10, seven more and $145.

**Improvements of kind 2** (those that move counts) are in no step. Each waits for question 1
and then for its own approval.

**Sections 1, 2 and 5 of MOH 731** (testing, mothers and infants, post-exposure prophylaxis) are
not in this plan. They rest on other tables and each needs its own first reading. They come
after step 7, and only if steps 1 to 4 held.

## 9. What must be mocked, and what production would need

| The test backend lacks | For now | Production would need |
| --- | --- | --- |
| AMPATH's dictionary. It has invented copies of the concepts of the forms that open here, from the 2020 export | The calculator names a concept by its long identifier, as the forms do. The replica is shown each invented concept under AMPATH's number, through the thin layer and a table of pairs marked made-up | AMPATH's own dictionary, with AMPATH's numbers |
| A database named `amrs` | The thin layer of that name over the test backend's record | The same layer, or the database so named |
| The tie from a form's kind of visit to AMPATH's number for it, and so the list of "clinical" kinds | A small invented table of pairs in this repository, marked made-up, for the forms used | The tie, from AMPATH's database or its people |
| Forms that can save every fact. Twelve forms open and save here | Facts no form here can save are written directly and marked | Every form the line reads, opening and saving |
| A month in the future | March 2026 in the place of March 2030 | Nothing |
| Transfers out | Left out; no invented patient is a transfer, because the rule was not fully read | The rule read and confirmed |
| Laboratory results arriving from the laboratory | Not needed for lines 3.1 to 3.6 | The laboratory's feed |
| A released month and a frozen copy | Not mocked until step 8, where releasing a month is written as a dated act | A rule for late entries (question 2), and a person who releases |
| AMPATH's size | Eight to forty-six patients; in step 10, 100,000 invented ones made by machine | A copy of the database to read, so the clinic's server is not slowed; a place to run each night; speed work, perhaps flat tables |
| Anyone who knows the report | The mark on every page and every output | A person who confirms each page |
| A second server | The replica's own database sits beside the backend's on the same machine. AMPATH's programs are fetched at the fixed commit each time and not kept here | A copy of the record's database on a second server, as AMPATH has |
| The report server's surroundings (AMPATH's login, settings, other services) | Tried whole in step 5; otherwise only its counting is rebuilt | AMPATH's report server, or the rebuilt counting confirmed against it |

**No change to any backend's software is proposed** in any step. The calculator reads what the
backend already offers. The replica adds two databases beside the record's own on the database
server (the thin layer and the replica's tables) and reads the record's tables without writing
to them. Whether a site would allow even that on its main server is a production matter; at
AMPATH the reading is done from a copy.

## 10. How this meets the form checker and form building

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
part 3 of the page and carries the page's mark. This is step 6.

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
- **It serves both tracks:** the lists say what the replica's programs read today, which is also
  what the better way's rules read.
- **A form's owner marks nothing.** They are never asked which questions are for a report. The
  report's side states what it reads; the tool finds the meeting points.
- **When a form is built** from an owner's written brief, the same tool run on the draft gives
  the "what would each report receive" sheet for the owner's packet.

## 11. Three questions for the owner

None asks whether today's pipeline is replicated: it is. In the replica the code's number is
always computed. The questions are about what is shown beside it.

**1. When the code's count and the line's plain meaning differ, which number does the
distribution's report show as the count?**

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
correction then becomes a visible, dated choice for each line (an improvement of kind 2, part
4), not a side effect.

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

**3. When the two ways of counting disagree about a patient, who is shown the disagreement?**

Example: for March the replica of today's report says 418 currently on ART at a clinic; the
better way says 412. Six patients differ, each with a reason ("return date 28 February, 31 days
late").

- _The clinic sees the six before it sends the report:_ the people who can open the chart and
  know the patient find the typing mistake or the real defaulter that month. But it is more work
  at every clinic every month, and while the pages are unconfirmed, some of the six will be the
  calculator's own mistakes.
- _Only whoever keeps the reports sees them:_ no clinic is troubled by a tool that may be wrong.
  But the people best placed to say which answer is right never see the question.

**Recommended: only whoever keeps the reports, until a line's page is confirmed; after that, the
clinic.** It follows the rule already made that an unconfirmed page may only warn.

## 12. Tooling choices, made here; the owner's to overturn

- **AMPATH's programs are brought unchanged and run,** as the owner has allowed: on invented
  patients only, in a throwaway database, never against an AMPATH server, never with real data.
  They are fetched at the fixed commit when a step runs and are not copied into this repository.
  No licence file was found with them. **Unsettled, and for the owner later:** whether they may
  ever be copied or changed here. Until then no improvement is made inside them.
- **The replica's database sits beside the backend's own,** on the same database server in the
  demonstration. The record's tables are read and never written.
- **The thin layer named `amrs`** is made of the database's ordinary views. On the test backend
  it also shows the invented concepts under AMPATH's numbers.
- **The calculator** is an ordinary small program written from the page. **No language for
  writing rules is invented,** and the page is not turned into a program by machine. It reads
  the backend through the interface the backend already has, names concepts by their long
  identifiers as forms do, and is written in the language the distribution's checks are written
  in.
- **The better way's rows live in the ordinary database first.** A column store is added only if
  step 10 measures the need, and then the single-file kind (DuckDB) is tried first. No server
  kind of column store, no reader of the database's log, no message system, no SQL-management
  tool and no backend module are used unless a later design sitting argues for one.
- **Freshness is kept by a list of changed patients** and a nightly full recount, as AMPATH's
  own programs do the first half of today.
- **Everything lives in this repository,** in a folder of its own beside the forms. No new
  repository and no server until step 11, when the owner is asked.
- Each line's list of facts is a small file beside its page, with the page's mark.
- The invented patients' records are loaded by the same scripts that load the five patients the
  demonstration already has, under names that say they are made up. Nothing runs on GitHub.
- The first line is 3.2. The month is March 2026.
- Every output of the replica, the calculator and the form warning begins with the mark of the
  page it rests on, and the replica's says "AMPATH's programs at this commit; not shown equal to
  what AMPATH runs".

## 13. The risks, and how the plan guards against them

**Going in circles on something bigger than it looks.** This is the chief risk. An ETL is the
kind of work where each answer opens two questions and a month passes. The guards:

- Every step has a number predicted before it starts, a budget, and a stop. A step at its budget
  stops and reports; it is not given "a little more".
- No step starts until the one before has reported its number beside its prediction.
- The work of unknown size (running AMPATH's programs) is cut into its smallest slices: the
  flattening alone (step 1b), then the two large programs (step 2), then the counting (step 5).
  Each is boxed, with the instruction to stop and say what blocked it.
- Nothing general is built first: one line, then a second, and only then anything shared. No
  rule language, no server, no new repository, no rewrite of AMPATH's programs.
- Two tracks could double the work. Guard: they share the pages, the patients and the records;
  track 2 does not begin until the replica's first slice has run (step 3 follows steps 1 and 2);
  and speed is not worked on until it has been measured (step 10).
- The builder never writes the checks, so "done" cannot be declared by the one who did it.
- Two steps in a row over budget, or a prediction missed by half, sends the work back to a
  document sitting like this one, not to another build.

**False comfort.** The calculator agreeing with a page proves nothing about the page. Guard: the
mark on every output; the replica, which is the only test of a page; a person's confirmation as
the only thing that removes the mark.

**A replica that is not AMPATH's.** The programs brought may not be the versions AMPATH runs,
and the rebuilt parts are this project's guesses. Guard: every result says which commit and
which parts were rebuilt; nothing claims to equal a clinic's report (part 3).

**An improvement that quietly moves a count.** Guard: every improvement is run over every
invented patient before and after; kind 1 must move none; kind 2 names its patients beforehand.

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

**Speed bought too early, or too late.** A faster store built before the rules are checked
gives wrong numbers faster; a calculator that takes a second a patient is useless at AMPATH's
size. Guard: step 10 measures on 100,000 invented patients before any store is chosen.

## 14. What I am unsure of

- **Whether the pages are right.** Nothing has been run. This is the largest doubt and step 2
  is the first thing that touches it.
- **How large the replica is.** I counted the tables the three programs read (seven of the
  record's, and a handful of their own), not what else they assume: the database's version,
  settings, other programs they call. Whether a layer of views is enough for them, and whether
  the 2020 export gives AMPATH's number for every concept needed, are not tried.
- **Whether AMPATH's report server can run** away from AMPATH's own services. Not tried; its
  settings were not opened.
- **Every figure of speed in part 5 and step 10.** Judgement and the tools' own claims. Nothing
  was measured.
- **The tools named in part 5** were looked up, not used. For one of them the sources disagree.
- **Whether AMPATH's programs may ever be copied or changed here.** The owner has allowed
  running them on invented data. No licence file was found. Step 8 is written so as not to need
  the answer; the improvements inside the programs do need it.
- **My prediction of 5 of 8 through the forms.** I read the form's file for the return date
  only. Whether "Stop all" can be saved with a regimen (patient E), and whether the initial form
  saves a past-treatment answer here (patient H), I did not check.
- **That the backend refuses future dates** for a visit. Believed, not tried.
- **The released month.** I read that the report server chooses the frozen table by it. Who sets
  it, when, and whether the frozen copy is the whole table or a part, I do not know.
- **OpenMRS's Reporting module** was studied from its documentation only, by search; not
  installed. The measure standard was not studied.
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
- The public documentation of the six tools named in part 5, by search, 25 Dec 2026.
