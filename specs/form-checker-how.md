# The form checker: how it is built, and its first slice

Status: **the first slice of `specs/form-checker.md` (part 11, step 1) was built on 24 Dec 2026, batches 1 and 2 of `specs/form-checker-rulings.md` on 25 Dec 2026, and batch 3 (kind 5, with rulings C2, C5 and D1) on 27 Dec 2026.** This page settles how, and is the interface the checks are written against. Where this page and `specs/form-checker.md` differ, the difference is listed in part 6 with its reason; where the rulings and this page differ, the rulings stand. Nothing in the entry screen changed and no check was edited.

## In short

- The code is in `engine/packages/forms/src/check/`, the command is `engine/packages/forms/bin/check-form.mjs`, and the checker is imported as `@o4/forms/check`, never from `@o4/forms`.
- The tool looks for all 16 kinds. Where the reader reports something that has no kind of its own, it is listed under `reader` (kind 16).
- Over AMPATH's 125 files against the 2020 export: **737 certain faults, 50 against the 2020 export, 2,044 warnings.** Part 5 has the counts by kind.
- It reads form files and writes nothing but the file named by `--out`. It makes no network request unless given `--server` (batch 4, 27 Dec 2026), and then only asks that server for concepts.

## 1. Where the code lives

| File                                             | What it holds                                                                                               |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| `engine/packages/forms/src/check/check.ts`       | `checkForm` and the types. Pure: no file, no network, no clock                                              |
| `engine/packages/forms/src/check/print-check.ts` | `printCheck`, `printChecks`, `printSummary`, `countsOf`. Pure                                               |
| `engine/packages/forms/src/check/index.ts`       | The checker's own entry. `engine/packages/forms/package.json` exports it as `./check`                       |
| `engine/packages/forms/bin/check-form.mjs`       | The command: reads the files, calls the two functions, prints. Also `npm run forms:check --` from `engine/` |

The checker imports three things of the form core: `readForm` (the one reader), `findConcept`, and `cannotTake`. It parses the file's JSON once more only to say where in the file each question is (the reader's model keeps the file's order and no positions). It reads no key of a question by itself; every judgement is made on the reader's model and report.

## 2. The command

```
node engine/packages/forms/bin/check-form.mjs <form file or folder>... [--server <address>] [--dictionary <file>] [--dictionary-name <words>] [--owners-own] [--json] [--all] [--out <file>]
```

- **A form file or a folder,** one or more. A folder gives every file directly in it whose name ends `.json`, in the order of their names (capitals before small letters, as the computer orders them); folders inside it are not read. Files are checked in the order named.
- **`--dictionary <file>`:** a file with `concepts` in the shape of `engine/harness/forms-dictionary/ampath-dictionary.json`. Without it the tool runs with an empty dictionary (part 4, "With no dictionary").
- **`--dictionary-name <words>`:** how the dictionary is named in the words. Without it: `the 2020 export` when the file is called `ampath-dictionary.json`; otherwise the file's own name.
- **`--owners-own`:** the statement of the spec's part 2. Nothing else makes a fault that rests on the dictionary certain.
- **`--json`:** the data in place of the words (part 3).
- **`--out <file>`:** the report (words, or data with `--json`) is written to that file, and one line is printed instead:
  `Form check: 125 form(s) checked: 309 certain fault(s), 50 fault(s) against the 2020 export, 2208 warning(s). The report is in <file>. No form was changed.`
- **`--server <address>`:** the backend's root, as `http://127.0.0.1:8080/openmrs`, http or https, with no login, `?` or `#` in it. The login is read from `OPENMRS_USER` and `OPENMRS_PASSWORD`, sent as a basic login, and never printed or written.
  - **What is asked:** each different concept the files name, on a question, on an answer or in a rule's last-visit lookup (ids compared without regard to capitals), once for the run, as written: `GET <address>/ws/rest/v1/concept/<concept>?v=custom:(uuid,display,retired,datatype:(display),answers:(uuid),allowDecimal,hiAbsolute,lowAbsolute)`. Nothing else, of that host or any other; no proxy and no redirect is followed; at most four at once. Every file is read first; a file that is not a form causes no request. (`.` and `..` are no concept and are not sent.) A rule's concept is taken from the reader's own finding, read with an empty dictionary (a lookup inside a group takes one reading more).
  - **What is made of it:** `checkForm` is handed a dictionary made of the answers and stays pure. A 404 is a concept the server lacks, told as the reader tells it; in the reader's sentence about a lookup, "the dictionary file does not have" reads "the server does not have". Should a rule's concept not be one of those asked for, it is not called missing: it is left out and counted in a `not judged` note. No sentence speaks of "since the dictionary was made": the server has just been asked.
  - **With `--dictionary` as well:** the server's word is used for every concept it was asked for; the file's stands only for concepts it was not asked for. One note, `dictionary and server differ`, lists each concept of a question or an answer whose kind of answer or answers differ, or that only one of the two has, with the places.

**Exit codes.** 0 whenever it did its work, whatever it found; a file that is not JSON or not a form is work done (`result` "not a form"). 1 when it could not: no file named, a file or folder that is not there, a folder with no `.json` file, a dictionary file that cannot be read as JSON or has no `concepts`, an option it does not have, an option missing its value, a report that cannot be written, an address that is not as above, a server that cannot be reached, does not answer within ten seconds, refuses the login (401 or 403), answers a concept with anything but 200 or 404, answers 200 with no concept, or has none of the concepts asked for where two or more were asked (the address may not be the backend's root). Then it prints one line to the error stream, beginning `Form check could not run: `, and nothing to the output. No other code.

## 3. The output's exact shape

### As data

`--json` prints a JSON list of `FormCheck`, one for each file in the order checked, indented by two spaces, with one line end after it. It is a list even for one file. From code:

```ts
import {
  checkForm,
  printCheck,
  printChecks,
  printSummary,
  countsOf,
} from "@o4/forms/check";

export function checkForm(
  fileText: string,
  dictionary: Dictionary,
  given?: CheckGiven,
): FormCheck;
export function printCheck(check: FormCheck): string; // one form's block
export function printChecks(checks: FormCheck[]): string; // every block, then the table if more than one
export function printSummary(checks: FormCheck[]): string; // the table alone
export function conceptsNamed(fileText: string): string[]; // what a server is asked for
export function countsOf(check: FormCheck): {
  certain: number;
  againstTheDictionary: number;
  warnings: number;
};

export interface CheckGiven {
  fileName?: string;
  dictionaryName?: string; // default "the dictionary given"
  serverName?: string; // the server's address: `dictionary` is then what that server said
  beside?: Dictionary; // a dictionary file read too, for the note only; `dictionaryName` names it
  ownersOwn?: boolean; // default false
}

export interface FormCheck {
  form: { file?: string; name: string; version?: string; uuid?: string };
  against: { dictionary?: string; server?: string; ownersOwn: boolean };
  result:
    | "not a form"
    | "certain faults"
    | "faults against the dictionary"
    | "warnings only"
    | "no faults found";
  faults: Fault[];
  notes: Note[];
}

export interface Fault {
  kind: FaultKind;
  certainty: "certain" | "against the dictionary" | "warning";
  against: "the file itself" | "the dictionary given" | "the server given";
  meets:
    | "does not open"
    | "cannot be saved"
    | "wrong or lost record"
    | "shown badly"
    | "nothing a user sees";
  where: FaultPlace[]; // never empty
  what: string;
  why: string;
  mend: string;
  probablyMeant?: boolean; // only on a shared concept (kind 5)
  facts?: {
    concept?: string;
    formDraws?: string;
    conceptHolds?: string;
    names?: string[];
    setting?: string;
  };
  readerCause?: string; // 'H1' to 'H11', 'P1' to 'P11'
}

export interface FaultPlace {
  page?: string;
  section?: string;
  id?: string;
  label?: string;
  pointer: string;
  answer?: { pointer: string; label?: string };
}

export interface Note {
  kind: "stand-in concepts" | "not judged" | "dictionary and server differ";
  what: string;
  where?: FaultPlace[];
  readerCause?: string; // added here: 'P11' on the note that carries the reader's line of stand-ins
}

export type FaultKind = (typeof FAULT_KINDS)[number];
export const FAULT_KINDS: readonly [
  "answer-kind",
  "visit-field-kind",
  "no-id",
  "repeated-id",
  "shared-concept",
  "setting-misplaced",
  "concept-missing",
  "concept-id-malformed",
  "label-is-identifier",
  "rule-names-missing",
  "list-without-source",
  "answer-twice",
  "second-visit-field",
  "visit-field-not-asked",
  "code-as-number",
  "reader",
];
export const KINDS_BUILT: readonly FaultKind[]; // all 16
export const CERTAINTIES: readonly [
  "certain",
  "against the dictionary",
  "warning",
];
export const MEETS: readonly [/* the five, in the order above */];
```

The fields, exactly:

- **`form.file`** is `given.fileName`; the command gives the file's name without its folder. **`form.name`** is the form's `name`, and the empty text for a file that is not a form.
- **`against.dictionary`** is the dictionary's name, and absent when the dictionary has no concept (with `--server`: when no dictionary file was given). **`against.server`** is the address as given. With it, a fault that rests on what the server said has `against` "the server given" and `against <the address>` in `what`, and the headings, the result line and the table name the address where they name a dictionary (the heading in capitals, the address with it). **`against.ownersOwn`** is always there.
- **`result`** is "not a form" when the reader could not read the file as a form (not JSON, or no `pages`); else the gravest grade among `faults`; else "no faults found". Notes never change it.
- **`faults` are in this order:** `certain`, then `against the dictionary`, then `warning`; within a grade, those marked `probablyMeant` after all others; then by `meets` in the order of the list above; within that by the form's order of the fault's first place (a fault of the form as a whole first); then by kind in the order of `FAULT_KINDS`; then in the reader's own order.
- **`where[].pointer`** is a JSON pointer into the form's file, such as `/pages/0/sections/4/questions/1`, and for a question inside a group `/pages/1/sections/0/questions/0/questions/0`; a place for an answer is its question's place, pointer, id and label unchanged, with `answer` added: the answer's own pointer (`…/questionOptions/answers/2`) and its own label as written (rulings, F1); in words its `Where:` line is the question's, then `, answer "<label>" at <the answer's pointer>` (F5). The empty text is the whole file. A finding of the reader is pointed at its question when it names one, else at its section, else its page, else the whole file. Findings with one cause and one page, section and id are given, in the reader's order, to the questions alike in that place, in the file's order, one each; those left over go to the last. The checker does not narrow the questions further.
- **`where[].id`** is the question's id exactly as written, spaces and all; it is absent for `no-id` and for a place that is a page, a section or the file. **`where[].label`** is there for every question, and absent for a page, a section or the file.
- **`certainty` is `certain` only if `against` is "the file itself" or `ownersOwn` was stated.** With `ownersOwn`, a fault that was `against the dictionary` is `certain`; its `against` and its words do not change. A `warning` stays a warning either way.
- **Every fault whose `against` is not "the file itself" has `against <the dictionary's name>` in `what`,** in small letters as written here: `against the 2020 export`. A fault whose `against` is "the file itself" never has it.

### As words

One block for each form, each ending with one empty line; then, for more than one form, the table. A block:

```
Form check: <name>[ (version <version>)]
File: <file>
Checked against: <dictionary's name>. Not the form owner's own dictionary.
Result: <result>: <n> certain fault(s), <n> fault(s) against <dictionary's name>, <n> warning(s). Not changed: this tool never edits a form.

CERTAIN
1. <what a user meets>: "<label of the first place>"
   Kind:  <kind>[ (the reader's cause <cause>)]
   Where: [page "<page>", ][section "<section>", ][id <id>, | label "<label>", ]at <pointer>
   Key:   <facts.setting>
   What:  <what>
   Why:   <why>
   Mend:  <mend>

AGAINST THE 2020 EXPORT (not certain until checked against the form owner's own dictionary)
…
WARNINGS
…
Probably meant (shared concepts whose questions are never shown together)
…
NOTES
- <what>
  Where: <as above>
```

- **The headings** are exactly `CERTAIN`, `AGAINST <THE DICTIONARY'S NAME IN CAPITALS> (not certain until checked against the form owner's own dictionary)`, `WARNINGS`, `Probably meant (shared concepts whose questions are never shown together)` and `NOTES`. A heading with nothing under it is not printed. An empty line stands before each heading. Faults are numbered from 1 under each heading, in the data's order.
- **`<n> certain fault(s)`** is written out: `1 certain fault`, `2 certain faults`, `1 fault against the 2020 export`, `0 faults against the 2020 export`, `1 warning`, `2 warnings`. All three counts are always printed.
- **What a user meets** is printed as `Does not open`, `Cannot be saved, once answered`, `A wrong or lost record`, `Shown badly`, `Nothing a user sees`. Where the first place has no label, `the form` stands in place of the quoted label.
- **`Where:`** is printed once for each place. The label is printed there only when the place has no id. The whole file is printed as `at the whole file`. **`Key:`** is printed only when the fault has `facts.setting`. `File:` is printed only when there is a file name.
- **`Checked against:`** ends `Stated to be the form owner's own dictionary.` under `--owners-own`, and the line is `Checked against: no dictionary and no server.` when there is none; the counts then say `against the dictionary given`.
- **The table** that ends a report of more than one form:

```
ALL FORMS
Certain | Against the 2020 export | Warnings | Warnings that may mislead | Result | Form
5 | 2 | 8 | certain faults | poc newborn admission form v1.0.json
…
Total: 125 forms: 309 certain faults, 50 faults against the 2020 export, 2208 warnings.
```

The words and the data hold the same faults and notes: each fault is printed once, under the heading of its grade, and nothing is printed that is not in the data.

### The warnings, sorted

Added with ruling B2. Where this differs from the words above, this stands, for warnings only. Under `WARNINGS` come the shelves' headings, in this order, each only where it has a warning: `May mislead a user or lose what was entered`, `Shown badly`, `Nothing a user sees`, the `Probably meant …` heading, and `How O4 reads this form (nothing to mend; for the record)`. By default a warning on the first two is its line, its first three places and `and <n> more places`; on the third and the last it is one line with its count; a shared concept is printed whole. `--all` prints every warning whole. The data is the same with and without it.

## 4. What the slice judges, kind by kind

**Kind 16, `reader`.** `checkForm` calls `readForm` and carries every finding, each with `readerCause`: as one fault of kind `reader`, with the reader's words in `what` (with ` The rule: <text>` after them where the finding is about a rule) and `facts.setting` where the reader names a key, or as below.

| The reader's finding                                                                    | In the checker's list                                                      |
| --------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Held, `H8`, beginning `The id "" is on` or `A question has no id:` (at most one a form) | The form's `no-id` faults, each with `readerCause` "H8". No `reader` fault |
| Reported, `P11` (the count of stand-in concepts)                                        | One note, `stand-in concepts`, with `readerCause` "P11"                    |
| Not built (`notBuilt`)                                                                  | One note each, `not judged`                                                |
| `The id "…" is on … questions` (`P9`, or held `H8`)                                     | One `repeated-id` fault (kind 4). No `reader` fault                        |
| Held, `H9`, a list with no entries and no source                                        | One `list-without-source` fault each (kind 11)                             |
| `P4`, a concept that is not an id of 36 characters, not written as a mapping            | One `concept-id-malformed` fault each (kind 8)                             |
| `P1`, a rule, check or hide that names a question that is not there                     | Folded into one `rule-names-missing` fault for each name (kind 10)         |
| `P3`, a key written in the wrong place, or one no engine reads                          | One `setting-misplaced` fault each (kind 6)                                |
| `P4`, a rule that asks the length of a number                                           | One `code-as-number` fault each (kind 15)                                  |
| Held, `H10`, a concept the dictionary lacks                                             | Folded into one `concept-missing` fault for each concept (kind 7)          |

So, for every file, every held and reported finding is in a fault or a note with its cause, and keeps its page, section and id among the places.

- **Grade.** Under `reader`, a reported finding is a `warning`. A held finding is `certain` where it rests on the file and `against the dictionary` where it rests on the dictionary.
- **Which findings rest on the dictionary.** A finding does when any of these holds: the reader's own words name the dictionary (they contain "dictionary" or "its concept holds", the rule's text and everything between a pair of backticks or double quotes set aside, so that no name the form's author wrote decides a grade); it is the held kind of question `encounterLocation`, which the reader tells by the concept's kind; or the reader does not make the same finding, word for word, on reading the same file under **any one** of five probe dictionaries. The probes are: nothing; and every concept of the dictionary given and of the form's questions and answers as `Numeric`, as `Text`, as `Coded` (no answers) and as `Date`. The test is put to every finding, whichever kind carries it. Such a fault has `against` "the dictionary given"; the `what` of a fault made from it ends ` (Found by reading the form against the 2020 export.)`.
- **Where the finding is put** (rulings, B1a). The reader's finding has no position in the file. Where one question has its page, section and id, it goes there. Where several do, the findings of one run (same cause, place, rule or other evidence, and sentence) go one each, in the file's order, to the questions the reader's model shows to have the fault (the rule's text; the name a short hide or check gives; a kind that was left unread), if the two counts are the same, or all to the one such question. Otherwise each takes every question it could be about as its places, and `what` ends ` (One of the <n> questions with this id in this section; the reader does not say which.)`. There `<n>` is the number of questions with that id in that section; where the places given are fewer, the sentence is ` (One of the <m> listed, of the <n> questions with this id in this section; the reader does not say which.)`. Of questions that have no id, both sentences say "with no id" (rulings, D2c and E5).
- **Over AMPATH's files** that makes two held findings rest on the dictionary, both of cause `H5`: a time of day asked of a concept that holds a number (intra-dialytic monitoring v1.0) and a rule whose type comes from a last-visit lookup (TB treatment v1.1). And 46 reported ones, of causes `P7` and `P8`. No repeated id rests on it. `H10` rests on it by its words; the dictionary kept here has every concept, so there is none.
- **What a user meets.** A held finding: "does not open". A reported one, by the table by cause and sentence of `specs/form-checker-rulings.md`, ruling B2, rule 3; a sentence in no line of it is "wrong or lost record". Reported ones alike in cause and sentence are one fault with every place (`docs/form-checker/sorting-built.md`).
- **`why` and `mend`** are one sentence for held and one for reported; `mend` is the reader's own "to do" where it gives one.

**Kind 3, `no-id`.** One fault for each question with no id, when the reader holds the form for it: two or more questions of the form have no id (groups and questions that are not saved among them), or one has none and it is saved and is not a group. Certain, "does not open", `against` "the file itself", one place each, with the label and the pointer and no `id`. A form whose only question without an id is a group or is not saved gets no such fault: the reader opens it.

**Kind 2, `visit-field-kind`.** On the first question of the visit's date whose kind is not a date; and on the first question of the visit's place or provider whose kind is not a list of one choice. Certain, "wrong or lost record", `against` "the file itself", `facts.formDraws`. A second question of the same field is kind 13's and gets none.

**Kinds made from a finding of the reader.** Each keeps `readerCause` and the places, and is graded `certain` only where the finding does not rest on the dictionary (`code-as-number` is always a warning).

- **6, `setting-misplaced`:** a key written in the wrong place, or one no engine reads; `facts.setting` is the key; "nothing a user sees". Every other `P3` sentence stays under `reader`.
- **8, `concept-id-malformed`:** `facts.concept` is the id as written, and `what` gives its length; "cannot be saved". A mapping such as `CIEL:5089` stays under `reader`. The fault has one place.
- **10, `rule-names-missing`:** one fault for each name, with one place for each question (or section) whose rule names it; `facts.names` holds the name; `what` gives the rules; "wrong or lost record".
- **11, `list-without-source`:** "does not open".
- **15, `code-as-number`:** "wrong or lost record".

**Kind 9, `label-is-identifier`.** The checker's own. A page or section heading, a question's label or an answer's label that is one word (a closing `:`, `?` or `.` set aside) with an underscore between two letters, or that begins with a small letter and later has a capital directly followed by a small letter (rulings, C2). `eGFR`, `CrAg` and `PrEP` are not. A place for an answer goes on to the answer and carries its question's id and label. One warning for each such word in a form, with every place; "the file itself", "shown badly"; `facts.names` holds it.

**Kind 8, `concept-id-malformed`.** Beside the reader's `P4`, the checker tells for itself a concept of a question or an answer that is 36 characters long and holds anything but letters, figures and hyphens (rulings, D2b): certain, "the file itself", "cannot be saved", `facts.concept` the text as written, no `readerCause`; `what` names the character. Such a text is not judged by kinds 5 and 7. Either way there is one fault for each text, with a place for every time the form writes it, and `what` ends ` The form writes it <n> times.` where that is more than once (D1, F2).

**Kind 5, `shared-concept`.** Among the questions that take an answer and are saved as an observation (never a group, never a question that is not saved), those that write one concept (ids compared without regard to capitals) at the same place in the record: all outside any group, or all inside the same group. One warning for each concept and place, with every such question as a place; "the file itself", "wrong or lost record"; `facts.concept`. Not judged: the empty text, a concept kind 8 reports as malformed, a concept kind 7 reports as missing. Where the dictionary had a concept from plays no part: a stand-in is judged (rulings, D1). The same concept in two different groups is no fault.

**Probably meant.** The fault has `probablyMeant` only when every two of its questions are plainly never shown together, told from each question's own hide rules in these five wordings and no other, spaces set aside: one name compared with one figure by opposite signs; `X === 'a'` and `X !== 'a'`; `isEmpty(X)` and `!isEmpty(X)`; a rule and `!(that rule)`; `X !== 'a'` and `X !== 'b'`, where `X` holds one answer and not several ticks.

**Kind 4, `repeated-id`.** From the reader's one line for an id that two or more questions have. One fault for each such id, with every question that has it as a place, in the file's order. Certain, "wrong or lost record". The empty id is kind 3's.

**Kind 7, `concept-missing`.** From the reader's `H10` lines. One fault for each concept (ids compared without regard to capitals), with one place for each time the form's questions and answers name it. Against the dictionary (certain under `--owners-own`), "does not open", `facts.concept`. With no dictionary given, no concept is called missing.

**Kind 12, `answer-twice`.** One fault for each question whose own list writes a concept more than once (ids compared without regard to capitals, never by label). Certain, "shown badly"; `facts.names` are the labels of the answers so written.

**Kind 13, `second-visit-field`.** One fault for each second or later question of the visit's date, place or provider, as the reader marks it. Certain, "cannot be saved".

**Kind 14, `visit-field-not-asked`.** A form that asks for one or two of the three gets one warning for each it does not ask for ("nothing a user sees"), saying what O4 puts there. Not asked: no question of the field, or one that carries, itself or on its section or page, a hide rule that is `!isEmpty(<the id of the form's date question>)` (spaces set aside) or one the reader reports as always yes. Every other hide, and `disable`, counts as asked. The place is the hidden question, else the whole file.

**Kind 1, `answer-kind`.** For each question saved as an observation whose concept the dictionary has from a real source:

1. What the entry engine would send for an answer is worked out as the save does: a number, a date, a time of day, text, or a choice from a list.
2. `cannotTake` is asked about one made-up answer of that kind on the concept's kind (a number 0; the text "a", which is no number). If it refuses, the fault is **against the dictionary** (certain under `--owners-own`) and `why` names the refusal.
3. Otherwise, if the pair is not one of those known to fit, the fault is a **warning**. Known to fit: a number on a number; a number on text (the engine sends the digits as text); a date on a date or a date and time; a time on a time; text on text; a list on a list. A list on a yes-or-no concept is untried: it is no fault and no fit, and one note a form counts them, with every such question as a place.

Always `against` "the dictionary given", "cannot be saved", with `facts.concept`, `facts.formDraws` (`a number`, `a date`, `a time of day`, `text`, `a list`) and `facts.conceptHolds` (`a number`, `text`, `a date`, `a date and time`, `a time of day`, `yes or no`, `no answer`, `a list of four answers`: the count in words to twelve, then figures). `what` is `The form asks for <formDraws>. Read against <dictionary>, the concept (<id>) holds <conceptHolds>.`

Not judged for kind 1: a stand-in concept (its kind was made from how the form draws it, so it proves nothing; the stand-in note covers it); a question the reader holds for its kind; a question whose list is kept on another server; a group; a time of day on a number (the reader's `H5` says it, and it is carried once). A concept whose kind the dictionary gives as nothing, or as a word that is no kind ("Number", once), is counted in one `not judged` note.

**Notes.** `stand-in concepts` (from the reader's `P11`); `not judged` for a list on a yes-or-no concept, for a part the reader has not built, for a concept whose kind is unknown, and for the run without a dictionary. A form with no fault and no note prints neither heading and has `result` "no faults found".

**With no dictionary** (none given, or one with no concept): every kind but 1 and 7 is listed as ever, where it rests on the file; kind 1 is not run; the reader's findings that rest on the dictionary are left out and counted in one `not judged` note.

## 5. Run over AMPATH's 125 files

`node engine/packages/forms/bin/check-form.mjs forms/files --dictionary engine/harness/forms-dictionary/ampath-dictionary.json`, without `--owners-own`, 27 Dec 2026. It takes about eleven seconds (each form is read six times), ends 0, and changes no file.

| Kind                    | Certain | Against the 2020 export |   Warning |       All |
| ----------------------- | ------: | ----------------------: | --------: | --------: |
| `answer-kind`           |       0 |                      48 |         6 |        54 |
| `visit-field-kind`      |       9 |                       0 |         0 |         9 |
| `no-id`                 |      28 |                       0 |         0 |        28 |
| `repeated-id`           |      69 |                       0 |         0 |        69 |
| `shared-concept`        |       0 |                       0 |       388 |       388 |
| `setting-misplaced`     |     186 |                       0 |         0 |       186 |
| `concept-missing`       |       0 |                       0 |         0 |         0 |
| `concept-id-malformed`  |      12 |                       0 |         0 |        12 |
| `label-is-identifier`   |       0 |                       0 |        16 |        16 |
| `rule-names-missing`    |     230 |                       0 |         0 |       230 |
| `list-without-source`   |       3 |                       0 |         0 |         3 |
| `answer-twice`          |      63 |                       0 |         0 |        63 |
| `second-visit-field`    |       5 |                       0 |         0 |         5 |
| `visit-field-not-asked` |       0 |                       0 |         6 |         6 |
| `code-as-number`        |       0 |                       0 |         2 |         2 |
| `reader`                |     132 |                       2 |     1,626 |     1,760 |
| **All**                 | **737** |                  **50** | **2,044** | **2,831** |

- **By form:** 100 with certain faults, 2 with faults against the dictionary and none certain, 11 with warnings only, 12 with no faults found, none that is not a form.
- **Notes:** 107 of stand-in concepts, 2 of a kind of answer not judged, and 48 of a list on a yes-or-no concept (172 questions).
- **`shared-concept`:** 388 in 75 files, 7 of them marked "probably meant", all by the fifth wording. One concept in two different groups is not flagged: 1,798 such pairs of groups in 42 forms, a named gap.
- **`answer-kind`,** in 31 files. Against the 2020 export: a list on a concept that takes no answer 24, text on a list 15, text on a number 4, a date on a time of day 2, a number on a list 1, a number on no answer 1, text on no answer 1. Warnings: a list on text 4, a list on a number 1, a date on text 1.
- **`visit-field-kind`:** the nine files that write the visit's date as a list with no entries (consent v1.2, maternal and perinatal death notification v1.0, mental health review v1.1, newborn admission v1.0, the three OTZ forms v1.1, pre-anaesthesia checklist v1.0, telecare v1.4), and no other. No form draws the visit's place or provider as anything but a list.
- **`no-id`:** 28 questions in seven files: cancer screening and early diagnosis v1.0 (8), clinical summary v1.0 (8), post-anaesthesia care unit notes v1.0 (5), telecare v1.4 (3), Ebola screening v1.0 (2), counselling v1.0 (1), cervical cancer screening v1.0 (1).

  **Note, 28 December 2026.** The line above is the run of 27 December. Since the engine reads an entry with
  a label and questions and nothing else as a holder, the same run finds **23 questions in five files**:
  telecare v1.4's three and Ebola screening v1.0's two are no longer faults. A holder is a warning, one a
  form, with a place for each. In all, certain faults are 726 and not 737: the five `no-id` and six of the
  reader's, for six holders in three files. Each of those three files gains one warning. Decided by the
  project owner on 28 December 2026 (`docs/forms/holder-build-progress.md`). The third
  of the examples below is from before and is no longer printed.

- **`repeated-id`** is in 30 files, all from the reader's `P9`; **`answer-twice`** in 35; **`second-visit-field`** in five; **`visit-field-not-asked`:** five a place or a date, and ophthalmology's place and provider (six in five files).
- **With `--owners-own`:** 787 certain, 2,044 warnings.
- **`label-is-identifier`** is `tbMedPickupSite`, in 16 files.
- **Nothing that rests on the dictionary is certain** without the statement, and each such fault's words have "against the 2020 export".

Three examples, as printed:

```
AGAINST THE 2020 EXPORT (not certain until checked against the form owner's own dictionary)
…
2. Cannot be saved, once answered: "Duration of fever?"
   Kind:  answer-kind
   Where: page "Newborn unit admission Form", section "Babies presenting problems", id durationOfFever, at /pages/0/sections/4/questions/1
   What:  The form asks for a number. Read against the 2020 export, the concept (a8a0c408-1350-11df-a1f1-0026b9348838) holds a list of four answers.
   Why:   The server refuses a number for a concept that holds a list, and then nothing on the form is saved.
   Mend:  Draw the question as a list of four answers; or point it at a concept that holds a number. If the concept has changed since the dictionary was made, the form may be right.
```

```
CERTAIN
1. A wrong or lost record: "Date:"
   Kind:  visit-field-kind
   Where: page "Newborn unit admission Form", section "Encounter Details", id encDate, at /pages/0/sections/0/questions/0
   What:  The visit's date is written as a list, and the list has no entries.
   Why:   A date cannot be entered that way, so the form can only be dated today.
   Mend:  Write the question's kind as a date.
```

```
6. Does not open: "Next appointment"
   Kind:  no-id (the reader's cause H8)
   Where: page "Plan", section "Next Appointment", label "Next appointment", at /pages/3/sections/2/questions/0
   What:  The question "Next appointment" has no id. 3 questions of this form have none.
   Why:   No rule can name a question with no id and no report can point to it, so the engine does not open the form.
   Mend:  Give the question an id of its own, one that no other question of the form has.
```

The first two are from newborn admission v1.0, whose result line is `Result: certain faults: 6 certain faults, 2 faults against the 2020 export, 7 warnings. Not changed: this tool never edits a form.` The third is from telecare v1.4.

## 6. Decided here, with reasons

1. **The checker has its own entry, `@o4/forms/check`, and is not exported from `@o4/forms`.** The entry screen imports `@o4/forms`; were the checker exported there, the screen would import it, which scenario 25 forbids. `engine/packages/forms/src/index.ts` is unchanged.
2. **No default dictionary.** The command checks against what it is told and nothing else, so a builder cannot take the test dictionary for their own by leaving an option out. The name "the 2020 export" is given only to the file kept here, by its file name, and `--dictionary-name` overrides it.
3. **`Kind:` and the pointer are printed.** The spec's sample block shows neither, and says the words hold what the data holds. Both are in the data and a form's author needs the pointer to find the question.
4. **The first line of a fault is what a user meets,** from the five, not a sentence written for each kind (the spec's sample has "The form can only be dated today"). One closed list in the data, one in the words.
5. **The result line begins with `result`,** then the three counts, so that the words carry that field too.
6. **`checkForm` never throws for a file's content.** A file that is not JSON comes back as "not a form" with the reader's `H11` carried as a certain fault.
7. **A `no-id` fault only where the reader holds the form.** The spec says "does not open" of this kind, and that is true only there. Giving the fault to a lone group without an id would say of a form that opens that it does not.
8. **Kind 1 leaves stand-in concepts alone,** and makes no fault of a list on a yes-or-no concept. The first is in part 4. The second: 172 questions draw a list of yes and no on such a concept; it is how these forms ask yes or no, and 172 warnings would bury the six that say something. It has not been tried against a server, so a note says so (part 8).
9. **Which of the reader's findings rest on the dictionary is told by reading the file a second time with an empty dictionary,** not by a list of causes. One cause (`H5`) holds findings of both sorts, so a list by cause would be wrong one way or the other; the second reading asks the reader itself and stays right when the reader changes.
10. **A server that cannot be used ends the run with 1 and no report** (a report made of half the answers would look whole). The first slice ended 1 for `--server` itself, for the same reason. The requests are made by the command (`bin/_ask-server.mjs`), so nothing under `src/` uses the network.
11. **`Note.readerCause` is added** to the spec's `Note`, so that scenario 18 can find the reader's `P11` in the list "with its cause".
12. **No new dependency.** Nothing was added to any `package.json` but the `./check` entry and the script `forms:check`.

## 7. What is not built

- An answer's `answer` in the words (rulings, F5): a `Where:` line is its question's line until the sorting is built.
- The line in the distribution's build.
- The checks of what is not built are on `engine/e2e/form-checker/pending.json`.

## 8. Unsure

- **Kind 9's shape** misses an identifier that begins with a capital, and would flag a unit such as `mmHg` standing alone.
- **What a user meets for the reader's reported causes** (part 4) was set by cause, from the reader's words. The sorting of the warnings corrects it.
- **A list on a yes-or-no concept** is untried against a server.
- **Text on a number** (4) is graded against the dictionary because a box for text takes words; the entry screen refuses only an answer that is not a number.
- **Five probes** are by judgement; a finding that rests on a time of day or a yes-or-no concept and survives all five would still be called certain. None is known.
- **A held finding's "does not open"** is the reader's state "held" taken at its word for every held cause.
- **Lint.** `engine/` has no lint settings of its own, so none was run on these files; they were typechecked (`tsc -p packages/forms --noEmit`) and formatted with the engine's Prettier.
