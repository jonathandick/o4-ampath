# Decisions

What the project owner decided, in paraphrase, newest first. No name and no quoted words are
kept here. Decisions made by a session in the owner's place are marked so, and are the owner's
to overturn.

## 29 December 2026

- **The "What this is" page puts the forms with a fault in their own file under a heading of their
  own** (the project owner approved the heading and each form's line): "The form's own file has a
  fault", then "A question in AMPATH's file would have its answer refused by a server, or could not
  be kept. N of its concepts are not on this test server either."

### Decided in the owner's place, 29 December 2026

- **Ten browser checks now work out the day, hour or instant they expect from the zones of the server and of the browser, read at the run** (the coordinating session): `s6-browser-Wa`, `s8-browser-Hd`, `s8-browser-Zd-UTC`, `s8-browser-Zd-Nairobi`, `s8-browser-Zd-New-York`, `s9-browser-Ea`, `s9-browser-Eb`, `s9-browser-Ka`, `s9-browser-Kc` and `s10-browser-Aa`; no product code changed, nothing else they assert changed, and the earlier values of `s9-browser-Ea` and `-Eb` are now made at 22:30 UTC whenever they are run.

### Not decided: a laptop set to another zone

The screen speaks by the laptop's own clock, so a laptop set to another zone shows other hours, and sometimes another day, than the clinic's clock, though the instant saved is right. For example, with the server on Nairobi time and a laptop on New York time, a visit that ended at 02:04 on 29 December by the clinic's clock is said to have ended "at 18:04". Whether the screen should warn of such a laptop, or speak by the server's clock, is left for the owner.

## 28 December 2026

The project owner's answers, in the chat at about 06:00 UTC, to the cards then on the question
board. Each follows the recommendation on its card.

- **The words on screen when a change to a saved form is stopped or refused are approved as
  worded** (sections 17 to 19 of `docs/forms/nested-groups-finding.md` and the builders' lists in
  `engine/packages/forms-ui/src/words.ts`): the stop for a change of provider with the removal of
  a diagnosis; "nothing was recorded" only after the form was read and found unchanged; the two
  lists of what was and was not saved; "not known" where the form could not be read or no answer
  came; answers saved with the date or place refused or not known; the line before a date change
  for an answer carrying the form's old date; the short phrases of the lists. The sentence for a
  test-order stop is withdrawn with that stop. So the read after every refused edit and the
  provider stop go on main.
- **The check `s5-browser-P2-date` may change:** it expects one write when the provider and the
  date are changed together; it is to expect two, the provider first and the date after. What
  else it asserts stays. So the date and place sent as a last request, and the list answers
  compared whatever their order, go on main once the check is changed by a checks sitting.
- **A changed answer stays an edit in place** (section 19): it keeps the range it was first
  judged by and its link to the answer it replaced. Where a save changes an answer and also a
  diagnosis or a test, the engine sends the answers first and the diagnoses and tests after, in
  one press. When that is built the hint "save the changed answers first" is taken out, and the
  checks `refused-22-test`, `refused-22-diagnosis` and `refused-22-partly` stop asserting it. No
  other check changes for it.
- **A date or place change that makes the server judge numbers in groups again is warned of, not
  refused** (section 20): the confirmation names each number whose mark will differ, and the
  date can still be corrected. The sentence for a save whose second half got no answer is
  approved: "Your answers were saved. It is not known whether the diagnoses and tests were
  recorded. Press Save changes to check."
- **The six HIV forms that can order tests stay on the site's list** while this is built.
- **The checks `fc5-telecare` and `fc18-right-question` may change** to expect telecare's
  holders as one warning, as their card says; the holder build then goes on main.

Found the same night on the test backend with made-up patients, and why the second item is
urgent: a request that changes the form's date or place and names a member of a group is
answered as saved while the record is damaged (`docs/forms/date-rejudges-trial.md`). The date
sent last and alone avoids it.

### Later the same day (about 14:30 UTC)

The project owner's answers, in the chat, to three more cards. Each follows the recommendation on
its card.

- **Six read-back checks may change to the new order of sending:** `refused-16-ordinary-400`,
  `refused-16-ordinary-500`, `refused-9-changed`, `refused-10-late`, `refused-18-visit-400` and
  `refused-18-visit-500`. What each holds stays: after a refused change the form is read and the
  user is told truthfully what was and was not saved. Only the order of requests they expect
  changes: answers and provider first, diagnoses and tests next, the date or place last and alone.
- **The sentences for the answers-first order are approved as worded** in
  `engine/packages/forms-ui/src/words.ts`, the two that waited among them (the diagnoses and tests
  refused and the form not then read; the diagnoses and tests saved and the date or place not
  known), with the line "Your new date has not been sent yet." So answers-first sending and the
  warning before a date or place change that the server will judge a number again go on main.
- **The two checks `s4-15f-date-and-answer` and `s4-15f-location-and-answer` may change,** and the
  saving function is to refuse a request that changes the date or place and names an observation
  in one. Each of the two is to hold that the shape is refused and that every reading is held once.

- **The check `s9-Fb-date-saved` may change** (the project owner, in the chat at about 15:55 UTC,
  following the recommendation): it sent a new date and a number in one request, the shape the
  saving function now refuses. It sends the answers first and the date last and alone, as the
  engine does, and holds what it held: the new date, the number and every time are read back as
  sent. With it the saving function's refusal goes on main.
- **Four forms whose own file is defective come off the site's list** (the project owner, in the
  chat, following the recommendation): cancer screening v1.1, mental health screening v1.5, PrEP
  initial v1.4 and PrEP follow-up v1.4. Each has a question whose answer the server refuses, judged
  against the test dictionary (`docs/forms/in-use-forms-triage.md`, rows 1 to 4). AMPATH's files
  are not changed, and the faults are listed in `forms/SOURCE.md`. This replaces, for PrEP initial
  v1.4, the answer of 27 December that it stays and keeps its error.

### Later still the same day

The project owner's answers, on the question board, to five more cards. Each follows the
recommendation on its card.

- **Telecare stays off the list as a defective file:** its rules name a question that the file
  does not have.
- **A design sitting for a first trial of form authoring may be held.** Nothing is built without
  the owner.
- **The warning before a change of date says "critically low" or "critically high"**, and names
  only numbers whose mark changes because of the date. A changed number is judged by its new
  value.
- **The edit panel that opens hidden waits for O3's next release,** and is noted as a known issue.
- **The site's "What this is" page, its count of forms and the checks 12c and 12d read the engine
  in `engine/`.**

### Decided in the owner's place, 28 December 2026

Each is the owner's to overturn.

- **The count's list of failing forms takes one kind of newcomer.** `answer.check.ts` held that
  `failing.json` only shrinks. A form that did not open at the first count and opens now may be added,
  if it is named with its reason in `engine/e2e/forms-count/opened-since.json`. Why: reading `Time`
  as a time opens the WHO labour care guide v1.0, which still cannot be saved, its file asking for the
  provider twice; without this the count is red for a form that was shut before.
- **A question drawn as a date and marked `timer`, on a concept that holds a time of day, asks the
  time.** It is not a date, and not a fault of the form's file. On a date, or a date and time, the
  mark changes nothing.
- **Three checks that had the old reading as their example are changed for it, and no other:**
  `s10-Ga-forms` and `s10-screen-Ga-date` ask the same question without the mark, so that they still
  hold that a date refused on a time of day is named; `fc1-every-form` no longer counts such a
  question among the faults (one place in the pre-operation checklist, where there were three).
- **Eight checks that expected midnight UTC expect the day at 00:00 instead, and nothing else in them
  changes** (`docs/forms/backend-on-nairobi-time.md`): `s3-1-saved`, `s3-2-saved`, `s3-3-saved`,
  `s3-16-date` and `s5-P2-provider-date` expect it by the clock of the server, in the zone the server
  says it is on; `s8-Zd-core`, `s8-Zd` and the S8-Zd browser scenario expect a day on a date-and-time
  concept to be sent with no zone. 00:00 UTC is the right day only on a server at or ahead of UTC;
  behind it, it is the evening before, and on any server not on UTC it is a time nobody entered.

## 27 December 2026

The owner's answers to the questions that the design and checks pages had left open. Each page
named here carries a dated note where the question stood.

**Forms in use that do not open or cannot be saved** (`specs/form-checker-rulings.md`, C7 and C8)

- **Two are mended through the corrections list:** defaulter tracing v1.2 and telecare v1.4.
  AMPATH's files are not edited, and each correction is written down for AMPATH.
- **The MDT form v1.3 stays on the site's list and shows its error.** A change to the engine, so
  that a form whose sub-forms are named and never used can open, is proposed for a later sprint.
- **The PrEP initial form v1.4 keeps its error.** The right concept is AMPATH's to give.

**The reports replica and our own summary** (`docs/design/extraction.md`)

- **The replica may carry the two indexes and the statistics statement,** once they are shown to
  change no cell. From then on the three are listed wherever the replica is described.
- **The chart may read a fact from the new summary as soon as that one fact is shown equal to
  AMPATH's,** without waiting for the rest. The screen says which source each fact came from.
- **The column store stays out of the plan.** A full rebuild was rare, and a night was enough
  for it.
- **Our copy of AMPATH's summary program stays exactly as AMPATH's.** It is the referee.
  Corrections belong in our own summary. (For this one program, this narrows the leave of
  24 December to change AMPATH's code.)

**What a report counts** (`docs/reports/moh-731/currently-on-art.md`)

- **A regimen with no public concept number counts as a regimen.** This departs from the letter
  of the definition page, and the page says so.
- **A clinic visit and a record of another kind on one day:** the other record counts towards
  that visit whatever the hour, as in AMPATH's program. Records that are not clinical come first
  in their day.
- **Two clinic visits of one day that disagree:** the later by the clock stands; if the clock is
  the same, the one saved later.

**The chart** (`docs/design/chart-from-the-replica.md`)

- **AMPATH's HIV summary screen is corrected in the three ways the design names,** where it is
  plainly wrong: the HPV result labelled as a return date, "missed" said of any visit within
  four days of the return date, and "No Summary" said when the server does not answer. A list of
  the differences is kept.
- **The corrected wording of the ten scenarios for the chart's alerts is approved.**
- **Both reminders are shown in the first slice.**
- **The made-up-data notice is one plain grey line on the chart, above AMPATH's reminders.**

**Building forms** (`docs/design/form-building.md`)

- **A confirmed report term may hold a new form version back** until the report's keeper has
  written "seen". That is not agreement, and there is a limit of days on it. An unconfirmed term
  still only warns.
- **A new concept is created by a named dictionary keeper at the site,** from the agent's draft,
  and is offered to CIEL at the same time.
- **The form owner's document asks who uses each answer.** "I don't know" is always allowed.

**One engine, many schemas** (`docs/design/one-engine-many-schemas.md`)

- **"A single forms engine" means one engine at a site that reads both ways of writing a form.**
  AMPATH's files are not touched.
- **A new form is written in the spelling both engines read.** Features only AMPATH has are
  written AMPATH's way and listed at the head of the form.
- **The small experiment (about $25) is run now,** and nothing after it until AMPATH's forms in
  use are done.

**O4 modules in O3** (general to O4; a pointer only, since the checks live in the public
repository `o4-openmrs`)

- **A chart panel that reads another patient's record fails the check,** unless its module
  declares that it reads another patient on purpose.

**How the work is run**

- **Open questions are kept as cards on a private board and answered there.** Sessions' reports
  are not relayed to the owner one by one.
- **A reversible choice that has a recommendation is made in the owner's place** and listed for
  the owner to overturn.
- **From 28 December, three or four sessions at a time** work in parallel, and no more.
- **The owner's computer is a Mac with an Apple chip.** The images the start command uses must
  run on one.
- **The ministry's MOH 731 definitions document:** the owner will try to obtain it, in some days.

#### Later the same day, on the question board (times in UTC)

- **18:59. The made-up forms inside two of the form checker's checks may be corrected**
  (`fc-one-finding-one-fault`, `fc9-other-settings`; `specs/form-checker-rulings.md`, E1), the
  planted faults tried again after. Done; all six were still caught.
- **19:42. The paediatric return visit form v2.1 comes off the site's list now,** and returns
  when answers in a group inside a group are saved and that is checked
  (`docs/forms/nested-groups-finding.md`, question 1).
- **19:42. The telecare form's three holders show their headings** above their questions
  (the same page, question 2).
- **19:57. Fourteen checks that pass today may be changed, in the way section 8 of that page
  says and only in that way,** so that the forms that lose answers can be shut:
  `corrected-telecare`, `s10-Ra-not-required`, `s10-Ra-again`, `s10-Ra-answer`, `s10-Ra-pnc`,
  `s7-Rm-open`, `s7-Id-own-group`, `s8-Na-settings`, `s8-Ae`, `s8-Na-eight`, `s8-Na-open`,
  `fd-ampath-findings`, `fd-no-leak` and `fd-ampath-census` (the same page, question 3). No
  other check is covered by this answer.
- **20:30, in the chat. Yes to questions 5 and 6 of that page (section 10), each in the way
  written there and only in that way.** Question 5, before the hold for a group inside a
  group: `fc25-forms-open` is changed as section 10 says; `s5-4f-date-rules-of-open-forms` is
  not edited, and the command that runs the checks and the page beside it say that it is green
  only because the ANC return form is shut, name its two date rules, and expect it red again
  when the form reopens. Question 6, before the hold for a date with a time:
  `s5-20d-disabled-encounter`, `s5-Le-open-stay-open` and `s6-Dn-before` are changed as section
  9 says; the hold applies to forms read in AMPATH's dialect only, a demonstration form of the
  other dialect is reported and not shut, and no form of that dialect is offered to a clinician
  while this stands. No other check is covered.
- **20:45, in the chat. The chart's first slice goes on main,** after its fresh second run
  (`checks/second-runs.txt`); the owner looks at it running afterwards.
- **23:06, on the question board.** (1) The form checker carries "this engine has not built
  this shape" (a group inside a group; a date with a time) as a note, not as a fault in the
  form; `fc18-none-lost` is changed as section 12 (b) of `docs/forms/nested-groups-finding.md`
  says, and only so: for a note of those two causes, each place in the note is read as a
  fault's place is. (2) Yes to the one line of `s10-Ra-again` (section 12 (a)) and to
  `fd-never-guessed` (section 12 (c)); both were then overtaken, the first by the build of the
  shape, the second by building the date with a time in place of its hold. (3) In the check of
  modules in O3 (the `o4-openmrs` repository), a chart page whose module does not declare what
  the page shows fails, until the module declares it.
- **23:45, in the chat. No more headcount checks.** A check that only restates a count or a
  list that follows from a decision (how many forms open, how many are held, that a named form
  is shut, how many faults or warnings a tool lists) no longer decides pass or fail. Such
  figures are printed as a report and kept in a file, with the difference from the last kept
  figures shown; a changed figure is explained in one line to the project owner, and is not a
  question. This is the owner's own decision to retire those checks as checks. What stays a
  check, and still comes to him by name before it is changed: anything about what the app does
  (what is saved, read back, refused, shown; that a held form names its cause; that nothing is
  lost silently; that a form held for a cause not on the list turns a check red). Which check
  is of which kind is decided by the coordinating session, listed in
  `docs/checks-retired-as-figures.md`, and he can overturn any line.

### Decided in the owner's place, 27 December 2026

Each is the owner's to overturn.

- **The stand-in keeps unedited copies of three of AMPATH's report-server files,** each with its
  source and its fingerprint, under the owner's earlier leave to clone AMPATH's code.
- **AMPATH's report-server repository was read, narrowly,** for the chart's reminders and
  nothing else.
- **The replica that is the referee runs on MySQL 5.7; 8.0 is for the site's summary only.** The
  reasons are in the first entry of the list for 24 December, below.
- **The form checker's batches 3 and 4 were built ahead of the sorting of its warnings**
  (`specs/form-checker-rulings.md`, C4 and C5).
- **The check of O4 modules in O3** opens one made-up patient. A module that declares nothing
  fails it, and so does an older-style side panel. (The check is in `o4-openmrs`.)
- **The stand-in's login may read one table more,** `predictions.ml_weekly_predictions`,
  which AMPATH's unedited reminder query names and which stands empty; read-only, nothing else
  in that database.
- **The grey line on the chart says the reminders come from a stand-in server,** as the approved
  scenarios say; the mockup's drawn line had left the words out.
- **The seven made-up forms of the sorting's waiting checks were given a concept for each
  question,** the cure of E1; none of the seven had ever been green and no assertion changed.

## 24 December 2026, evening

- **Reports and ETL are designed before they are built.** For reports, ETL and form building, a
  design session plans the work in steps before any build session starts.
- **Today's pipeline is replicated, whatever else is designed.** The way AMPATH makes its reports
  today is replicated for the distribution. Improvements to that process are welcome. A more
  robust, more efficient and faster way of doing analytics is designed beside it, never in its
  place.
- **AMPATH's own ETL programs may be run,** on made-up patients only, in a throwaway database,
  never against any AMPATH server.
- **AMPATH's public code may be cloned and changed** for this distribution. A copy kept here says
  where it came from and at which commit, and what was changed. (This settles what
  `docs/design/reports-and-etl.md` lists as unsettled: an improvement "inside" one of AMPATH's
  programs no longer waits.)

- **Every count opens into its patients, with the evidence.** What mattered most in practice was
  a list of the patients who met an indicator and of those who did not, so that a doubted patient
  could be checked in the record. The aim is to show, for each patient, the data that supports the
  answer, with a link to the chart. In the owner's experience the definitions were mostly right
  and a wrong number mostly came from data entered wrongly; so the list with its evidence is also
  how entry mistakes are found. This comes first among the improvements.
- **The antenatal form's kind of visit** has a number that cannot be told from AMPATH's public
  code and that the owner does not remember. Tables are printed under both readings, and the
  question is kept in `docs/reports/moh-731/for-the-reports-team.md`.

- **A month already sent stays as sent, and today's recount is shown beside it.** A report for a
  past month shows the count as it was sent, the count as it would be from today's records, and
  the patients who make the difference, each with the reason (a visit entered late, a date
  corrected). The count as sent stays the official one.

- **The ministry's own definitions settle what a line means.** Every ministry of health report
  comes with definitions for its indicators. Where AMPATH's code and a line's plain meaning
  differ, the ministry's definition for that report decides which is right. Where the ministry's
  definition leaves it unclear, the code's number is the count, and the other reading is shown
  beside it with the patients who make the difference.

- **The summary table has three uses, and the slow part was building it.** By the owner's account
  of earlier years: packing the answers into flat rows was fast; building the HIV summary on top,
  with its re-orderings to compute fields from a patient's earlier visits, was the slow and
  complicated part. The summary served reports, the alerts shown when a chart is opened, and quick
  questions and working lists of patients. Improvements aim at the summary build and must serve all
  three.
- **A design for AMPATH's chart alerts and HIV summary page in the distribution, answered from the
  replica.** Agreed as a design sitting first; nothing is built before it.

## 24 December 2026

- **Where the work lives.** What is general to O4 (the foundation, the module contract and its
  checks) lives in the public repository `o4-openmrs`. Everything else (this distribution, the
  forms engine, report definitions, form building, the issues) lives here. Another repository is
  made only with the owner's word.
- **Reports.** Report definitions (what a line means, the facts it needs, made-up patients with
  the right answer) are kept here, beside the forms. A separate repository for an ETL server is
  made when there is a server to build, and the owner is asked then.
- **Report definitions read from code.** A page read from AMPATH's public report code by an
  agent may be used before anyone who knows the report has confirmed it, provided it says so at
  its head. An unconfirmed page may only warn.
- **A defective form.** A form with a fault in its own file saves nothing, and the specific
  error is shown to the user to report. The entry engine offers no way round. The fault is mended
  in the form's file by its owner, ideally before the form is published.
- **Two ways round come out** (issues 8 and 9): the advice to clear an answer and save the rest,
  and saving the rest when one answer cannot be kept. The eleven checks that held them were
  changed to match, each by name.
- **The visit date written as a list** (nine forms) is not a failure of the build. It is noted
  for the form's owner.
- **The form checker** (`specs/form-checker.md`). A future publishing step may refuse a new
  version of a form that the tool shows cannot be opened or cannot be saved, those two kinds
  only. Every shared concept is listed as a warning, the probably-meant ones set apart. A fault
  that depends on the dictionary says it is against the 2020 export, and is not called certain
  until the tool is run against the form owner's own dictionary.
- **Issues.** Faults, open questions and wishes are kept as issues in this repository, few, one
  for each cause, filed by the coordinating session only (`docs/issues.md`).
- **The first version** is the commit tagged `v0.1.0`.
- **The distribution's check 7c** was changed to expect the engine's present wording, the
  question's name in quote marks, in both halves.
- **The dictionary.** The copy of AMPATH's 2020 dictionary export may be published here beside
  the checks.
- **The guard** lets through an email address inside a lockfile, and the build tool's own header
  inside that tool's folders. Nothing else new.
- **Comments and check titles** may be reworded to take names and quoted words out, each changed
  line listed and the suite's figures shown the same before and after. No assertion changes.
- **One browser check** (`browser-24b-24c-reference`) compares recorded fingerprints of the files
  it guards, in place of asking git about a history that did not move here.
- **Third-party notices** (`engine/THIRD-PARTY-NOTICES.md`) may carry the copyright lines that
  licences require, including an author's name where the licence gives one.
- **This record** paraphrases, without the owner's name or words.

### Decided in the owner's place, the same day

- **The site's replica is MySQL 8.0, for the summary only; the reports' referee stays MySQL 5.7.**
  MySQL 5.7 is published for one kind of processor only; 8.0 also runs on Apple-chip computers.
  On 8.0, AMPATH's summary programs give the same cell in every one of 24,985 as on 5.7
  (`docs/reports/steps/replica-mysql-8.md`). The monthly program does not run on 8.0 at all (one
  of AMPATH's functions uses a form of pattern 8.0 does not know), and it is not edited. The
  chart's first slice reads the summary only, so the site's replica builds the summary on 8.0 and
  nothing else; every report is counted on 5.7. Not yet run on an Apple-chip computer.

- **The replica's database moves to MySQL.** AMPATH's summary programs, run on the test backend's
  MariaDB, let one patient's value through to the next patient's row in some columns (shown in
  `docs/reports/steps/start-date-crossing.md`); on MySQL 5.7 and 8.0 they do not. The replica is
  the referee, so it runs on the product the programs behave on: a throwaway MySQL beside the test
  backend, fed by copy. The test backend itself is not changed. Which version AMPATH runs is not
  public and is on the list for the reports team.

- The report definitions follow the "Ver. July 2023" set of AMPATH's definitions and note each
  difference from the older set (the coordinating session).
- The readings made in approving the form checker's scenarios are listed in its spec, under
  "Decided by the architect".
