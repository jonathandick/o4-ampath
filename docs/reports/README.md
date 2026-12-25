> Read from the code by an agent. Not confirmed by anyone who knows the report. It may only warn.

# Reports, read from AMPATH's code

## What these pages are

A clinic's monthly report is a set of counts. Each count is made by code: this patient is in, that one is out. These pages write down, in plain sentences, what that code does for each line of a report, so that a physician can read a line's rule and say "yes, that is what we mean" or "no".

So far there is one report here: [MOH 731](moh-731/index.md), Kenya's monthly HIV return, as AMPATH's public report code computes it. Six line groups of section 3 are done; the index lists what is not.

Each line has a page with six parts, always in this order:

1. **The line as the code has it:** its name and number.
2. **What it means:** one plain sentence for each rule, and after each the place in AMPATH's public code where it was read (repository, file, line, commit).
3. **The facts it needs:** which questions on which forms supply them. The form files are the ones in this repository under `forms/files/`.
4. **What looks unintended:** written as what the code does. Flagged, never corrected.
5. **Made-up patients:** five to fourteen invented patients at the edges of the rule, called A, B, C, each with the answer the code would give.
6. **What could not be determined.**

Everything flagged on any page is gathered, one line each, in [moh-731/for-the-reports-team.md](moh-731/for-the-reports-team.md), for the project owner to pass on or not.

## How they were made

- An agent read AMPATH's public code at fixed commits: `AMPATH/etl` at `f2c02d9` and `AMPATH/etl-rest-server` at `0321a07`.
- **The code was read; for lines 3.1 and 3.2 it was later run as well.** On 25 Dec 2026 AMPATH's programs were run on line 3.2's first eight made-up patients (`steps/2.md`, `steps/2b.md`), and the pages of 3.1 and 3.2 and their index were put right against that ([steps/pages-mended.md](steps/pages-mended.md)). There each rule is marked "read" or "read and run". The other pages were read and never run. No AMPATH server was contacted. No patient's record was opened; every patient on these pages is invented.
- The answers given for the made-up patients are the reading applied by hand. Only line 3.2's A to H have been checked against the code running.
- Where the server holds more than one definition of a line, the pages follow the set headed "Ver. July 2023" and note each difference from the older set.

## What the mark means

Every page begins:

> Read from the code by an agent. Not confirmed by anyone who knows the report. It may only warn.

- **Read from the code by an agent:** no person wrote or checked these sentences. A sentence may be a misreading.
- **Not confirmed by anyone who knows the report:** nobody at AMPATH or the ministry has seen them. Where the code and the ministry's meaning differ, these pages follow the code and cannot tell you which is right.
- **It may only warn:** a page may be used to raise a question ("this form change may alter line 3.3: please look"). It may not be used to decide anything: not to change a form, not to correct a count, not to judge a clinic's numbers.

The mark comes off a page only when someone who knows the report has read it and said so.

## The made-up patients as data

Beside each page is a file of the same name ending `.patients.json`, holding that page's made-up patients so that a machine can read them later, for example to run them through the code once that can be done on invented data. All files have one shape:

| Field                 | What it holds                                                                                    |
| --------------------- | ------------------------------------------------------------------------------------------------ |
| `mark`                | the mark above, word for word                                                                    |
| `confirmed`           | `false` until someone who knows the report has confirmed the page                                |
| `report`              | the report and its version                                                                       |
| `line`, `name`        | the line's number and name, as on the page                                                       |
| `numbers`             | the cell numbers the page's first part names (where it gives a range, the two ends of the range) |
| `page`                | the page the patients come from                                                                  |
| `month`, `month_end`  | the reporting month all the patients are for                                                     |
| `facts_common_to_all` | facts that hold for every patient unless their own facts say otherwise, or `null`                |
| `patients`            | the list, in the page's order                                                                    |

And each patient:

| Field     | What it holds                                                                       |
| --------- | ----------------------------------------------------------------------------------- |
| `patient` | the letter                                                                          |
| `facts`   | what is on record, in words                                                         |
| `counted` | `true` if the code, as read, counts the patient on this line for the month          |
| `cells`   | which cell or cells, in words, where the page says; otherwise `null`                |
| `answer`  | the page's answer as written                                                        |
| `why`     | the reason, in words                                                                |
| `unsure`  | `true` where the page itself says the answer rests on a reading it could not settle |

The files of lines 3.1 and 3.2 hold more. For the whole file: `follows` (the program whose answer is given), `kinds_of_visit` (the file of the lists), `clock`, and for 3.2 `facts_added_note`. For each patient:

| Field                      | What it holds                                                                                                                                    |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `facts_added`              | what the first wording of the facts left open, as chosen since; otherwise `null`                                                                 |
| `sex`, `born`, `age`       | the person; the age is in whole years at the month's end                                                                                         |
| `kind_of_visit`            | AMPATH's number for the kind of the month's visit; `null` where it is unknown                                                                    |
| `cells`                    | the one cell the patient is counted in, or `null` if not counted                                                                                 |
| `counted_by_older_program` | the answer the older HIV summary program would give; `null` where it depends on something unknown                                                |
| `why_by_older_program`     | the reason, where that answer differs; otherwise `null`                                                                                          |
| `turns_on`                 | the rule the patient is there to test                                                                                                            |
| `checked`                  | `read`, or `read and run` where AMPATH's programs gave this answer, or for line 3.1 gave a line 3.2 patient the same start date by the same rule |

The facts are in words, not yet in fields a program could load into a database; that step waits until it is known how invented records would be given to the code.
