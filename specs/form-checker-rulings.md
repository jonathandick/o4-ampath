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

**Decided, 27 December 2026, by the project owner:** (c) for the defaulter tracing form v1.2 and the telecare form v1.4, each correction written down for AMPATH; (a) for the MDT form v1.3, which the corrections list cannot mend (C7, and question 2 of C8).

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

---

# Third sitting, 27 Dec 2026: rulings after batch 2 and the sorting's checks, and the briefs for batches 4 and 3

Status: **ruled by the forms engine's architect at a third short sitting, after batch 2 was built and the 20 checks for the sorting were written. Documents only: no code was written, no check was edited, and nothing above this line was rewritten.** Each ruling gives the alternatives considered, the ruling, its reason and what it gives up, and is the project owner's to overturn. Where this section and anything above it differ, this section stands. Its rulings are numbered C1 to C8.

The state it was ruled on, at `main` 78cabdb: `npm run check:form-checker` gives 62 passed, 27 skipped, 28 pending, exit 2. Over the 125 files: 737 certain, 50 against the 2020 export, 1,686 warnings. The figures in this section were made at this sitting from the tool's own data for the 125 files (the run took twelve seconds) and from the form files, read and never written.

## In short

| #   | Ruling                                                                                                                                                                                                                                          |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| C1  | A shared concept is printed with every place under every heading, "Probably meant" too: B2's rule 5 stands and its rule 4 is corrected. A concept written as a mapping stays on shelf A, and the table gains its line                           |
| C2  | Kind 9 tells an identifier by its shape alone: an underscore between letters, or a small first letter and a later capital that begins a new word. No green check holds the present behaviour. Answers' labels are read too. Kinds 8 and 6 stand |
| C3  | The sorting is in two halves. The data's half (the fold, the shelves, the mark) leaves both green checks green and may be built without the owner. The words' half waits for the owner's answer to one question                                 |
| C4  | Batch 4 (`--server`) depends on nothing of the sorting and **may start now**: 60 minutes, $8; 66 passed; no finding over the 125 files changes                                                                                                  |
| C5  | Batch 3 (kind 5) **may start now**, ahead of the sorting, which reverses B2's order: 60 minutes, $8; 65 passed; about 390 more warnings, 30 fewer of kind 9                                                                                     |
| C6  | Sixteen further faults to plant: nine in batch 3's code, seven in batch 4's                                                                                                                                                                     |
| C7  | Why each of the three forms cannot open, confirmed, and the smallest correction to each. Two can be mended through the corrections list; the MDT form cannot, as the list is shaped                                                             |
| C8  | Two questions for the owner, and three matters for the owner's eye                                                                                                                                                                              |

No ruling here asks for a green check to be changed, and none loosens, removes or skips a check. Where a pending check (never yet green) is wrong as written after a ruling, it is named, for a checks sitting to rewrite.

## C1. Two contradictions the checks' author found

### (a) A shared concept that was "probably meant": are its places printed?

**The case.** B2's rule 4 prints "Probably meant" as one line for each fault with no places. B2's rule 5 says every shared concept keeps every place, whatever option is given. The pending check `fc32-shared-whole` follows rule 5; the pending `fc27-probably-meant` wants the fault's `Kind:` line under that heading.

**Alternatives considered.** (1) Rule 4 stands: one line, no places, as for shelves C and D. (2) Rule 5 stands: every place, always. (3) Places for the first three and a count, as on shelves A and B.

**The ruling: the second.** Under "Probably meant" each fault is printed as a shared concept is printed among the warnings proper: its line, its `Kind:` line and every place, never cut to three, with or without any option. Rule 4's item 4 is corrected to read "shelves C and D: one line for each fault with its count, and no places". _Reason:_ rule 5 is the owner's decision (b) put into words: the ones probably meant are set apart, not left out. A line with no places says that some concept is shared and not which questions share it, which is the fault left out in all but name. And the mark is the tool's own guess from two hide rules; the places are what lets an author see whether the guess was right.

**What it gives up.** A form with many such concepts prints a long last block of warnings. It is the last block, after every graver thing, so the first screen is unharmed.

**Checks.** None changes: `fc32-shared-whole` and `fc27-probably-meant` are right as written.

### (b) A concept written as a mapping: which shelf

**The case.** The reader says, eight times in two forms (occupational therapy v1.0 and the orthopaedic clinic form v1.0, four each), that a concept is written as a mapping such as `CIEL:169405`, "which is not an id of 36 characters: it is asked of the server as written". Cause `P4`. No line of B2's table has it, so by the table's own rule it is on shelf A, and the pending `fc32-table` holds it there.

**Alternatives considered.** (1) Shelf A, "may mislead a user or lose what was entered". (2) Shelf D, "how O4 reads this form": the engine reads the mapping as the author wrote it. (3) Shelf B.

**The ruling: shelf A, and the table gains the line** `P4` | A concept written as a mapping: asked of the server as written | 8 | **A**. _Reason:_ shelf D is for what the engine reads as its author plainly meant, with nothing to mend. Here whether anything is recorded rests on whether the server asked holds that mapping, and that has not been tried: the server may answer a question by its mapping and still refuse an answer saved under one. An untried thing that may lose a record belongs where it is seen first. It moves to shelf D by a later ruling if a trial against the test backend shows a save under a mapping to be kept.

**What it gives up.** Two forms carry four lines each on the first shelf that may turn out harmless. Neither form is in use.

**Checks.** None changes: `fc32-table` is right as written.

## C2. The batch 2 builder's notes

### Kind 9: telling an identifier from a clinical term

**The case, counted at this sitting.** Kind 9 as built flags a heading or a question's label that is one word with a capital after a small letter, or with an underscore. Over the 125 files that is 46 warnings in 17 files: `tbMedPickupSite` 16 times in 16 files, which is an identifier, and 30 that are not: `eGFR:` (14 forms, 18 places), `CrAg` (15 forms, a heading) and `PrEP` (one form, a heading).

**Does a green check hold the present behaviour? No.** `fc13-16-files` wants a warning for `tbMedPickupSite` in exactly the 16 files that show it, and none naming it elsewhere; it says nothing of any other word. `fc13-headings` wants "HIV", "BMI" and "Next appointment" passed and `madeUpHeading` and `made_up_label` found. Both stay green under the ruling below, so it is ruled here and not asked of the owner. The figure 1,686 is held by no green check; it is in two pending checks (below) and on two pages.

**Alternatives considered.**

1. _A list of clinical abbreviations to pass over._ It is never finished, and a list of the world's abbreviations is what the question forbids.
2. _A label is an identifier only when it is some question's id in the same form._ Exact for `tbMedPickupSite`, but `fc13-headings` (green) wants `madeUpHeading` found on a section, where no question has that id. It would turn a green check red.
3. _A narrower shape:_ the way programmers join words, which clinical terms do not share.

**The ruling: the third.** A label or heading is taken for an identifier when it is one word (with any closing `:`, `?` or `.` set aside) and either

- **(a)** it has an underscore between two letters; or
- **(b)** it **begins with a small letter** and somewhere after has **a capital directly followed by a small letter** (a new word begun inside the word: `tbMedPickupSite`, `madeUpHeading`, `encDate`).

_Reason:_ an abbreviation is a run of capitals with a small letter before or between them (`eGFR`, `mRNA`, `pH`), or begins with a capital (`CrAg`, `PrEP`, `HbA1c`, `SpO2`, `McBurney`). An identifier of the joined kind begins small and starts each later word with one capital. Tried at this sitting on every one-word heading, question's label and answer's label of the 125 files: the old shape finds `tbMedPickupSite`, `eGFR`, `CrAg`, `PrEP` and `McBurney`; the new shape finds `tbMedPickupSite` and nothing else.

**What it gives up, named.**

- An identifier that begins with a capital (`TbMedPickupSite`) is missed. None is in the 125 files as a label. A missed warning of the grade "shown badly".
- A unit written with a small prefix, alone as a whole label (`mmHg`, `mEq`, `kPa`), has the shape and would be flagged. None stands alone as a label in the 125 files. A false warning there is loud and harmless, and is the reason this stays a warning and never becomes certain.

### Kind 9: headings and questions' labels, or answers' labels too

**Alternatives considered.** (1) As built: headings and questions' labels. (2) Answers' labels too.

**The ruling: answers' labels too, under the new shape.** _Reason:_ an answer's label is shown to the nurse as a question's is, and the spec's words are "a label or heading". The builder left answers out because the old shape would have added `PrEP` (15 forms) and `McBurney`; under the new shape answers add nothing today. A place for an answer goes on to the answer (`…/questionOptions/answers/2`) and carries its question's id, as kind 7's do. It is step 1 of batch 3's brief (C5).

**What it gives up.** Nothing counted today. One more place a false warning could come from.

**Pending checks wrong as written after this** (never green, so a checks sitting may rewrite them; C3 lists the sitting): `fc31-totals` (1,686 warnings becomes 1,656, and the forms with each result may move by one or two) and any figure in `fc32-counts-every-form` or `docs/form-checker/sorting-checks.md` made from "60 others by fault", which becomes 30.

### Kind 8 counts 12, not about 20

**The ruling: 12 is right, and B6's "20" was the architect's miscount.** The 20 `P4` findings of a concept that is no id of 36 characters are 12 that are malformed and 8 written as a mapping. The brief's own step 3 says a mapping is not malformed, B5's fault 8 plants exactly that mistake, and `fc12-short-id` is green. The eight are C1(b)'s. _Gives up:_ nothing.

### Kind 6 takes two sentences, 186

**The ruling: confirmed.** A key written in the wrong place and a key no engine reads are both "a setting misplaced or misspelt" in the spec's words; `fc9-rows` is green and B5's faults 9 and 10 hold the two edges. The spec's "171" was a count of entries made before the reader's present wording and is superseded by the run: 186. _Gives up:_ 100 forms read "certain faults" where a setting nobody reads is the only certain thing in some of them. That is the spec's table (a misplaced setting is certain, "nothing a user sees"); a publishing step refuses only for "does not open" and "cannot be saved", so nothing is refused for it.

## C3. Can the sorting be built with `fc24-same-faults` and `fc24-counts` left green?

**What the two checks hold, read at this sitting.** Both read the command's default words over the 125 files. `fc24-same-faults`: every fault of the data is in the words once, under the heading of its grade, with **every place** and its six fields, and the headings are the five of today and no others. `fc24-counts`: the result line is today's sentence exactly, and the table has today's five columns. Neither holds anything of the data's own shape: both make their expectation from the data, whatever the data is.

**So the sorting divides.**

| Half      | B2's rules                                                                                                                  | What it touches                             | The two green checks                                                                             |
| --------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| The data  | 1 (the fold, `facts.count`, a place's `rule`), 2 and 3 (`meets` corrected by the table, the mark `enginesReading`)          | `checkForm`'s output                        | **Stay green**, if the default words go on printing each fault whole, as they do                 |
| The words | 4 (the shelves' headings, three places and a count, the new result line, the table's sixth column, `--all`), 5 as it prints | `printCheck`, `printChecks` and the command | **Cannot stay green if the default words change.** They can if the new words sit under an option |

**Alternatives considered, for the words.**

- **(i) As B2 ruled: the sorted words are the default,** and `--all` opens every place. The two green checks are brought to the ruling by a checks sitting: `fc24-same-faults` reads the words under `--all` and allows the shelves' headings; `fc24-counts` wants the new result line and six columns. What they guard (the words and the data hold the same faults, and the counts are the data's) is still guarded, and the cut default is held by `fc32-default-every-form` and `fc32-never-cut`. **A once-green check changes, which is the owner's alone.**
- **(ii) The default words stay exactly as they are; the sorted words come under a new option, `--sorted`** (from code, `printCheck(check, { sorted: true })`). No green check changes. The build's line (B4) would pass `--sorted`. `--all` is then not needed: the default already prints every place.
- **(iii) The reverse: sorted by default, and today's words under an option.** The two green checks would have to pass that option, which is still a change to a green check. It has (i)'s cost and none of (ii)'s gain; set aside.

**Is (ii) worth it?** It is buildable, and it costs: a person who runs the tool plainly, as the how page shows it, still gets the long list the sorting was ruled to cure (shorter than today's, since the fold is in the data, but with every place of 1,017 lines about `===`); every later reader has two views to keep in mind; and eleven pending checks must be rewritten. Its one gain is that no green check is touched. **The architect's recommendation is (i);** the choice is the owner's, and is question 1 of C8.

**Which of the 20 pending checks are wrong as written, under each answer.**

| The owner's answer | Wrong as written, for a checks sitting to rewrite                                                                                                                                                                                                                                                                                                                                                                         | Right as written                                                   |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| (i)                | None for this reason. (`fc31-totals` and `fc32-counts-every-form` need their figures made again after C2 and after batch 3, whichever answer is given)                                                                                                                                                                                                                                                                    | All 20                                                             |
| (ii)               | Eleven, each because it reads the default words or `--all`: `fc32-unknown` (its last lines), `fc32-default`, `fc32-empty-shelf`, `fc32-all`, `fc32-never-cut`, `fc32-shared-whole`, `fc32-result-line`, `fc32-result-kept` (its last line), `fc32-default-every-form`, `fc32-all-every-form`, `fc32-counts-every-form`. Each is pointed at `--sorted`; the two `--all` checks become checks that the default cuts nothing | The seven `fc31-…`, `fc32-shelves`, `fc32-table` (the data's half) |

`fc32-unknown` and `fc32-result-kept` are wrong only in their lines about the words.

**The ruling.**

1. **The data's half may be built without waiting for the owner,** because it is the same under either answer and turns no green check red. It makes nine pending checks green: `fc31-fold`, `fc31-sentences`, `fc31-same-question`, `fc31-names-kept`, `fc31-warnings-only`, `fc31-every-form`, `fc31-totals`, `fc32-shelves`, `fc32-table`. It is built **after batch 3 is on `main`**, not beside it: both work in the same file, and the two checks that hold totals must be counted again once kind 5 and C2 are in. A builder of the ordinary kind, 35 minutes, $4, to B2's rules 1 to 3 as written, with C1(b)'s line. Its stop beside the usual ones: **if `fc24-same-faults` or `fc24-counts` turns red, stop**; this ruling was read from the two checks and not tried.
2. **The words' half waits for the owner's answer.** 25 minutes, $3, under either answer.
3. **A checks sitting between batch 3 and the data's half,** 25 minutes, $3: the totals of `fc31-totals` and `fc32-counts-every-form` made again; and, once the owner has answered, either the two `fc24` checks brought to B2 (answer (i), with the owner's leave) or the eleven pointed at `--sorted` (answer (ii)).

_Reason for dividing:_ the fold is where most of the good is (1,626 warnings become 314 faults in the data, for every program that reads the data), and it was never in dispute. Only what a person sees by default is the owner's.

**What it gives up.** Between the two halves the default words print each folded warning with every place and without each place's own rule, which is then in the data only (`fc24-same-faults` fixes the `Where:` line, so the rule cannot be printed there). And the sorting costs $10 in three sittings where B2 pencilled $10 in two; no more money, one more handing-over.

## C4. The brief for batch 4: `--server`

**May it go ahead of the sorting? Yes, now.** Its four checks read the data, the exit code and the error line. Nothing in it reads a shelf, a fold or the default words of a warning. It works mostly in the command; the sorting and batch 3 work in the checker. Whichever of the parallel branches reaches `main` second brings itself up to date with `main` and runs the whole suite again before it is merged.

**What "the server" is.** In the four checks it is the stand-in the checks themselves start on this computer (`engine/e2e/form-checker/support/server.ts`): it listens on `127.0.0.1` only, asks for a made-up login, answers for made-up concepts and writes down what it is asked. For the one trial outside the checks (step 6) it is the engine's Docker test backend (`engine/openmrs/docker-compose.yml`, on `localhost:8080` only, holding made-up patients). **It is never a public server, never a server of AMPATH's, and never any address that is not this computer.** A builder who has no Docker skips step 6 and says so; that is not a failure.

### The interface, stated

```
node engine/packages/forms/bin/check-form.mjs <form file or folder>... --server <address> [--dictionary <file>] [--owners-own] [--json] [--out <file>]
```

- **`<address>`** is the backend's root, as `http://127.0.0.1:8080/openmrs`. The login is read from `OPENMRS_USER` and `OPENMRS_PASSWORD` and sent as a basic login. It is never printed, in the words, the data, the report or an error, and never written to a file.
- **What is asked:** for each different concept the form's questions and answers name, once, as written: `GET <address>/ws/rest/v1/concept/<the concept, made safe for an address>?v=custom:(uuid,display,retired,datatype:(display),answers:(uuid),allowDecimal,hiAbsolute,lowAbsolute)`. Nothing else is asked, of that host or any other: no patient, no form, no session. `GET` only. No request before the files are read; none for a file that is not a form.
- **What is made of the answers:** the command makes a dictionary of them and hands it to `checkForm`, which stays pure. An answer of 200 is a concept from a real source with the kind and the answers the server gave. An answer of 404 is a concept the server lacks: it is left out, and so becomes `concept-missing` by the rule already built.
- **In the data:** `against.server` is the address as given (it holds the host and never the login). Every fault that rests on what the server said has `against: "the server given"`, is graded `against the dictionary` (the one grade there is for this), is `certain` only under `--owners-own`, and has `against <the address>` in `what`. In the words, the heading and the result line name the server as they name a dictionary today.
- **With `--dictionary` as well:** the server's word is used wherever the server answered. One note of the kind `dictionary and server differ` lists every concept the form names whose kind or answers differ between the two, or that one holds and the other lacks, with the places.
- **When it cannot do its work:** the server is not there, does not answer within ten seconds, refuses the login (401 or 403) or answers a concept with anything but 200 or 404. Then exit code 1, the one line `Form check could not run: <why>` on the error stream, nothing on the output and no report file. A report made of half the answers is never printed.
- **Without `--server`** nothing changes: no request is attempted (`fc21-no-request` stays green).
- No dependency is added: Node's own request functions. At most four requests at once.

### What you may not do

The first sitting's part 6, "What you may not do", word for word, with this batch's checks. Beside it: no request to any host but the one given; no `POST`, `PUT` or `DELETE` anywhere; nothing of a patient read or printed; no change to how any kind is judged; no change to the default words of a fault.

### The work, in this order

Each step: make the named checks green, run the whole of `npm run check:form-checker`, see nothing else turn red, then go on.

1. **The option and the asking,** as stated. Green, and off the list: `fc22-get-only`.
2. **Not found.** Green, and off the list: `fc22-not-found`.
3. **Both given, and the note.** Green, and off the list: `fc22-both-given`.
4. **Cannot reach, or refused.** Green, and off the list: `fc22-cannot-reach`.
5. **The pages:** the how page's parts 2, 3 and 7 and its decision 10; `engine/README.md`, the form checker's figures. No other page.
6. **Only if at least 10 minutes and $1 are left, and Docker is there:** start the test backend, run the command once with `--server` over one made-up form and over `forms/files`, and report: whether the request of the spec's part 6, assumption 1, is answered as written there; how long the 125 files take; how many concepts that backend lacks (the spec expects most of AMPATH's, which says nothing of AMPATH's forms). And one request more, reading only: whether `GET …/concept/CIEL:5089` is answered (C1(b)). Nothing is saved, and nothing of this step is a check.

### What must be true at the end

- `npm run check:form-checker`, from today's `main`: **66 passed, 0 failed, 23 skipped, 24 pending,** exit 2. (If batch 3 is already on `main`: 69, 20 and 21.) Off the pending list: the four `fc22-…`, and no others.
- **Over the 125 files without `--server`, nothing moves:** 737 certain, 50 against the 2020 export, 1,686 warnings (or batch 3's figures, if it is in), and the run's time as before.
- The engine's core suite and every other figure in `engine/README.md`, "The figures to expect", as before you started. Type-checked, the engine's Prettier, `./check guard` green, the 125 files unmodified.
- A short report: what is green, step 6's findings or that it was skipped, what you were unsure of.

### The budget, the stop and the prediction

- **A builder of the ordinary kind. 60 minutes and $8. No extension.**
- **Two tries at one fix,** then stop and hand back. A builder never redesigns and never edits a check: if a check wants the interface shaped otherwise than stated here, the check is right and this brief is wrong; stop and say so.
- **Stop at once** when: a green check turns red and the cause is not plainly your last change; `fc21-no-request` or `fc19-only-out` turns red at all; the work seems to need a request that is not a `GET` for a concept; the login appears in anything printed; the work seems to need a change to the reader, to a check or to `checkForm`'s purity; any address but this computer's is about to be asked.
- **The prediction:** 66 passed; findings by grade over the 125 files unchanged, to the figure; 50 minutes and $6.50. The likeliest miss is `fc22-both-given`: the note's wording of "differ" is this brief's reading of one line of the spec. One chance in four that step 6 is skipped.

## C5. The brief for batch 3: kind 5

**Can it go ahead of the sorting, given about 390 more warnings? Yes, now.** This reverses B2's order ("before batch 3"), which was the architect's own and is held by no check.

**Alternatives considered.** (1) Wait for the whole sorting, as B2 had it: the 390 arrive on a shelf, and the owner's own ruling on shared concepts waits on a question about printing that has nothing to do with it. (2) Wait for the data's half only. (3) Go now.

**The ruling: the third.** _Reason:_ B2 wanted the 390 to "land on a shelf". A shared concept's shelf is told from its `meets` and its mark, both of which this batch sets; rule 1's fold never touches it (one fault for each concept already); and rule 5 never cuts it. So nothing of the sorting has to exist first: when the sorting is built, these faults are already what it expects. Decision (b) is the owner's own and has waited longest.

**What it gives up.** Until the words' half is built, the default words are longer by about 390 warnings in 76 files, each with every place. And the totals held by two pending checks go stale twice over (C2 and this), which C3's checks sitting mends once.

### The builder's brief

For a builder of the ordinary kind. Read this part, C1(a) and C2 above, the first sitting's part 6 ("What you may not do" holds word for word, with this batch's checks), the spec's part 2 on kind 5 and its scenarios 7, 8 and 27, the how page, and the three checks. One branch from `main`; no pull request. **Make no more readings of a form than today's six,** and judge on the reader's model, never on a question's keys read by the checker itself.

Each step: make the named checks green, run the whole of `npm run check:form-checker`, see nothing else turn red, then go on.

1. **Kind 9's shape, and answers' labels (C2).** `fc13-16-files` and `fc13-headings` stay green. Over the 125 files kind 9 becomes 16 warnings in 16 files; if it is any other figure, stop.
2. **Kind 5, `shared-concept`.** Among the questions that take an answer and are saved as an observation (never a group itself, never a question that is not saved), those written with the same concept (ids compared without regard to capitals) **at the same place in the record**: all outside any group, or all inside the same group. One fault for each concept and place in the record, with every such question as a place, in the file's order. A warning, "the file itself", "wrong or lost record"; `facts.concept` is the concept as first written; the words do not name the dictionary. The same concept in two different groups is no fault. **Not judged for kind 5:** a concept that is the empty text, and a concept the dictionary holds as a stand-in or that kind 7 reports as missing (`concept needed` on 25 questions of SGBV is one missing concept, not a shared one). Green, and off the list: `fc7-consent`, `fc8-groups`.
3. **`probablyMeant`.** The fault is marked only when **every two** of its questions are plainly never shown together, told from the hide rules as the reader's model holds them, on the questions themselves. "Plainly" is these five wordings and no other, with spaces set aside: (a) the same name compared with the same figure by opposite signs (`age < 15` and `age >= 15`); (b) `X === 'a'` and `X !== 'a'`; (c) `isEmpty(X)` and `!isEmpty(X)`; (d) a rule and the same rule written `!(…)`; (e) `X !== 'a'` and `X !== 'b'` for one name and two different answers, each question shown for one answer only. A pair with any other rule, or with no rule, is not plain, and the fault is printed among the warnings proper. A marked fault is last in the data, after every other warning, and is printed under its heading with its `Kind:` line and every place (C1(a)). **Which way to err:** a missed mark is one line among the warnings; a wrong mark puts a real fault under a soft heading. When unsure, no mark. Green, and off the list: `fc27-probably-meant`.
4. **The note for a list on a yes-or-no concept** (the first sitting's ruling 3). The pair leaves kind 1's "known to fit" and makes no fault. One note a form, of the kind `not judged`, with every such question as a place: `A list is drawn on a concept that holds yes or no, <n> time(s). This pair has not been tried against a server, so it is called neither a fit nor a fault.` No check is on the list for it. The trial itself needs a save against the test backend and is not this batch's.
5. **The pages:** the how page's parts 4, 5, 7 and 8, with the run over the 125 files made again; `engine/README.md`, the form checker's figures. No other page.

**What must be true at the end.**

- `npm run check:form-checker`, from today's `main`: **65 passed, 0 failed, 24 skipped, 25 pending,** exit 2. (If batch 4 is already on `main`: 69, 20 and 21.) Off the pending list: `fc7-consent`, `fc8-groups`, `fc27-probably-meant`, and no others.
- The engine's core suite and every other figure in `engine/README.md`, "The figures to expect", as before you started. Type-checked, the engine's Prettier, `./check guard` green, the 125 files unmodified.
- A short report: what is green; the run's counts by kind and grade; how many shared concepts in how many files, and how many are marked, by which of the five wordings; how many questions in how many forms the note covers; how many pairs of groups share a concept (not flagged; a named gap); how long the run takes; what you were unsure of.

**The budget, the stop and the prediction.**

- **60 minutes and $8. No extension. Two tries at one fix,** then stop and hand back. Never a redesign; never an edited check.
- **Stop at once** when: a green check turns red and the cause is not plainly your last change (step 4 is the likeliest place: if a green check holds a form's notes, stop and leave the pair a fit); consent v1.2 gives any number of shared concepts but one; telling the place in the record, or reading a hide rule, seems to need a change to the reader; the run over the 125 files passes 30 seconds.
- Stopping with steps 1 and 2 done and reported is a good outcome.
- **The prediction:** 65 passed. Over the 125 files: certain 737 and against the 2020 export 50, both unchanged, and a change in either is a stop; warnings about **2,045** (1,960 to 2,130): less 30 of kind 9, plus about 390 shared concepts (330 to 450) in about 76 files, of which between 60 and 160 are marked. Fewer forms read "no faults found" than today's 15. The note covers 172 questions. 55 minutes and $7.50. One chance in three that step 3 stops on its two tries, leaving `fc27-probably-meant` pending.

## C6. Faults to plant

Batch 2's faults are being planted now from B5 by a separate sitting; nothing here adds to that. For batches 3 and 4, by a session that is not their builder, after each is on `main`. Each must turn at least one check red; one that no check catches is reported to the architect as a hole in the checks.

| #   | The fault                                                                                                      | Batch |
| --- | -------------------------------------------------------------------------------------------------------------- | ----- |
| 1   | Kind 5 compares questions by label, or compares ids with regard to capitals                                    | 3     |
| 2   | Kind 5 ignores groups: one concept in two different groups is called shared                                    | 3     |
| 3   | Kind 5 makes one fault for each question, or for each pair, so three questions give three faults               | 3     |
| 4   | Kind 5 is graded certain, or its words name the dictionary                                                     | 3     |
| 5   | A probably-meant fault is left out of the faults, or is printed among the warnings proper, or before them      | 3     |
| 6   | The mark is given when only some pairs are never shown together (A, B and C, where A and C are shown together) | 3     |
| 7   | The mark is given to two questions with no hide rule at all, or to any two that each have one                  | 3     |
| 8   | A probably-meant fault is printed with no places                                                               | 3     |
| 9   | Kind 9 goes back to the old shape (`eGFR`, `CrAg`), or the yes-or-no note becomes a warning for each question  | 3     |
| 10  | A request is made with no `--server` given, or to a host that is not the one given                             | 4     |
| 11  | A concept is asked for by `POST`, or something that is no concept is asked for (a session, to try the login)   | 4     |
| 12  | The login is printed: in an error, in `against.server`, or in the report                                       | 4     |
| 13  | A 404 is passed over, or is called certain without the statement, or is laid at the dictionary's door          | 4     |
| 14  | A refused login or a server that is not there gives a report made from the dictionary file, with exit code 0   | 4     |
| 15  | With both given, the file's word is used, or no note says that they differ                                     | 4     |
| 16  | A fault that rests on the server says `against the 2020 export`, or does not name the server                   | 4     |

Faults 6 to 9 have no check written for them today (the three checks of kind 5 hold one made-up form). The planting sitting writes the made-up forms first, as B5 allowed for B1's; that tightens and is allowed here.

## C7. The three forms in use that cannot open

Confirmed from the tool's data at this sitting. Each line below is a certain fault that the tool grades "does not open". **Nothing was corrected: the files are AMPATH's and read-only, and `forms/corrections.json` is still empty.** A correction is an entry of that list: it names the form, a question or a section as the file writes it (less the questions inside it), and what stands in its place; it is applied to the form as read and never to the file.

| Form                   | Why it cannot open, exactly                                                                                                                                                                                                                                                                                                                                                                                                  | The smallest correction                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Defaulter tracing v1.2 | **One fault.** The question `facilityDrugs` ("Which facility did the patient pick drugs from:", page 1, section 2, second question) is drawn as a list (`rendering: "select"`) and has no answers and no source of answers (`list-without-source`, the reader's `H9`)                                                                                                                                                        | **One entry, one question:** `rendering` changed from `select` to `text`. Read against the 2020 export its concept holds text (a facility's name), so the answer is then typed and kept as the concept expects. AMPATH may have meant a list of facilities; the entry's `why` says so                                                                                                                                                                                                       |
| MDT v1.3               | **Three faults, two causes.** (1) The form names four sub-forms in `referencedForms`, and those are not public (the reader's `H11`). No section or question of the file uses any of them. (2) The question `scorePh` ("PHQ-9 score rating:", page 5, first section, eleventh question) has its `type` written inside `questionOptions`, so it has no kind where a kind is read (the reader's `H1` and `H2`, one slip)        | **For (2), one entry, one question:** `"type": "control"` moved out of `questionOptions` onto the question. **For (1), none is possible:** the list corrects a section or a question, and `referencedForms` is neither. So this form cannot be opened by corrections alone. It would open only if the reader let a form through whose sub-forms are named and never used, which is a change to the reader and perhaps to its checks, and so is question 2 of C8                             |
| Telecare v1.4          | **Seven faults, four questions.** (1) `callReason` ("Reason for calling patient:", inside the group that opens page 2) is a list with no answers and no source (`H9`). (2) to (4) Three questions that only hold other questions have neither an id nor a `type`: "Reproductive and Breastfeeding History", "Child Breastfeeding History" (page 2) and "Next appointment" (page 4): a `no-id` fault and a reader's `H2` each | **Four entries, four questions.** `callReason`: `rendering` from `select` to `text` (its concept holds free text, read against the 2020 export). Each of the three holders: an id of its own and a kind that is not saved (`"type": "control"`, and the drawing of a group). Whether the reader takes a not-saved group written so was **not tried** at this sitting; whoever makes the correction tries it on a copy first, and if it does not open, the three are for the reader's sprint |

**Decided, 27 December 2026, by the project owner:** defaulter tracing v1.2 and telecare v1.4 are mended through the corrections list, each correction recorded for AMPATH. MDT v1.3 stays on the list, showing its error. The corrections are not yet made: the list is empty until a builder makes and tries them.

Beside these, telecare v1.4 writes the visit's date as a list with no entries (`visit-field-kind`, certain, "a wrong or lost record"). That does not stop it opening and is one of the nine the owner has ruled on; no correction is proposed for it here.

**A fourth form in use is now stopped,** which B4's example did not have because kind 8 was not then built: the pre-exposure prophylaxis initial form v1.4 has one certain fault graded "cannot be saved": at `initialPrepDrugsPlan` the concept is written with 34 characters (`concept-id-malformed`). It opens. No correction can be proposed for it here: the right id is AMPATH's to give, and guessing two characters of a concept's id is how a wrong record is made. So of the 29 forms in use, four have a certain fault that stops opening or saving, and the screen of B4 would today name four. **Decided, 27 December 2026, by the project owner:** the pre-exposure prophylaxis initial form v1.4 keeps its error.

## C8. For the owner

**Question 1: how the sorted warnings are shown.**

> The checker's warnings are about to be sorted so that the few that matter come first. Today, for example, a large form's report opens its warnings with one sentence about `===` printed once for every rule that has it, dozens of times over; sorted, it opens with a handful of lines, each something that may lose what a nurse entered, shows the first three places of each and says how many more there are. Building that changes what the tool prints when it is run plainly, and two checks that are green today hold the old words exactly: one wants every place of every fault printed, the other wants today's result line and a table of five columns. Changing a check that was once green is yours alone. Should the sorted view be **(a) the default,** with one option (`--all`) to print everything, and those two checks rewritten to hold the new words; or **(b) kept under a new option (`--sorted`),** so that the tool run plainly prints exactly what it prints today and no green check is touched; the distribution's start would pass the option? **Recommended: (a).** The person the sorting is for is the one who runs the tool without knowing its options. What the two checks protect (the words and the data hold the same faults; the counts are the data's) stays protected under (a), and the data keeps everything either way. (b) costs the same money and leaves the long list as what most people see.

**Question 2: the MDT form.**

> One of the three forms in use that do not open, the MDT form v1.3, cannot be mended through the corrections list. It names four sub-forms that are not public, and although it never uses them, the engine refuses any form that names sub-forms. The corrections list can replace a question or a section, not that line. Should the MDT form (a) stay on the site's list, showing its error, until AMPATH's file changes; (b) come off the site's list; or (c) should the engine be changed to open a form whose sub-forms are named and used nowhere, which touches the reader and may change checks that are green? **Recommended: (a) now, and (c) put to the engine's next sprint as a proposal with its checks named,** since a form that names what it never uses is not broken for a nurse. The other two forms (defaulter tracing and telecare) can be mended by five small corrections, as B7's question already asks.

**Decided, 27 December 2026, by the project owner:** as recommended. The MDT form stays on the site's list, showing its error, and the change to the engine is proposed for a later sprint, with its checks named. The other two forms are mended through the corrections list, each correction recorded for AMPATH.

**Three matters for the owner's eye, not questions.**

- **Batches 4 and 3 start ahead of the sorting,** and batch 3's place after the sorting (B2) is reversed here, for the reasons in C5.
- **Four forms in use, not three, have a certain fault that stops opening or saving** (C7): the fourth can be opened and cannot be saved once one question is answered.
- **The form checker's own line of money** was about $110 at the second sitting. This sitting, a checks sitting more ($3) and the planting for two more batches bring it to about $140. The engine's total of $2,500 is not raised by anything here.

## Unsure, at the third sitting

- **C2's shape** was tried on the labels of the 125 files by a short script of this sitting, not by the tool. It reads a one-word label with a closing `:`, `?` or `.` set aside; the tool's own reading of "one word" may differ at an edge, hence step 1's stop on any figure but 16.
- **C3's claim that the data's half leaves the two `fc24` checks green** was read from the checks' text. The checks' author saw both turn red under a stand-in that built all five rules at once; the halves were never tried apart.
- **C4's note** ("differ") and the choice to end 1 on any answer but 200 or 404 are readings of the spec, not of a check. `fc22-both-given` holds only that the note is there.
- **C5's five wordings** for "never shown together" were written from the one made-up form of `fc27` and from how AMPATH's hide rules are commonly written; the files were not counted against them at this sitting, so "60 to 160 marked" is a guess. Wording (e) is the one most likely to be met and the one most likely to be written with an `isEmpty(X) ||` before it, which as ruled is then not plain.
- **C5's "about 390 in 76 files"** is the second sitting's figure, carried and not made again; it was counted before stand-in and missing concepts were set aside, so the true figure may be lower.
- **C7's corrections** were worked out from the files and the dictionary and tried on nothing. That a text box is right for the two lists rests on the 2020 export, which is not the form owner's own dictionary.
- **This sitting's clock** was read from the machine, which has seemed to run slow at earlier sittings; the time in the handing-over message is as read.

# Fourth sitting, 27 Dec 2026: stand-in concepts and kind 5, three findings about the code as built, and the order of landing

Status: **ruled by the forms engine's architect at a fourth short sitting, the same day as the third, with batch 3 built but for one check and the planted-faults sitting on batch 2 finished. Documents only: no code was committed, no check was edited, and nothing above this line was rewritten.** Each ruling gives the ruling, its reason and what it gives up, and is the project owner's to overturn. Where this section and anything above it differ, this section stands. Its rulings are numbered D1, D2a to D2c and D3.

The state it was ruled on: `main` at 733884e gives 62 passed, 29 skipped, 30 pending, exit 2. The branch `form-checker-batch-3` (commits b7c8d3e and d23e19e) has `fc8-groups` and `fc27-probably-meant` green and `fc7-consent` pending. The branch `form-checker-faults-batch-2` adds 18 checks, three of them on the pending list as findings about the code as built; **the page those entries name, `docs/form-checker/planted-faults-batch-2.md`, is not on that branch,** so D2 was ruled from the three checks, their entries on the list and the code. The figures in D1 were made at this sitting by running batch 3's checker over the 125 files twice, once as built and once with the one line of D1 changed in a working copy that was then put back; nothing of that is committed.

## In short

| #   | Ruling                                                                                                                                                                                                                                           |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| D1  | Stand-in concepts **are judged** for kind 5: C5's exclusion was the architect's mistake. A text that is no id (`concept needed`) is not judged for kind 5; it is kind 8's one certain fault, which now takes every place. 388 shared in 75 files |
| D2a | `fc14-name-says-dictionary` is right and the code is wrong: a grade is never told from words the form's author wrote                                                                                                                             |
| D2b | `fc12-wrong-character` is right and the code is wrong: the checker tells a malformed id by its characters as well as its length, from the reader's model, with no change to the reader                                                           |
| D2c | `fc18-count-said` is right and the code is wrong: a run of findings is told by its sentence too, and the number in the doubt's sentence is the number of questions with the id                                                                   |
| D3  | The order on `main`: the planted checks, batch 3's finish, the three fixes as one branch, batch 4 whenever it is ready, the checks sitting for the totals, then the sorting                                                                      |

No ruling here asks for a check to be changed, and none loosens, removes or skips a check. The four checks ruled on (`fc7-consent` and D2's three) are all on the pending list and have never been green; each is right as written. **There is no question for the owner from this sitting,** and two matters for the owner's eye, at the end.

## D1. Stand-in concepts and kind 5

**The case.** C5's step 2 leaves unjudged for kind 5 "a concept the dictionary holds as a stand-in". Consent v1.2 writes one concept on `phonecallConsent` and on `smsConsent`; the kept dictionary holds that concept only as a stand-in; so the form gets no shared-concept fault, and `fc7-consent` and the spec's scenario 7 want exactly one. The exclusion was written to keep the SGBV form's placeholder, the words `concept needed` on 25 questions, from becoming a shared concept.

**What was found at this sitting.**

- 678 of the kept dictionary's 4,292 concepts are stand-ins. C5's exclusion therefore left a sixth of the dictionary unjudged for a kind that does not read the dictionary at all. As built, batch 3 finds 331 shared concepts in 71 files; with stand-ins judged and the placeholder set aside, **388 in 75 files.** Fifty-seven real faults were being passed over.
- `concept needed` is not a concept that is missing, and not truly a stand-in: it is a text of 14 characters where an id of 36 belongs. The tool already says so: SGBV v1.0 has **one certain fault of kind 8** (`concept-id-malformed`, "cannot be saved") for it. That fault has one place, the first question, though 25 questions and some answers write the same words. The dictionary holds a stand-in under those words only because the stand-ins were made from every text a form writes as a concept.

**Alternatives considered.** (1) C5 as written: stand-ins not judged; `fc7-consent` can never be green against the kept dictionary. (2) Judge stand-ins, and let the placeholder be one shared fault of 25 places beside its kind-8 fault. (3) Judge stand-ins; a text that kind 8 calls malformed is kind 8's alone. (4) A new kind for a placeholder.

**The ruling: the third.**

1. **A stand-in concept is judged for kind 5 like any other.** Whether the dictionary holds a concept, and from which source, plays no part in kind 5.
2. **Not judged for kind 5, and these three only:** a concept that is the empty text; a concept that kind 8 reports as malformed (so a concept written as a mapping, which kind 8 passes, _is_ judged); a concept that kind 7 reports as missing.
3. **The placeholder is the kind-8 finding only, and that finding takes every place.** A `concept-id-malformed` fault has as its places every question and every answer that writes that text, in the file's order, as kind 7's fault has; where there is more than one, its `what` ends ` The form writes it <n> times.` Still one fault for each text, still certain, still "cannot be saved".

_Reason._ Kind 5 is graded against "the file itself": two questions that write one concept at one place in the record will overwrite or confuse each other whatever any dictionary says, so a fact of this repository's test data (that a concept had to be stood in for) cannot excuse it. C5 mixed the two because the placeholder happened to sit in the dictionary as a stand-in. The placeholder itself is not two questions sharing a concept: it is 25 questions with no concept, which is graver (nothing they collect can be saved), is certain, and is already told. A warning under it that 25 questions "share" the words `concept needed` would be true in letter and misleading in advice: its mending is "give one of them another concept", and the right mending is "give each of them a concept". One fault, with all 25 places, says that.

**What it gives up.** Two questions that carry the same _malformed_ id, both meaning one real concept, get no shared-concept warning until the id is mended; they get it at the next run after. And kind 8's fault grows from one place to many, which changes no count of faults but lengthens SGBV's report by 24 or more places.

**The totals, measured at this sitting** (ruling parts 1 and 2; part 3 changes places, not counts): certain **737**, against the 2020 export **50**, warnings **2,044**. Shared concepts **388 in 75 files, 7 of them marked "probably meant"** (C5 guessed 60 to 160: the five wordings are met far less often than guessed). Kind 9 is 16 in 16 files. Twelve forms read "no faults found". Consent v1.2 gives exactly one shared concept, `phonecallConsent` and `smsConsent`, not marked. The builder's own figures (389 in 76, 2,045) were with the placeholder counted as shared; less that one fault, and SGBV has no other, they are these.

**Checks.** None changes. `fc7-consent` is right as written. The totals that the pending `fc24` and `fc31` checks hold are C3's checks sitting's to bring up to date, once, after D2's fixes (D3).

### The builder's brief: batch 3's finish

For the builder of batch 3, on the branch `form-checker-batch-3`, with `main` merged in first. Read D1 above; C5's brief holds word for word except where D1 differs. No pull request.

1. **Kind 5's exclusions become D1's part 2.** Stand-ins judged; empty, malformed (as kind 8 reports it) and missing (as kind 7 reports it) not. Green, and off the list: `fc7-consent`, and no other entry.
2. **Kind 8's places (D1's part 3).** If this turns any green check red, take the step out again, leave kind 8 at one place, say so in the report, and go on: the step is wanted and is not what `fc7-consent` waits for.
3. **The pages that C5's step 5 names,** which the commit d23e19e says were not brought up to date, with the run over the 125 files made again and D1's figures.

**What must be true at the end.** `npm run check:form-checker`, from today's `main`: **65 passed, 0 failed, 26 skipped, 27 pending,** exit 2 (with the planted checks on `main` first, as D3 has it: 80 passed, 29 skipped, 30 pending). The engine's core suite and every other figure in `engine/README.md` as before. Type-checked, the engine's Prettier, `./check guard` green, the 125 files unmodified. A short report, as C5 asked.

**The budget and the stop.** 25 minutes and $3; two tries at one fix. **Stop at once** when: consent v1.2 gives any number of shared concepts but one; SGBV v1.0 gives any shared concept at all, or any number of `concept-id-malformed` faults for `concept needed` but one; certain is not 737 or against the 2020 export is not 50; shared concepts are not 388, or warnings not 2,044 (say the figure found and stop; do not tune); a green check turns red for any cause but step 2's.

## D2. Three findings about the code as built

The planted-faults sitting wrote three checks that are red with no fault planted. All three are on the pending list, were never green, and are **right as written**; in each the code is wrong. So none goes to the owner, and each has a brief. The three are one builder's work on one branch (D3), in the order a, b, c; each step ends with the whole of `npm run check:form-checker` and nothing else red.

### D2a. `fc14-name-says-dictionary`: the grade is told from the form's own words

**The case.** The checker asks whether a finding of the reader rests on the dictionary partly by looking for the word "dictionary" in the finding's sentence. The sentence holds the form's own names: a rule that names a question `dictionaryUsed`, or a concept written `made-up dictionary id`. Such a finding becomes a warning against the dictionary where it is a certain fault of the file, and with no dictionary given it is not listed at all.

**The ruling: the check is right.** A grade is never told from any part of a sentence that the form's author wrote. _Reason:_ the first sitting's ruling 1 made the grade rest on what the reader does under other dictionaries, which no form's wording can fool; the test of the words was a shortcut beside it, and a shortcut that an author's choice of a name can turn is a wrong grade waiting for its form. A certain fault dropped from the list because a question is called `dictionaryUsed` is the worst kind of miss: silent. **What it gives up:** nothing a user sees; a little of the builder's time.

**The brief.** In the test for "rests on the dictionary", the words are tested only after the form's own text is taken out of the sentence: everything between a pair of backticks, everything between a pair of double quotes, and the rule's text. If the reader's sentences cannot be parted from the form's text that surely, drop the test of the words altogether and rest on the other two tests (the visit's place told by the dictionary, and the probes of ruling 1), provided every green check stays green. Green, and off the list: `fc14-name-says-dictionary`. **Stop** when `fc28-numbers-in-a-list` or any other green check turns red; when certain or against-the-export over the 125 files moves by more than five either way (list each finding whose grade changed, with its form, and stop); or when the fix seems to need a change to the reader.

### D2b. `fc12-wrong-character`: an id of 36 characters with a character no id has

**The case.** The reader tells an id from other text by its length alone, so `…?1` or an id with a space in it, 36 characters long, is asked of the dictionary as an id. Where the dictionary holds it (as a stand-in would), nothing is said.

**The ruling: the check is right.** The spec's scenario 12 names "ids with a wrong character" as what must be caught beside a short one, and batch 2's brief, step 3, said in words that a short id is caught as a wrong character is; only the short one was built. An id is 36 characters, each a letter, a figure or a hyphen. **The checker tells it, from the concept as the reader's model holds it, and the reader is not changed.** _Reason:_ the reader's sentence is about what the engine does (it asks the server for the text as written), and that stays true and stays the reader's. Kind 8 is about the shape of what the author wrote, is certain "by its shape; no dictionary is read", and so is the checker's own to see. A change to the reader would cost its own checks and is not needed. **What it gives up:** the reader itself still takes such a text for an id; a second tool built on the reader alone would not hear of it.

**The brief.** A concept on a question or on an answer that is 36 characters long and holds any character but a letter, a figure or a hyphen is a `concept-id-malformed` fault: certain, "the file itself", "cannot be saved", `facts.concept` the text as written, one fault for each text with every place (D1's part 3), and a `what` that names the character instead of a length. Such a text is then no longer kind 7's (not "missing from the dictionary") and not kind 5's (D1's part 2). Green, and off the list: `fc12-wrong-character`. Over the 125 files no concept is of this shape (counted at this sitting), so **no figure changes: kind 8 stays 12; any other figure is a stop.** Stop too if `fc12-short-id` or `fc12-mapping` turns red, or if the model does not hold the concept as written.

### D2c. `fc18-count-said`: the number in the doubt's sentence

**The case.** Three questions of one section share an id. Two of them carry one rule, which names two questions that are not there. The tool gives two faults (one for each name), each with the two questions as its places, which is right, and ends each: "One of the 2 questions with this id in this section; the reader does not say which." Three questions have the id, and the fault is on both of the two, not on one of them.

**The ruling: the check is right, and two things are wrong in the code.**

1. **A run is told by its sentence too.** B1a counts a run's findings against the questions the model shows to have the fault. Findings of one rule that name different names are different findings; counted as one run they are four against two questions, the counts differ, and doubt is said where there is none. A run is: one cause, one place, one rule (or other evidence), **and one sentence.** Here that is two runs of two against two questions: one each, as B1a's step 2 has it, no doubt, and kind 10's fault for each name keeps both places and says nothing more.
2. **Where doubt is real, the sentence's number is what the sentence says it is:** the number of questions with that id in that section. Where the narrowing left every one of them as places, the sentence is B1a's, unchanged. Where it left fewer, the sentence is ` (One of the <m> listed, of the <n> questions with this id in this section; the reader does not say which.)`.

_Reason:_ B1a was ruled so that a pointer is never a guess and a doubt is said honestly. A doubt said where the model has in fact settled the matter is the same fault turned round: it sends the author to check what is known. And a number in a sentence must be the number the sentence names. **What it gives up:** nothing; both are corrections to what B1a already meant.

**The brief.** Part 1, then part 2. Green, and off the list: `fc18-count-said`. `fc18-right-question`, `fc18-none-lost`, `fc18-cannot-tell` and `fc18-cannot-tell-own-kind` stay green: **if any turns red, stop,** take the part out and hand back; do not weigh one check against another. Over the 125 files no count of faults may change (certain 737, against the export 50, warnings 2,044 after D1); the words of some faults may, and the report says how many lost the sentence and how many gained the longer one.

**The three together.** One builder of the ordinary kind, one branch from `main` after batch 3's finish is on it. 45 minutes and $6; two tries at one fix; stopping with one or two of the three done and reported is a good outcome. At the end, with the planted checks and batch 3 on `main`: **83 passed, 26 skipped, 27 pending,** exit 2; the how page corrected where it describes any of the three; Prettier, type-checked, `./check guard` green, the 125 files unmodified.

## D3. The order in which the open work lands on `main`

Everything open touches `engine/e2e/form-checker/pending.json`, and most of it `check.ts`, so the work lands **one branch at a time, each merging `main` into itself and running the whole of `npm run check:form-checker` again before it lands,** in this order. **First, the planted-faults branch** (`form-checker-faults-batch-2`), with its missing page added: it is checks and patches only, changes no code, and puts D2's three entries on the list that the fixes will take off. **Second, batch 3's finish (D1):** it has waited longest, the owner's own decision on shared concepts rides on it, and it rewrites the part of `check.ts` that D2b must then agree with. **Third, D2's three fixes, as one branch from that `main`:** they are small, they touch the same file as batch 3 and would collide with it if built beside it, and D2b's "not kind 5's" needs D1's exclusions to be there. **Batch 4 (`--server`) lands whenever it is ready, before or after any of these:** its code is beside the rest and its four entries are its own lines of the list; the one rule is that whichever branch lands second merges first. **Then C3's checks sitting,** once, to bring the totals in the pending `fc24` and `fc31` checks to the figures that stand after all of the above (737, 50 and 2,044 unless D2a moves a grade), **and only then the sorting,** the data's half first and the words' half when the owner has answered C8's question 1: the sorting re-shows every fault and its checks hold the totals, so it must be built on figures that have stopped moving. The planting for batches 3 and 4 (C6) follows each onto `main` and may run beside the sorting, since it adds checks and changes no code. _Reason for the whole:_ checks before the code that answers them; the longest-waiting ruling first; small fixes after the large change they sit inside, not beside it; and the work that depends on every total, last. _What it gives up:_ the fixes of D2, which are certain faults of grading, wait for batch 3 by an hour or so; nothing in use depends on them today.

## For the owner's eye, at the fourth sitting

Not questions.

- **C5's exclusion of stand-in concepts was the architect's mistake,** and D1 reverses it. It was passing over 57 shared concepts in four more files, among them the very pair on the consent form that the owner's decision named. No check had been loosened to allow it; the check that would have caught it was the one left pending.
- **The planted-faults sitting did what it was for:** three faults of grading and wording in code that every check had passed. All three are ruled as faults of the code; no green check is asked to change.

## Unsure, at the fourth sitting

- **The planted-faults page was not on the remote,** so D2 knows each finding only from its check and one line. If the page says more (a fourth finding, or a reason one of the three was doubted), D2 has not read it.
- **D1's figures** were made with "malformed" read as "not 36 characters long and not a mapping", which is kind 8 as built. After D2b the reading is wider by a shape no file has today, so the figures should hold; they were not made a second time.
- **D1's part 3** (kind 8 with every place) was not tried: whether a green check holds kind 8 at one place was read from two checks, not run. Hence the brief's leave to take the step out.
- **D2a's stop at five** is a guess: how many findings over the 125 files owe their grade to a word of the form's own was not counted.
- **D2c's part 1** was reasoned from the code's reading of a run, not run. It is possible that the reader makes one finding for a rule on two questions, not two; then the counts still differ, part 1 alone does not clear the doubt, and the builder stops as the brief says.
- **The pass counts in the briefs** are sums made from `main`'s run at this sitting (62 passed) and the branches' lists, not runs of the merged branches.

---

# Fifth sitting, 27 Dec 2026: two planted checks that batch 3 turns red, what a place for an answer is, three matters of `--server`, and the order now

Status: **ruled by the forms engine's architect at a fifth short sitting, the same day as the fourth, with batch 3 finished on its branch, batch 4 and the sorting built on theirs, and the planted-faults work on `main`. Documents only: no code was committed, no check was edited, and nothing above this line was rewritten.** Each ruling gives the ruling, its reason and what it gives up, and is the project owner's to overturn. Where this section and anything above it differ, this section stands. Its rulings are numbered E1 to E6.

The state it was ruled on: `main` at 54809bd gives 77 passed, 33 pending, exit 2 (the coordinating session's run). `form-checker-batch-3` at 45d420b gives 65 passed and 27 pending on its own; merged with `main` it gives 78 passed and **2 failed.** `form-checker-batch-4` is at 580ba92 and `form-checker-sorting` at b581f14 (82 passed there). **Nothing was run at this sitting:** the rulings rest on the checks' text, the code of the three branches and the runs reported.

## In short

| #   | Ruling                                                                                                                                                                                                                                                |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | The code is right and the two checks' made-up forms are wrong: each gives two questions one concept by accident. One question in each gets a concept of its own; no assertion changes. **A question for the owner,** because both are green on `main` |
| E2  | A place for an answer points at the answer, carries the answer's own label and **no id**, and names its question in a new part, `answerOf`. Kinds 7, 8 and 9 all make it so; D1's "every place" and D2b's brief stand, read with this                 |
| E3  | `--server` asks for a concept that only a rule names too, where the concept can be told surely; the "not judged" note stays for what is left                                                                                                          |
| E4  | A server that has none of the concepts asked for, where two or more were asked, ends the run with 1 and no report. Under `--server` no sentence speaks of "since the dictionary was made"                                                             |
| E5  | Of questions that have no id the doubt's sentence says "with no id", not "with this id"                                                                                                                                                               |
| E6  | The order: the owner's answer; batch 3 with the two fixtures; batch 4; the mends; the recount; the sorting. Five briefs                                                                                                                               |

**One question for the owner** (E1), and nothing else for him to decide. No ruling here loosens, removes or skips a check.

## E1. `fc-one-finding-one-fault` and `fc9-other-settings`: the code is right

**The case.** Both checks are in `engine/e2e/form-checker/checks/planted-batch-2.check.ts`, were written before D1 and before kind 5 was on any branch they ran against, and have been green on `main` since today. With batch 3 merged in:

- `fc-one-finding-one-fault` builds a form of five questions, one fault planted in each, and asks for "those five faults, each once, and no other". Its first question (`misplaced`) and its fifth (`code`) are both made by the helper `number(…)`, which gives every question it makes the one made-up concept for a number. Two questions outside any group with one concept: a sixth fault, `shared-concept`.
- `fc9-other-settings` builds a form of two questions, `a` and `b`, both by `number(…)`, and asks that every fault at `a` be `reader, warning, P3`. The same shared concept has `a` as a place, so a `shared-concept, warning` stands beside it.

**Alternatives considered.** (1) The code is wrong: kind 5 should pass over these. (2) The checks' assertions change, to allow a shared concept. (3) The made-up forms change, so that they hold only the faults they were written to hold; the assertions stay word for word. (4) The helper `number(…)` gives each question a concept of its own everywhere.

**The ruling: the third.** The code is right, by D1 and by the owner's own decision that two questions writing one concept at one place in the record is a fault to be told: that is exactly what each of these two made-up forms does. Neither check was written about kind 5; the sharing is an accident of a helper, made when no kind 5 existed to see it. The second alternative would loosen "and no other", which is the whole of what `fc-one-finding-one-fault` is for. The fourth changes the form of every check that uses the helper, some of which may rest on the shared concept without saying so, for no gain.

**The change to each, exactly.** In both, `held` is the helper the file already has, and `madeUpId(31)` is an id no other made-up form uses.

1. `fc-one-finding-one-fault`: the fifth question, `number('code', failsWhen('myValue.length !== 5'))`, becomes `question('code', 'number', madeUpId(31), failsWhen('myValue.length !== 5'))`, and the dictionary given gains `[madeUpId(31)]: held('Numeric')` beside its one entry. The five expected faults, their causes and their pointers are not touched.
2. `fc9-other-settings`: the second question, `number('b', { rows: 3 })`, becomes `question('b', 'number', madeUpId(31), { rows: 3 })`, and the check is given `dictionaryOf({ [madeUpId(31)]: held('Numeric') })` where it now takes the made-up dictionary as it comes. The three expectations are not touched.

Each question keeps its drawing, its kind of concept and its planted fault; only the accident goes. **This is judged a correction of a fixture that changes nothing either check asserts:** not a word of either check's name, and not a line of either `expect`, changes; and every patch that either check was written to catch (faults 4, 4a to 4d and 10 of the planted-faults page) must still turn it red, which the one who makes the change shows by planting them again.

_Reason._ A check that says "and no other" must be given a form with no other fault in it. When the tool learns to see a fault the form always had, the form is what was wrong. _What it gives up:_ the rule that a check green on `main` is not touched without the owner is kept, at the cost of batch 3 waiting for his word.

**Who makes the change.** Not a builder. The session that wrote the planted checks, or the coordinating session if that one has ended, on the branch `form-checker-batch-3`, as its own commit, after the owner's yes (brief 1).

### The question for the owner

> Two of the checks added today build a small made-up form and ask that the tool find exactly the faults planted in it and nothing more. By accident, both forms give two different questions the same concept. The tool could not see that until now; with shared concepts built (your decision: two questions that write one concept at one place in the record are told as a fault), it sees it, rightly, and both checks go red because of one fault more than they expect.
>
> An example: one form has a question `a` (a number, with an empty limit) and a question `b` (a number, with `rows` in the wrong place). Both were given the same made-up concept. The check wants only one warning at `a`; now there is a second, "shares its concept with `b`", and it is true.
>
> May the two made-up forms be corrected, so that in each the second question has a made-up concept of its own? Nothing either check asks for changes, not a word; only the form it is given.
>
> Recommended: **yes.** The other ways are to make the checks accept a fault they were written to forbid, or to make the tool blind to a fault you asked it to see. If no: batch 3 cannot land, and the matter comes back to the architect.

## E2. What a place for an answer is

_Parts 1, 3 and 4 of this ruling, and its line on checks, are replaced by F1 of the sixth sitting; part 2 and the case stand._

**The case.** D1's part 3 gave kind 8's fault every place, answers among them. Batch 3's builder built it and took it out, as the brief allowed: a place made for an answer is the question's place with the pointer moved on to the answer, so it carries the question's `id` and the question's `label` at a pointer where the file has an answer, and the green check `fc24-shape` asks that the part of the file at a place's pointer have the place's `id` and `label`. Kinds 7 and 9 make their answers' places the same way; no file of the 125 happens to show it today for them. `concept needed` is written 84 times in the SGBV form, most of them on answers.

**The ruling. `fc24-shape` is right, and the places were wrong.** A place says what is at its pointer.

1. **A place for an answer:** `pointer` is the answer's; `page` and `section` are its question's; `label` is the **answer's own** label, as written (absent if it has none); **`id` is absent,** because an answer has none, as the interface already says of "a place that is no question"; and a new part, `answerOf`, holds the question it is an answer of: `{ id?: string; label?: string }`, the question's id and label as written.
2. **Where the checker cannot tell which answer in the file a model's answer is** (the two lists differ in length), the place is the question's own place, whole and unchanged, as now.
3. **Kinds 7, 8 and 9 all make their answers' places so,** by one function. Kind 8 takes every place again (D1's part 3, word for word). D2b's brief stands as written; its "every place" is read with this ruling.
4. **In print** such a place reads `"<the answer's label>", an answer of "<the question's label>"`, with the question's id where a question's place would print its own.

_Reason._ The pointer is what a tool follows and the label is what a person searches the file for; a place whose label is not at its pointer sends both wrong. The id was borrowed so that the reader of the report could find the question; `answerOf` gives that without saying an answer has an id. A new optional part breaks nothing that reads the old ones. _What it gives up:_ anything already reading `where[].id` to find the question of an answer's place (kind 7's, since the first slice) must read `answerOf.id`; nothing in the repository does. And the interface grows by one part, which the how page must say.

**Checks.** None changes. Nothing green asks for a question's id on an answer's place that this sitting could find; if one does, the builder stops (brief 3).

## E3. `--server`: a concept that only a rule names

**The case.** A rule may look up the last visit's answer to a concept that no question or answer of the form has. The reader asks the dictionary for it and calls it missing if it is not there. Batch 4 asks the server only for the concepts of questions and answers (C4's interface said so), leaves the reader's finding out, and counts it in a `not judged` note.

**The ruling: ask for them too.** The server is asked for every concept the form names, in a rule as on a question, by the same one GET; a concept the server lacks is then told as the reader tells it, against the server. The `not judged` note stays, for whatever concept in a rule the command cannot read out surely (it is not guessed at), and is absent when there is none. C4's "nothing else, of that host" is unchanged: these are concepts, asked for the same way.

_Reason._ The engine will ask the live server for that very concept when the form is filled, and a lookup of a concept that is not there finds nothing, silently, for ever. That is a fault the tool can settle for one request; "not judged" where the answer is one request away is a miss the user cannot see the cost of. The builder's note was the right thing to do within C4's words; C4's words were too narrow. _What it gives up:_ a few more requests in a run, and the interface of C4 widened by a clause.

## E4. `--server`: a wrong address, and one sentence

**(a) Every concept answered 404.** An address with a wrong path answers 404 to everything; today that reads as a form whose every concept is missing, exit 0. **Ruled: where the run asked for two or more concepts and the server had none of them, the command ends 1 with no report,** and its one line says that the server at the address has none of the concepts asked for, how many were asked, and that the address may not be the backend's root. Where only one concept was asked for, the report is made as now. No request is added to find out. _Reason:_ batch 4's own decision 10: a report that cannot be told from a whole one, and is not, is worse than none. A server that truly holds none of a form's concepts is the wrong server for that form, and the line says as much. _What it gives up:_ a report of "everything missing" against a truly empty server cannot be had with `--server`; it can with an empty dictionary file.

**(b) "since the dictionary was made".** Under `--server`, a fault against the server given never says "If the concept has changed since the dictionary was made, the form may be right", nor any other words about a dictionary's age: the server has just been asked. The sentence is left out, not reworded. With `--dictionary` as well, faults against the dictionary file keep it. _Reason:_ the sentence tells the author to doubt the finding for a cause that cannot hold. _What it gives up:_ nothing.

## E5. Questions that have no id

**The case.** Cancer screening v1.0 has seven questions in one section with no id, and two faults that end "One of the 7 questions with this id in this section; the reader does not say which."

**The ruling.** Where the questions alike in a place have no id, the sentence is ` (One of the <n> questions with no id in this section; the reader does not say which.)`, and D2c's longer sentence likewise: ` (One of the <m> listed, of the <n> questions with no id in this section; the reader does not say which.)`. Nothing else about the fault changes; the missing ids are kind `no-id`'s to tell, as now. _Reason:_ a sentence must be true of what it points at. _What it gives up:_ nothing.

## E6. The order now, and the five briefs

D3's order stands with its first step done; what is new is that batch 3 waits on the owner (E1), that batch 4 and the sorting are built, and that E2 to E5 need homes. **One branch at a time onto `main`; each merges `main` into itself first, resolves what collides, and runs the whole of `npm run check:form-checker` before it lands. The branch that lands later does the merging: nobody resolves another branch's conflicts for it.** No pull request for any of them.

The counts below are sums from `main`'s run (77 passed, 33 pending) and the lists, not runs.

| Step | What                             | Branch                                              | Passed, pending after |
| ---- | -------------------------------- | --------------------------------------------------- | --------------------- |
| 0    | The owner's answer to E1         |                                                     | 77, 33                |
| 1    | Batch 3, with the two fixtures   | `form-checker-batch-3`, continued                   | 80, 30                |
| 2    | Batch 4, with E3 and E4          | `form-checker-batch-4`, continued                   | 84, 26                |
| 3    | The mends: D2a, D2b, D2c, E2, E5 | new, `form-checker-mends`, from `main` after step 1 | 87, 23                |
| 4    | The recount of totals            | `form-checker-sorting-checks`, continued            | 87, 23                |
| 5    | The sorting                      | `form-checker-sorting`, continued                   | 107, 1                |

Steps 2 and 3 may be built side by side, since batch 4's part of `check.ts` is beside the rest; whichever of the two lands second merges first. Step 4 waits for both, step 5 for step 4. The planting for batches 3 and 4 (C6) follows each onto `main` and adds checks only; it writes the checks for E2, E3, E4 and E5, none of which has one today.

### Brief 1: batch 3 lands

For the session that wrote the planted checks (the coordinating session if that one has ended), on `form-checker-batch-3`. **Only after the owner's yes to E1.**

1. Merge `main` in. Make E1's two changes to `planted-batch-2.check.ts`, exactly as written there, as one commit that touches that file alone.
2. Plant faults 4, 4a to 4d and 10 again with `harness/plant-form-checker-fault.sh`: each must still be caught by the check that caught it.
3. The whole run: **80 passed, 0 failed, 30 pending,** exit 2. `engine/README.md`'s figures to match.

Budget: 15 minutes and $2. **Stop** if either check stays red after its change (say what the extra fault is; change nothing more), if a planted fault is no longer caught, or if any other check turns red. Kind 8 stays at one place here: that is brief 3's.

### Brief 2: batch 4 lands

For batch 4's builder, on `form-checker-batch-4`, once brief 1 is on `main`.

1. Merge `main` in and resolve the four files yourself: in `check.ts` both sides' code stays (batch 3's kind 5 and your server's words); in `pending.json` every entry either side deleted stays deleted; in `engine/README.md` and `specs/form-checker-how.md` keep both sides' text and take the figures from your own run, not from either side.
2. E3: ask for the concepts that only a rule names. If `fc22-get-only` or any other green check turns red for it, take it out again, keep the note as built, say so, and go on.
3. E4 (a) and (b).
4. The how page: the interface of C4 as widened, the new cause of exit 1, the sentence left out.

At the end: **84 passed, 0 failed, 26 pending,** exit 2; type-checked, Prettier, `./check guard` green, the 125 files unmodified, no request made by anything under `src/`. Budget: 35 minutes and $5; two tries at one fix. **Stop** when the merge leaves any check red that was green on both sides; when E4 (a) turns `fc22-not-found` red (say how many concepts its form asks for, and hand back); when any login or anything a server sent would appear in a message.

### Brief 3: the mends

For a builder of the ordinary kind, on a new branch `form-checker-mends` from `main` once brief 1 is on it. D2's brief holds word for word, with these added, in this order: D2a; **E2** (the place for an answer, for kinds 7, 8 and 9, and kind 8 with every place); D2b; D2c, with **E5** as its third part. Each step ends with the whole run and nothing else red.

At the end, with brief 2 landed: **87 passed, 0 failed, 23 pending,** exit 2 (83 and 27 if batch 4 is not yet on `main`). Over the 125 files: certain 737, against the 2020 export 50, warnings 2,044 unless D2a moves a grade; kind 8 still 12 faults; SGBV v1.0 still one `concept-id-malformed` for `concept needed`, now with every place, each answer's place as E2 has it. The report says how many places kind 8 gained and how many faults changed their closing sentence. Budget: 50 minutes and $7; two tries at one fix; stopping with some steps done and reported is a good outcome. **Stop,** beside D2's stops: when `fc24-shape` is red after E2 (say at which form and pointer); when any green check asks for a question's id on an answer's place.

### Brief 4: the recount

For the session that wrote the sorting's checks, on `form-checker-sorting-checks` with `main` merged in, once briefs 2 and 3 are on `main`. It edits only checks on the pending list, which have never been green on `main`, so nothing here is the owner's. Run the tool as it stands on `main` over the 125 files and bring every total the pending `fc24`, `fc31` and `fc32` checks hold up to date: 1,686 warnings becomes 2,044 unless brief 3 reports otherwise; the counts of forms with each result, the places, the shelves and the table's last line, from the run. Every figure changed is listed in a short page with its old and new value and the ruling that moved it. No green check is edited; no figure is taken from the sorting's branch. Budget: 25 minutes and $3. **Stop** if certain is not 737 or against the export not 50 without brief 3 having said so, or if a total would have to change in a check that is green.

### Brief 5: the sorting lands

For the sorting's builder, on `form-checker-sorting`, once brief 4 is on `main`. Merge `main` in, resolve `check.ts`, `print-check.ts`, `pending.json` and the how page yourself; the places for answers (E2) are shown as E2's part 4 has them. The data's half and the words' half as built, the words still waiting on the owner's answer to C8's question 1 where they did. At the end: **107 passed, 0 failed, 1 pending** (`fc-builds-line`), exit 2, the two `-before-sorting` checks deleted in the same change as their entries. Budget: 40 minutes and $6; two tries at one fix. **Stop** when a recounted total is not met (say the figure found; do not tune, and do not edit the check); when any check green on `main` turns red.

## For the owner's eye, at the fifth sitting

- **The one question is E1's,** above, with the recommendation yes.
- **Not a question:** C4's interface for `--server` was too narrow by the architect's own wording, and E3 widens it. The builder had flagged it with a note instead of guessing.

## Unsure, at the fifth sitting

- **Nothing was run.** That the sixth fault in `fc-one-finding-one-fault` and the second at `a` in `fc9-other-settings` are the shared concept of the two `number(…)` questions is read from the fixtures and from kind 5's rules, and agrees with the run reported; that the two changes turn both green was not tried. Brief 1 stops if they do not.
- **Whether kind 15 or the planted `rows` fault reads the dictionary's limits** for the concept was not looked at; the new concept is entered as a number with nothing more, as the made-up dictionary's own number is, so it should not matter.
- **E2's "nothing in the repository reads `where[].id` of an answer's place"** was read from the checks' file names and one search, not from every check.
- **E4 (a)'s "two or more"** is chosen so that a check with one lacked concept and nothing else would still pass; what `fc22-not-found` asks of the server was not read. Hence brief 2's stop.
- **E3:** whether the command can read a rule's concept out as surely as the reader does was not tried. Hence the leave to take it out.
- **The pass counts** are sums. The sorting's 107 supposes its 22 entries come off the list and two checks are deleted, as on its branch.

---

# Sixth sitting, 27 Dec 2026: a place for an answer, ruled again, because a green check reads the question's id there

The mends' builder stopped at E2 by brief 3's own stop, having built D2a and nothing of E2. This sitting read the check it named, `fc24-shape`, the checker's code that makes places, and every line of the checks that reads a place's `id` or `pointer`. It changes no code and no check, and ran nothing but a count over one file.

## In short

1. **E2 was wrong and is ruled again; no green check moves and nothing goes to the owner.** A place for an answer is the **question's own place, whole** (its pointer, id and label), with one new part, `answer`, that says which answer: `{ pointer: string; label?: string }`. There is no `answerOf` and no place without an `id` for an answer (F1).
2. **D2b's "every place"** is one place for each time the text is written, on a question or on an answer; two places are the same only when `pointer` and `answer.pointer` both agree (F2).
3. **Brief 3's remaining steps** are E2 as F1 has it, then D2b: **86 passed, 24 pending** from `main`'s 85 and 25, or 87 and 23 once D2c with E5 is on `main` (F3).
4. **Briefs 4 and 5 stand,** each with one sentence added (F4).

## F1. A place for an answer: the question's place, and which answer

**The case.** The green check `fc10-sgbv` (`engine/e2e/form-checker/checks/later-kinds.check.ts`, the test that begins at line 178; its lines 193 to 199) takes kind 7's one fault for `concept needed` in SGBV v1.0, against a dictionary with that concept taken out, and asks two things of its places: that there are 84, and that their `id`s, sorted, are the id of the naming question once for each time the text is written on it or on one of its answers. The file writes the text 84 times: 25 on questions and 59 on answers (counted again at this sitting; 13 questions write it more than once). E2 took the `id` off an answer's place, so 59 of the 84 would have none and the check turns red. The fifth sitting said nothing green asked for it; that was read from one search and was wrong, as its own "Unsure" allowed. The builder was right to stop.

**The ruling. The check is right, and E2 is changed.**

1. **A place for an answer is its question's place, unchanged:** `page`, `section`, `id`, `label` and `pointer` are all the question's, as written. It has one part more, **`answer: { pointer: string; label?: string }`**: the answer's own JSON pointer, and the answer's own label as written (absent if it has none). A place that is for the question itself has no `answer`.
2. **Where the checker cannot tell which answer in the file a model's answer is** (the two lists differ in length), the place is the question's place with no `answer`, as E2's part 2 had it and as the code does now.
3. **Kinds 7, 8 and 9 all make their answers' places so,** by one function; any later kind that places an answer uses the same. Kind 8 takes every place (D1's part 3).
4. _(Withdrawn by F5: nothing new is printed until the sorting lands, and the words then are F5's.)_ **In print,** as E2's part 4: `"<the answer's label>", an answer of "<the question's label>"`, with the question's id where a question's place prints its own. The words are unchanged; they are read from `answer.label` and the place's own `label`.
5. **`answerOf` is not built.** E2's parts 1, 3 and 4 and its line on checks are replaced by this; its part 2 stands.

_Reason._ E2's principle was that a place says what is at its pointer, and that holds here better than it did there: every part of the place is true of the question at its pointer, which is what `fc24-shape` asks, and the finer part has its own pointer and its own label, true of the answer. What E2 got wrong was which of the two the place is. A place has always been a question (or a page, a section, the file): `id` is what the reader of a report searches for, what `fc10-sgbv` counts, and what a dozen green checks use to pick out the faults that touch a question (`where.some((place) => place.id === …)`). A fault that sits on a question's answers touches that question; a place without the id would have dropped it from every such reading, in the checks and in any tool built the same way. Both green checks are then satisfied without either being read loosely: `fc24-shape` finds the question's id and label at the place's pointer, and `fc10-sgbv` finds 84 places with the questions' ids. No green check asks that an answer's place point at the answer: every green line that reads a place's `pointer` reads a question's (searched at this sitting, over `checks/` whole).

_What it gives up._ A tool that follows `pointer` alone lands on the question and not on the answer; it must read `answer.pointer` to go further. And the code changes the other way from what E2 expected: kind 7's places for answers today carry the answer's pointer with the question's id and label, so their `pointer` moves back to the question and the answer's goes into `answer`. Nothing green reads the old pointer. The interface still grows by one part, which the how page must say.

**Checks.** None changes. `fc10-sgbv` and `fc24-shape` stay green and are the two that guard this. The checks for the new part are the planting's to write (E6), to this ruling and not to E2.

## F2. D2b's "every place"

D2b's brief stands word for word. Its "one fault for each text with every place" is read so: **one place for each time the text is written,** on a question or on an answer. A question that writes it on itself and on two of its answers gives three places with the same `pointer` and `id`: one without `answer`, two with. **Two places are the same place only when their `pointer`s agree and their `answer.pointer`s agree** (both absent counts as agreeing); nothing that removes repeated places may compare less than that. Where F1's part 2 applies, the places that cannot be told apart are still one for each time the text is written, alike in every part; they are kept, not folded, so that the count of places is the count of times written. For `concept needed` in SGBV v1.0 that count is **84: 25 without `answer` and 59 with,** whichever kind holds the fault.

## F3. Brief 3, what remains

For the mends' builder, on `form-checker-mends` with `main` merged in first. D2a is on `main`. D2c with E5 is being built apart from this and is not this brief's. Two steps, in this order; each ends with the whole of `npm run check:form-checker` and nothing else red.

1. **E2, as F1 has it.** One function makes a place for an answer; kinds 7, 8 and 9 use it; kind 8 takes every place again. `FaultPlace` gains `answer`; the print reads it (F1's part 4); the how page says the new part in a sentence. No check turns green for this step and none turns red: **85 passed, 0 failed, 25 pending.**
2. **D2b,** word for word, with F2's reading of "every place". Green and off the list: `fc12-wrong-character`. **86 passed, 0 failed, 24 pending,** exit 2.

If D2c with E5 has landed on `main` before the last merge, the end is **87 passed, 0 failed, 23 pending.** `engine/README.md`'s figures follow the run.

Over the 125 files neither step adds or removes a fault or moves a grade: the totals of certain faults, faults against the 2020 export and warnings are what `main` gives at the start of step 1, to be written down before anything is changed and met again at the end; kind 8 is still 12 faults; SGBV v1.0 still has one `concept-id-malformed` for `concept needed`, now with 84 places, 59 of them with `answer`. The report says how many places kind 8 gained over all files.

Budget: 35 minutes and $5; two tries at one fix; stopping after step 1, reported, is a good outcome. **Stop,** beside D2's stops: when `fc10-sgbv` or `fc24-shape` is red after step 1 (say the form and the pointer); when any green check asks that an answer's place point at the answer, or that it have no `id`, or reads the printed line of an answer's place and is moved by step 1; when any total over the 125 files moves; when kind 8 is not 12.

## F4. Briefs 4 and 5

**Brief 4, the recount, stands,** with this added: places are counted from the run as F2 counts them, so two places that differ only in `answer` are two. Where a pending check tells places apart by page, section, id and rule alone, its author adds `answer.pointer` to what it compares or counts what the run gives by the check's own measure, and says which in the page of changed figures. It still waits for brief 3 and for D2c with E5.

**Brief 5, the sorting, stands,** with "E2's part 4" read as F1's part 4: the printed words are the same, read from `answer.label`. Whatever the sorting's code does to group or fold places keeps to F2. Its count of 107 and 1 is not moved by this sitting.

The order in E6's table is unchanged; step 3's row ends at 87 and 23 as it did.

## F5. What the words say for an answer's place: nothing new until the sorting lands

_Added later in the same sitting, after the builder built F1 and ran it. It replaces F1's part 4, the print's half of F3's step 1, and F4's sentence on brief 5._

**The case.** F3's step 1 stopped by its own stop. With F1's words printed, the green check `fc24-same-faults-before-sorting` (`engine/e2e/form-checker/checks/every-form.check.ts`, the test at line 466, its helper `placeSaid` at line 424) turns red: it asks that each printed `Where:` line be exactly the page, the section, `id <id>` (or the label where there is no id) and `at <the place's pointer>`, made from the data. The first difference was in the critical assessment form v1.0, at `reactionToLight`. With the print left as it is and F1's data otherwise, the builder's run is green throughout: `fc10-sgbv` and `fc24-shape` green; 737 certain, 50 against the export, 2,044 warnings; kind 8 still 12 faults, SGBV's with 84 places, 59 of them with `answer`; kind 8 gained 83 places over all files. F1's "Unsure" had named this very risk; it should have been read, and was not.

**The ruling, now: the print is not changed.** An answer's place is printed as its question's place, by the code as it stands: page, section, `id`, `at` the question's pointer. `answer` is in the data and not in the words. A question that names the text on itself and on two answers prints the same `Where:` line three times, which is what the check asks (one line for each place of the data). F1's part 4 is withdrawn until the sorting lands.

_Reason._ The check is green and says in so many words what a `Where:` line is; the owner has already agreed that it holds until the sorting and is then replaced, so there is nothing to ask him and nothing to hurry. Every printed line stays true: the fault is on that question, at that pointer. _What it gives up, said plainly:_ for kinds 7 and 9 the words today end at the answer's pointer, and from this step until the sorting they end at the question's; a reader of the words must look among the question's answers for the text the `What:` sentence names, or read the data, which has `answer.pointer`. No green check and no count over the 125 files sees the difference (the builder's run). Lines that repeat look odd; they are counted right.

**The ruling, once the sorting lands.** A `Where:` line for a place with `answer` is the question's line as now, with one part added at the end: `, answer "<answer.label>" at <answer.pointer>`, or `, answer at <answer.pointer>` where the answer has no label. So: `page "…", section "…", id reactionToLight, at /pages/1/sections/5/questions/3, answer "Fixed (Right eye)" at /pages/1/sections/5/questions/3/questionOptions/answers/5`. A place without `answer` prints as now. This replaces the wording of E2's part 4: the line stays the question's line whole, so anything that reads the old four parts still finds them, and both pointers are said.

- **Brief 4** (whose author may edit pending checks) makes the pending `fc24-same-faults` ask for this line. It does so with a helper of the pending check's own: **`placeSaid` as the green `fc24-same-faults-before-sorting` uses it is not touched,** nor anything else that check reads. Until brief 5 the pending check is red for this among its other reasons, as it is today.
- **Brief 5** prints the line in the same change that turns `fc24-same-faults` green and deletes `fc24-same-faults-before-sorting`. Not before: a branch that prints it while the before-sorting check stands is red.

**F3, as it now reads.** Step 1 is F1's parts 1, 2, 3 and 5 with `print-check.ts` unchanged; the how page says the new part of a place and that the words do not yet show it. The builder's run above is step 1 done, if nothing else was changed. Step 2 is D2b as before. With D2c and E5 now on `main` (86 passed, 23 pending), step 1 ends where `main` stands and step 2 ends **one more passed and one fewer pending: 87 and 22,** exit 2; the totals 737, 50 and 2,044 and kind 8's 12 are to be met again at the end.

## For the owner's eye, at the sixth sitting

- **No question.** A check that was green would have turned red under the fifth sitting's ruling; the ruling was changed, not the check.
- **What changed in substance:** in the report's data an answer's place keeps its question's id and pointer, and names the answer in a part of its own. The printed report reads as the fifth sitting said it would.

## Unsure, at the sixth sitting

- **Nothing was run** but a count of `concept needed` in the SGBV file (25 and 59). That step 1 leaves every check as it is was read from the checks, not tried.
- **The search for a green check that reads an answer's pointer** covered `engine/e2e/form-checker/checks/` for `pointer`, `answers/` and `.id`; a check that reaches a place some other way, or a check of the printed text that happens to hold an answer's place, would not have been seen. Hence step 1's stops.
- **The totals over the 125 files** are not restated as figures here, because D2a's effect on the warnings was not read at this sitting; the builder writes them down from `main` before step 1.
- **86 and 24** is a sum from the 85 and 25 given, supposing `fc12-wrong-character` is the one check D2b turns green and `fc18-count-said` the one D2c does.
- **Kind 9's places for answers** were not looked at beyond the fifth sitting's word that they are made the same way.
