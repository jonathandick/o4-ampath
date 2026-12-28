# Checks retired as figures

By the project owner's decision of 27 December 2026, 23:45 ("No more headcount checks"): a check that
only restates a count or a list that follows from a decision no longer decides pass or fail. Its figure
is printed and kept instead. What the app does stays checked. **Any line of this page can be
overturned.** The old text of each check is in the history, before the branch `figures-not-checks`.

- **The figures:** `npm run figures`, in `engine/`, prints them, tells what differs from the kept ones,
  and keeps them in `engine/figures.json` and [`figures.md`](figures.md).
- **What has changed:** `npm run figures -- --diff` tells it in plain lines and writes nothing. Both end 0
  whatever has changed.

**17 checks are retired whole, and 18 are trimmed.** None is made weaker in what it says of the app but
for the two losses named at the foot.

## One check stands behind all the lists of forms that open

`s8-Na-open` said that 69 named forms stay open or are held for a listed hold. It now says it of all the
forms that had no cause of their own to be held, 91 of the 125: **none of them is held, but for those on
the closed list, each for its one hold alone** (`engine/e2e/forms/support/holds.ts`). A form that opens
again turns nothing red. A form shut for anything new still does. `fc25-forms-open` says the same in the
form checker's suite. Every form named by a retired check below is among the 91, but for the two named
as held.

## Retired whole

| Check                        | What it said                                                                                               | Where its figure is now                                                          |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `fd-ampath-census`           | AMPATH's census is 8, 77 and 40                                                                            | "AMPATH's forms": open with nothing reported, open with things reported, held    |
| `fd-ampath-findings`         | Every finding of the 125 forms is the one kept, digest by digest                                           | "Each of AMPATH's forms": causes by form; a reworded finding is told by `--diff` |
| `fd-open-four`               | 3 of the 5 O3 demo forms open, and which 2 do not                                                          | "The O3 dialect's five demo forms", and its table of forms                       |
| `fd-held-twelve`             | 12 or fewer entries held in the cookbook, 2 in the mental health form, none elsewhere                      | The same. What may hold each form is still held by `fd-three-features`           |
| `fc31-totals`                | 737 certain faults, 50 against the 2020 export, 2,044 warnings, and how many forms have each result        | "The form checker"                                                               |
| `s5-Le-open-stay-open`       | The 27 forms open at sprint 5 still open. (That counselling v1.0 is refused for H8 is in `s6-Dn-before`)   | "Each of AMPATH's forms"                                                         |
| `s5-Le-misplaced-five`       | Five named forms open                                                                                      | "Each of AMPATH's forms"                                                         |
| `s5-Le-vocabulary-four`      | Four named forms open                                                                                      | "Each of AMPATH's forms"                                                         |
| `s6-Dn-added`                | Fourteen named forms open. Taken off the row for diagnoses in `features.json`, which names 23 other checks | "Each of AMPATH's forms"                                                         |
| `s7-Rm-open`                 | Adult return v2.1 opens, ANC return v1.0 is held for H12, and the 57 forms open before sprint 7 still open | "Each of AMPATH's forms"                                                         |
| `s7-Fl-clinical-encounter`   | General consultation v1.2 opens. (That its facility question works is held by the `s7-F…` checks)          | "Each of AMPATH's forms"                                                         |
| `s7-Fl-clinical-review`      | Clinical review notes v1.0 opens                                                                           | "Each of AMPATH's forms"                                                         |
| `s7-Fl-physiotherapy-clinic` | Physiotherapy clinic v1.0 opens                                                                            | "Each of AMPATH's forms"                                                         |
| `s7-Fl-physical-wellness`    | Physical wellness check v1.0 opens                                                                         | "Each of AMPATH's forms"                                                         |
| `s8-Na-eight`                | Seven named forms open and PNC return v1.1 is held for H12                                                 | "Each of AMPATH's forms"                                                         |
| `nested-others-open`         | 55 named forms in use open                                                                                 | "Each of AMPATH's forms"                                                         |
| `s10-v14-held`               | Clinical encounter v1.4 is held. (What holds it, and where, is still held by the other `s10-v14-…` checks) | "Each of AMPATH's forms"                                                         |

## Trimmed

| Check                    | What is no longer asked                                             | What is kept                                                                                                                                                                            | Where the figure is now                   |
| ------------------------ | ------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| `corrected-telecare`     | That it is shut, and by how many entries of each cause              | The correction mends the list with no answers and touches no other cause; it is held for no cause but H12, H2 and H8; each of its three holders is named by its label, held or reported | "The forms the site corrects"             |
| `s10-Ra-not-required`    | That the made-up group in a group is held for H12: it opens         | Everything else, asked of both made-up forms                                                                                                                                            | None: a made-up form                      |
| `s10-Ra-again`           | The same                                                            | Everything else. New: the answer in the inner group is in the plan, which was left out while it could not be                                                                            | None: a made-up form                      |
| `s10-Ra-answer`          | The same                                                            | Everything else, asked of both                                                                                                                                                          | None: a made-up form                      |
| `s10-Ra-pnc`             | That PNC initial v1.0 is held                                       | How "TB Treatment plan:" follows its group; the form is held for nothing off the closed list                                                                                            | "Each of AMPATH's forms"                  |
| `s8-Na-settings`         | Which three of the eight forms are held                             | None is held for a setting, nor for anything off the closed list; each setting has its line in the report                                                                               | "Each of AMPATH's forms"                  |
| `s8-Na-open`             | That there are 69                                                   | The guard above, over 91 forms where it had 69                                                                                                                                          | "AMPATH's forms"                          |
| `s6-Dn-before`           | That 43 named forms open                                            | Counselling v1.0 is refused for its question with no id, and for nothing else                                                                                                           | "Each of AMPATH's forms"                  |
| `s7-Id-own-group`        | That PNC return v1.1 is held                                        | What its report says of the id `muac`; the form is held for nothing off the closed list                                                                                                 | "Each of AMPATH's forms"                  |
| `s8-Ae`                  | The same                                                            | The question has its own address, and its number is saved inside its group                                                                                                              | "Each of AMPATH's forms"                  |
| `s14-command`            | That H1, H3, H7 and H8 are among the causes printed                 | Every cause for which the reader holds a form, whichever they are, is printed; the states sum to 125; the same twice                                                                    | "Held, by cause"                          |
| `fd-no-leak`             | That the findings are those of the kept file                        | They are the same before and after forms of the other dialect are read, and with the mark `ampath` as with none                                                                         | "Each of AMPATH's forms"                  |
| `fd-never-guessed`       | 64 entries for keys, 21 for kinds, and which two forms open         | With no mark, the readings are those of the mark `ampath`, finding for finding; every key that AMPATH's table lacks holds its form; no form is held for another kind of cause           | "The O3 dialect's five demo forms"        |
| `fc25-forms-open`        | That newborn admission v1.0 opens, and the sum of 91                | The guard above                                                                                                                                                                         | "AMPATH's forms"                          |
| `fc24-same-faults`       | 1,043 places of certain faults, 50 against the 2020 export          | Everything else. New: the places of a malformed concept and of a repeated id are those the check counts in the file itself                                                              | "The form checker"                        |
| `fc31-every-form`        | 314 warnings of 1,626 places                                        | The fold, file by file, as the check makes it itself; that something is folded                                                                                                          | "The form checker"                        |
| `fc32-table`             | How many places each line of the ruling's table has, and each shelf | Each line of the table is met, and is on its shelf                                                                                                                                      | "The form checker, the reader's warnings" |
| `fc32-counts-every-form` | 737 and 50 in the last line                                         | The last line totals what the data has                                                                                                                                                  | "The form checker"                        |

`npm run forms:dialects` no longer says "met" or "NOT met" of AMPATH's census and of the findings that
moved: it prints them. `engine/e2e/form-dialects/ampath-findings.json` stays as the record of
27 December 2026; no check reads it.

## Kept, and the owner may think otherwise

Left alone because a line of each says something about the app, or because it counts AMPATH's files,
which no decision moves.

| Check                                                                                                        | Why it was doubtful                                                                                                                                             |
| ------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `fc5-telecare`, `fc18-right-question`                                                                        | They say how many entries of telecare v1.4 have no id or no kind, each at its place. Changed on 28 December 2026: holders are read, so they ask for one warning |
| `fd-intents-told`, `fd-three-features`                                                                       | They name what may hold two demo forms: a feature told nowhere must be caught. They move when one of those features is built                                    |
| `s9-Fg-dialysis`, `s8-Tc-reported`, `corrected-tracing-opens`                                                | A named form is held, but the check is on the cause and the place it names                                                                                      |
| `s5-L16-readonly`, `s5-most-recent-shown`, `s5-20d-disabled-encounter`, `s5-23-list-of-3c`, `s9-Fg-stand-in` | Each ends by saying that a named form opens, after what the form does. A new hold would move them; a form reopening would not                                   |
| `nested-count`, `s13-…`, `s2-amendment-table`, `s2-code-table`, `s7-Kf-forms`, `s8-Da-all`, `fc13-16-files`  | Counts, but of AMPATH's pinned files or of the list of keys: they move when AMPATH's files or the list do                                                       |

Not touched, as decided: `s5-4f-date-rules-of-open-forms`. `fc18-none-lost` is changed too, but on another
answer of the owner's (27 December, 23:06): what this engine has not built is a note and not a fault. For a
note whose cause is H12 or H13, each place in the note is read as a fault's place is; every other cause as
before. It still goes red for a place left out, a place that is another question's, and a note with no
places. In `check:forms-screen` no
check was a headcount, and none was changed.

## What is lost

- **A form that quietly loses certain faults of the kinds "a name no question has" and "a setting in the
  wrong place", or places of theirs.** The totals of `fc31-totals` and `fc24-same-faults` would have
  moved. The checks of those kinds look at a few forms; the rest is now told by `--diff` alone.
- **A finding of the reader's that is reworded or dropped on a form that stays as it is.**
  `fd-ampath-findings` saw it. Now `--diff` tells it, and nothing goes red unless a check looks at that
  finding.

So `npm run figures -- --diff` is to be read at the end of every build, and each line of it explained.
