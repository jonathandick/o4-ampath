# The form checker: the architect's rulings after the checks, and the brief for batch 1

Status: **ruled by the forms engine's architect, 25 Dec 2026, at one short sitting. Documents only: no code was written and no check was edited.** It follows `specs/form-checker.md` (the spec), `specs/form-checker-how.md` (the first slice's page) and the checks in `engine/e2e/form-checker/`, which were written from the spec by a session that did not read the tool's code. Each ruling has its reason and is the project owner's to overturn. Where this page and the how page differ, this page stands and the builder corrects the how page as part of the batch.

The state it was ruled on, at `main` b3d263a: `npm run check:form-checker` prints 43 passed, 2 failed, 24 skipped, 25 pending. The two red: `fc28-numbers-in-a-list` and `fc18-right-question`.

## In short

| #   | Ruling                                                                                                                                                                                                               |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `fc28-numbers-in-a-list` is right. A finding of the reader rests on the dictionary when the reader stops making it under **any one** of five other dictionaries (empty, all numbers, all text, all lists, all dates) |
| 2   | `fc18-right-question` is right; the spec stands. Findings alike in cause and place are given, in order, to the questions alike in place, one each                                                                    |
| 3   | The checks session's readings are confirmed, with three additions: scenarios 29 and 30 are added; SGBV's 84 are places in 25 questions; an untried pair is never silently called a fit                               |
| 4   | Of the slice's eight doubts, six are closed here and two stay open until the warnings are sorted                                                                                                                     |
| 5   | The warnings should be sorted, after batch 2 and not before; a proposal with its cost, for the owner's eye                                                                                                           |
| 6   | Batch 1: the two reds, kinds 12, 13, 4 and 7, then kind 14 if the budget lasts. The reader is not touched. 60 minutes, $8, two tries at one fix                                                                      |

No ruling here asks for a check to be changed, and none loosens, removes or skips a check. Two things are for the owner's eye, and are marked: ruling 5, and in ruling 6 the reading of the spec's part 11 that leaves the reader alone in batch 1.

## 1. `fc28-numbers-in-a-list`: the check is right

**The case.** A list whose answers are written as numbers. The reader opens it when the dictionary says the concept holds a number, and holds the form (cause `H1`) when the dictionary says it holds a list. So the finding exists only because of what the dictionary says. The slice grades it certain, against the file itself.

**The ruling: the check stands, and the tool is wrong.** _Reason:_ the owner's answer (c) is that no fault that depends on the dictionary is called certain until the tool is run against the form owner's own dictionary. This fault depends on it by any plain reading: change the dictionary's word and the fault goes. The slice's test (read again with an empty dictionary) cannot see it, because with no dictionary the reader does not know the concept holds a number and makes the same finding in ignorance. An empty dictionary is one other dictionary; it is not every other dictionary.

**The rule, to build.** A finding of the reader **rests on the dictionary** when any of these holds:

1. Its words name the dictionary (they contain "dictionary" or "its concept holds"). As today.
2. It is the held kind of question `encounterLocation`. As today.
3. **The reader, reading the same file's text against any one of the probe dictionaries, does not make the same finding.** "The same finding" is as today: the same cause, the same `where`, the same `what` and the same rule text, word for word.

**The probe dictionaries are five, and fixed:**

| Probe | What it holds                                                  |
| ----- | -------------------------------------------------------------- |
| P0    | Nothing: `{ concepts: {} }`                                    |
| P1    | Every probe id as `{ source: 'made-up', datatype: 'Numeric' }` |
| P2    | The same with `'Text'`                                         |
| P3    | The same with `'Coded'` (and no answers)                       |
| P4    | The same with `'Date'`                                         |

**The probe ids** are every id of the dictionary given, and beside them every concept the form names, for a question or for an answer, as the reader's model gives them. _Reason for the second half:_ with no dictionary given there would otherwise be no probe but the empty one, and a finding made in ignorance would be called certain of a run that read no dictionary at all.

What follows from it:

- A finding that rests on the dictionary has `against` "the dictionary given", is graded `against the dictionary` where it is held and `warning` where it is reported, is certain only under `--owners-own`, and its `what` ends as today: ` (Found by reading the form against <the dictionary's name>.)`.
- With no dictionary given, such a finding is left out and counted in the `not judged` note, as the how page's part 4 already says.
- **The test is put to every finding of the reader, whichever kind carries it.** When a batch gives a finding a kind of its own (4, 6, 7, 8, 10, 11, 15), the kind's grade in the spec's table holds only if the finding passes the test. One that does not pass is never certain without the statement, whatever the table says, and the builder reports the case to the architect.
- **Which way to err.** A finding wrongly called "against the dictionary" is allowed; a finding wrongly called certain is not. So a probe may be added later (for a kind of concept the five do not cover), and none may be taken away.
- **Cost.** Six readings of a form where there were two. The run over AMPATH's 125 files took about five seconds; the builder measures it again, and if it passes 30 seconds, stops and says so.
- `checkForm` stays pure: the probes are made from its own two inputs.

## 2. `fc18-right-question`: the spec stands

**The case.** Telecare v1.4 has three questions with no kind. Two lie in one section and neither has an id. The slice points both findings at the first of the two (the how page: "the first with that id").

**The ruling: the pointer is where in the file the fault is, as the spec's part 3 says, and the check stands.** _Reason:_ the pointer is what a form's author, or an agent mending the file, follows. Two findings at one place tell them of one question and hide the other; the second fault is then found only at the next run. The how page's sentence described what was built, not what was meant.

**What the builder does,** in the checker and nowhere else (the reader's report is held line for line by green checks and is not given a new field for this):

1. The reader's findings are taken in the reader's order. Those with the same cause and the same `where` (page, section, question id; no id counts as an id of its own) form a run.
2. The questions the run could be about are those of that page and section with that id, in the file's order.
3. The first finding of the run is pointed at the first such question, the second at the second, and so on. No two findings of one run share a pointer while a question is left.
4. A run longer than its questions puts the rest at the last question. A finding that names no question is placed as today (its section, its page, the whole file).
5. Before step 3 the builder may narrow the questions to those the reader's model itself shows to have the fault (for `H2`: the kind the finding quotes). The checker still judges nothing by reading a question's keys itself.

The same rule serves a repeated id: two questions with one id in one section, each with a finding of its own, are no longer both put at the first.

## 3. The checks session's readings

| Reading                                                                                                       | Ruling                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Scenario 1 means one fault **at** `durationOfFever`; the form's second, at `hivPositiveArvs`, is a true fault | **Confirmed.** _Reason:_ a list on a concept that takes no answer is one of the five pairs; the scenario was written about the one question the drafting had seen. Read it as: "at `durationOfFever`, one fault `answer-kind` …"                                                                                                                                                                                                                                                                                                                                                                  |
| Scenario 10 takes the stand-in `concept needed` out of the dictionary first                                   | **Confirmed.** _Reason:_ the dictionary kept here holds it as a stand-in, which by the spec is a note and no fault; the engine's own waiting check does the same                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Scenario 10 counts 84 places, not 84 questions                                                                | **Confirmed, and the spec's words are corrected:** `concept needed` is named 84 times in 25 questions of SGBV v1.0 (counted at this sitting), as a question's concept or as an answer's. One fault, 84 places, one for each time it is named. A place for an answer's concept carries the question's id and label; its pointer may go on to the answer (`…/questionOptions/answers/2`), which is where in the file the fault is                                                                                                                                                                   |
| Scenario 18 matches findings by cause and place, not by words                                                 | **Confirmed.** _Reason:_ each batch words a finding afresh under a kind of its own, and may make one fault of many; a check on words would have to be edited at every batch. So every fault a batch makes from a reader's finding keeps `readerCause`, and every place keeps its page, section and id                                                                                                                                                                                                                                                                                             |
| Scenario 23 does not judge whether a section comes before its own questions                                   | **Confirmed, and the order is ruled** so that two builders cannot differ: "the form's order" is the file's order read from the top, so a page comes before its sections and a section before its questions; a fault of the whole form comes first. No check is changed for it; the planted-faults step may add one, which would tighten and is the architect's to allow                                                                                                                                                                                                                           |
| Kinds 14 and 15 have no scenario in part 5; one pending check each was written from part 2's table            | **Scenarios 29 and 30 are added** to the spec's part 5, written to the two pending checks as they stand. _Reason:_ a kind with no scenario has no planted fault and no approval; the 16 kinds should each be held. This corrects the spec to its own table and changes no check                                                                                                                                                                                                                                                                                                                   |
| A list on a yes-or-no concept: a fit, or a warning?                                                           | **Neither yet: a `not judged` note,** one a form, with every place, saying that the pair has not been tried against a server. _Reason:_ the spec calls any pair not proven refused a warning, and the how page calls this one a fit to keep 172 lines from burying six. Both are right about something: it is untried, and 172 warnings help nobody. The spec's part 4, item 5, says what to do with what could not be judged. Batch 2 builds the note; batch 3 tries the pair against the test backend, and then it is a fit or a sixth pair in `cannotTake` (the architect sits for the second) |
| A number on a text concept                                                                                    | **A fit.** _Reason:_ the engine sends the digits as text, and a concept that holds text refuses no text. If the builder of batch 3 finds no green check of the engine that saves one, it is tried there too                                                                                                                                                                                                                                                                                                                                                                                       |
| A lone group with no id                                                                                       | **No `no-id` fault,** as the how page's decision 7. _Reason:_ kind 3 is "a question that takes an answer", and its words are "does not open"; the reader opens such a form. What the reader itself says of it is carried under `reader`                                                                                                                                                                                                                                                                                                                                                           |
| Which `against` a shared concept carries                                                                      | **"the file itself",** a warning, and its words do not name the dictionary. _Reason:_ two questions are told to share a concept by the ids as written in the file (capitals and small letters alike); no dictionary is read. Two different ids that one dictionary maps to one concept are not looked for                                                                                                                                                                                                                                                                                         |
| Where the build's one line goes, and that it cannot fail the build even if the tool exits 1                   | **In the script that builds the distribution (`./start`), after the site is built; never inside a `Dockerfile`,** where a failing step fails the image. The line ends with `\|\| echo "The form check could not run. The build goes on."` on the same line, so that an exit of 1 (no Node, a missing file) is said and nothing more. _Reason:_ the owner's rule is that the tool is a report in the build and never its failure; that must hold for "could not run" as for "found faults". It is built after the planted faults, as the spec says, not in batch 1                                 |

## 4. The slice's own doubts (the how page, part 8)

| Doubt                                                             | Now                                                                                                                                                                                                                                                     |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Scenario 5 and the reader's cause `H8`, three faults for one line | **Closed.** The how page's table is the rule and the checks read it so                                                                                                                                                                                  |
| Scenario 1, a second fault in the form                            | **Closed** by ruling 3                                                                                                                                                                                                                                  |
| What a user meets for the reported causes `P4`, `P5`, `P8`, `P10` | **Open.** It stands as built until the warnings are sorted (ruling 5). `P10` alone is 1,032 of the 2,271 warnings, and "a wrong or lost record" is too grave a word for a note on how the engine reads a rule                                           |
| A list on a yes-or-no concept                                     | **Closed** by ruling 3: a note, then a trial                                                                                                                                                                                                            |
| Text on a number, graded against the dictionary                   | **Closed: it stands,** being one of the five pairs. Its `why` is to say that the server refuses an answer that is not a number, so that an author who means digits typed in a text box is not told the question can never be saved. Batch 2, words only |
| The pointer of a reader's finding                                 | **Closed** by ruling 2                                                                                                                                                                                                                                  |
| A held finding's "does not open"                                  | **Closed: confirmed.** A form with any held finding is not opened; that is what held means                                                                                                                                                              |
| Lint                                                              | **Closed.** Type-checking and the engine's Prettier are the bar. No builder adds lint settings to `engine/`                                                                                                                                             |

Still open beside these, and nobody's to settle in batch 1: whether the visit's date drawn as a list deserves more than a warning to a publisher (the spec's part 12), and the two readings there marked for the owner.

## 5. The 2,271 warnings: a proposal, not a build

**What they are** (counted at this sitting, over the 125 files, from the tool's own data): all but six are the reader's notes passed through. By cause: `P10` 1,032 (nearly all one sentence: a rule compares a tick-box list with one answer by `===`, and the engine reads it as "includes"); `P1` 370 (a rule names a question that is not there); `P3` 321 (a key not read, or written in the wrong place); `P5` 168 (a rule the engine does not act on, as today); `P7` 153; `P9` 106 (an id with a space, or on two questions); `P4` 57; `P8` 38; `P2` 20.

**Much of it moves without any sorting.** `P1` is kind 10, most of `P3` is kind 6 and much of `P9` is kind 4: all three are certain by the spec's table, and leave the warnings as batches 1 and 2 give them their kinds. That is some 700 lines.

**What is left is mostly the engine talking about itself:** how it reads a rule, a key it ignores, a button it does not draw. A form's author can mend none of it and need not.

**The proposal:**

1. Under `WARNINGS`, the faults are printed in three shelves, in this order: **likely to change what is recorded** (`meets` "cannot be saved" or "wrong or lost record"), **shown badly**, **nothing a user sees**. That is the order the data already has; the words gain two sub-headings and the result line a count for the first shelf.
2. **The engine's own notes leave the faults** and are printed under `NOTES`, as a fourth kind of note ("how the engine reads this form"), one line for each cause and wording in a form, with a count and every place. The spec's scenario 18 already allows a finding of the reader to be carried as a note with its cause.
3. Which findings are the engine's own notes is a table by cause, written by the architect after batch 2 from the tool's real output; `P3` is of two sorts and may need the reader's words read.

**What it would give:** a form's block of a few lines where there are now dozens; over all files, a few hundred warnings in place of 2,271.

**Its cost:** a builder of the ordinary kind, 45 minutes, $6; a checks session, 30 minutes, $4, for one scenario more (31) and two checks. About $10, which is **not in the $71** and so is the owner's to grant. And it changes what a form's owner reads: some forms would say "no faults found" where they now say "warnings only". **So it goes to the owner as a proposal.** Nothing in batch 1 depends on it, and the owner's rule that every shared concept is a warning is untouched by it.

## 6. The builder's brief: batch 1

For a builder of the ordinary kind. Read this part, then the spec's parts 2 to 4, the how page, and the checks you are to turn green. You work in `engine/packages/forms/src/check/` and `engine/packages/forms/bin/check-form.mjs`, and on the two pages named at the end. One branch from `main`; no pull request.

### What you may not do

- **Edit, skip, loosen or delete any check,** in `engine/e2e/`, `checks/` or anywhere. If a check seems wrong, stop and say which and why.
- **Touch the reader:** nothing in `engine/packages/forms/src/` outside `check/` changes, and `engine/packages/forms/src/index.ts` stays as it is. Nor `engine/packages/forms-ui`, nor `forms/`, nor `foundation/`.
- Edit `engine/e2e/forms/pending.json`. Its four waiting checks (`s10-Cc-report`, `s10-Fd-report`, `s10-Pa-sgbv`, `s10-Pa-five`) stay waiting.
- Add a dependency, contact any server, or build `--server`, the build's line, or any kind not named below.
- In `engine/e2e/form-checker/pending.json` you delete the entries named below when their checks are green, **and nothing else**; you add none.

**Why the reader is left alone, against the spec's part 11** (the architect's ruling, marked for the owner's eye): the spec had batch 1 add four lines to the reader's report. Those four checks belong to the engine's core suite, whose figures must not move in this batch, and they are already given to the engine's next sprint. The checker can make one fault of the reader's many lines by itself. No check is changed or loosened by this; four stay pending that were pending.

### The work, in this order

Each step: make the named checks green, run the whole of `npm run check:form-checker`, see nothing else turn red, then go on.

1. **The pointer (ruling 2).** Green: `fc18-right-question`. It is not on the pending list; nothing is deleted.
2. **What rests on the dictionary (ruling 1),** the five probes exactly as written there. Green: `fc28-numbers-in-a-list`. Not on the list either. `fc18-none-certain` and `fc28-first-kinds` stay green. Measure the run over the 125 files; past 30 seconds, stop.
3. **Kind 12, `answer-twice`.** In one question's own list of answers, the same concept written twice (ids compared without regard to capitals; never by label). One fault for each such question; certain, "the file itself", "shown badly"; its place is the question; `facts.names` and `what` give the labels of the answer written twice. Green, and off the list: `fc16-fever`, `fc16-same-label`.
4. **Kind 13, `second-visit-field`.** For each of the visit's date, place and provider: the second and every later question of it, in the file's order, never the first. One fault for each such question; certain, "the file itself", "cannot be saved". Kind 2 still looks only at the first. Green, and off the list: `fc17-five-files`.
5. **Kind 4, `repeated-id`,** from the reader's own finding, which today is listed under `reader`. One fault for each id that two or more questions have, with every one of those questions as a place, in the file's order; certain, "the file itself", "wrong or lost record"; `readerCause` kept. The `reader` fault for that finding is no longer listed: one finding, one fault. The empty id is kind 3's, as today. Green, and off the list: `fc6-repeated-id`.
6. **Kind 7, `concept-missing`,** from the reader's finding that the dictionary lacks a concept (`H10`). **One fault for each concept,** with one place for each time the form names it, as a question's concept or as an answer's (ruling 3: SGBV gives one fault with 84 places in 25 questions). Graded `against the dictionary`, `against` "the dictionary given", "does not open"; `what` contains `against <the dictionary's name>`; `facts.concept` is the concept as written; `readerCause` kept; no `reader` fault left for it. Certain under `--owners-own`, by the one rule there is. With no dictionary given, no concept is called missing, as today. Green, and off the list: `fc10-sgbv`, `fc11-dictionary-given`.
7. **Scenario 28 whole.** With 3, 5 and 6 in, `fc28-five` should be green with no more work. Off the list. If it is not, the likeliest cause is a reader's finding listed twice, once under its new kind and once under `reader`.
8. **Only if at least 15 minutes and $2 are left: kind 14, `visit-field-not-asked`** (scenario 29). A form that asks for one or two of the visit's date, place and provider gets one warning for each it does not ask for; "the file itself", "nothing a user sees"; the words name the field and say what O4 puts there (today's date; the place or the provider of the login). A form that asks for all three, or for none, gets no such fault. A question of the field that is in the file and that the form's own rules hide as soon as the date is filled counts as not asked; the ophthalmology form is the case, and if you cannot tell it from the reader's model, **stop this step** and leave the kind unbuilt. Green, and off the list: `fc-visit-field-not-asked`. If the budget does not reach this step, the check stays on the list and goes to batch 2. That is not a failure.

For every kind you build: add it to `KINDS_BUILT`; keep the order of faults the how page gives, with ruling 3's reading of "the form's order"; the words and the data hold the same faults (`fc24`); a fault made from a reader's finding keeps `readerCause` and each place's page, section and id, or `fc18-none-lost` goes red.

### What must be true at the end

- `npm run check:form-checker`, with steps 1 to 7 done: **52 passed, 0 failed, 17 skipped, 18 pending,** exit code 2. With step 8 as well: 53 passed, 16 skipped, 17 pending. Off the pending list, and no others: `fc6-repeated-id`, `fc10-sgbv`, `fc11-dictionary-given`, `fc16-fever`, `fc16-same-label`, `fc17-five-files`, `fc28-five` (and `fc-visit-field-not-asked` with step 8).
- **Figures that must not move:** the engine's core suite, **692 passed, 1 failed, 5 skipped**, the one red being `s5-4f-date-rules-of-open-forms`, red on purpose; and every other figure in `engine/README.md`, "The figures to expect" (the screen suite as given there, run with nothing beside it). Run the core suite before you start and when you finish. A figure that moved is a finding: stop, and do not adjust a check to it.
- Type-checked (`tsc -p packages/forms --noEmit`), formatted with the engine's Prettier, `./check guard` green.
- **The pages:** in `specs/form-checker-how.md`, correct parts 3 to 5, 7 and 8 to what is now built (the pointer rule, the five probes, the kinds built, the counts of the run over the 125 files, made again); in `engine/README.md`, the form checker's figures. No other page.
- A short report: what is green, the run's new counts by kind and grade, how long the run takes, what you were unsure of.

### The budget, and the stop

- **60 minutes and $8,** as the spec's part 11 gives batch 1. No extension.
- **Two tries at one fix.** If the same check is still red after the second, stop, leave it red or pending as it was, and hand back to the architect with what you tried.
- Stop also, at once, when: a green check turns red and the cause is not plainly your last change; a check seems to ask for something the spec forbids; the work seems to need a change to the reader, to a check, or to the entry screen; the run passes 30 seconds.
- Stopping with steps 1 to 4 done and reported is a good outcome. Guessing past a stop is not.

## Unsure

- **Ruling 1's five probes** are the checks session's three and two more by judgement. A finding that rests on a kind of concept none of the five gives (a time of day, yes or no) and that also survives all five would still be called certain. None is known; the rule allows a probe to be added.
- **Ruling 2, step 5.** Where a section has more questions alike in place than findings, and the checker cannot narrow them from the reader's model, a finding may still be put at a neighbour. Telecare is not such a case. The whole cure is a position in the reader's own finding, which is the reader's sprint to give.
- **Kind 14 and the ophthalmology form.** The pending check takes a field that is in the file and hidden once the date is filled as not asked. This sitting did not read how the reader's model shows that; hence step 8's stop.
- **The pending checks have never been green.** Their own counts were seen to hold where a run reaches them (16 files, five files, 84 namings); what lies after the first failing line of each was read, not run.
- **Step 6 without the reader's one line for many.** When the engine's next sprint makes the reader say `concept needed` once, the checker's folding must still give 84 places; `fc10-sgbv` will hold it then.
- **The build's line in `./start`** was ruled from the pending check's own reading of where a build's line may be; the script itself was not read at this sitting, nor whether Node and the engine's packages are there when it runs.
- **Ruling 5's figures** ("some 700", "a few hundred") are estimates from the counts by cause, not a run.

---

# Second sitting, 25 Dec 2026: rulings after batch 1, and the brief for batch 2

Status: **ruled by the forms engine's architect at a second short sitting, the same day, after batch 1 was built. Documents only: no code was written, no check was edited, and nothing above this line was rewritten.** Each ruling gives the alternatives considered, the ruling, its reason and what it gives up, and is the project owner's to overturn. Where this section and anything above it differ, this section stands. The rulings above are called "the first sitting's" here, and are numbered there 1 to 6; this section's are numbered B1 to B7.

The state it was ruled on, at `main` 087bf3f: `npm run check:form-checker` gives 53 passed, 16 skipped, 17 pending, exit 2. Over the 125 files: 309 certain, 50 against the 2020 export, 2,208 warnings, of which 2,196 are of the kind `reader`. The counts in this section were made at this sitting, from the form files (read, never written) and from the tool's own data for the 125 files; the run took 22 seconds on this sitting's machine, where the how page says twelve.

## In short

| #   | Ruling                                                                                                                                                                                                                             |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| B1a | A pointer is never a guess. A finding is put at one question only where the reader's model shows that question to have the fault; otherwise it keeps every question it could be about as its places, and says so                   |
| B1b | Kind 14 takes a visit's field as not asked for two wordings of a hide rule (hidden once the date is filled; always hidden), on the question, its section or its page. Four other wordings are named and left, each with its reason |
| B2  | Warnings are folded to one line for each cause in a form, put on four shelves, and printed gravest first with a count and the first three places. Nothing certain is ever folded or cut. It is built after batch 2, not inside it  |
| B3  | Batch 2 takes nine of the 17 pending checks: the five kinds the reader already finds (11, 8, 10, 6, 15), then kind 9. Kind 5 is batch 3, alone. `--server` becomes batch 4. The 16 skipped are the pending, not a second set       |
| B4  | The checker runs in `./start` after the site is built, names only the forms in use, in the order of the site's list, and never fails the start. A form with a certain finding stays in the site's list, unmarked by the checker    |
| B5  | Fourteen faults for a separate sitting to plant in batch 2's code                                                                                                                                                                  |
| B6  | The prediction: 62 passed, 7 skipped, 8 pending; about 745 certain, 50 against the 2020 export, about 1,650 warnings; 55 minutes, $7                                                                                               |
| B7  | One question for the owner, and two matters for the owner's eye that are not questions                                                                                                                                             |

No ruling here asks for a check to be changed, and none loosens, removes or skips a check. No check was found to be wrong.

## B1a. Two findings on the first of two questions that share an id

**The case.** The first sitting's ruling 2 gives findings alike in cause and place to the questions alike in place, in order, one each. Where two questions of one section have the same id, and the reader makes two findings of one cause that are both about the first of them, the rule puts the second finding at the second question, which has no fault. The reader's finding carries no position in the file, so the checker cannot see this from the finding alone.

**Alternatives considered.**

1. _Both at the first question._ Right in this case, and wrong in the case ruling 2 was made for (Telecare v1.4, where each of two questions has one).
2. _One each, as written._ Right for Telecare, wrong here: it sends a form's author to a question with nothing wrong in it.
3. _One combined finding that names both places._ Never wrong, and less exact.

**The ruling: the third, and only where the checker cannot tell.** The first sitting's ruling 2 stands, with its step 5 turned from "may" to "must try":

1. For a run of findings (one cause, one page, section and id), the checker first narrows the questions to those the reader's model itself shows to have the fault, as step 5 allowed.
2. **If the narrowing leaves exactly as many questions as the run has findings, one each, in the file's order.** That is Telecare, and `fc18-right-question` holds it.
3. **Otherwise** (the model cannot show which question has the fault, or the counts differ) **each finding of the run stays a fault of its own and takes every question it could be about as its places,** in the file's order, and its `what` ends: ` (One of the <n> questions with this id in this section; the reader does not say which.)`. No finding is folded into another and none is dropped, so `fc18-none-lost` counts as before.

_Reason:_ a pointer is what an author, or an agent mending the file, follows. A pointer that is sometimes a neighbour is worse than two pointers that are honestly "one of these". And the case arises only under an id that two questions share, which is itself a certain fault (`repeated-id`) printed above it: when the author gives each question its own id, as that fault tells them to, the doubt is gone at the next run.

**What it gives up.** In that one case the author reads two places where one is right. The whole cure is still a position in the reader's own finding, which is the reader's sprint to give; when it is given, this ruling's step 3 falls away and no check changes.

## B1b. Which wordings of a hide rule kind 14 must see

**What the 125 files hold** (counted at this sitting from the files). 370 questions are of the visit's date, place or provider. Four files ask for some and not all (three maternity admission files ask for no place; pre-authorization asks for no date); two files ask for none. **Eleven** of the 370 carry a hide rule of their own, in four wordings; in two files the section and the page that hold the three fields carry the first of those wordings too; and twelve are written `disable: "true"`.

| #   | The wording, on a visit's field                                                              | Where                                                                                             | How many | Is the field asked?                                           |
| --- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | -------: | ------------------------------------------------------------- |
| W1  | Hidden as soon as the visit's date is filled: `!isEmpty(encDate)`                            | Ophthalmology v1.0: the place and the provider                                                    |        2 | **No.** The date is filled when the form opens                |
| W2  | A rule that ends `&& (false)`, so it is never yes                                            | Clinical encounter v1.4 and `test.json`: all three fields, and their section and page             |        6 | **Yes.** The reader already says the rule is never yes (`P7`) |
| W3  | Hidden until another question is answered: `isEmpty(DesGniTionCadre)`                        | Nutrition assessment v1.0 and v1.1: the provider                                                  |        2 | **Yes,** on the path where the other question is answered     |
| W4  | Hidden unless another question has one answer: `isEmpty(referredTo) \|\| referredTo !== '…'` | Inpatient discharge v1.0: a second question of the place, which kind 13 already reports           |        1 | **Yes,** on one path                                          |
| W5  | Not hidden, and never changeable: `disable: "true"`                                          | The provider and the place, in clinical encounter v1.3 and v1.4, ANC, PNC, postnatal, `test.json` |       12 | **Yes:** it is on the screen                                  |
| W6  | A hide rule that is always yes (`true`), which the reader reports 26 times elsewhere         | On no visit's field in the 125 files                                                              |        0 | **No**                                                        |

**Alternatives considered.** (1) Leave it as built: the exact text `!isEmpty(encDate)` on the question itself. It gives the right six faults today and breaks on a space, on a date question with another id, and on a section that hides its questions. (2) Work out every rule and call a field not asked wherever it can be hidden. That would flag W3 and W4, which are asked on the path that matters, and it is the reader's work, not the checker's. (3) See the two wordings under which the field can never be answered, on the question, its section or its page, and name the rest as gaps.

**The ruling: the third.** A question of the visit's date, place or provider counts as **not asked** when the question, or the section or the page that holds it, carries a hide rule that is either:

- **(a) hidden once the date is filled:** the rule, with all spaces taken out, is `!isEmpty(<id>)` where `<id>` is the id of that form's own question of the visit's date (not the word `encDate`); or
- **(b) always hidden:** the rule is one the reader's own report says is always yes.

Everything else counts as asked. The builder takes (b) from the reader's finding and does not work out a rule itself. The six faults in **five** files stay as they are (the how page says four files; it is five, and the builder corrects the page).

**Named gaps, left on purpose:**

- **W3, W4: a field asked only on some paths.** No warning. _Reason:_ kind 14's words are "the form does not ask for it", and that would be untrue.
- **W5: a field shown and never changeable.** No warning from kind 14. _Reason:_ it is asked, in the kind's sense; what the entry screen puts in a field nobody can change is the entry engine's to say and to check, not this kind's. Twelve questions in six files, five of those files not in use.
- **The same meaning written another way** (`encDate !== ''`, `!_.isEmpty(encDate)`, a rule on the date's length), and **the older shape of a hide** (`field` and `value`, 128 times in the files, never on a visit's field). None is in the 125 files on a visit's field. If one appears it is not seen, and the form gets no kind-14 warning: a missed warning of the lowest shelf.
- **A field inside a group that is hidden.** No visit's field in the 125 files is inside a group.

**What it gives up.** A warning the tool could in principle give for a form written in a way no AMPATH form is written today. It is the lowest grade the tool has ("nothing a user sees"), so a miss costs little; a false warning on W3 would cost an author's trust.

## B2. The warnings: how they are sorted and shown

**What they are, counted at this sitting.** The 2,196 `reader` warnings are **41 different sentences** once quoted names, numbers and the rule's own text are set aside, and **489 lines** if each form prints a sentence once. The most any one form would print is 15. By cause: `P10` 1,032 (1,017 of them one sentence), `P1` 370, `P3` 321, `P5` 168, `P7` 153, `P4` 57, `P8` 38, `P9` 37, `P2` 20. Batch 2's kinds take 578 of them away with no sorting at all (B3).

**Alternatives considered.**

1. _Move the engine's own notes out of the faults and into `NOTES`_ (the first sitting's proposal). It makes the list short, and it changes what a form's `result` says: some forms would read "no faults found" that read "warnings only" today. That is a change to what a form's owner is told, and it was the owner's to grant.
2. _Leave the data as it is and shorten only the words._ The words and the data would then differ, which scenario 24 forbids.
3. _Fold in the data, sort by shelf, and print the gravest first; nothing leaves the faults and no grade changes._

**The ruling: the third.** Five rules.

**Rule 1: one fault for each cause in a form.** Warnings of the kind `reader` that have the same cause and the same sentence (the reader's words up to ` The rule:`, with quoted names and figures set aside) become **one fault with every place**, in the file's order, as kind 7 already does for SGBV. The fault gains `facts.count`. Each place keeps its page, section, id, label and pointer, and where the sentence quoted a rule, the place keeps the rule in a new field `rule`, so that nothing the reader said is lost. This folding is for warnings only. **A certain fault and a fault against the dictionary are never folded by this rule.**

**Rule 2: four shelves.** A warning's shelf is told from `meets`, with one mark more. In the order printed:

| Shelf | Heading in the words                                       | What is on it                                                                                                             |
| ----- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| A     | `May mislead a user or lose what was entered`              | `meets` is "cannot be saved" or "wrong or lost record"                                                                    |
| B     | `Shown badly`                                              | `meets` is "shown badly"                                                                                                  |
| C     | `Nothing a user sees`                                      | `meets` is "nothing a user sees", and not shelf D                                                                         |
| D     | `How O4 reads this form (nothing to mend; for the record)` | The fault carries the new mark `enginesReading: true`: the engine reads the file as its author plainly meant, and says so |

"Probably meant" (shared concepts never shown together) keeps its own heading, after shelf C and before shelf D.

**Rule 3: the table by cause.** This corrects `meets` for the reader's reported causes, which the first sitting left open, and sets the mark. It is by cause and by the opening of the reader's sentence; **a sentence that is not in the table goes on shelf A**, so that a new sentence of the reader's is seen first and never buried.

| Cause | The reader's sentence (its opening)                                                                                                                                    | Count today | Shelf                                                |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------: | ---------------------------------------------------- |
| `P10` | A rule compares a tick-box list with one answer by `===`: read as "includes"                                                                                           |       1,017 | **D**                                                |
| `P10` | The return-date numbers are taken as weeks; "as AMPATH wrote it; looks wrong"                                                                                          |          15 | **A**                                                |
| `P5`  | A rule compares with one answer's id on a drop-down: it is not acted on                                                                                                |         168 | **A**: a rule its author wrote does nothing          |
| `P7`  | The question is never shown (an answer not offered; a hide that is always yes)                                                                                         |          95 | **A**: what it asks is never recorded                |
| `P7`  | A lookup of the last visit that can never find or offer a value                                                                                                        |          36 | **B**                                                |
| `P7`  | A rule that is never yes                                                                                                                                               |          22 | **C**                                                |
| `P8`  | A rule may give from the last visit what the question cannot hold                                                                                                      |          38 | **B**                                                |
| `P9`  | An id with a space at its end or start                                                                                                                                 |          37 | **A**: a rule that names it without the space misses |
| `P4`  | Answers that make a question required are joined as one text, so it never fires; a test that can never match                                                           |          31 | **A**                                                |
| `P4`  | A number compared with a text: read as that number                                                                                                                     |           3 | **D**                                                |
| `P4`  | A test listed twice; offered once                                                                                                                                      |           1 | **B**                                                |
| `P3`  | A list not kept on this server: it takes no answer and the place is not recorded                                                                                       |          12 | **A**                                                |
| `P3`  | Every other `P3` sentence that batch 2 does not make kind 6 (a second key not used, an empty limit, a button drawn elsewhere, a unit shown and not sent, and the like) |   about 123 | **D**                                                |
| `P2`  | A rule whose text is empty                                                                                                                                             |          20 | **C**                                                |

`P1`, the rest of `P3`, and two sentences of `P4` are not in the table because batch 2 gives them kinds of their own (10, 6, 8, 15). The warnings that are not the reader's keep the `meets` their kind has: `answer-kind` warnings and `shared-concept` are shelf A, `label-is-identifier` shelf B, `visit-field-not-asked` shelf C, `code-as-number` shelf A.

**Rule 4: what is printed by default.** For each form, in this order:

1. `CERTAIN` and `AGAINST THE 2020 EXPORT`: every fault, every place, as today.
2. `WARNINGS`, shelf A: one line for each fault, its count, and **the first three places** with their pointers, then `and <n> more places` where there are more.
3. Shelf B, the same.
4. Shelves C and D, and "Probably meant": one line for each fault with its count, and no places.
5. `NOTES`, as today.

`--all` prints every place of every fault. `--json` always holds everything, with or without `--all`. The result line counts warnings as faults and says the places: `7 warnings (212 places), 3 of them may mislead a user or lose what was entered`. For more than one file, the table at the end gains one column: the warnings of shelf A.

**Rule 5: what is never hidden, folded away or cut,** whatever option is given:

- any certain fault and any fault against the dictionary, with every one of its places;
- the line and the count of any warning, on any shelf (only places past the third are left to `--all`);
- every shared concept, one line for each concept, with every place: the owner's ruling, and so the one warning whose places are never cut to three;
- every note, and above all a `not judged` note;
- the number of places not printed, wherever any is not printed;
- anything at all in the data.

_Reason for the whole:_ a person preparing a form reads the first screen. Today the first screen of the warnings is the same sentence about `===` forty times. With this, the first screen of the warnings is at most a handful of lines, each a thing that changes what is recorded. Nothing changes grade, nothing leaves the faults, `result` says what it said, and the owner's rule on shared concepts is untouched; so nothing here is the owner's to grant, as the first sitting's proposal was.

**What it gives up.** A form whose only warnings are of shelf D still reads "warnings only", which the first proposal would have made "no faults found"; that stays for the owner if the owner wants it. The words no longer show every place without `--all`. And the table is by the reader's sentences, so a change of the reader's wording lands on shelf A until the table is brought up to date: loud, not wrong.

**When: after batch 2, and before batch 3, the planted faults and the build's line.**

- _Before batch 2_ would sort 578 lines that batch 2 then takes away, and would be checked against sentences about to change kind.
- _Inside batch 2_ would give one builder two jobs and no checks: the sorting needs a scenario (31: the folding; 32: the shelves and the default words) written first by a session that is not the builder, as every batch has.
- _After batch 2_ the table above is tried once, against the real remainder. And it must come before batch 3, because kind 5 adds some 390 warnings that should arrive on a shelf; before the planted faults, so that its code has faults planted too; and before the build's line, which prints from it.

Its cost is as pencilled: a checks session of 30 minutes and $4 for scenarios 31 and 32, then a builder of the ordinary kind, 45 minutes and $6. About $10. The table above is the brief; no further sitting of the architect is needed for it unless a check and the table disagree.

## B3. Batch 2's scope

**The 16 skipped are not a second set.** A check whose id is on `engine/e2e/form-checker/pending.json` carries the tag `form-checker-pending`, and the run leaves tagged checks out; the test runner prints those as "skipped". Sixteen of the 17 pending entries are checks of that runner. The seventeenth, `fc-builds-line`, is run by another runner and is counted only as pending. So each skipped check is skipped today for one reason, that what it checks is not built, and is un-skipped in one way: the builder who builds it deletes its entry, and nothing else, when it is green. **No check is skipped for any other reason, and none is skipped inside its own file.**

| Check                                                                     | Kind       | Why it is skipped today                             | What un-skips it            | Batch                      |
| ------------------------------------------------------------------------- | ---------- | --------------------------------------------------- | --------------------------- | -------------------------- |
| `fc15-missed-visit`, `fc15-with-source`                                   | 11         | The reader's finding is still under `reader`        | Kind 11 built               | **2**, step 2              |
| `fc12-short-id`                                                           | 8          | The reader's finding is a warning under `reader`    | Kind 8 built                | **2**, step 3              |
| `fc14-call-consent`, `fc14-helpers`                                       | 10         | The reader's findings are under `reader`            | Kind 10 built               | **2**, step 4              |
| `fc9-rows`                                                                | 6          | The reader's finding is under `reader`              | Kind 6 built                | **2**, step 5              |
| `fc-code-as-number`                                                       | 15         | The reader's finding is under `reader`              | Kind 15 built               | **2**, step 6              |
| `fc13-16-files`, `fc13-headings`                                          | 9          | Nothing looks for an identifier shown as a label    | Kind 9 built                | **2**, step 7, if it lasts |
| `fc7-consent`, `fc8-groups`, `fc27-probably-meant`                        | 5          | Nothing looks for a shared concept                  | Kind 5 built                | **3**                      |
| `fc22-get-only`, `fc22-not-found`, `fc22-both-given`, `fc22-cannot-reach` | `--server` | The command ends 1 and says `--server` is not built | `--server` built            | **4**                      |
| `fc-builds-line` (pending, not among the skipped)                         | the build  | Nothing outside `engine/` runs the command          | The line of B4 in `./start` | after the planted faults   |

**Alternatives considered.** (1) The spec's batch 2 as written: kinds 5, 9 and 15, leaving the five kinds the reader already finds to nobody (the pending list says "batch 1 or 2" of them; batch 1 took two). (2) All twelve checks that are not the server's or the build's in one sitting: seven kinds, among them the hardest, for $8. (3) The kinds the reader already finds first, then kind 9; kind 5 alone in a batch of its own.

**The ruling: the third.**

- **Batch 2: kinds 11, 8, 10, 6 and 15, then kind 9, and before them the two small corrections of B1.** Nine checks. _Reason for the order:_ gravest first, so that a batch that stops early has done the most good. Kind 11 is "does not open" and kind 8 is "cannot be saved", the two that a publishing step may refuse for; kind 10 is "a wrong or lost record"; kind 6 and kind 15 follow; kind 9 is new work of the lowest grade and goes last, as an "if the budget lasts" step.
- **Batch 3: kind 5 with "probably meant", and the `not judged` note for a list on a yes-or-no concept** (the first sitting's ruling 3). Three checks. _Reason:_ kind 5 is the only kind left that is new reasoning: when two questions' answers are kept at the same place in the record, groups, and reading two questions' hide rules to tell that they are never shown together. It adds some 390 warnings in 76 files, and should arrive after the sorting (B2) so that they land on a shelf.
- **Batch 4: `--server`,** which was batch 3. Four checks, unchanged.
- **The order of everything:** batch 2; the sorting's checks, then the sorting; batch 3; batch 4; the planted faults; the build's line.

**The spec's "at most three kinds" a batch** is read as three kinds of new work. Carrying a reader's finding into a kind of its own is what batch 1 did twice (kinds 4 and 7) and is the same few lines each time: take the findings of one cause, make one fault, keep `readerCause`, drop the `reader` fault. Batch 2 has one kind of new work, kind 9. The rule is the architect's own, in the spec's part 11, and is read here, not loosened: no check holds it.

**What it gives up.** One batch more than the spec planned, about $8, and the owner's shared concepts wait one step longer. See B7 for the money.

### The builder's brief: batch 2

For a builder of the ordinary kind. Read this part, B1 above, the first sitting's part 6 ("What you may not do" holds here word for word, with this batch's checks in place of that one's), the spec's parts 2 to 4, the how page, and the checks you are to turn green. One branch from `main`; no pull request.

**The pattern for a kind the reader already finds** (steps 2 to 6): take the reader's findings named, make the fault or faults described, keep `readerCause` on each and the page, section and id on each place, and list no `reader` fault for a finding that now has a kind: one finding, one fault. Put every finding to the first sitting's test of what rests on the dictionary; one that does not pass is not certain, whatever the table says, and you report it. Add the kind to `KINDS_BUILT`. **Make no more readings of a form than today's six.**

Each step: make the named checks green, run the whole of `npm run check:form-checker`, see nothing else turn red, then go on.

1. **B1a and B1b,** as ruled above. No check is on the list for either; `fc18-right-question`, `fc18-none-lost` and `fc-visit-field-not-asked` stay green, and the six `visit-field-not-asked` faults stay six.
2. **Kind 11, `list-without-source`,** from the reader's held finding of a list with no entries and no source. Certain, "the file itself", "does not open". One fault for each such question. A list with a source and no entries is not one. Green, and off the list: `fc15-missed-visit`, `fc15-with-source`.
3. **Kind 8, `concept-id-malformed`,** from the reader's `P4` finding that a concept is written as something that is not an id of 36 characters. Certain (its shape; no dictionary is read), "cannot be saved"; `facts.concept` is the id as written, and `what` gives it and its length. A short id is caught as a wrong character is. A concept written as a mapping (`CIEL:5089`) is not malformed. Green, and off the list: `fc12-short-id`.
4. **Kind 10, `rule-names-missing`,** from the reader's `P1`. **One fault for each name that no question has,** with one place for each question whose rule names it, in the file's order; certain, "the file itself", "wrong or lost record"; `facts.names` holds the name. A helper of the rules' own language is not a name. Green, and off the list: `fc14-call-consent`, `fc14-helpers`.
5. **Kind 6, `setting-misplaced`,** from those `P3` findings that say a key is written in the wrong place or is read by no engine. Certain ("the file itself": the engine's own table of settings), "nothing a user sees"; `facts.setting` is the key, and `what` says where it belongs when the reader says it. Every other `P3` sentence stays under `reader`. Green, and off the list: `fc9-rows`.
6. **Kind 15, `code-as-number`,** from the reader's `P4` finding that a rule asks the length of a number. A warning, "wrong or lost record". Green, and off the list: `fc-code-as-number`.
7. **Only if at least 15 minutes and $2 are left: kind 9, `label-is-identifier`.** New work, in the checker only. A label or heading that is one word with a capital in its middle or an underscore; a warning, "the file itself", "shown badly"; one fault for each such label, with every place it is shown. "HIV", "BMI" and "Next appointment" are not identifiers. Green, and off the list: `fc13-16-files`, `fc13-headings`. If the budget does not reach this step, the two stay on the list and go to batch 3. That is not a failure.
8. **Words only, if a minute is left:** the `why` of text on a number says that the server refuses an answer that is not a number (the first sitting's ruling 4).

**What must be true at the end.**

- `npm run check:form-checker`, with steps 1 to 6: **60 passed, 0 failed, 9 skipped, 10 pending,** exit 2. With step 7: **62 passed, 7 skipped, 8 pending.** Off the pending list, and no others: the seven checks of steps 2 to 6 (and the two of step 7).
- The engine's core suite and every other figure in `engine/README.md`, "The figures to expect", as they were before you started. Run the core suite before and after. A figure that moved is a finding: stop.
- Type-checked, formatted with the engine's Prettier, `./check guard` green, the 125 form files unmodified.
- **The pages:** in the how page, parts 4, 5, 7 and 8 brought to what is now built, with the run over the 125 files made again (and "six in five files"); in `engine/README.md`, the form checker's figures. No other page.
- A short report: what is green, the run's counts by kind and grade, how long the run takes, what you were unsure of.

**The budget, and the stop.**

- **60 minutes and $8.** No extension.
- **Two tries at one fix.** If the same check is still red after the second, stop, leave it pending as it was, and hand back to the architect with what you tried. There is no third attempt.
- **A builder never redesigns.** If a check seems to want a fault shaped otherwise than this brief says, the check is right and the brief is wrong: stop and say so; do not choose.
- Stop also, at once, when: a green check turns red and the cause is not plainly your last change; a finding you are giving a kind does not pass the test of what rests on the dictionary; the work seems to need a change to the reader, to a check or to the entry screen; a count in a check ("exactly 16 files") differs from what the rule as written gives, which is the architect's to correct and never the builder's; the run over the 125 files passes 30 seconds (it took 22 at this sitting).
- Stopping with steps 1 to 4 done and reported is a good outcome. Guessing past a stop is not.

## B4. The build's line

**What was read.** `./start` needs Docker and git and nothing else; it builds the site inside Docker, starts everything and loads the made-up data. The image the site is built in holds `site/`, `forms/`, `modules/` and the foundation, and **not `engine/`**. The site's list of forms is `forms/forms.json`: 29 forms in use, the HIV forms at its head. `forms/corrections.json` is empty. `./start` tells whether the copy has uncommitted changes by reading every file not ignored.

**Alternatives considered, for where it runs.** (1) Inside the `Dockerfile`: ruled out at the first sitting, since a failing step fails the image. (2) In `./start`, inside a container of its own that installs the engine's packages: minutes more at every first start, and one more thing to download, for a report. (3) In `./start`, on the computer itself, where Node and the engine's packages are there, and one plain sentence where they are not.

**The ruling: the third, for now.**

- **Where:** in `./start`, after the site is built and before anything is started, and only in a run that built the site (a second `./start` of an unchanged copy builds nothing and checks nothing).
- **The one line,** as `fc-builds-line` reads it: the command over `forms/files`, with `--dictionary` and the 2020 export, `--in-use forms/forms.json`, `--out <the report>`, never `--owners-own`, never `--server`, and ending on the same line `|| echo "The form check could not run. The build goes on."`. Where there is no Node of the engine's version, or the engine's packages are not installed, the line is not reached and `./start` prints: `The form check was not run: it needs Node and the engine's packages (see engine/README.md). The site is built all the same.`
- **The report is kept inside git's own folder** (beside the temporary index `./start` already keeps there), and its path is printed. _Reason:_ a report written among the repository's files would make every later `./start` see an uncommitted change and build the site again.
- **A new option, `--in-use <the site's list>`,** ruled here as part of the command's interface. The report still holds every form. What is printed to the screen is about the forms on the list only, in the list's order, which puts the HIV forms first:

```
Form check: 29 forms in use. 3 cannot be opened or saved as written. 14 more have certain faults. 1 has faults against the 2020 export only.
  Does not open:  POC Defaulter Tracing Form v1.2 (1 fault)
  Does not open:  POC MDT Form v1.3 (3 faults)
  Does not open:  POC Telecare Form v1.4 (7 faults)
The other 96 form files are in the report and are not listed here.
The report: <path>. Nothing was changed. The site is built all the same.
```

(The figures are today's, from the tool's data: of the 29 in use, 17 have certain faults, three of them a certain fault that stops opening or saving, one has faults against the 2020 export only, seven have warnings only, four have none.) One line for each form in use with a certain fault that stops opening or saving, **never cut short however many there are**; the rest as counts. Faults against the 2020 export are counted and never named on the screen as stopping anything: without the form owner's own dictionary they are not certain.

**Left out of the site's list, or shown and marked?**

- _Left out:_ the nurse no longer meets the form, and so nobody is told the error; and the checker would be deciding what a site offers, which the spec's part 4 forbids it (items 3 and 10).
- _Shown, and marked in the site from the checker's report:_ the site would then read the checker, which scenario 25 exists to prevent, and a mark made against the 2020 export would warn a nurse of a fault that may not be one.
- _Shown as today, and marked by nothing of the checker's._

**The ruling: the third.** A form in use with a certain finding stays in the site's list exactly as it is. Whoever opens it is told the specific error by the entry engine, as the owner ruled: a defective form is not worked around, nothing of it is saved, and the error is shown to be reported. The checker's mark is for the person who starts or builds the distribution: the lines above, and the report. _Reason:_ the owner's ruling makes the error the user's to see and the file its owner's to mend; hiding the form hides the error, and the tool is a report and never a gate. A publishing step may refuse a new version (the owner's answer (a)); a build is not a publishing step.

**"Forms not in use get no troubleshooting; HIV forms first"** is kept by `--in-use`: the 96 files not on the site's list are counted in one line and named nowhere on the screen, and the forms in use are named in the list's order.

**What it gives up.** A person with only Docker sees one sentence and no form check. The cure is to carry the checker in the image the site is built in, which belongs with the engine's move into the site's build and is not ruled here. And the three forms in use that do not open stay on the list until their files are mended or the list is changed, which is B7's question.

## B5. Faults to plant in batch 2's code

For a separate sitting, after the build, by a session that is not the builder. Each is a fault a builder could plausibly make; each must turn at least one check red, and a fault that no check catches is reported to the architect as a hole in the checks.

| #   | The fault                                                                                                                                                                     | Which step |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| 1   | Kind 10 flags a helper of the rules' own language (`isEmpty`, `arrayContains`, `myValue`) as a name no question has                                                           | 4          |
| 2   | Kind 10 makes one fault for each rule, not one for each name: `hasCallConsent` comes out as several faults                                                                    | 4          |
| 3   | Kind 10 drops every place after the first                                                                                                                                     | 4          |
| 4   | A finding given its own kind is still listed under `reader` as well: one finding, two faults                                                                                  | 2 to 6     |
| 5   | A finding given its own kind loses `readerCause`, or its place loses its section                                                                                              | 2 to 6     |
| 6   | Kind 11 flags a list that has a source and no entries                                                                                                                         | 2          |
| 7   | Kind 8 catches only an id with a wrong character, and passes one that is a character short                                                                                    | 3          |
| 8   | Kind 8 flags a concept written as a mapping (`CIEL:5089`)                                                                                                                     | 3          |
| 9   | Kind 6 does not say where the setting belongs                                                                                                                                 | 5          |
| 10  | Kind 6 takes every `P3` sentence, so an empty limit or a button not drawn becomes a certain fault                                                                             | 5          |
| 11  | Kind 9 flags any one-word heading ("HIV", "BMI"), or any label with a capital anywhere                                                                                        | 7          |
| 12  | Kind 15 is graded certain, or is passed over when the code is drawn as a number                                                                                               | 6          |
| 13  | A kind's grade is taken from the table without the test of what rests on the dictionary, so a finding that rests on it is certain                                             | 2 to 6     |
| 14  | B1a: with two findings and two questions that the model cannot tell apart, one is still put at each                                                                           | 1          |
| 15  | B1b: the date's id is taken to be the word `encDate`, or a rule with a space in it is not seen; or a field hidden until another question is answered (W3) is called not asked | 1          |
| 16  | The order of faults follows the order the kinds were built in, not the file's order within what a user meets                                                                  | all        |
| 17  | A warning is printed in the words and left out of the data, or counted in the result line under the wrong grade                                                               | all        |

Faults 14 and 15 have no check written for them today (B1's cases are made-up forms nobody has made). The planting sitting writes the two made-up forms first; that tightens and is allowed here.

## B6. The prediction, made now

**Checks.** With step 7: **62 passed of 69, 0 failed, 7 skipped, 8 pending,** exit 2. If the builder stops before step 7: 60, 9 and 10. The likeliest single miss is `fc13-16-files`: "exactly 16 files" is an earlier figure of the engine's, and the rule as written may count otherwise; that is a stop, not a fix.

**Findings over the 125 files, against the 2020 export, without the statement.**

| Grade                   |   Now |                    Predicted | How                                                                                                           |
| ----------------------- | ----: | ---------------------------: | ------------------------------------------------------------------------------------------------------------- |
| Certain                 |   309 |       about 745 (700 to 790) | Kind 10: about 230 names from 370 findings. Kind 6: about 186. Kind 8: 20. Kind 11 changes kind and not grade |
| Against the 2020 export |    50 |                           50 | Nothing in the batch rests on the dictionary. A change here is a stop                                         |
| Warning                 | 2,208 | about 1,650 (1,620 to 1,720) | Less 370, 186 and 20; plus kind 9, 20 to 80                                                                   |
| Of the kind `reader`    | 2,333 |                  about 1,755 | 135 certain, 2 against the 2020 export, about 1,618 warnings                                                  |

More forms will read "certain faults" than the 71 of today, since a misplaced setting is certain; that is the spec's table, not a fault of the batch. After the sorting (B2), the 1,618 are predicted to print as about 350 lines.

**Time and cost.** 55 minutes and $7 of the 60 and $8, step 7 reached. One chance in three that step 7 is not reached or stops on its count.

**The builder stops and hands back** on the conditions in the brief: the budget; two tries at one fix and no third; never a redesign, never an edited check; a figure of another suite that moved; a finding that does not pass the dictionary test; a run past 30 seconds.

## B7. For the owner

**One question.**

> Three of the 29 forms on the site's list cannot be opened as they are written: the defaulter tracing form v1.2, the MDT form v1.3 and the telecare form v1.4. For example, the telecare form has three questions with no id and a list with no entries and no source, so a nurse who chooses it is shown the error and no form. The files are AMPATH's and are not edited here. Should these three (a) stay on the list, so that whoever opens one is shown the specific error to report, as your ruling on a defective form has it; (b) be taken off the site's list until their files are mended; or (c) be mended here through the corrections list the distribution already keeps (empty today), each correction written down for AMPATH? **Recommended: (a) now,** because it is what you ruled and it changes nothing, **and (c) for these three, being forms in use,** as a separate, small piece of work, since a form that never opens helps nobody while its owner is told. (b) hides the fault from the people who would report it.

**Two matters for the owner's eye, not questions.**

- **The form checker's own line of money grows, and the engine's total does not.** The spec gave it $71. With one batch more (B3, $8), the sorting ($10) and the architect's two sittings, it comes to about $110. About $830 of the engine's $2,500 was spent before this sitting; nothing here asks for a raise of that total.
- **A form whose only warnings are "How O4 reads this form"** still reads "warnings only" (B2). Calling it "no faults found" would change what a form's owner is told, and is the owner's if wanted.

## Unsure, at the second sitting

- **B1a** was ruled from the builder's description of the case and the how page; no form among the 125 was found at this sitting in which it happens, and the made-up form for it does not exist yet (B5).
- **B1b's (b)** rests on the reader reporting an always-yes hide on a section or page as it does on a question. No visit's field in the 125 files is under one, so nothing tries it.
- **B2's table** was written from the 41 sentences as counted by a short script of this sitting, not from the reader's code. Its counts by sentence are near, not exact; the sorting's checks session counts again.
- **B3's "about 186" for kind 6** counts two sentences of `P3`; the spec says 171 such entries. Which `P3` sentences are a misplaced or misspelt setting is told by the check `fc9-rows` and the spec's words, and the builder stops if they disagree.
- **B4:** whether the check `fc-builds-line` accepts the option `--in-use` on the line was read from the check's text (it asks for four things and forbids two; it does not forbid a fifth), not run. When `forms/corrections.json` is no longer empty, the line should read the forms as corrected; nothing does that today.
- **B6** is a prediction. The run's time differs by machine: twelve seconds for the builder, 22 here, and the stop is at 30.
- **This sitting's clock** was read from the machine and seemed to run slow; the time given in the handing-over message is as read.
