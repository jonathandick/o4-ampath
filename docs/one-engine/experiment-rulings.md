# The experiment "one engine, two dialects": the architect's rulings, and the builder's brief

27 Dec 2026. One sitting by the forms engine's architect, on the five questions of
`docs/one-engine/experiment-checks.md`. Rulings and a brief only: no code was written, no check
was edited, nothing of the engine was changed. Read for it: the design
(`docs/design/one-engine-many-schemas.md`), the checks' page whole, `pending.json`, the checks
and their judges, the five demo forms where the questions touch them, and of the engine the
generated key table, the model's closed lists and the table of helpers. The measure's command
was run once and printed what the checks' page says: 2 of 5, 88 held, 8 / 83 / 34, nothing of
AMPATH's moved.

Every ruling has its reason, so that it can be overturned.

## In short

- **The prediction becomes 3 of 5, not 4.** The mental health form stays held, by exactly two
  entries: its two scores call `calcPHQ9Score`, and no definition of that score is in any source
  this project has read.
- **What a form writes for every intent (`"*"`) is acted on.** It is a re-spelling of plain
  keys. A form is never opened with its required questions silently not required.
- **Named intents are reported, never held.** A form is read here as its intent `"*"`.
- **Patient identifier, programme `meta`, post-submission action and comment are held**, each
  named "not carried", in the cookbook only.
- **The names suit.** Two are added: where the kinds of question a dialect adds are kept, and
  what an unknown mark does.
- **The stop is restated over the 27 lines the command prints today**, and a second stop is
  written down: a new kind of question never reaches AMPATH's table.
- **Six pending checks have a figure restated, and three green checks that test the judges
  follow them.** A checks sitting makes those changes before the builder starts. The builder
  never does.

## The five rulings

### 1. `calcPHQ9Score` does not join. The prediction becomes 3 of 5

The design itself says the helper is not among the O3 engine's own: a site adds it by
registering it. So there is no public definition to take. The rule of the design's part 4 is
that a helper is on a list in this repository, written and checked here, or it is "not carried".
A depression score that nobody here has defined cannot be written and checked. Typing it as a
helper so that the form "opens" would be a score on a list with no meaning behind it, and the
next sitting would find it there and trust it.

So in the experiment the two rules that call it are held, each named "not carried", and the
mental health form is held by those two entries and by nothing else. That last part is what
keeps the experiment honest about the form: every key of it must still be classed, and its
other 17 entries held today must all go.

When step 2 of the design is reached, the helper needs a definition written here: which answer
scores 0, 1, 2 and 3, by concept, and what an unanswered question does to the total. That is a
clinical statement and belongs to somebody who can sign it, not to a builder.

`calcEDD` joins, as the design says. Its meaning here: the date 280 days after the date given;
no date gives no date. It joins the vocabulary both dialects use (no AMPATH form calls it, and
`fd-never-guessed` allows for it). The builder writes one unit test of that meaning. It still
must be checked by a person before any O3 form is filled in, as the checks' page says.

### 2. Behaviours written for every intent are acted on

The mental health form writes its required questions, a page's hide rule, two read-only scores
and its date limits inside `behaviours`, under the intent `"*"`, and nowhere else. Reported and
not acted on, a clinician would be shown a form with nothing required, a page that never hides
and two scores open to typing, and a line in a report that the clinician never sees. That is
worse than a form held. It is the one outcome the design's part 4 rules out by name: nothing
passed over in silence.

`"*"` means every intent. A behaviour written for every intent is the plain key spelled another
way: `behaviours: [{ intent: "*", required: "true" }]` on a question says what
`required: "true"` on the question says. That is the design's first class, the same thing
spelled differently, and a key table is the place for it. So:

- **An entry for `"*"` is acted on.** Each key in it is read as if it were written on the
  question or the page itself, through the row that key has there. It is not reported: nothing
  was left out.
- **If a key inside it cannot be acted on, the entry is treated as that key would be at its
  plain place:** held if it would be held there, reported if it would be reported there. An
  entry for `"*"` is never dropped whole and never dropped quietly.
- **If acting on `"*"` cannot be done without a change the stop forbids, it counts against the
  stop** and the form is held. It does not open on the weaker reading.

Under this ruling the form "would open whole" means what a clinician would take it to mean.

### 3. Named intents are reported, and a form is read as its intent `"*"`

The engine here has no way to be told an intent, and the design does not ask for one. So every
form is read as opened under `"*"`: the question's own keys, with any `"*"` entry laid over
them.

- **An entry for a named intent** (the cookbook's `COOKBOOK_BASELINE` and `COOKBOOK_FOLLOWUP`
  on one question) is not acted on and is reported: the words "not carried", the place in
  `where.key`, the intent's name in quotes. The form is not held for it. What the clinician is
  shown is the form as its author wrote it for "all", which the cookbook itself offers as an
  intent. Nothing the author asked for under that reading is missing.
- **`availableIntents`** is reported once wherever it stands, the same way: intents are "not
  carried", the form is read as `"*"`. It is reported in the mental health form too, which
  names only `"*"`, so that the table has one answer for the key.
- **A form whose `availableIntents` does not offer `"*"`** has no reading here and is held.
  None of the five is such a form; this is the rule, and no check holds it yet.

So intents leave the held entries. Part 5 of the design counted them there and part 4 called
them reported; part 4 stands.

### 4. Patient identifier, programme `meta`, post-submission action and comment are held

Each of the four changes what is saved: an identifier not written to the patient, an enrolment
not made, a comment not kept. A form opened without them loses something its author asked for,
so reporting is not enough. And the experiment has no save: giving them a way of saving now
would be a name on a closed list with nothing behind it. The design puts all four in its step 2. Until then, by the second sentence of part 4, what the model cannot hold holds the form.

So in the cookbook these may be held, each named "not carried":

| Feature                | The entries it may hold                                         |
| ---------------------- | --------------------------------------------------------------- |
| The widget             | `extensionId`, `extensionSlotName`, the kind `extension-widget` |
| The content switcher   | the kind `content-switcher`                                     |
| Patient identifier     | `type: "patientIdentifier"`, `questionOptions.identifierType`   |
| Programme `meta`       | `meta`                                                          |
| Post-submission action | `postSubmissionActions`                                         |
| Comment on an answer   | `questionOptions.showComment`                                   |

That is nine entries at most, inside the twelve. Nothing else may be held in the cookbook: a
seventh feature held there is the prediction not met, to be reported, not a row to add to this
list. Intents are told in the cookbook by report (ruling 3).

### 5. The names

They suit, all four: the mark `{ dialect: 'o3' | 'ampath' }` with no mark meaning AMPATH's;
`report.dialect`; `KEY_TABLES: { ampath, o3 }` with `KEY_TABLE` still AMPATH's; the words "not
carried", the place in `where.key`, the key or refused value in quotes or backticks. Added:

- **An unknown mark throws**, with the mark in double quotes in the message; the empty text is
  an unknown mark. Not a held report, since a held report needs a cause and the list of causes
  is closed.
- **"Not carried" entries use the causes there are** (a key, a kind, a rule: H1, H2, H4, and
  the reported cause that "read, not acted on" keys use today). No new cause.
- **`QUESTION_KINDS` does not grow.** It is AMPATH's list, and a green check of the core suite
  refuses a new name in it. A kind the model gains is written in a second closed list beside it,
  `MORE_QUESTION_KINDS`; the model's kind is one of either list. Which words a dialect may write
  for `rendering` is that dialect's matter: AMPATH's accepts exactly `QUESTION_KINDS`, as today;
  the O3 table says which it accepts. The name says nothing of a dialect on purpose, so that the
  model still names no schema.
- **The O3 table is written by hand in its own file** beside the generated one. A shared key's
  row is AMPATH's own row, taken, not copied: that is "written once". The generated file and the
  spec it is generated from are not touched. A shared key whose O3 row differs says why in
  `differs` (the lower-case `readonly` will be one).

### 6. `isDateBefore` joins, for the O3 dialect only (added later on 27 Dec 2026)

Found by the checks' author after ruling 2: the mental health form's date question holds, inside
its `"*"` entry, a validator `isDateBefore(myValue, '1980-01-01')`. The helper is not in the
vocabulary. Once `"*"` is acted on, the form would be held by three entries, not two, and
figures 3 and 8 below could not be met.

It cannot join the vocabulary both dialects use. Two of AMPATH's forms call it and are held for
it today, in four entries; those would move, and that is stop B. Whether AMPATH's forms get it
is a decision about AMPATH's forms, for another day.

It joins for the O3 dialect, the way a kind of question does: a second closed list beside the
helpers, `MORE_HELPERS`, which a rule may call only when the table in use says so. The O3 table
says so; AMPATH's does not, and an AMPATH form that calls it is held exactly as today. Unlike
`calcPHQ9Score`, its meaning is not in doubt and can be written and checked here:

- **Yes when the first date is a calendar day strictly before the second.** The same day is no.
  The time of day is not looked at.
- **The second may be a date, or a text written year-month-day** (`'1980-01-01'`). A text written
  in the rule that is not such a date holds the rule when the form is read.
- **If either is empty, no.** So as a validator it never refuses an empty answer; whether an
  answer is needed is `required`'s matter.

The builder writes one unit test of each of the three. **It counts as one of the 8 of stop A,**
since it is an edit under `rules/`, and the report names it. If two tries do not make it work,
it is left out: the form is then held by three entries, figures 3 and 8 are not met, and that
is reported, not worked round.

**No check line follows this ruling.** Figures 3 and 8 stand as written and now need it.
`fd-ampath-findings` already turns red if the helper reaches AMPATH's forms. One label of the
command changes, words only, made by the checks' author: line 56 of
`engine/harness/form-dialects-measure.mjs`, "Each the widget, the content switcher or intents",
becomes "Held only by the features ruled, intents only reported".

## The prediction, restated in figures a command prints

With the caller's mark `o3`, the five demo forms, the made-up dictionary:

1. **3 of 5 would open whole:** ward admission, surgery, the cookbook's library. Today 2.
2. **2 are held: the cookbook and the mental health form.**
3. **The mental health form is held by exactly 2 entries,** both the rule that calls
   `calcPHQ9Score`, at `phq2Score` and `phq9TotalScore`. Today 19.
4. **The cookbook is held by 12 entries or fewer,** every one belonging to one of the six
   features of ruling 4's table. Today 66.
5. **So 14 or fewer entries held in all, and none in the other three forms.** Today 88.
6. **Every held entry says "not carried"** and names its key and what was refused.
7. **Intents are reported and never held:** in the cookbook, the named-intent entry of
   `eligibilityScreen` and `availableIntents`; in the mental health form, `availableIntents`
   once, and none of its 13 places with `behaviours`.
8. **The 13 places are acted on:** a copy of the mental health form with its two score rules
   taken out opens whole, and gives the same model as that copy with every `"*"` entry's keys
   written on the question or page itself, and not the same model as that copy with the
   `behaviours` removed.
9. **AMPATH's census prints 8, 83 and 34, and not one finding of its 125 forms has changed.**

## The stop, restated

The sitting stops and reports, and builds no further, if any of these is so:

- **A. The model is not schema-free.** The command prints 27 different lines of keys today: 25
  keys no row accepts, and 2 whose value is refused (`type`, `required`). Seven of them are
  ruled "not carried" above and cannot count (`extensionId`, `extensionSlotName`,
  `identifierType`, `showComment`, `postSubmissionActions`, `meta`, and the value
  `type: "patientIdentifier"`). Of the other 20, **if more than 8 cannot be given an honest
  class without a change to the model, stop.** A change to the model is: any edit to
  `packages/forms/src/model/model.ts` other than a name added to `MORE_QUESTION_KINDS` or to
  `SAVE_WAYS`; or any edit under `rules/`, `state/` or `save/` other than `calcEDD`. (`isDateBefore`, ruling 6, is such an
  edit and counts as one.) A new
  optional setting on a question counts as one. The builder counts as the work goes and lists
  each key counted, with the change it needed. Eight or fewer is not a stop, and is reported
  the same way.
- **B. AMPATH moved.** The census is not 8, 83, 34, or `fd-ampath-findings`, `fd-no-leak`,
  `fd-ampath-files` or `fd-never-guessed` is red. This includes the case the checks' page found:
  a kind of question added for everybody. No new kind reaches AMPATH's table.
- **C. A green check went red and two tries did not mend it:** one of the 17 of this suite, or
  any check of the core suite other than its one known red.
- **D. A pending check can be made green only by editing it,** or by editing a judge, a kept
  file or `pending.json` beyond deleting an entry whose check now passes.

The design's "8 of the 23" is replaced by A. The 23 was not reproduced; the 27 is printed.

## The checks: which stand, and which line follows a restated figure

None of the 14 pending checks has ever been green, so a figure one holds is the architect's to
restate. **The changes below are made by the checks' author or a checks sitting, in one commit,
before the builder starts. The builder changes no line of any check, judge or kept file.** Ids
are kept as they are, though `four`, `twelve` and `three` no longer say the figure: an id is a
name, and `pending.json` and the pages use it.

| Check                  | Ruling             | What changes, and why                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ---------------------- | ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `fd-open-four`         | follows ruling 1   | `support/measure.ts` line 32, `PREDICTED.open`: 4 becomes 3. Lines 52 to 61, `judgeOpen`, line 57: a form should open unless it is the cookbook or the mental health form. Title, `checks/measure.check.ts` line 71                                                                                                                                                                                                                                 |
| `fd-held-twelve`       | follows ruling 1   | `support/measure.ts` lines 63 to 71, `judgeHeld`: 12 or fewer in the cookbook (line 32, `heldAtMost`, stays 12 and is the cookbook's); exactly 2 in the mental health form, both cause H4 at `phq2Score` and `phq9TotalScore`; none elsewhere (line 69). Title, `checks/measure.check.ts` line 79                                                                                                                                                   |
| `fd-three-features`    | follows 3 and 4    | `support/measure.ts` lines 90 to 99: the features that may hold are the six of ruling 4's table (told apart by the key or value named, not only by the question's drawing), and in the mental health form the helper not on the list. An intents entry held is wrong (line 94). Lines 100 to 112, `judgeFeatures`: each of the six is told in the cookbook by a held entry, and intents by a reported one. Title, `checks/measure.check.ts` line 95 |
| `fd-intents-told`      | follows 1, 2 and 3 | `checks/measure.check.ts` lines 105 to 121. Lines 119 and 121 go: the 13 places are no longer reported, and the form no longer opens. In their place, figures 3, 7 and 8 of the restated prediction. Line 120 (`availableIntents` told once) stands                                                                                                                                                                                                 |
| `fd-held-named`        | stands             | It already covers the two entries of the mental health form: they too say "not carried" and quote the helper                                                                                                                                                                                                                                                                                                                                        |
| `fd-calcedd`           | stands             |                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `fd-every-key-classed` | stands             | The keys inside `behaviours` need rows of their own now, since `behaviours` is acted on; the judge already asks that                                                                                                                                                                                                                                                                                                                                |
| `fd-shared-rows`       | stands             |                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `fd-ampath-table-kept` | stands             |                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `fd-table-and-reader`  | stands             | So `behaviours` and `availableIntents` are not classed `notCarried` in the table: the first is acted on, the second read and not acted on, reported                                                                                                                                                                                                                                                                                                 |
| `fd-mark-said`         | stands             |                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `fd-mark-unknown`      | stands             | It accepts a throw that quotes the mark                                                                                                                                                                                                                                                                                                                                                                                                             |
| `fd-ampath-spelling`   | stands             |                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `fd-o3-kind`           | stands             |                                                                                                                                                                                                                                                                                                                                                                                                                                                     |

**Three green checks follow their judges, and this page allows it.** `fd-judge-open`,
`fd-judge-held` and `fd-judge-features` (`checks/judges.check.ts`, lines 40 to 110) test the
judges with made-up results, never the engine. When a judge's figure is restated, its made-up
right result and its planted faults are restated in the same commit, and each must again refuse
a fault: a fourth form open, a thirteenth entry in the cookbook, a third in the mental health
form, an entry in a third form, a seventh feature, intents held, a feature told nowhere. No
other green check changes. `PREDICTED.ampath` does not change.

**With them, the words only:** the command's lines that print "Predicted 4", "Predicted 12 or
fewer, all in the cookbook" and "none of the three" (`engine/harness/form-dialects-measure.mjs`,
lines 33, 50 and 52); the `needs` lines of the four changed checks in `pending.json`; and the
checks' page, its table of pending checks and its count, which stays 17 green and 14 pending.

After that commit: 17 pass, 14 pending, all 14 red, exit codes as today.

## The builder's brief: "the O3 key table"

**For** a builder of the ordinary kind. **One sitting, 90 minutes, $14.** Two tries at any one
fix; if the second fails, stop at that point and report. Work on a new branch from main, taken
after the checks sitting's commit above is on main. If that commit is not there (the command
still prints "Predicted 4"), do not start: say so.

**Read first:** this page whole; the checks' page; `pending.json`; the design's parts 4 and 5.

**Build, in this order, running `npm run check:form-dialects` after each:**

1. **The mark.** `readForm(text, dictionary, { dialect })`; no mark is AMPATH's, exactly as
   today; an unknown mark throws, quoting it. `report.dialect`.
2. **The two tables.** `KEY_TABLES: { ampath, o3 }`; `KEY_TABLE` is still AMPATH's, untouched
   and still generated. The O3 table in its own hand-written file, shared rows taken from
   AMPATH's, `differs` where a shared key's row is not the same.
3. **A class and a reason for every key of the five forms,** `actedOn`, `notActedOn` or
   `notCarried`. To choose between the last two: if leaving the key out could let a record be
   saved that the form's author forbade, or show or save something other than what was written,
   it is `notCarried` and holds the form; if it only withholds a convenience or a way of
   drawing, it is `notActedOn` and reported. The reasons are read by a person afterwards; write
   them to be read.
4. **"Not carried"** in the words of every entry the O3 table refuses, with the key's place and
   the key or value quoted. The six features of ruling 4, and nothing else, hold the cookbook.
5. **Behaviours** by rulings 2 and 3: `"*"` acted on through the plain keys' rows; a named
   intent reported; `availableIntents` reported once.
6. **Kinds of question the O3 dialect has** (`markdown`, `toggle`, `fixed-value`,
   `checkbox-searchable`) in `MORE_QUESTION_KINDS`, accepted by the O3 table only. No screen
   for them.
7. **`calcEDD`** in the vocabulary, with its meaning from ruling 1 and one unit test.
   **`isDateBefore`** in `MORE_HELPERS`, for the O3 table only, by ruling 6, with its three unit
   tests; it is counted in the stop.
   `calcPHQ9Score` is not added: its two rules are held, "not carried".
8. **`pending.json`:** as each check goes green, delete its entry and nothing else.

**Do not:** edit any check, judge, `ampath-findings.json`, `forms-sha256.json`, the five forms,
the made-up dictionary, the generated key table or the spec it comes from; add an entry to
`pending.json`; run Prettier over `e2e/form-dialects/forms/`; touch the screen
(`forms-ui`), the save plan or the state beyond `calcEDD` and `isDateBefore`; add a cause to the closed lists; build
anything of the design's steps 1 to 5.

**Stop and report at once** on any of A, B, C or D above. A stop is a result of the experiment
and is worth what a pass is worth. Do not look for a way round one.

**What must be green at the end, each run by you and its last lines put in the report:**

- `npm run check:form-dialects`: the 17 that are green today, still green, and each of the 14
  either green with its entry deleted or red with its entry kept. Exit code 0 only if all 14
  went.
- `npm run --silent forms:dialects`: AMPATH's census 8, 83, 34; findings that moved, 0.
- `npm run check:forms`, the engine's core suite: nothing red but its one known red,
  `s5-4f-date-rules-of-open-forms`.
- The package's own unit tests, the type check, the linter and Prettier, as `engine/README.md`
  gives them; and `./check guard` from the repository's root.

**Report, in this order:**

1. The command's last block, "The measure", as printed.
2. For each of the nine figures of the restated prediction: met or not met, with the figure.
3. The stop's count: which of the 20 keys needed a change to the model, and what change. Say
   "none" if none.
4. The O3 table's size: rows acted on, not acted on, not carried; how many are shared rows; each
   row that `differs`, with its reason.
5. Every edit to `model.ts`, line by line.
6. Each pending check: green and deleted, or red and kept with the reason.
7. Anything a ruling here did not foresee, as a question, not as a decision taken.
8. Time and money spent.

## What is the owner's

- **The experiment's measure of success is now 3 of 5, not 4.** An example of what that means: a
  neighbouring programme's depression screening form, written for the O3 engine, would be read
  here key for key, and then held with two lines saying its score is worked out by a helper this
  engine does not carry. It would not open until someone clinical has said which answer scores
  what. If the owner would rather the experiment were judged at 4, the way is to supply that
  definition, not to open the form without it.
- **One short checks sitting is added before the builder,** to restate the lines above: about 20
  minutes and $3, which takes the experiment from about $25 to about $28. The design's $25 did
  not foresee it.

## What I am unsure of

- **What the O3 engine does with `"*"` when a form is opened with no intent at all.** Its source
  was not read in this sitting. Ruling 2 goes by what the form's author plainly meant. If that
  engine ignores `"*"` without an intent, the mental health form is looser there than here, and
  that is a finding about that engine, not a reason to loosen this one.
- **Whether 280 days is how every site means `calcEDD`.** It is the common rule; it is typed and
  unit-tested here and proven against nothing.
- **Whether twelve is enough for the cookbook.** Nine are foreseen. A form option, a file's
  allowed types or a diagnosis may turn out to change what is saved; then the count or the
  feature check fails, and that is the experiment speaking.
- **The stop's line between a setting and a model change is strict on purpose.** It may count a
  harmless new setting against the model. Eight is the room left for that.

## The experiment's result

27 Dec 2026, a later sitting by the architect, after the builder finished. Read: the builder's
branch `o3-dialect-experiment-build` at `4bc51e7`, whole where it touches the model and the
rules, the O3 table whole, and every changed line of the reader. The measure's command was run
on that branch and printed what the builder reported. The three suites were run by the
coordinating sitting on that branch merged with main, not by this one: the experiment's checks
31 passed; the core suite 699 passed and its one known red; the form checker's 86 passed and 23
pending. Nothing was built or edited in this sitting but this section.

### What was measured

| Figure                                  | Predicted                          | Printed                                  |
| --------------------------------------- | ---------------------------------- | ---------------------------------------- |
| Would open whole, of 5                  | 3                                  | 3: ward admission, surgery, the library  |
| Held in the cookbook                    | 12 or fewer, the six features only | 9: all six features, nothing else        |
| Held in the mental health form          | exactly 2, the score's helper      | 2                                        |
| Held elsewhere                          | 0                                  | 0                                        |
| Each held entry says "not carried"      | all                                | all 11                                   |
| AMPATH's census                         | 8, 83, 34                          | 8, 83, 34                                |
| AMPATH's findings that moved            | 0                                  | 0                                        |
| Stop A: keys that needed a model change | stop above 8 (of 20)               | 6: five new settings, and `isDateBefore` |

No stop was met. The model has three edits: the second list of kinds, the kind of a question
widened to either list, and five optional settings (`words`, `toggleLabels`, `locationTag`,
`diagnosisFrom`, `fileTypes`). Nothing under `state/` or `save/` changed. Under `rules/`: two
helpers, and a way for a reading to allow a helper the shared vocabulary does not have. How a
rule is typed and run did not change.

### The builder's five questions

**(a) Four kinds and five settings are in the model and classed "acted on", and no screen draws
them and no save applies them. Is "3 of 5 open" then a true figure?** It is true, for a reason
worth stating: **none of the three forms that open uses any of the nine.** Ward admission and
surgery opened before the experiment through AMPATH's table. The library was held for `step`
alone, which is now reported. All nine live in the two forms that are held. So the figure
claims nothing about them.

The class is another matter. "Acted on" for these nine is true of the reader and the model and
of nothing after them. AMPATH's own table has carried rows like that before (classed acted on,
with a note saying from which sprint they act), and the brief asked for the kinds without a
screen, so the builder did what was asked. But a table that says "acted on" where nothing acts
can be believed by the next reader. Two things follow, the first now and the second not now:

- _Before the branch goes on main, words only:_ the note of each of the nine rows says plainly
  that the key is held in the model and that nothing draws or applies it yet. Several already
  do.
- _Before any O3 form is offered to a screen:_ a form that holds any of the nine is entered in
  the report's list of what is not built, so that its state is "not judged" and never "would
  open whole". The engine has that list already, for exactly this. It was not asked of the
  builder, it would change one check, and it is not to be built now.

Nothing can reach a screen today: the screen and the checker read with no mark, and only the
experiment's checks and its command give one.

**(b) A fixed-value question is not read-only.** It should be: its answer is the one written,
and nobody types it. The model does not say so today. It harms nothing while no screen draws the
kind. It joins the list below; it is not mended now.

**(c) A `"*"` entry replaces a plain key of the same name, the list of validators included.**
That is what ruling 3 says ("laid over"), and it stands. One thing is missing: where an entry
replaces a key the question also writes plainly, the plain one is dropped without a word. None
of the five forms does this, so nothing was dropped in the measure. The rule for later: the
replaced key is reported. It joins the list.

**(d) The O3 table has rows only for what the five forms use.** As the design asked, and it is
safe in the direction that matters: a key with no row holds the form, so a sixth form is held,
never misread. But the 121 rows are the five forms' keys, not the O3 schema. Nobody should say
from this that the engine reads the O3 dialect. It reads five forms of it.

**(e) The README's figures.** They change with the branch: the experiment's checks print 31
passed and none pending, exit code 0. The checks' page gets one dated line at its head saying
the same and that all 14 pending checks went green. Words only.

### Was the prediction met honestly?

**Yes.** Every figure is printed by a command and was printed again in this sitting; no check,
judge or kept file was edited by the builder; AMPATH's findings are the same, cause, place and
words. Four things a reader should know beside the figures, none of which unmakes them:

- **The prediction was restated before it was met.** It was 4 of 5 and became 3, and the held
  features became six, in rulings written before the builder started and for reasons given
  there. Met against the first wording, it would have failed on the mental health form.
- **The margin on the stop was two.** Six keys of twenty needed a change to the model; the stop
  was above eight. Five of the six are settings that only hold a value for a screen to use
  later, which is the mildest kind of change. Still, it is 6, not 1.
- **One reading is fitted to the one form that uses it.** `required` written as a rule is read
  only where it says that one coded question's answer is one concept, which is the cookbook's
  single use. Any other such rule holds the form, so nothing is misread; but the next form will
  likely be held there.
- **The experiment measured the reader and the model, as designed.** It says nothing of the
  screen, of saving or of reading back, where four new kinds of question cost what a kind costs.

### What it says about the design's recommendation

The recommendation was one model, and a key table for each dialect. **The experiment supports
the first half firmly and the second half in part.**

- _One model: held._ Five forms written for another engine were read into the model AMPATH's
  forms use, with three edits to it, none to how rules are typed or run, and none to state or
  save. The failure the design named in advance (the model is not as schema-free as it reads)
  did not happen.
- _A table for each dialect: not a table alone._ The design said that what ties the engine to
  AMPATH's dialect is one generated table of keys. That was optimistic. The table chooses what
  is read, reported and refused, and the shared rows are written once, as predicted. But each
  key the O3 dialect has of its own also needed code in the reader, and the reader now asks
  which dialect it is reading in about fifteen places. The honest name for what was built is one
  model, and a reader that branches by dialect, with a table for each. That is still alternative
  (a) and still cheaper than any other; it means a new dialect's key costs a row and some reader
  code, not a row.
- _Nothing passed over in silence: held, with the two gaps named above_ ((a) and (c)), both
  outside the five forms.
- _AMPATH pays nothing: held._ Not a finding of its 125 forms moved, and a new kind or helper
  cannot reach its table.

The recommendation stands. Its cost for the steps after is as predicted or a little more, since
each step will meet reader code as well as rows.

### What becomes of the branch

**It goes on main after two changes of words, and with one rule.**

1. The notes of the nine rows, as under (a).
2. The README's figures and the dated line on the checks' page, as under (e).

Both are words; whoever merges may make them, and the experiment's checks must print 31 passed
afterwards.

The rule: **AMPATH's work comes first.** The reader on main will go on changing for AMPATH's
forms in use. If such a change turns red a check of this experiment that reads O3 forms, that
work does not stop for it and does not mend it: it reports it, and a checks sitting returns that
check to the pending list. The checks that guard AMPATH (`fd-ampath-…`, `fd-no-leak`,
`fd-never-guessed`) are different: they are red only if AMPATH moved, and are mended like any
other.

Why main and not a branch kept aside: the reader is the file AMPATH's sprints change most, so a
branch of 300 changed lines in it would not merge in a month; left aside, main would also keep
14 checks pending for work that is done. On main, the 31 checks keep the proof that the second
dialect costs AMPATH nothing, each time anything changes.

### Left undone, by decision

Nothing follows the experiment until AMPATH's forms in use are done. So this is a list and not
a plan. It is what the first sitting of any later step inherits, before an O3 form is offered to
a screen or filled in:

- the nine kinds and settings entered as not built, so that a form using them is "not judged";
- a fixed-value question read-only;
- a plain key replaced by a `"*"` entry reported;
- `required` written as a rule, read beyond the one shape;
- what the O3 engine itself does with `"*"` when no intent is given, read from its source;
- `calcEDD` and `isDateBefore` checked by a person against that engine;
- a definition of `calcPHQ9Score` from somebody clinical;
- rows for the keys of whatever form is actually wanted, since the table has only five forms'.

### For the owner, in plain words

The experiment asked whether the engine built for AMPATH's forms could also read forms written
for the O3 engine without being rebuilt and without disturbing AMPATH. The answer is yes, as far
as reading goes. Of five public demo forms, three are now read whole, and the other two are
turned away with their reasons named. For example, the depression screening form is read
question for question, its required answers and its hidden page understood, and it is then held
with two lines saying its score is worked out by a helper nobody has defined for us; the
cookbook is held for six named things, such as a part of another program drawn inside the form
and an enrolment made after saving. Not one of AMPATH's 125 forms reads differently than it did
this morning. What the experiment did not show is anyone filling in such a form: four kinds of
question it now understands (a block of text, a switch, a fixed answer, a searchable tick list)
are not yet drawn by any screen, and it was a little more work in the reader than the design
foresaw. The design's choice holds. Nothing more is proposed; the work goes back to AMPATH's
forms in use.
