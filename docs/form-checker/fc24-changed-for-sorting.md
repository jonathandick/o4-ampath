# Two green checks changed for the sorting of the warnings

Status: **changed on 27 Dec 2026. The project owner approved the change of these two checks, by name, on 27 Dec 2026.** No other check was edited, and no code of the tool.

**Since then, on the same day,** two things in the pending `fc24-same-faults` were brought to later rulings, and this page is otherwise left as it was written. The certain faults have 1,043 places over all the files, where this page says 960; and a place for an answer is printed with the answer after it (sixth sitting, F5), where this page says that a printed place is said as today. `recount.md` has both.

The two are `fc24-same-faults` and `fc24-counts`, in `engine/e2e/form-checker/checks/every-form.check.ts`. Both run over AMPATH's 125 files. They held the words as they were before ruling B2 (`specs/form-checker-rulings.md`, second sitting), and `sorting-checks.md` showed that neither could stay green once the sorting is built.

## Where each stands now

| Id                                | Today                                                      | Asserts                                |
| --------------------------------- | ---------------------------------------------------------- | -------------------------------------- |
| `fc24-same-faults`                | On the pending list; red, because the sorting is not built | What the ruling asks                   |
| `fc24-counts`                     | On the pending list; red, for the same reason              | What the ruling asks                   |
| `fc24-same-faults-before-sorting` | Runs, green                                                | What `fc24-same-faults` did, unchanged |
| `fc24-counts-before-sorting`      | Runs, green                                                | What `fc24-counts` did, unchanged      |

**The two `-before-sorting` checks hold until the sorting is built. They are removed by the sorting's builder in the same change that turns the new ones green, and by nobody else.** In that change the builder also deletes the two entries from `pending.json`.

## `fc24-same-faults`

**Before.** It reads the default words back and compares them with the data. Line by line:

1. The words have as many forms as the data.
2. For each form, the faults printed are the faults of the data: every one, once, in the data's order, and no other.
3. Each fault is under the heading of its grade (or "Probably meant"), and numbered from 1 under each heading.
4. Its first line says what a user meets, and the label of its first place, or "the form".
5. Its `Kind` is the data's, with the reader's cause where there is one.
6. Its `Where` lines are all its places, in order, each with its page, its section, its id (or its label where it has no id) and its pointer.
7. Its `Key` line is there when the data names a setting, and only then.
8. Its `What`, `Why` and `Mend` are the data's sentences.
9. The notes printed are the notes of the data, in order, and no other.
10. The headings are those of the grades the form has faults of, in order, then `NOTES` when there is a note; no other.

**After.** It reads the default words and the words with `--all`.

| Line    | Certain faults, and faults against the dictionary | Warnings, by default                                                                                                                                           | Warnings, with `--all`                                            |
| ------- | ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| 1       | As before, in both                                | As before                                                                                                                                                      | As before                                                         |
| 2       | As before, in both                                | Shelves A and B: every place that should be printed, once, in the data's order, and no other. Shelves C and D: one line for each warning, and no place         | Every one, once, in the data's order, and no other                |
| 3       | As before, in both                                | Under `WARNINGS`, then its shelf's heading. The number is not held                                                                                             | The same                                                          |
| 4, 5, 7 | As before, in both                                | **Not held**                                                                                                                                                   | The same words, beside the warning's places                       |
| 6       | As before, in both                                | **The first three places** on shelves A and B, each said as before, then how many more. On C and D no place, and the count. A shared concept keeps every place | Every place, each said as before, and nothing said to be left out |
| 8       | As before, in both                                | **Not held**                                                                                                                                                   | The same sentences, beside the warning's places                   |
| 9       | As before, in both                                |                                                                                                                                                                |                                                                   |
| 10      | As before, in both                                | `WARNINGS`, then the shelves that have a warning, in the ruling's order                                                                                        | The same                                                          |

New: every place of every fault is in the data. For each form, the places of the reader's warnings are those of the reader's own findings, one for one. Over all the files the certain faults have 960 places and those against the 2020 export 50, as `fc31-totals` has it.

## `fc24-counts`

**Before.** Line by line:

1. Each form's title has the form's name; its `File` line is the file's name.
2. Its `Checked against` line names the 2020 export and says that it is not the form owner's own dictionary.
3. Its `Result` line is the data's result, then the number of certain faults, of faults against the 2020 export and of warnings, then that the form was not changed. "1 warning" and "2 warnings", each in its right form.
4. The table at the end has the heads `Certain | Against the 2020 export | Warnings | Result | Form`, then one row for each form, in order, with the data's counts, result and file, and no other row.
5. The last line gives the number of forms and the three totals.

**After.**

- 1 and 2: as before.
- 3: as before, word for word, up to the number of warnings. Then `(<n> places), <n> of them may mislead a user or lose what was entered`, counted from the data: the places of the warnings, and the warnings (not the places) on shelf A. A form with no warning has the line it had.
- 4: one column more, with the number of warnings on shelf A. With that column taken out, the table is the one before, line for line.
- 5: as before. The places and shelf A may be said after the totals; if they are, they must be right.

## What is given up

- **The default words no longer show every place of a warning.** That is what the owner was told and approved. The places are in the data, and in the words with `--all`.
- **By default the words need not give a warning's `Kind`, `Key`, `What`, `Why` and `Mend`, nor what a user meets.** This follows from the ruling's "one line for each fault", which `fc32-default` holds on shelves C and D as exactly one line. It is set down here because it is more than the places. All of it is still held with `--all`. **No check holds what the one line says of a warning, beyond its count.**

Nothing is given up of certain faults, faults against the dictionary and notes.

## Read in

Where the ruling gives no exact word, the pending sorting checks were followed. Most of the reading back is done by their own functions (`support/shelves.ts`), so the two sets cannot part.

| What the ruling leaves open                        | How the two checks read it                                                                                                                                                                                                                  | From                                        |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| The new column's name and place                    | Not held                                                                                                                                                                                                                                    | `fc32-counts-every-form`                    |
| The table's last line                              | The places and shelf A may be said or not. The totals of all three grades are held, as before                                                                                                                                               | `fc32-counts-every-form`, and the old check |
| The result line where no warning is on shelf A     | "0 of them …", or that part left out                                                                                                                                                                                                        | `fc32-result-line`                          |
| One place                                          | "1 place" or "1 places"                                                                                                                                                                                                                     | `warningsSaid`                              |
| The result line where there is no warning          | "0 warnings." with nothing after it                                                                                                                                                                                                         | `fc26-clean`, green today                   |
| Places of a "probably meant" shared concept        | All of them, by rule 5, and not none, by rule 4                                                                                                                                                                                             | `fc32-shared-whole`                         |
| Where shelf headings stand                         | On lines of their own, after a line `WARNINGS`                                                                                                                                                                                              | `fc32-default`                              |
| How a printed place is said                        | As today: page, section, id or label, pointer. The ruling does not change it                                                                                                                                                                | The old check                               |
| What `--all` prints of a warning beside its places | Everything the words print today: what a user meets, kind, key and the three sentences. **The ruling speaks only of places here.** It does not take the rest away, so the check still asks for it; the layout and the number are not held   | The old check                               |
| A place's own `rule` in the words, with `--all`    | Not held. The data has it (`fc31-fold`). Today each rule is in the words, inside its own warning's sentence; after the fold only the sentence kept for the whole warning is held to be printed. **For the architect, if it should be more** | Nothing                                     |

## Seen green, and seen red

On a stand-in sorter, written from the ruling in a throwaway copy outside the repository and since deleted, both new checks were green, and so were the 20 sorting checks. The two `-before-sorting` checks were red there, as they should be.

These faults were then planted in the stand-in, one at a time:

| The fault                                                                      | Turned red         |
| ------------------------------------------------------------------------------ | ------------------ |
| All faults, certain ones too, are cut to three places                          | `fc24-same-faults` |
| Shelf B is printed before shelf A                                              | `fc24-same-faults` |
| Four places are printed, not three                                             | `fc24-same-faults` |
| Nothing says how many places are left out                                      | `fc24-same-faults` |
| The section is left out of a printed place                                     | `fc24-same-faults` |
| A warning of many places loses those past the ninth, in the data and the words | `fc24-same-faults` |
| `--all` leaves out shelf C                                                     | `fc24-same-faults` |
| `--all` leaves out a warning's `Why`                                           | `fc24-same-faults` |
| `--all` prints a warning with its neighbour's `What`                           | `fc24-same-faults` |
| The result line gives shelf A's places as its warnings                         | `fc24-counts`      |
| The result line gives twice the number of warnings                             | `fc24-counts`      |
| The new column counts all warnings                                             | `fc24-counts`      |
