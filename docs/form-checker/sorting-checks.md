# The checks for how the form checker sorts and shows its warnings

Status: **20 checks written on 25 Dec 2026 from ruling B2 of `specs/form-checker-rulings.md` (second sitting), before the sorting is built.** All 20 are on `engine/e2e/form-checker/pending.json`, each with its reason and what red looks like, and all 20 were seen red for that reason. The tool's code was not read, and no existing check was edited. On 27 Dec 2026 the figures over the 125 files, and seven made-up forms, were brought to what `main` gives by then: `recount.md`.

They are scenario 31 (the fold, ids `fc31-…`) and scenario 32 (the shelves and the words, ids `fc32-…`). Made-up forms are in `checks/sorting.check.ts`; the 125 files are in `checks/sorting-every-form.check.ts`.

## For the architect, before the builder starts

1. **Two green checks hold the old words, and the ruling changes those words.** `fc24-same-faults` wants every place of every fault in the default words, each fault in full. `fc24-counts` wants the old result line and a table of five columns. Neither can stay green once rule 4 is built as ruled. They were left as they are. Someone who is not the builder has to bring them to the ruling.
2. **The ruling says two things of a "probably meant" shared concept.** Rule 4 prints it as one line with no places. Rule 5 never cuts a shared concept's places, whatever option is given. `fc32-shared-whole` follows rule 5, the one that says "never". The pending `fc27-probably-meant` also wants a `Kind:` line under that heading.
3. **One sentence over the 125 files is in no line of the table:** a concept written as a mapping, such as `CIEL:5089` (cause `P4`, eight times in two forms). By the ruling's own words it goes on shelf A, and `fc32-table` holds it there. If it belongs on shelf D, the table needs a line for it.

## Read into the ruling

| What the ruling leaves open                       | How the checks read it                                                                                                                                                                                                                                                                                                                                                        |
| ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| "Quoted names and figures set aside"              | Names in either kind of quote mark, `"…"` and `` `…` ``, and every figure. So read, the tool as it was when the ruling was made gives the ruling's own counts exactly: 41 sentences, 489 lines, 15 at most in one form. With `"…"` alone it gives 137, 741 and 38. One effect: a rule with `===` and one with `!==` are one warning, and each place's `rule` tells them apart |
| "Nothing the reader said is lost"                 | A name set aside in the fold (a key, for example) is still somewhere in the fault's data. The checks do not say in which field                                                                                                                                                                                                                                                |
| Two findings at one question                      | Two places, each with its own rule, so that the places add up to the findings                                                                                                                                                                                                                                                                                                 |
| `facts.count` where there is one place            | It may be absent; if it is there, it is 1                                                                                                                                                                                                                                                                                                                                     |
| "2,044 warnings as places"                        | The reader's warnings are counted by place (1,626) and the others by fault (418), as today. By place throughout, the figure is 2,702, because a shared concept has many places                                                                                                                                                                                                |
| The `meets` of shelf D                            | "Nothing a user sees", with the mark: the ruling words shelf C as that `meets` and "not shelf D"                                                                                                                                                                                                                                                                              |
| The order of the data                             | Unchanged. Only the words are put in the order of the shelves, so C and D may be mixed in the data. `fc23-order` holds the data's order                                                                                                                                                                                                                                       |
| Where the shelves' headings stand                 | On lines of their own, after the line `WARNINGS`. `WARNINGS` and a shelf's heading on one line is not accepted, because `fc7-consent` and `fc27-probably-meant` look for the line `WARNINGS` alone                                                                                                                                                                            |
| A shelf with nothing on it                        | No heading, as the how page has it for every other heading                                                                                                                                                                                                                                                                                                                    |
| How a warning on shelf A or B is laid out         | Not held. The checks look for its count, its pointers in order, and `and <n> more places`                                                                                                                                                                                                                                                                                     |
| A count of one on shelf C or D                    | Not held to be printed                                                                                                                                                                                                                                                                                                                                                        |
| The result line where no warning is on shelf A    | It may say "0 of them" or leave that part out                                                                                                                                                                                                                                                                                                                                 |
| The name and the place of the table's new column  | Not held. There is one column more, and it holds the number of warnings on shelf A                                                                                                                                                                                                                                                                                            |
| The last line of the table                        | Held for the certain faults and those against the 2020 export only                                                                                                                                                                                                                                                                                                            |
| How code outside the command asks for every place | Not held. `--all` is tried through the command                                                                                                                                                                                                                                                                                                                                |

## The checks

_Since 27 Dec 2026 the totals over AMPATH's files are figures and no check (`docs/checks-retired-as-figures.md`): `fc31-totals` is retired, and `fc31-every-form`, `fc32-table` and `fc32-counts-every-form` no longer ask for the numbers below._

| Check                     | In plain words                                                                                                                                                                       |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `fc31-fold`               | One thing said five times in a form is one warning, with a count of five and all five places in the file's order, each with its own rule                                             |
| `fc31-sentences`          | Two sentences of one cause stay two warnings; sentences that differ only in a quoted name or a figure are one                                                                        |
| `fc31-same-question`      | Three findings at one question are three places of one warning                                                                                                                       |
| `fc31-names-kept`         | A name the fold sets aside is still in the data                                                                                                                                      |
| `fc31-warnings-only`      | Certain faults that are alike stay one each, and so do faults against the dictionary                                                                                                 |
| `fc31-every-form`         | Over the 125 files the fold is the one the checks make themselves from the reader's findings: 314 warnings, 1,626 places                                                             |
| `fc31-totals`             | Over the 125 files: 737 certain, 50 against the 2020 export, 2,044 warnings as before; and 100, 2, 11 and 12 forms with each result                                                  |
| `fc32-shelves`            | Each cause is on its shelf, the kinds that are not the reader's too, and only shelf D has the mark                                                                                   |
| `fc32-unknown`            | Three sentences that are not in the table are on shelf A and printed there                                                                                                           |
| `fc32-table`              | Over the 125 files each line of the table is on its shelf, with the ruling's own count for every line                                                                                |
| `fc32-default`            | Shelves A to D in order; on A and B the count, three places and how many more; on C and D one line each, with its count and no place                                                 |
| `fc32-empty-shelf`        | A shelf with nothing on it has no heading                                                                                                                                            |
| `fc32-all`                | `--all` prints every place on every shelf; the data is the same with it and without it                                                                                               |
| `fc32-never-cut`          | Beside a warning that is cut, certain faults, faults against the dictionary and notes are printed whole                                                                              |
| `fc32-shared-whole`       | A shared concept keeps all its places, on shelf A or under "Probably meant", which stands between C and D. The check writes the two faults itself, so it does not wait for that kind |
| `fc32-result-line`        | The result line says the warnings, their places and how many may mislead                                                                                                             |
| `fc32-result-kept`        | A form with nothing but shelf D still reads "warnings only"                                                                                                                          |
| `fc32-default-every-form` | `fc32-default` and `fc32-never-cut` over the 125 files                                                                                                                               |
| `fc32-all-every-form`     | `--all` over the 125 files leaves out no place                                                                                                                                       |
| `fc32-counts-every-form`  | Every result line, and the table's new column, over the 125 files                                                                                                                    |

## Faults to plant, for a later sitting

Each is one a builder could plausibly make.

They were tried at this sitting, in a throwaway copy outside the repository, on a stand-in sorter written from the ruling. The stand-in turned all 20 checks green and, of the 62 that were green before, only `fc24-same-faults` and `fc24-counts` red. Each fault below then turned the checks beside it red, and sometimes others. The real sorter will be shaped otherwise, so the planting is still to be done on it.

| #   | The fault                                                                      | Seen by                                      |
| --- | ------------------------------------------------------------------------------ | -------------------------------------------- |
| 1   | The fold is by cause alone, so two sentences of one cause become one           | `fc31-sentences`, `fc32-table`               |
| 2   | The fold keeps apart sentences that differ only in a quoted name               | `fc31-sentences`, `fc31-every-form`          |
| 3   | Everything of the kind `reader` is folded, certain faults too                  | `fc31-warnings-only`, `fc31-totals`          |
| 4   | The count is right and only the first place is kept                            | `fc31-fold`, `fc31-totals`                   |
| 5   | A second finding at a question already in the list is dropped                  | `fc31-same-question`, `fc31-totals`          |
| 6   | The places lose their rules                                                    | `fc31-fold`, `fc31-every-form`               |
| 7   | The names set aside in the fold are lost, all but the first                    | `fc31-names-kept` alone                      |
| 8   | The places are put in order as text, so question 10 comes before question 2    | `fc31-sentences`, `fc31-every-form`          |
| 9   | Every `P10` sentence is put on shelf D, the return dates and "looks wrong" too | `fc32-shelves`, `fc32-table`                 |
| 10  | "Never shown" stays on shelf B with the rest of `P7`                           | `fc32-shelves`, `fc32-table`                 |
| 11  | A sentence that is not in the table goes to the last shelf                     | `fc32-unknown`, `fc32-table`                 |
| 12  | The mark `enginesReading` is not set                                           | `fc32-shelves`, `fc32-result-kept`           |
| 13  | Shelf D is moved to the notes, and the form reads "no faults found"            | `fc32-result-kept`, `fc31-totals`            |
| 14  | Shelf D is printed first, being the longest                                    | `fc32-default`                               |
| 15  | Four places are printed, not three                                             | `fc32-default`                               |
| 16  | The places are cut and nothing says how many are left out                      | `fc32-default`, `fc32-never-cut`             |
| 17  | Shelves C and D have no count                                                  | `fc32-default`                               |
| 18  | Shelves C and D show places by default                                         | `fc32-default`                               |
| 19  | The cut to three is put to certain faults and faults against the dictionary    | `fc32-never-cut`                             |
| 20  | The cut to three is put to shared concepts                                     | `fc32-shared-whole` alone                    |
| 21  | The notes are left out when there are warnings to print                        | `fc32-never-cut`                             |
| 22  | The result line counts places as warnings                                      | `fc32-result-line`, `fc32-counts-every-form` |
| 23  | The table's new column counts all warnings, not those of shelf A               | `fc32-counts-every-form` alone               |
