# The checks of the experiment "one engine, two dialects"

**27 Dec 2026, after the build: all 14 pending checks went green; `npm run check:form-dialects` prints 31 passed and none pending, exit code 0. The figures below are those of the day before anything was built.**

**The same day, later: four of the 31 are retired as checks and are figures now** (`fd-open-four`, `fd-held-twelve`, `fd-ampath-census`, `fd-ampath-findings`), and two are trimmed (`fd-never-guessed`, `fd-no-leak`), so 27 pass. `docs/checks-retired-as-figures.md` says what each said and what is kept; `npm run figures` prints the figures. This page is as it was written before that.

27 Dec 2026. Written by a checks sitting from the words of `docs/design/one-engine-many-schemas.md`, part 5, before anything of the experiment is built. The reader's and the model's code were not read; three lines of the generated key table were, to plant a fault. No existing check was edited, and nothing of the engine was changed.

**The measure today, printed by the command: 2 of the 5 demo forms would open whole, 88 entries held (64 keys, 21 kinds, 3 rules), none named "not carried"; AMPATH's census 8, 83, 34, no finding moved.**

**Two parts of the prediction cannot both be met as the design is written, so the builder needs the architect's answers to questions 1 and 2 first.**

## Running them

From `engine/`, after `npm ci --ignore-scripts`. No Docker, no browser, no network; about ten seconds.

```sh
npm run check:form-dialects                                    # 17 passed, 14 pending; exit code 2
CHECK_FORM_DIALECTS_ONLY=pending npm run check:form-dialects   # the 14, all red today; exit code 1
npm run --silent forms:dialects                                # prints the measure
```

The command ends 0 whenever it could measure: it prints "met" or "NOT met" and the checks judge.

| Where                                      | What                                                                                               |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| `engine/e2e/form-dialects/forms/`          | The five demo forms, byte for byte; `SOURCE.md` names the repository and commit                    |
| `…/made-up-dictionary.json`                | 87 made-up entries: every concept the forms and the worked example name. Written by a script there |
| `…/worked-example.json`                    | The design's cough screen, with made-up identifiers                                                |
| `…/ampath-findings.json`                   | Every finding of AMPATH's 125 forms today, at `c6f266b`: its cause and a digest of place and words |
| `…/pending.json`                           | The 14 pending checks, each with what it waits for and why it is red                               |
| `engine/harness/form-dialects-measure.mjs` | The command. It and the checks use the same functions (`support/measure.ts`)                       |

`ampath-findings.json` is never written again to turn a check green. If another piece of work changes AMPATH's findings on purpose, that is a change for the architect to allow.

## What the builder is asked for

The design gives no names. These are the ones the checks use:

- `readForm(text, dictionary, { dialect: 'o3' })`. The mark is `'o3'` or `'ampath'`; no mark is AMPATH's, as today. Any other mark is refused.
- `report.dialect`, saying which of the two the file was read as.
- `KEY_TABLES: { ampath, o3 }`, with `KEY_TABLE` still AMPATH's. The O3 table's classes are `actedOn`, `notActedOn` and `notCarried`. A shared key whose O3 row differs says why in `differs`.
- What is not carried is a finding whose words hold "not carried", with the key's place in `where.key` and the key or the refused value in quotes or backticks.

## The checks

**Pending: red today, for the reason given in `pending.json`.**

| Check                  | Holds                                                                                                                      |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `fd-open-four`         | 3 of the 5 would open whole; the two held are the cookbook and the mental health form                                      |
| `fd-held-twelve`       | 12 or fewer entries held in the cookbook, exactly 2 in the mental health form (its two scores), none elsewhere             |
| `fd-held-named`        | Every held entry says "not carried" and names its key and what was refused                                                 |
| `fd-three-features`    | The cookbook is held by the six features of the rulings and no other, each told; intents are reported and held nowhere     |
| `fd-intents-told`      | The mental health form is held by its two scores alone; its 13 places with `behaviours` are acted on; intents are reported |
| `fd-calcedd`           | `calcEDD(lmp)` is typed as a rule of its question and holds nothing                                                        |
| `fd-every-key-classed` | Every key of the five forms has a row with one of the three classes and a reason                                           |
| `fd-shared-rows`       | A key in both tables has one class and one reason, unless the O3 row says why it differs                                   |
| `fd-ampath-table-kept` | `KEY_TABLE` is still AMPATH's table                                                                                        |
| `fd-table-and-reader`  | A key classed not carried is told in every form that has it                                                                |
| `fd-mark-said`         | The report says which dialect the file was read as                                                                         |
| `fd-mark-unknown`      | A mark that is neither is refused, never read through some table                                                           |
| `fd-ampath-spelling`   | AMPATH's short `hide` reaches the model with no mark; with the O3 mark it does not, and is told                            |
| `fd-o3-kind`           | A `toggle` is a kind of question with the O3 mark, and is held with none                                                   |

**Green today, and to stay green through the experiment.**

| Check                  | Holds                                                                                                                      |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `fd-forms-pinned`      | The five forms are the files at the commit the design names                                                                |
| `fd-dictionary-covers` | The dictionary has every concept named, says it is made up, and no form is held for a concept                              |
| `fd-every-question`    | Every question of the five files is in the model, once and in order, or named by a held entry                              |
| `fd-never-guessed`     | With no mark the five are read through AMPATH's table: still 64 keys and 21 kinds held, and the same two open              |
| `fd-same-text`         | The worked example opens under either mark and gives one model                                                             |
| `fd-no-leak`           | AMPATH's findings are the same with the mark `ampath`, and after O3 forms were read                                        |
| `fd-ampath-files`      | AMPATH's 125 files are byte for byte what they were                                                                        |
| `fd-ampath-census`     | 8, 83 and 34                                                                                                               |
| `fd-ampath-findings`   | Every finding of the 125 forms is the one it was: cause, place and words                                                   |
| `fd-command`           | The command prints the measure the checks take, the same twice                                                             |
| `fd-judge-…` (seven)   | Each judge passes a made-up right result and refuses planted faults: open, held, named, features, classed, shared, unmoved |

**Faults planted.** The seven `fd-judge-…` checks plant theirs without the engine, the design's own fault among them (a shared row changed for one dialect). One was planted in the engine and taken out again: the row of `step` in AMPATH's table made "not acted on". `fd-ampath-findings`, `fd-no-leak` and `fd-never-guessed` went red, naming the three AMPATH forms it changed.

## What was found while writing them

1. **With the dictionary no longer masking the schema, 2 of 5 open today, not 1.** The surgery form was held for its 21 concepts and nothing else. So the step the experiment can show is from 2 to 4.
2. **The 88 entries are as the design says; its count of 23 different keys was not reproduced.** The 64 entries for keys name 25 keys no table row accepts, and two more (`type`, `required`) whose value is refused. The stop ("more than 8 of the 23 keys") needs its number said again.
3. **The model does hold a spelling of AMPATH's.** The design says the short `hide` arrives in the model as the same comparison as the long one. It arrives as a field of its own, `shortHide`, and is not among the question's rules. It is one case of what the design's part 7 fears.
4. **New kinds of question have to be known by dialect.** One AMPATH form draws a question as `fixed-value` and is held for it today; a green check of the core suite (`slice.check.ts`) also refuses any new name in `QUESTION_KINDS`. A kind added for everybody would move AMPATH's census, which is the stop.
5. **No AMPATH form calls `calcEDD`,** so adding it to a shared vocabulary moves nothing of AMPATH's. `fd-never-guessed` allows for it.

## What I read into the design

- **"A mark the caller gives"** is the rule by which a form is told to be of the O3 dialect. The file is never looked at to decide, so an O3 form given no mark is read as AMPATH's and held.
- **"Printed by the census".** The census command takes a folder and a dictionary and has nowhere to put a mark, so the measure has its own command.
- **"Held for schema causes"** is every held entry but H10, a missing concept.
- **"Each a feature named 'not carried' in part 4 (the widget, the content switcher, intents)"** is read strictly in `fd-three-features`: no fourth feature may be held. `fd-held-twelve` and `fd-held-named` hold the looser reading.
- **"Intents (reported, not acted on)"** is read as: a form with intents opens, and is told of each place.

## What is not checked

- That a key classed "acted on" is acted on rightly, but for `calcEDD`, `toggle` and the short `hide`. A table that called every key "acted on" would pass the counts. The table's reasons need a person's reading.
- What `calcEDD` works out. It is typed here, never run; a wrong due date would not be seen. It must be checked before any O3 form is filled in.
- The other re-spellings of the design's part 1 that the five forms do not hold.
- The stop on the model ("more than 8 keys that need a change to the model"): a judgement for the builder's report.
- That the shared rows are written once in the source. Only that they are equal.
- That the made-up dictionary is like a real one. A form that opens here says nothing about a real server.
- The screen, saving, reading back, translations: not in this experiment.

## Questions for the architect

1. **The mental health form calls `calcPHQ9Score` twice, and the design adds that helper only in step 2.** Until then the form is held for two rules, so 3 of 5 would open, not 4, and two entries would be held outside the cookbook. Does the helper join in the experiment, or does the prediction become 3 of 5? If it joins, whose definition of the score is used? The checks hold the 4 as written.
2. **The mental health form writes its required questions, a page's hide rule, two read-only scores and its date limits inside `behaviours`, for every intent (`"*"`).** Reported and not acted on, the form opens with nothing required, the page always shown and both scores open to typing. Is that "would open whole", or should the behaviours for `"*"` be acted on? The checks hold the design's words: it opens, and all 13 places are told.
3. **Are intents held or only reported in the cookbook?** Part 5 counts them among the held entries and also says they are reported. `fd-three-features` accepts either.
4. **What of the cookbook's other features outside the model:** the patient identifier, the programme's `meta`, the post-submission action, the comment on an answer? The strict reading leaves them no place among the held, and part 4 says what the model cannot hold holds the form. If they may be held, `fd-three-features` is the check to change, and only the architect can.
5. **Do the names above suit** (the mark, `report.dialect`, `KEY_TABLES`, the words "not carried")?
