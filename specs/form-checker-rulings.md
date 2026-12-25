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
