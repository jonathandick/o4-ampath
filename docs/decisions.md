# Decisions

What the project owner decided, in paraphrase, newest first. No name and no quoted words are
kept here. Decisions made by a session in the owner's place are marked so, and are the owner's
to overturn.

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
