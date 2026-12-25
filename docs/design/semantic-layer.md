# The semantic layer: how AMPATH's recorded facts are taken to answer the ministry's terms

25 Dec 2026. A design sitting. Documents only: no program was written and nothing was built or
run. No patient's record was met; every patient spoken of here is invented. AMPATH's public ETL
programs were read from a copy fetched by `git clone` at commit `f2c02d9` and never run. Its
report server's repository was not fetched; what is said of its files is taken from the
definition pages in this repository. No AMPATH server was contacted, nobody at AMPATH or the
ministry was asked anything, and nobody is named.

This page is for the project owner to judge. Nothing in it is decided. It stands beside
`docs/design/reports-and-etl.md` and `docs/design/indicator-and-dataset-definitions.md` and edits
neither; what it would change in them is gathered in part 8 as proposals.

**Why this page.** What the owner has said of the history, in paraphrase: AMPATH's forms existed
long before the ministry's reports were described. The ministry's reports were designed round
paper registers kept at each encounter, from which a month's counts could in theory be added up.
AMPATH had its own forms, and adapted them to try to give the right counts, adding or changing
questions as needed. So there has always been a strain between how AMPATH records and what the
ministry asks. People who knew both had to work out how AMPATH's own questions answer each of the
ministry's terms, and from that the programs were written. That middle step was expert judgement,
and today it is written nowhere but in SQL.

**Words used.** A _recorded fact_ is an answer saved on a form at a visit (a return date, an ART
plan). A _term_ is a word a report uses about a patient ("active", "on ART", "started this
month"). A _semantic choice_ is one sentence saying how recorded facts are taken to answer a term
("a patient is still in care up to 30 days after the day they were told to return"). The
_semantic layer_ is all such sentences, term by term. A _line_ is one row of a report; a _cell_ one
number in it. The _replica_ is AMPATH's own programs run unchanged on made-up patients in this
repository (steps 1b to 2b). The _calculator_ is the rule for line 3.2 written from its page
(step 3).

## In short

- **An indicator has three layers, and the two designs assume two.** (1) What the ministry asks,
  in a register's words. (2) How AMPATH's recorded facts are taken to answer each of those
  words. (3) The rule a machine runs. The definition pages here were read backwards out of (3)
  and mix (1) and (2); nothing here yet holds the ministry's wording at all.
- **The ministry's text: one first-hand piece found; the document that defines the 2023
  lines located but not opened (part 9).** AMPATH's public
  ETL repository holds a one-page copy of the ministry's MOH 731 form in its **July 2011**
  layout. It is the form, not the indicator manual, and not the 2023 version AMPATH's newest
  files follow. Its own notes on the lines are quoted in part 1, marked. The national
  programme's indicator manual and the 2023 form could not be reached from this sitting; what
  was tried is in part 9.
- **That one page already shows the strain.** The 2011 form builds "Currently on ART" by adding
  the month's starts to the "revisits", and takes revisits from a tally sheet covering this month
  and the two before: a count of **visits seen**. AMPATH's rule is a count of **appointments not
  yet missed by more than 30 days**. They are different ideas of "currently", and each is honest
  to how its owner records. Whether the 2023 form still speaks in tally-sheet terms, I do not
  know.
- **Line 3.2 rests on three terms and 22 semantic choices** (part 2): which visit speaks for the
  month (4), who is active (10), who is on ART (8). Ten are proved by a made-up patient in the
  replica, two half proved, ten only read.
- **Of the 38 oddities** (part 3): 6 are semantic choices somebody could have meant; 18 are
  probable mistakes; 9 cannot be told without the ministry's text; 5 are not about meaning at
  all.
- **The flat summary table is the semantic layer, done implicitly** (part 4). Its columns are
  the terms. That is why AMPATH's design worked, and why its meaning could move unseen: in the
  programs at this one commit, "active" means no more than 30 days late in the monthly HIV
  program, no more than 28 in the differentiated-care program, not late at all in the weekly
  surge program, and meant 90 in earlier versions of the monthly one.
- **Recommended** (part 4): a **register of terms**. Each term is written once as a sheet a
  programme clinician can read: its sentences, each with an identifier, the ministry wording it
  answers, the recorded facts it reads (as data, in the dictionary's own terms), its numbers
  (days) left open for a report to state, its dates, and a pair of made-up patients for each
  sentence. Each term is computed as a named derived fact for one patient, returning the answer,
  the sentence that decided it and the recorded fact it turned on. A line then only combines
  terms. It gives up a single page that tells a whole line's story, and it costs a layer of
  indirection that pays back only from the second report on.
- **The three-part definition becomes: line page, terms, data set** (part 5). The page shrinks
  to the ministry's words and the combination. The per-patient rule splits: most of it moves
  into terms. The derived facts are the semantic layer as computed; the sheet's sentences are
  the layer as approved.
- **What a clinic sees** (part 6): for a patient not counted, every term, met or failed, and for
  the failed one the sentence and the one recorded fact it turned on, with where it was entered
  and what value would have changed the answer.
- **Forms and new reports** (part 7): a form change is judged against the terms that read its
  questions, and the terms say which lines of which reports follow. A new report is written
  mostly by naming existing terms with its own numbers.
- **Recovering today's layer from the replica** (part 8): each arm of AMPATH's code becomes one
  sentence; each sentence is proved by a pair of made-up patients differing in one recorded
  fact; and the replica is run with each fact removed in turn to find facts no sentence names.
  First step, for line 3.2's three terms only: predicted 17 of 22 sentences proved with at most
  14 new made-up patients, and at most 2 unnamed facts found; 60 minutes and $15, then 90
  minutes and $25. Proposed as a step 3b, before line 3.1.
- **Three questions for the owner** are in part 10.

## 1. The three layers

| | What it is | Who can say it is right | Where it is today |
| --- | --- | --- | --- |
| **1. The ministry's term** | What a line asks, in the words of a register kept at each encounter | The ministry's own definitions (decided: they settle what a line means) | In the ministry's tools. Not in this repository; one old form in AMPATH's ETL repository |
| **2. The semantic definition** | For each of the ministry's words, how AMPATH's recorded facts are taken to answer it | Someone who knows the programme and its forms | Nowhere but in SQL: the arms of `case` statements in the summary and monthly programs |
| **3. The formal definition** | The rule a machine runs to give a count and its patients | A machine, against made-up patients | AMPATH's programs and definition files; here, the replica and the calculator |

Why the middle layer is its own thing and not part of either neighbour:

- **It is where the judgement was.** Layer 1 is given. Layer 3 follows from 2 by craft. Layer 2
  is where someone decided that a report of past treatment counts as a regimen, or that 30 days'
  lateness is still "in care".
- **It is what a clinic can check.** The owner's experience, on the decisions page, is that a
  wrong number mostly came from a wrongly entered datum. A datum is wrong only against a
  semantic choice: a return date matters because "active" reads it.
- **It is what is shared.** "Active" serves 3.1, 3.2, 3.5 and 3.6 and other reports besides. A
  line is not shared; a term is.
- **It changes for different reasons.** Layer 1 changes when the ministry revises a form. Layer 2
  changes when AMPATH changes a form or a clinical policy (longer refills). Layer 3 changes when
  a program is rewritten. Today all three kinds of change look the same: an edited SQL file.

**What the two designs have.** The definition page's part 2 ("what it means") states layer 2
sentence by sentence, read out of layer 3, under a heading that suggests layer 1. Nothing states
layer 1. The recommended three-part definition (page, per-patient rule, data set) has layer 2
only inside the page's prose and inside the rule's code, once per line.

### The ministry's wording for this line, as far as it could be found

**First-hand, but old.** AMPATH's ETL repository holds `etl-scripts/moh_reports/MOH_731.pdf`: one
page, headed as the national programme's "MOH 731- Comprehensive HIV/AIDS Facility Reporting
Form", whose file properties date it July 2011. It is the ministry's own form as AMPATH kept it.
Its section 3 has these three lines, with the form's own notes in brackets, word for word:

- "3.4 Starting ART"
- "3.5 Revisits on ART (from the tally sheet- this month only and from last 2 months )"
- "3.6 Currently on ART [All] - (Add 3.4 and 3.5 e.g. HV03-34 = HV03-20 + HV03-28)"

and "3.3 Currently in Care - (from the tally sheet- this month only and from last 2 months)".
Its cells for these lines are under 1 year, under 15 and 15 and over by sex, not the seven age
bands of the 2023 files. The line numbers and cell codes differ from the 2023 set: there,
"Currently on ART" is 3.2, HV03-015 to HV03-028.

**Read plainly, the 2011 form says:** currently on ART is those who started this month plus
those who made a revisit on ART, and revisits are taken from a tally of visits over three
months. That is a register's logic: add up what was seen. Nothing on the form says what
"this month only and from last 2 months" does with a patient seen twice, or one who died; a form
is not a manual.

**Second-hand.** AMPATH's own description of the 2023 line, in its definition file, is "active
clients on ART this month, by age band and sex" (as the definition page quotes it). That is
AMPATH's wording for its rule, not the ministry's.

**Not found.** The ministry's indicator manual; the 2023 form and any guide to it. So for the
2023 line, layer 1 is empty on this page, and I have not filled it from memory.

## 2. Line 3.2, Currently on ART, through all three

### Layer 1: what is asked

For the 2011 form: as quoted above. For the 2023 form the code follows: **not known here.** The
line's name is all that is certain.

### Layer 2: the semantic choices in AMPATH's code

Three terms. Each sentence is written so that a clinician could say "yes, that is what we mean"
or "no". Tags are as on the definition pages: **[S n]** is line n of
`generate_hiv_summary_v15_12.sql`, **[M n]** of `generate_hiv_monthly_report_dataset_v1_4.sql`,
both in `AMPATH/etl` at `f2c02d9` and read again this sitting. "Proved" names the made-up patient
of the page (A to H) whose answer in the replica shows the sentence at work (steps 2, 2b); "read"
means nothing has run on it.

**Term: the month's visit** (which contact with the clinic speaks for the patient this month).
On the 2011 form the nearest word is the tally sheet's "visit".

| | The choice, as a sentence | Read from | Proved? |
| --- | --- | --- | --- |
| V1 | Only records of certain kinds of visit count as contact with HIV care at all; a patient seen only on a form of another kind has not been seen. | [S 314] | Proved: H, shown under a kind not on the list, gets no row (step 2) |
| V2 | Of those, some kinds are a clinician's visit and the rest (a transfer form, an outreach record) only add information; only a clinician's visit can speak for the month. | [S 297–298] | Read. No made-up patient has a record of the second sort |
| V3 | What is true of a patient at the month's end is what was true at their last clinician's visit on or before that day, however long ago it was. | [M 817–821] | Proved: A to D, all seen before the month |
| V4 | A record carrying one of two particular answers is left out altogether. | [S 315–316] | Read. I did not trace what the two answers are |

**Term: active** (still in care at the month's end). On the 2011 form the nearest words are
"currently" and "this month only and from last 2 months".

| | The choice, as a sentence | Read from | Proved? |
| --- | --- | --- | --- |
| A1 | A patient is still in care until 30 days after the day they were told to return. | [M 346] | Proved: A (30 days, in), B (31, out) |
| A2 | Where no return date was written, the patient is taken to have been told to return 30 days after the visit. | [M 346] | Proved: C and D |
| A3 | Lateness is counted in whole days; from midnight for a return date, from the visit's time of day where there is none. | [M 346] | Proved: C (29 whole days), D (31) |
| A4 | A return date written at an earlier visit still stands at a later visit that wrote none, but only if it is still ahead of that later visit. | [S 548–550] | Read. Step 2b reads the newer summary program as keeping it even when passed; no made-up patient tests either |
| A5 | A patient who has died stops being in care from the month after the death; in the month of death they are still counted if their return date allows. | [M 342] | Proved: G |
| A6 | The date of death is the person's recorded death date; failing that, a "date of death" answer; failing that, the date of a visit that records a death. | [S 579–587] | Half: the first by G; the other two read |
| A7 | A patient has transferred out if a visit says so, or, with nothing said, if their next clinician's visit is at another clinic. | [S 1873–1876] | Read |
| A8 | The transfer is dated to the return date where no visit follows; else to the next visit elsewhere; else to the transfer form. | [S 1889–1891] | Read |
| A9 | A transferred patient stops being in care here from the month after the transfer where a transfer form of the same day exists, and from the month of the transfer where it does not. | [M 344–345] | Read, and the least sure reading on this page |
| A10 | Death is looked for first, then transfer, then lateness: a patient both transferred and late is "transferred". | [M 342–348] | Read |

**Term: on ART** (has antiretroviral treatment at the month's visit). On the 2011 form the
nearest words are "starting ART" and "revisit on ART".

| | The choice, as a sentence | Read from | Proved? |
| --- | --- | --- | --- |
| R1 | If the ART plan at a visit is "Not on ARVs" or "Stop all", the patient is off treatment from that visit, whatever else that visit records. | [S 635] | Proved: E |
| R2 | A visit that records a regimen started puts the patient on treatment. | [S 636] | Read |
| R3 | A visit that records the regimen the patient is on puts the patient on treatment. | [S 639] | Proved: A |
| R4 | A visit at which the patient reports the treatment they are taking puts the patient on treatment. | [S 641] | Read |
| R5 | A visit at which the patient reports treatment taken in the past, other than "none", puts the patient on treatment. | [S 643] | Proved: H |
| R6 | A visit that says nothing about treatment leaves the patient as they were: once on treatment, on treatment until a visit says stop. The code's own comment calls this a liberal definition. | [S 645; M 418–420] | Half: F shows "nothing" carried forward; a regimen carried forward is read |
| R7 | Being on treatment is a matter of what the clinician recorded. Whether medicine was dispensed or collected is not asked. | No pharmacy fact is read in [S 635–646] | Read (an absence) |
| R8 | After "Stop all", a later plan of "Restart" does not by itself put the patient back; only a regimen answer does. | Follows from R1 to R6 | Proved: F |

**Count:** 22 sentences. 10 proved, 2 half proved, 10 read.

**What stands out, seen as semantics and not as code:**

- **"Currently" was translated from visits to appointments.** The 2011 form counts people seen
  in three months. AMPATH's rule counts people whose appointment is not more than 30 days past.
  An invented patient given six months of medicine, seen five months ago, due next month: on
  the 2011 form's plain reading she is on no tally sheet of the last three months; by A1 she is
  active. Another, seen ten weeks ago and due back six weeks ago: on a three-month tally, and by
  A1 a defaulter. Earlier versions of the monthly program allowed 90 days (v1_0, line 262),
  which sits closer to "this month and the last 2". None of this says which is right for 2023.
- **"Starting plus revisits" became one test.** The 2011 form adds two lines. AMPATH's cell asks
  one thing (active, with a regimen); a patient who started this month is in it because they
  have a regimen, not because line 3.1 counted them. So the form's own sum, "3.2 is 3.1 plus
  revisits", is not something the code can show to hold.
- **R5 and R6 fill silence generously, and A2 fills it tightly.** Silence about treatment means
  "still on it" for ever; silence about the return date means "due in 30 days". Both are
  choices about what an unanswered question means, which is the kind of choice a form's owner
  most needs to see.

### Layer 3: the formal rule

As the definition page and the calculator have it:

- counted in a month if `active(month's visit, month end, 30 days)` and
  `on ART(month's visit)`; [M 422]
- at the place of the month's visit, in the cell for sex (M or F) and age at the month's end,
  seven bands; a voided person left out. [M 258–261; the report's base file as the page cites it]

Seen this way, layer 3 for this line is short. Almost everything on the definition page's part 2
is layer 2.

## 3. The 38 oddities, sorted by layer

The numbers are those of `docs/reports/moh-731/for-the-reports-team.md`. The sorting is my
judgement from the code alone; a person who was there may move any of them. "Semantic choice"
means: a sentence somebody could have meant, to be confirmed or struck by a clinician, not
mended by a programmer. "Probable mistake" means: I can think of no sentence a clinician would
sign that gives this behaviour.

**Semantic choices (6).**

| No. | The choice | Term |
| --- | --- | --- |
| 2 | A month's visit that saved no categorization answer means "not established" (silence is not carried forward here, as it is for treatment) | established on treatment |
| 10 | A death counts from the following month (A5) | active |
| 11 | A nutrition status holds only for the month it was measured in | malnourished |
| 12 | A report of past treatment counts as being on treatment (R5) | on ART |
| 16 | "Continue" on the TPT plan, with no start on record, is taken as the start | started TPT |
| 19 | A patient first seen already on a regimen has no known start, and is never a new start | started ART |

**Probable mistakes (18).** 1 (a family planning date taken as a TPT start), 3 (the dead and
transferred counted for ever under Community and Facility), 5 (a start recorded at the next visit
counted in no month), 8 (food missed unless on the same record as the status), 9 ("Yes" looked
for where the form answers "Pregnant"), 13 (restart with no regimen: R8), 14 (the model read only
from the report's own places), 15 (Established and Not Established not adding up), 21 (time of
day: A3), 23, 25, 26 (the older files' slips), 27 (status from here, "active" from anywhere), 29
(the higher-numbered answer wins), 31 (digits matched anywhere), 33 (kind 34), 36 (age today in a
list), 37 (two patient numbers from two places).

**Cannot be told without the ministry's text (9).** Each is a place where the code makes a
choice and only layer 1 can say whether it is the right one.

| No. | What the ministry's definition would have to say |
| --- | --- |
| 4 | Whether a patient who reports earlier treatment and starts here is "starting ART" |
| 6 | Whether "screened for TB" is of everyone seen, or only of those starting ART |
| 7 | Whether "starting TPT" is tied to starting ART in the same month |
| 17 | Whether restarting TPT is starting it |
| 20 | Whether a patient who started this month and is not active at its end is a start |
| 24 | Which of the two definitions of Starting TPT is the ministry's |
| 28 | Whether a breastfeeding girl of 16 belongs to her age's cell or the mothers' |
| 30 | What is done with a patient whose sex is recorded as neither M nor F |
| 38 | Whether Community plus Facility is meant to be the same people as Established plus Not Established |

**Not about meaning (5).** 18 (names containing "test": housekeeping), 22 (three sets of files),
32 (concepts no form here asks), 34 (a status nothing reaches), 35 (the program's names for
itself).

**For line 3.2 alone:** two semantic choices (10, 12), two probable mistakes (13, 21), one for
the ministry (30).

**What the sorting shows.** The owner's memory is that the definitions were mostly right. This
fits: of 33 oddities that are about meaning, only 6 are choices a clinician would be asked to
reconsider, and the 18 probable mistakes are mostly at the edges (a late-recorded start, a
second record, a second place) where a made-up patient finds them and a clinic's month rarely
would. The 9 for the ministry are the real open matter, and they are all in lines 3.1, 3.3, 3.4,
3.5 and 3.6, where the code ties one line to another ("only those starting ART").

## 4. How the middle layer should be written down

**What it must do.** Be written once. Be read and agreed to by someone who knows the programme,
sentence by sentence. Carry versions and dates. Be used by several reports, with any number
(30 days) stated by the report and not buried. Show, for a patient, which sentence decided.

Four ways, each shown on "active" and "on ART".

### A. A glossary: each term with its rule and its evidence, in prose

A page for each term: the sentences of part 2, the code lines, the made-up patients. Lines'
pages point to it.

- **For:** it is what part 2 of this page already is; a clinician can read it today; it costs
  an afternoon a term.
- **Against:** it is a description, and the earlier design showed what becomes of a description
  nothing checks (AMPATH's own `on_art_total` is described as "in care and prescribed ART" and
  tests neither). It cannot say which sentence decided for a patient. Written alone, it would be
  the fourth place a rule lives.

### B. A mapping in the dictionary's own terms

The dictionary already has ways to say "these concepts belong together": sets, and mappings from
a concept to a reference term. So: a set "evidence of being on ART" holding the four regimen
concepts (1250, 1088, 2154, 2157); a set "ART stopped" holding the plan's two answers (1107,
1260); a reference term "return date" that 5096 maps to.

- **For:** it lives where form builders already look. A new question that means "regimen" joins
  the set and every report sees it without a program changing. It is the natural home for half
  of what a term is: _which answers count_.
- **Against:** it cannot hold the other half. Order (stop wins over a regimen at the same
  visit), time (30 days), silence (carried forward or not), and inference from no answer at all
  (A7: a visit elsewhere means a transfer) are not mappings. Of the 22 sentences, I count 6 that
  a mapping could fully say (R2 to R5, V1, V2) and 16 it could not. And AMPATH's dictionary is
  not this project's to edit; the copy here is a 2020 export.

### C. Named derived facts, computed for a patient, that lines combine

Each term is a function for one patient: `on ART (as at a visit)`, `active (as at a date, with a
number of days)`, `the month's visit (for a month)`. It returns the answer, the sentence that
decided, and the recorded fact it turned on. A line is then a few of these joined by "and".

- **For:** it is the only one of the four that runs, so it is the only one whose sentences can
  be proved; it gives the reason for a patient; a second report uses a term by calling it.
- **Against:** alone, it is code, and a clinician does not approve code. The sentences would be
  comments.
- **A point of shape that matters:** there are two kinds of derived fact, and the flat table
  blurs them. Some are true _as of a visit_ and carried forward (on ART, the return date in
  force, the regimen). Others are true only _as of a day asked about_ (active on 31 March, with
  30 days). The second kind must not be stored against a visit, because the same visit gives a
  different answer for each day and each number of days.

### D. The flat summary table, seen for what it is

AMPATH's HIV summary has one row for each visit record and columns such as `cur_arv_meds`,
`rtc_date`, `death_date`, `transfer_out_date`, `arv_first_regimen_start_date`. Those columns
_are_ the terms, computed per patient per visit and carried forward: alternative C, done
fifteen years early. The monthly table adds the as-of-a-day terms (`status`,
`on_art_this_month`). The reports' definition files then combine columns. This is why reports
could be written at all, and it deserves saying plainly: the design was right about where the
layer belongs.

What it lacks is everything that would make the layer _visible_:

- **The sentences are not written.** A column is a `case` with six arms; the arms are the
  choices; no arm has a name.
- **No reason is kept.** The row holds `cur_arv_meds`, not which arm set it.
- **A term is recomputed by each program, and drifts.** At this one commit: "active" is no more
  than 30 days after the return date in the monthly HIV program [M 346]; no more than 28, with
  28 added to a visit that has no return date, in the differentiated-care monthly program
  (`generate_dc_monthly_report_dataset.sql`, line 244); not past the return date at all in the
  weekly surge program, which has a separate status "missed" for one to four days
  (`generate_surge_weekly_report_dataset_v4.sql`, lines 792–796); and "active or defaulter"
  together make "active on PrEP" in the PrEP program (`generate_prep_monthly_report_v1_prod.sql`,
  line 268). Earlier versions of the monthly program allowed 90. Each may be exactly what its
  report's owner asked for. Nothing says so, and nothing says they are the same idea with a
  different number or different ideas with the same name.
- **Meaning and housekeeping share a table.** The same row holds a term a clinician owns
  (`death_date`) and a device of the program (`next_clinical_datetime_hiv`).
- **No dates.** A changed arm rewrites every past row the next time the table is rebuilt.

- **For keeping it as the representation:** it exists, it is fast, and the replica must run it
  whatever else is done.
- **Against:** it is the thing the owner calls brittle, at its root.

### Recommended: a register of terms, in three joined parts

None of the four alone. The recommendation takes D's insight (the terms are a layer of their
own, computed per patient), C's form (so they run and give reasons), B's for the part it can
hold, and A's as the thing approved.

**1. The term sheet** is what a programme clinician reads and agrees to. One for each term. It
has no logic a machine runs, only what a machine checks against the other two parts.

```yaml
term: active
answers: "whether a patient is still in care on a given day"
ministry_wording:
  - report: MOH 731 (July 2011 form)
    words: ["Currently on ART", "from the tally sheet- this month only and from last 2 months"]
    hand: first-hand; the form as held in AMPATH's ETL repository
  - report: MOH 731 (Ver. July 2023)
    words: null            # not found; not to be filled from memory
as_of: a day               # not a visit: asked afresh for each day
numbers:
  days_late: "stated by each report that uses the term; none here"
holds_from: 2023-09        # the month the 30-day arm appears in AMPATH's file history
replaces: "active, 90 days (monthly program v1_0 to v1_3)"
confirmed: false
sentences:
  - id: A1
    says: "A patient is still in care until {days_late} days after the day they were told to return."
    reads: [return date]
    read_from: "AMPATH/etl f2c02d9, monthly dataset v1_4, line 346"
    standing: choice       # choice | in doubt | probable mistake | for the ministry
    proved_by: [A, B]      # a pair: one fact apart, opposite answers
  - id: A2
    says: "Where no return date was written, the patient is taken to have been told to return {days_late} days after the visit."
    reads: [return date (empty), visit date]
    standing: choice
    proved_by: [C, D]
  - id: A5
    says: "A patient who has died stops being in care from the month after the death."
    reads: [date of death]
    standing: in doubt     # oddity 10
    proved_by: [G]
uses_terms: [the month's visit, date of death, transferred out]
```

**2. The recorded facts, as data in the dictionary's own terms** (alternative B, for what it can
hold). Written once, used by every term and by the form tool:

```yaml
fact: return date
concept: 5096              # AMPATH's number; the long identifier beside it
empty_means: "see the term that reads it"   # never decided here
---
fact_set: evidence of being on ART
members:
  - { concept: 1250, name: "ART regimen started",                sentence: R2 }
  - { concept: 1088, name: "current regimen",                    sentence: R3 }
  - { concept: 2154, name: "patient-reported current treatment", sentence: R4 }
  - { concept: 2157, name: "patient-reported past treatment", except_answer: 1066, sentence: R5 }
```

**3. The term as a derived fact** (alternative C): one small function for each term, in the
style of the calculator of step 3. It takes a patient's recorded facts and returns:

```json
{ "term": "active", "as_of": "2030-03-31", "days_late": 30, "term_version": "2023-09/1",
  "answer": false, "decided_by": "A1",
  "turned_on": { "fact": "return date", "value": "2030-02-28",
                 "recorded": "visit of 10 Feb 2030, adult return form" },
  "why": "31 days after the return date: a defaulter",
  "would_differ_if": "the return date were 1 Mar 2030 or later" }
```

**What ties the three,** so they cannot drift:

- every sentence on a sheet has an identifier, and the function may return only identifiers its
  sheet has; a check runs the made-up patients and shows every sentence is returned by at least
  one of them (a sentence nothing returns is a sentence nothing tests);
- every sentence's `proved_by` is a pair of made-up patients one recorded fact apart; the check
  runs both and requires opposite answers decided by that sentence;
- the function's reads are compared with the sheet's `reads` by removing each fact in turn (the
  earlier design's device, now applied to a term, which is small enough for it to be honest);
- a number in curly brackets on the sheet is a number the function takes as an argument and a
  report must state; a number typed into a term's function is a failure of the check.

**How a line uses it.** The data set file of the earlier design gains one thing: for each line,
the terms and their numbers.

```json
{ "line": "3.2", "page": "currently-on-art.md",
  "counted_if": ["active(month_end, days_late=30)", "on ART(month's visit)"],
  "by": ["art_age_band", "sex"], "codes": "HV03-015 to HV03-028" }
```

So "the same active in several reports with a stated number of days" is literally that: the
MOH 731 file says 30, a differentiated-care file says 28, and a list of every report with its
number is printed from the files.

**Where the replica fits.** Each term names the flat-table column that is AMPATH's version of it
(`on ART` ↔ `cur_arv_meds is not null`; `active(…, 30)` ↔ `status = 'active'` in the v1_4
table). The comparison of the two tracks, which today is made line by line, is then also made
term by term, patient by patient. That is finer and it is where a difference is explained:
"the tracks differ on line 3.2 for patient J because they differ on `active`, sentence A4".

**Versions and dates.** A term has a version; a sentence added, struck or reworded makes a new
one, with the month it holds from. Every stored answer carries the term's version. A sent month
keeps the versions it was sent under (decided: a sent month stays as sent); the recount beside it
says which term's version changed and which patients that moved.

### What the recommendation gives up

- **One page no longer tells one line's whole story.** A clinician confirming line 3.2 reads a
  short line page and three term sheets. Part 2 above is that reading; it is longer than the
  definition page it came from.
- **It can force a sameness that is not there.** Two reports' "active" may differ in kind, not
  in a number: the surge program also reads a medication pick-up date. Calling them one term
  with two numbers would be a new mistake. The guard is that a term's sheet lists its sentences,
  and a report that needs another sentence needs another term, with another name. It still
  takes judgement, and the judgement can be wrong.
- **A term changed moves every report that uses it, at once.** That is the purpose and the
  risk. Versions held by each report soften it; they also bring back, in a tidy form, the state
  of two meanings alive at once.
- **AMPATH's code does not divide this way.** Its `on_art_this_month` already has "active"
  inside it; its transfer rule is spread over two programs. The term-by-term comparison holds
  only where a column answers to one term. Where it does not, the comparison stays at the line.
- **It pays back late.** For one report it is more work than a page and a rule. The saving
  begins with the second line that uses "active" and is plain only with a second report.
- **A clinician still cannot write a rule,** as before. They can now strike or reword one
  sentence and know exactly which function arm and which made-up pair must follow.
- **How finely to cut terms is not settled by any rule.** I have cut three for line 3.2; "date
  of death" and "transferred out" could each be their own (the sheet above says they are).

### Alternatives to the recommendation, argued

- _The glossary alone (A), kept honest by the made-up patients._ For: cheapest; no new shape.
  Against: the patients would test lines, not sentences; a patient not counted would still have
  one line-level reason. It is what there is now, with better headings.
- _The dictionary as the whole home (B)._ For: one place form builders and report writers
  share, and a public one. Against: 16 of 22 sentences will not fit; and the dictionary's owner
  is not this project.
- _Mend the flat table in place (D): name each arm in a comment, add a "decided by" column._
  For: AMPATH could take it back; the replica would then carry reasons itself. Against: it
  changes AMPATH's programs' output, which the replica is forbidden to do; it belongs in the
  list of improvements "inside" the programs and is worth proposing to AMPATH's team as such,
  separately.

## 5. What becomes of the three-part definition

The earlier design recommended: the page; the rule as a typed function for one patient and one
month; the data set as data. With terms, the same three remain, and a fourth thing stands under
them:

| Earlier part | Becomes | Layer |
| --- | --- | --- |
| **The page** | A **line page**, shorter: the ministry's wording with its source and hand (first, second, not found); which terms the line combines and with what numbers; what looks unintended at the line's own level; the line's made-up patients. The sentences about return dates and regimens leave it for the term sheets | 1, and the combining part of 3 |
| **The per-patient rule** | Splits. Most of it becomes **term functions**, shared. What is left is a **thin line rule**: evaluate the terms, combine, find the cell, gather the reasons | The functions are layer 2 as computed; the thin rule is layer 3 |
| **The data set as data** | Unchanged in shape. Gains `counted_if` (terms and numbers) for each line | 3 |
| (new) **The term register** | Sheets, fact lists, functions, pairs of patients | 2 |

**Are the per-patient derived facts the semantic layer?** They are its computed form, not the
layer itself. The layer is the sentences, because the sentences are what a person who knows the
programme agrees to, and what a clinic's doubt is about. The derived fact is to the sentence
what the earlier design's function was to its page: the thing that runs, held to the thing
approved by made-up patients. The difference from before is the size of the unit: a sentence
and a pair of patients, not a page and eight.

**And the calculator of step 3?** Its one function already contains the three terms as inner
parts (it was written with "the month's visit", "active" and "a regimen on record" as pieces,
by the step's own account). Making them terms is a matter of giving the pieces names, sheets
and sentence identifiers, not of rewriting.

## 6. What a clinic sees

Decided already: every count opens into the patients who met and did not, with the evidence and
a link to the chart; and a wrong number mostly came from a wrongly entered datum. The semantic
layer is what turns "evidence" from a list of facts into a finger on one of them.

**For a patient not counted,** all terms are shown, not only the first that failed (a patient
may fail two, and mending one datum would not bring them in):

```
Patient B     Line 3.2, Currently on ART, March 2030: NOT COUNTED

  The month's visit   found     10 Feb 2030, adult return form                      [open visit]
  On ART              yes       current regimen recorded at that visit (R3)
  Active (30 days)    NO        told to return 28 Feb 2030; 31 Mar is 31 days later (A1)
                                recorded: "Return to clinic date", visit of 10 Feb   [open visit]
                                would be counted if that date were 1 Mar 2030 or later
```

- **The failed term, the sentence, the one fact.** The clerk is sent to one answer on one form,
  and told what the rule made of it.
- **"Would be counted if"** is the smallest change to that fact that changes the answer. It
  lets a person see at a glance whether the datum is a likely slip (one day out; a year out) or
  the patient is truly late.
- **Silence is shown as silence.** Where a sentence filled an empty answer (A2: no return date,
  so 30 days from the visit), the display says "no return date was recorded at this visit; the
  rule assumed 2 Mar 2030". An assumed fact is the likeliest sign of an entry left out.

**For a patient counted,** the sentence that let them in, and a mark where that sentence is one
standing "in doubt": patient H is counted "on a report of past treatment only (R5)". A clinic
reviewing its number looks at those first.

**For the clinic's month,** the not-counted grouped by term, then sentence, then fact:

```
Line 3.2, March 2030: 412 counted; 58 seen in the last year and not counted
  Active (30 days): 41
     A1  return date passed by 31 to 90 days                     27
     A2  no return date recorded; 30 days from the visit assumed 12   <- check these first
     A5  died before March                                        2
  On ART: 17
     R1  plan "Stop all" or "Not on ARVs"                         9
     R6  no treatment ever recorded                               8   <- check these first
```

(The figures are invented.) The two marked rows are where a missing entry, not a patient's
absence, is the likely cause. That ordering is a guess about where entry mistakes gather; it
should be tested against the owner's memory, and later against a real month by those entitled
to see one.

**The recount beside a sent month** (decided) reads the same way: "counted when sent, not
counted today: the return date at the visit of 10 Feb was changed on 14 April from 1 Mar to
28 Feb (A1)".

**What this asks of the engine underneath:** that a term keeps which visit record and which
answer it read. AMPATH's flattening does not keep the form; the calculator of step 3 already
prints the visit record and the answer for each fact, so nothing new is needed on the better
way's side. On the replica's side it cannot be had without changing AMPATH's programs.

## 7. Forms, and new reports

### A form change is judged against terms

The first design has each line keep a list of the facts it reads, and a tool that tells a form's
owner which lines a change touches. With terms, the list belongs to the term, and the tool
speaks in two steps:

> The new version of the adult return form no longer requires "Return to clinic date".
> The term **active** reads it (sentences A1, A2). Where it is left empty, A2 applies: the
> patient is taken to be due 30 days after the visit.
> **Active** is used by: MOH 731 lines 3.1, 3.2, 3.5, 3.6. The sheet for this term is not
> confirmed: this is a warning only.

- **Fewer, better warnings.** One for a term, not one for each of four lines saying the same
  thing.
- **The six conditions of the first design's part 10** (kind of visit, concept, answer, asked
  once, what empty means, kind of answer) each have a home: the first is the term "the month's
  visit"; the second, third and sixth are the fact lists; "what empty means" is always a
  numbered sentence (A2, R6), which is where it should be argued.
- **A new question is placed, not just checked.** When a form gains a question, the tool can
  say what no line-level list could: "this concept is in no fact list; no term reads it; no
  report will see it". And when a question is meant for a report, the form's owner and the
  term's owner agree which fact set it joins, which is a one-line change to data.
- **A question's removal is judged by what else feeds the term.** Removing "patient-reported
  past treatment" from one form leaves R2 to R4; the tool can say that the term still has
  three ways to be met on that form, or none.
- **The form builder's packet** (the "what would each report receive" sheet) becomes "what would
  each term receive", with the reports listed under each term.

It still only warns, and a form's owner still marks nothing.

### A new report is written mostly from terms that exist

A new report (a funder's quarterly return; a ministry revision) is written in this order:

1. **Its wording is entered as layer 1,** line by line, with its source.
2. **Each of its words is matched to a term,** by a person who knows the programme: "their
   'currently receiving ART' is our `on ART` and `active`, with their number of days". The
   match is recorded on the term's sheet under `ministry_wording` (which is misnamed for a
   funder; "wording answered" is better).
3. **Where no term fits,** a new term is written, with its sentences and pairs. That is the
   only new semantic work, and it is visible as such.
4. **The data set file** states lines, terms with numbers, cells, codes.

Three invented examples of how much is new:

- _A funder asks for those on treatment, counting a patient as lost after 28 days._ New: one
  line in a data set file, `active(period_end, days_late=28)`. No new term. And a list of the
  patients who are in the ministry's count and not the funder's falls out, each with the same
  sentence A1 and a number between 29 and 30.
- _The ministry splits "25 and over" at 50._ New: one band edge in the data set file. No term
  is touched.
- _The ministry adds "on ART and virally suppressed"._ New: one term (suppressed: which result,
  how recent, what an absent result means), and one line combining it with two that exist.

**A measure for whether the layer is earning its keep:** for each new line, the share of its
sentences that already existed. For MOH 731's own section 3, by the definition pages, "the
month's visit" and "active" recur in every line; I expect line 3.1 to need one new term
(started ART) and reuse two.

## 8. Recovering the semantic layer AMPATH has today

It is unwritten, so it must be recovered. The replica is the instrument: AMPATH's programs,
unchanged, giving an answer for any made-up patient we care to invent.

### The method

1. **List the candidate terms from the reports' side.** Every flat-table column that a served
   definition file reads is a term or a part of one. (For line 3.2: `status`,
   `on_art_this_month`, `age`, `gender`, `location_id`.) Follow each back to the summary columns
   it is made from. This bounds the work: columns no report reads are not recovered.
2. **One arm, one sentence.** For each such column, each arm of its `case` is written as one
   sentence a clinician could agree or disagree with, with its line of code. Part 2 of this
   page is this step done for line 3.2.
3. **One sentence, one pair.** For each sentence, two made-up patients are written who differ
   in a single recorded fact and whom the sentence should put on opposite sides. Both go
   through the replica. Opposite answers: the sentence is proved. The same answer: the sentence
   is a misreading, or another arm caught the patient first; either is a finding.
4. **Remove each fact in turn.** For every made-up patient, each recorded fact is removed, one
   at a time, and the replica run again; the term columns that moved are noted. This gives, by
   experiment, which facts each column reads. A column that moves on a fact no sentence names
   is **an unwritten choice found**. A sentence whose fact never moves its column is **a
   misreading found**. (Dates are also shifted by a day at each edge.)
5. **Date each sentence from the file history.** AMPATH's repository keeps its versions side by
   side and has a commit history. For each arm, the version and commit where it first appears
   gives the sentence's `holds_from`, and what it replaced. (For A1: 90 days in v1_0 to v1_3,
   30 in v1_4.) Dates of files are dates of files, not of what was running; they are marked so.
6. **Find the same word elsewhere.** The other programs at the same commit are searched for
   each term's column name and its tell-tale numbers. Each different rule under the same name
   is listed beside the term (as "active" is in part 4), for the owner's second question.
7. **The sheet goes to someone who knows the programme,** sentence by sentence, each marked
   agreed, not what we meant, or not known. Only this step makes a sheet confirmed. It is not
   in any budget here because nobody is to be asked yet.

The order matters: steps 2 to 4 recover _what the code means_; only step 7 can say _what was
meant_. Until then every sheet carries the pages' mark and may only warn.

### The smallest first step

**The three terms of line 3.2, steps 2 to 4 only.**

- A documents sitting, by someone who builds nothing, turns part 2 of this page into three
  term sheets and writes the pairs: for each of the 22 sentences, the two made-up patients, as
  records in the shape step 1a made. The existing eight are used where they already form a pair
  (A and B; C and D).
- A building sitting runs the pairs through the replica as it stands (`reports/2b.sh`'s
  programs), then removes each recorded fact in turn and reruns. It may not change a sheet, a
  pair, or any of AMPATH's programs.

**Predicted beforehand.**

- **17 of 22 sentences proved,** up from 10, with **at most 14 new made-up patients.**
- The five I expect to stay unproved: A7, A8 and A9 (transfer out needs a second clinic and a
  transfer form's kind of visit, which the test backend's invented tables may not have); V4
  (the two answers' meaning is not traced); and one of V2 or A4.
- **At least one sentence is shown to be a misreading.** My guess is A9, or A4 under the newer
  summary program, which step 2b already doubts.
- **Removing facts finds at most 2 facts that move a term and that no sentence names.**

**What the result means.**

- 17 or more, with 2 or fewer unnamed facts: the layer can be recovered by reading and pairs at
  about a sitting and a half for three terms; go on to line 3.1's new term.
- Fewer than 13 proved: reading the code is not a good enough way to find the sentences; stop,
  and say which kind of sentence resisted, before any more are written.
- More than 4 unnamed facts: part 2 of this page is a poor reading and the sorting in part 3
  should not be trusted; re-read before anything is shown to the owner as "the semantic
  choices".

**Budget and stop.** 60 minutes and $15 for the sheets and pairs; 90 minutes and $25 for the
building sitting. At budget each stops and reports how many of the 22 were tried.

### Where it goes in the plan (proposed; no design is edited)

- **A new step 3b, after step 3 and before step 4.** Step 4 is line 3.1 through both tracks, and
  its measure is "cost under half of steps 2 and 3 together", offered as proof that "the shared
  rules were shared". Terms are that claim made exact. With 3b done first, step 4's measure can
  be restated: line 3.1 uses "the month's visit" and "active" with no sentence changed, and adds
  one term. If it cannot, the terms were cut wrong, and that is found on the second line and
  not the sixth.
- **Step 6 (the form warning)** would keep its fact lists by term, not by line (part 7). Its
  predicted counts over the 125 forms do not change.
- **Step 6b (the planted changes)** of the second design: plants 1 and 9 ("active" changed;
  a second copy of the lateness rule) are changes to a term and should be noticed at the term.
  I would add one plant: a sentence struck from a sheet with the function left alone.
- **Step 7 (lines 3.3 to 3.6)** would begin, for each line, with the sentences, and the 9
  oddities "for the ministry" would be carried on the sheets as `standing: for the ministry`.

### Proposed changes to the two designs, gathered

To `docs/design/reports-and-etl.md`: add step 3b; restate step 4's measure; in part 6, the
table of page, replica and better way gains a row per term as well as per line; in part 10, the
fact lists belong to terms.

To `docs/design/indicator-and-dataset-definitions.md`: its recommendation's part 1 (the page)
and part 2 (the rule) are divided as in part 5 here; its property 5 ("one rule in one place")
is met by terms and should say so; its question 3 to the owner (one definition or two, for
"active") is sharpened by the evidence in part 4 here that four programs differ, and is not
asked again below.

To the definition pages (not designs, and not edited here): each needs a part 0, "what the
ministry asks", with its source and hand, even where the honest entry is "not found".

## 9. What was tried to find the ministry's definitions

- **Found, first-hand:** the 2011 form, in AMPATH's ETL repository, as described in part 1.
- **Tried and refused by this session's network:** the national programme's own site; the
  ministry's site; the national health information system's sites; a web archive; two general
  search sites; a document-sharing site on which a search showed a file titled as the national
  programme's indicators manual; four sites of funders and international bodies. Twenty
  addresses in all were tried once each; only the code-hosting site answered.
- **A search tool answered,** and showed that an indicators manual and an older health-sector
  indicators manual exist, without giving their wording for this line. A fetch of three of its
  results (that manual, a funder's document, an international indicator registry) failed
  because those hosts are not open to this session.
- **Not tried:** the public code of the other Kenyan record system that computes MOH 731. It
  could be read from the code-hosting site and may quote the ministry's wording. It would be
  second-hand, it is another project's reading, and it was outside what this sitting was asked
  to read. It is the cheapest next source, and I would ask before using it.

Nothing on this page states the ministry's wording first-hand except the three lines quoted
from the 2011 form.

### A second search, after the owner said the definitions are online

The owner, through the coordinating session, said the ministry's definitions can be found
online and that whatever is specific to MOH 731 should come first. Five more searches were
made. **No document could be opened**: the document-sharing site, AMPATH's wiki, the site
holding the key-populations manual, the ministry's site and its data platform all fail to
resolve from this session, tried once each through the page-reading tool. So everything below
is **second-hand: a search tool's summary of pages I could not read.** The words in quote marks
are as the search tool gave them and were not checked against the documents.

1. **The document specific to MOH 731 exists and holds a definition of this line.** A file
   titled "MOH 731 Facility Summary Reporting Tool" is on a document-sharing site. The search
   shows it laid out as "Data Element (DE)", "Description", "Required Data Elements and Codes
   on MOH731", with "3.2 Currently on ART" and codes HV03-015, HV03-016 and on: the numbering
   AMPATH's 2023 files use. Its description of the line begins "This is a summary count of
   patients who:" and **the search cut it off there.** Its revision and date were not shown.
   This is the document to open first; one sentence of it would fill layer 1 for line 3.2.
2. **The key-populations tool, a close relative and not the main form.** The national
   programme's "Key Populations Programme Data Collection Tools, Revised Reference Manual 2019"
   describes the key-populations reporting form (MOH 731 Plus). The search gives from it:
   "Currently on ART includes all patients who made a visit to the facility under the
   following circumstances", the circumstances summarised as a refill or ongoing care, starting
   that month, restarting after an interruption, and a review after the first two weeks; and
   "Starting ART means that the patient has been initiated on ART within the reporting month".
3. **AMPATH's own wiki has a page for the MOH 731 monthly report,** which the search shows
   using the 2011 numbering (3.6, HV03-34) and the same sum of starts and revisits as the form
   in part 1. It may hold AMPATH's written semantic definitions; it is the first written trace
   of layer 2 I have seen named anywhere. Not opened.
4. **The general 2012 health-sector indicators manual** and a "harmonized indicators manual"
   of the same year were named in results; no wording was shown.

**What this changes on this page, and what it does not.**

- If the key-populations wording is a guide to the main form's, then the 2019 text is still in
  a register's terms (**patients who made a visit**), as the 2011 form is. That would make the
  contrast in part 2 (visits seen, against appointments not long missed) a present strain and
  not only history. It is the key-populations tool, second-hand; it does not settle it.
- **Oddities it bears on, none settled:** 17 and 13 (the key-populations text lists restarting
  after an interruption under "currently on ART", which suggests a restart is not a start, and
  that a restarted patient is meant to be counted); 4 (a patient who "began ART earlier" is,
  by the summary, recorded apart from those starting); 10 and A5 (a visit-based count would
  include a patient who came in the month and then died). Each needs the main form's own
  sentence before it moves from "cannot be told" in part 3.
- Nothing in parts 4 to 8 changes. The term sheet's `ministry_wording` already has places for
  a source, a revision and a hand; these would go in as second-hand until a page is opened.

**To open them,** this session's network would need to allow the hosts named, or a person
could save the one file of item 1 into the repository's working folder for a later sitting.

## 10. Three questions for the owner

Each stands on its own. None is about tooling, and none is one the ministry's definitions would
answer.

**1. Which of these terms was the hardest to pin down, and so is the likeliest to be wrong
still?**

Example: the code decides that a patient has transferred out when a visit says so, but also,
with nothing said by anyone, when the patient's next clinician's visit is at another clinic. A
patient who visits a sister clinic once while travelling, and returns, would by that reading
have "transferred" for a time.

- _Transfer out._ It is the only term in line 3.2 that is partly inferred from no answer at
  all, it is spread across two programs, and no made-up patient has yet reached it.
- _On ART._ It has the most generous reading of silence (once on treatment, on treatment until
  a visit says stop) and accepts a report of past treatment as present treatment.
- _Active._ It has moved the most over time (90 days, then 30) and differs between programs.

**Recommended: transfer out first,** because it is where I can least tell a choice from an
accident by reading, and where a wrong reading moves a patient out of every line at once. But
this is the question where the memory of someone who was in the room should overrule the
recommendation outright: the terms that were argued over longest are the ones to prove first,
and the code does not show which those were.

**2. Is the list of ways to be "on ART" a history of the forms?**

Example: the code looks, in order, for "regimen started", then "current regimen", then
"patient-reported current treatment", then "patient-reported past treatment". The last two are
on few forms today (1 and 14 of the 125 held here). It reads like questions from different
years of forms, kept so that old visits still count.

- _Yes, it is a history, and each way belongs to a time or a form._ Then each sentence should
  say for which visits it holds ("for visits recorded on the forms in use before such a
  year"), and a past-treatment answer on a visit this year would no longer put a patient on
  treatment. Old months recount as they were; new data is read more strictly.
- _No, all four are meant to hold for every visit, old or new._ Then the sentences stay as they
  are, and the oddity about past treatment is a choice to confirm, not a leftover.
- _Nobody decided; it grew._ Then the sentences are kept as the code has them, each marked "in
  doubt", and a clinician rules on them one by one.

**Recommended: allow a sentence to carry "for visits from … to …", and fill it in only where
someone remembers.** It costs nothing where it is empty, and without it the register cannot say
a true thing about how forms and meanings changed together. The owner knows whether the order
in the code was a design or a sediment.

**3. Who should own a term: the clinical programme, or the reports team?**

Example: the programme moves stable patients to six-monthly visits. "Active" allows 30 days
after the return date. Someone must decide whether 30 still suits, and whether a medicine
pick-up between visits should count as being seen. Today that decision would be made by
whoever edits the SQL.

- _The programme owns the sentences._ A named clinical role agrees each sentence and any change
  to it; the reports team may not reword one. Meaning stays with those who know the care. But
  the programme may not know that a reworded sentence moves four lines of a ministry return,
  and changes may wait a long time.
- _The reports team owns them._ Those who answer to the ministry for the numbers hold the pen;
  changes are quick and consistent across reports. But this is how a count comes to mean
  something no clinician chose, which is today's position.
- _Split by layer._ The programme owns each term's sentences (layer 2). The reports team owns
  the match to the ministry's wording and each report's numbers (layer 1 and the "30"), and the
  proof that the rule follows the sentences (layer 3). A change to a sentence needs both: the
  programme to say it, the reports team to show which counts move and by which patients before
  it takes effect.

**Recommended: split by layer,** with every sheet carrying two marks of agreement and not one.
It is slower than either alone. The owner knows whether, in practice, there was ever a clinician
with the time to own a sentence, and if there was not, the second alternative is the honest
one and the sheets should say so.

## 11. What I am unsure of

- **The ministry's wording for the 2023 line.** Not found first-hand; located and not opened
  (part 9, the second search). Every remark here that sets AMPATH's
  rule against "what the ministry asks" rests on a 2011 form's three bracketed notes. The 2023
  form may have dropped the tally-sheet idea altogether, in which case the contrast in part 2
  is history and not a present strain.
- **That the 2011 page is the ministry's own and unaltered.** It is headed as the national
  programme's, dated by its file properties, and sits in AMPATH's repository. I take it as the
  form. I cannot compare it with a copy from the ministry.
- **The transfer sentences (A7 to A9).** Read this sitting for the first time, in part. A9 in
  particular is two conditions I may have turned into the wrong sentence. The definition page
  says it could not read them; I have read more and proved nothing.
- **The count of 22.** How sentences are cut is my choice: another reader would make R2 to R5
  one sentence and A6 three. The prediction "17 of 22" inherits that.
- **The sorting of the 38.** Judgement from code. "Probable mistake" means I could not imagine
  the sentence; the person who wrote the arm may have had one. I moved none of the oddities'
  wording and re-read only those of line 3.2.
- **The other programs' "active"** (28 days; not late at all; active or defaulter). Each was
  read at the few lines cited and not followed further. They may serve reports no longer run.
  Whether they are different on purpose is question 3 of the second design, still open.
- **`holds_from: 2023-09` in the example sheet.** It is the month of the last change to the v1_4
  file in the repository's history, not a known date of the 30-day rule's start. It shows the
  field, not a fact.
- **Whether the report server's files say what I say they do.** I did not fetch that
  repository. Everything about the base and aggregate files is from the definition pages.
- **Whether a mapping in the dictionary could hold more than I allow.** I counted 6 of 22
  sentences as mappable from knowing what sets and mappings are, not from trying.
- **Whether "would be counted if" is always small enough to show.** For lateness it is one
  date. For "on ART" it may be any of four answers; the display would have to say "if any
  regimen had been recorded".
- **The grouping in part 6** assumes that assumed facts (A2, R6) are where entry mistakes
  gather. That is a guess about clinics I have never seen.
- **The predictions in part 8** are guesses, made by the same sitting that wrote the sentences.
  The pairs should be written by another.
- **A name met and left out.** The 2011 form's file properties carry a person's name as the
  file's author. It is not written here and nothing rests on it.
- **How long this took.** The machine's clock barely moved through the sitting, as an earlier
  sitting also found. My estimate is about an hour, within the ninety minutes given.

## Where this was read

- This repository: both designs (the second whole; the first's parts 2, 6, 8, 9 and 10); the
  decisions page; `docs/reports/README.md`; the MOH 731 index, the page for line 3.2 and the
  list of 38; the step pages for 2, 2b and 3 in part.
- `AMPATH/etl` at `f2c02d9`, fetched by `git clone`, never run:
  `generate_hiv_summary_v15_12.sql` at lines 290–316, 540–590, 630–648, 1722–1740 and
  1873–1893; `generate_hiv_monthly_report_dataset_v1_4.sql` at lines 250–265, 318–352, 414–426
  and 810–825; the v1_0 monthly program at lines 257–265; four other programs at the lines
  cited in part 4; `etl-scripts/moh_reports/MOH_731.pdf` whole; the file history's dates for
  three files. The folder of older query files (`Reporting_Indicator_Definitions`) was listed
  and not opened.
- `AMPATH/etl-rest-server`: not fetched.
- A web search, twice, 25 Dec 2026; results' titles only.
