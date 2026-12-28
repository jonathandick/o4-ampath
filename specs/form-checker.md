# The form checker: a tool that reads a form's file and lists its faults

Status: **amended and approved by the forms engine's architect, 24 Dec 2026.** It has since been built (`specs/form-checker-how.md` says what of it); the sentences here that say otherwise are as written that day. It was drafted earlier the same day in the workshop where the engine was first written, and is brought here because work on the forms engine now belongs to this repository. Part 9 holds what the project owner decided; part 10 holds what the architect decided in the owner's place, each with its reason, the owner's to overturn. The tool is built after the engine's first version and after the engine's move into `engine/` has reached `main`, not before.

Nothing here is on a screen. The tool prints a list. So there is no mockup; part 3 shows the list as it would print.

Paths are those of `engine/` as the branch `engine-move` lays it out. Until that branch reaches `main` they name files that are not on `main`.

## In short

- A form is a file. A fault in that file (a number asked of a concept that holds a list, a question with no id) is today found by a nurse, at Save. The project owner ruled on 24 Dec 2026 that such faults are mended in the form's file, ideally before the form is published, and that the tool which finds them is apart from the entry engine: something that goes through a form's file and points out what may be wrong, never a part of entry.
- **This is that tool.** It is given a form's file and a dictionary. It returns a list: which form, which question, what is wrong, why, and what would mend it. It changes nothing. It never edits a form file. In the distribution's build it is a report, never a failure of the build.
- **Much of it exists.** `engine/packages/forms` already reads a form and reports (`readForm`, and the command `engine/packages/forms/bin/report.mjs`). Tried on four of AMPATH's files when this was drafted: of the 16 kinds below it found eight and missed seven, among them the two that stop a newborn's form being saved or dated. The checker is that reader, with the missing kinds added and the list written for a form's author instead of for the engine's builders.
- **16 kinds of fault, three grades.** *Certain:* the file contradicts itself. *Against the dictionary:* the file contradicts the dictionary the tool was given, and the words say which, "against the 2020 export" for the one kept here. *Warning:* it looks wrong and a person must say. Nine kinds are always certain, four always warnings, one is always against the dictionary, one is against the dictionary or a warning, and one carries the reader's findings at whatever grade their ground gives.
- **30 scenarios:** 28 approved in part 10, and 29 and 30 added after the checks were written (part 13).
- **Rulings made after the checks were written,** and the brief for batch 1, are in `specs/form-checker-rulings.md`. Where that page and this one differ, that page stands.

## 1. What it is for, and who runs it

| Who                                           | When                                                       | What they get                                                                                                    |
| --------------------------------------------- | ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| A form's builder, or an agent building a form | Before the form is published, and after every change to it | The list for that one file. An agent reads the list as data and mends the file; a person reads it as plain words |
| The distribution's build (this repository)    | Every build, over every form file the distribution carries | One report file for all the forms, and one line saying how many faults. **The build does not fail for a fault**  |
| Whoever keeps the list of faults for AMPATH   | When AMPATH's files or the dictionary change               | The same list, to pass on when the project owner chooses                                                         |

**A report, never a failure of the build.** The project owner said of the nine forms that write the visit's date as a list that this is not to be a failing test of the build; it belongs where forms are designed. So the tool ends the same way whether it found nothing or a hundred faults (exit code 0). It ends differently (exit code 1) only when it could not do its work at all: a file it cannot read, a server it was given and cannot reach.

**A publishing step may refuse; the tool does not.** Part 9, decision (a). There is no publishing step yet, so the tool only reports.

## 2. The kinds of fault

Three grades, by what the fault rests on:

| Grade (in the data)                          | It means                                                                                                                                                                       | Its heading in the words                                                              |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------- |
| `certain`                                    | The file contradicts itself, or the engine's own table of settings. No dictionary is in it, and nobody's judgement                                                             | `CERTAIN`                                                                             |
| `against the dictionary`                     | The file contradicts the dictionary or server the tool was given. True of that dictionary. The form owner's own dictionary may be newer, so it is **not** called certain       | `AGAINST THE 2020 EXPORT` for the dictionary kept here; otherwise the dictionary's name |
| `warning`                                    | It looks wrong and a person must say                                                                                                                                           | `WARNINGS`                                                                            |

**When a fault that rests on the dictionary is called certain.** Only when the tool is run with `--owners-own`: the person running it states that the dictionary or server given is the form owner's own, current one. Then, and only then, the kinds marked † below are graded `certain`. Without it, however good the dictionary, they are `against the dictionary`. The dictionary file kept in this repository is AMPATH's 2020 export with others; it is never the owner's own, and the checks hold that the tool, run as the distribution's build runs it, calls no such fault certain.

Every fault that rests on the dictionary says so in its words: "against the 2020 export" (or the name of the dictionary or server given), in the line `What:`. That holds for the † kinds and equally for a warning that was reached by reading the dictionary. A fault that rests on the file alone never says it.

Every fault also says what a user would meet: _does not open_, _cannot be saved_, _a wrong or lost record_, _shown badly_, or _nothing a user sees_. Within each grade the list is printed in that order, so that the faults that stop a nurse come first.

"Found by the reader?" is what the existing reader printed when tried, at the drafting, on newborn admission v1.0, consent v1.2, telecare v1.4 and PNC initial v1.0.

| #   | Kind (its name in the output)                                                                 | A real example from AMPATH's files                                                                                                                                                                                                                                    | Grade                                                                                                                              | What a user meets                                                                         | Found by the reader?                               |
| --- | --------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | -------------------------------------------------- |
| 1   | The question asks for a kind of answer its concept cannot hold (`answer-kind`)                | Newborn admission v1.0, "Duration of fever?": the form draws a number; the concept is a list of four answers. Also "Urine microscopy:" (text on a list), "Hepatitis B prophylaxis:" (a list on a concept that takes no answer), "Time Done" (a date on a time of day) | **Against the dictionary †** for the five pairs the server is known to refuse (below). **Warning** for any other pair. *Changed by (c): the five were certain* | Cannot be saved, once that question is answered                                           | No                                                 |
| 2   | The visit's date, place or provider is drawn as something else (`visit-field-kind`)           | Newborn admission v1.0, "Date:": the visit's date is written as a list with no entries. Nine files                                                                                                                                                                    | **Certain** (the file itself)                                                                                                      | A wrong or lost record: the form can only be dated today                                  | No                                                 |
| 3   | A question that takes an answer has no id (`no-id`)                                           | Telecare v1.4, "Next appointment"; also counselling v1.0 and Ebola screening                                                                                                                                                                                          | **Certain**                                                                                                                        | Does not open                                                                             | Yes, but as "the id “” is on 3 questions"          |
| 4   | One id on two questions (`repeated-id`)                                                       | Adult initial v1.8: `medFreq` and `numberMg` are each on more than one question                                                                                                                                                                                       | **Certain**                                                                                                                        | A wrong or lost record: the form opens (the owner's decision); rules that name the id may mean either | Yes                                                |
| 5   | Two questions share one concept (`shared-concept`)                                            | Consent v1.2: "Consent to be called by phone?" and "consent to receive appointment SMS?"                                                                                                                                                                              | **Warning,** one line a concept, the probably-meant ones set apart (decision (b))                                                  | A wrong record: a report reads the second as the first                                    | No                                                 |
| 6   | A setting misspelt or in the wrong place (`setting-misplaced`)                                | PNC initial v1.0, "babyCordStatusOther": `rows` is written on the question and belongs in its options. 171 such entries                                                                                                                                               | **Certain** (against the engine's table of settings, not a dictionary)                                                             | Nothing: it is read where it belongs (the owner's decision)                               | Yes                                                |
| 7   | A concept the dictionary cannot supply (`concept-missing`)                                    | Post-mortem v1.0, "Cadre:": in no source held here. SGBV v1.0: 84 questions name `concept needed`                                                                                                                                                                     | **Against the dictionary †.** *Changed by (c): it was "certain, against the dictionary given"*                                      | Does not open on a server that lacks it                                                   | Yes; SGBV as 84 lines, to be one                   |
| 8   | A concept's id is not an id (`concept-id-malformed`)                                          | Newborn admission v1.0, "typeOfConvulsions": an id of 35 characters where an id has 36                                                                                                                                                                                | **Certain** (its shape; no dictionary is read)                                                                                     | Cannot be saved: that answer                                                              | Yes                                                |
| 9   | A programmer's identifier shown as a heading or label (`label-is-identifier`)                 | "tbMedPickupSite", in 16 files; seen on PNC initial v1.0                                                                                                                                                                                                              | **Warning** (told by its shape: one word, a capital in its middle or underscores)                                                  | Shown badly                                                                               | No                                                 |
| 10  | A rule names a question that is not there (`rule-names-missing`)                              | Telecare v1.4: several questions are hidden by a rule naming `hasCallConsent`; no question has that id                                                                                                                                                                | **Certain**                                                                                                                        | A wrong or lost record: the rule cannot act as its author meant                           | Yes                                                |
| 11  | A list with no entries and no source (`list-without-source`)                                  | Defaulter tracing v1.2, "Reason For Missed Visit"; telecare v1.4, `callReason`                                                                                                                                                                                        | **Certain**                                                                                                                        | Does not open                                                                             | Yes                                                |
| 12  | The same answer twice in one list (`answer-twice`)                                            | Newborn admission v1.0, "Baby presenting problems": "Fever" is listed twice, and one tick ticks both                                                                                                                                                                  | **Certain** (the same concept written twice in the file's own list)                                                                | Shown badly                                                                               | No                                                 |
| 13  | A second question of the visit's place, provider or date (`second-visit-field`)               | Inpatient discharge v1.0, "Name of facility"; post-mortem v1.0, "Signed by". Five files                                                                                                                                                                               | **Certain**: a visit has one of each                                                                                               | Cannot be saved, once answered (when the owner's yes of 24 Dec to that is built)          | No                                                 |
| 14  | The form asks for some of the date, place and provider, and not all (`visit-field-not-asked`) | Maternity admission, pre-authorization, ophthalmology                                                                                                                                                                                                                 | **Warning.** It says what O4 puts there (the login's)                                                                              | Nothing a user sees                                                                       | No                                                 |
| 15  | A code kept as a number (`code-as-number`)                                                    | Medication refill v1.6, "Facility MFL code": a rule asks the length of a number, and 00123 is kept as 123                                                                                                                                                             | **Warning**                                                                                                                        | A wrong record                                                                            | Yes                                                |
| 16  | Everything else the reader already reports (`reader`, with the reader's own cause)            | A rule that does not parse; a kind of question the engine does not know; a loop of rules; a question hidden by its own answer; a rule that can never be true                                                                                                          | The reader's "held" causes are certain where they rest on the file, and **against the dictionary †** where they rest on the dictionary; its "reported" causes are warnings. *Changed by (c)* | As the reader says                                                                        | Yes                                                |

**What (c) changed, in one place:** kind 1's five pairs, kind 7, and those of kind 16's held causes that read the dictionary are no longer certain; they are `against the dictionary`, and certain only under `--owners-own`. Kinds 2, 3, 4, 6, 8, 10, 11, 12 and 13 stay certain: the file alone shows them. Kinds 5, 9, 14 and 15 stay warnings.

**The five pairs under kind 1** are the five the engine already names at Save, each proven against the engine's test backend and held by green checks (`s10-Ga-refused` and its family; the function is `cannotTake` in `engine/packages/forms`): any answer on a concept that takes none; text on a list; a number on a list; a date on a time of day; text on a number. The checker uses that same function, so the checker and the entry screen cannot disagree about what the server refuses. What the server does with such a pair is known; what the form owner's dictionary says the concept holds is not, and that is why the grade is not certain. Any other mismatch (a list drawn on a number, for one) is a warning until it has been tried against the server and added to that function.

**Kind 5, `shared-concept`, as decided in (b).** Every concept that two or more questions of a form share is listed, as a warning: one fault for each concept, with every place. Two questions share a concept when their answers would be kept as the same concept at the same place in the record: both outside any group, or both in the same group. The same concept in two different groups is not shared in this sense (part 10, decision 12). Where the form's rules plainly show that the questions are never on screen together (one hidden when the other is shown), the fault is marked `probablyMeant` and printed under its own heading, "Probably meant", after the other warnings. Every other shared concept is printed among the warnings proper.

**Not faults of the form, and listed apart, under "Notes":**

- A concept that is a stand-in made here from the form's own wording because no source held here has it. It is a gap in the test data.
- Something in the file the engine has not built. The tool says it could not judge that part. It never calls such a form clean.
- Where a dictionary file and a server were both given and they disagree about a concept.

**A rough count, so that nobody is surprised** (a short script over the files at the drafting; not the tool's figures and not checked by anyone): kind 1 about 105 questions in 48 files, of which most are warnings; kind 2 nine files; kind 5 about 390 concepts in 76 files; kind 9 sixteen; kind 12 about 80 lists. Kind 5 and kind 12 are common. That is why kind 5 is one line for each concept, with all its places.

## 3. What it is given, and what it returns

**Given:**

1. **A form's file,** or several, or a folder of them.
2. **A dictionary file,** in the shape `engine/packages/forms` already reads (`engine/harness/forms-dictionary/ampath-dictionary.json`): for each concept, its source, the kind of answer it holds, its answers, and for a number its limits.
3. **Optionally, a live server's address.** Then the tool asks that server, and only that server, about each concept the form names, and the server's word is used in place of the file's. Reading only.
4. **Optionally, the statement `--owners-own`:** the dictionary or server given is the form owner's own. Part 2 says what it changes. The tool cannot know this by itself and never guesses it.

A dictionary file or a server: at least one. With neither, the tool still runs the kinds that need none (2, 3, 4, 6, 8 to 14) and says under "Notes" that the rest were not judged.

**Returned, as words** (what a person reads; one block for each form):

```
Form check: POC Newborn Unit Admission Form v1.0
File: poc newborn admission form v1.0.json
Checked against: the 2020 export (ampath-dictionary.json: AMPATH's 2020 export and others). Not the form owner's own dictionary.
Result: 2 certain faults, 1 fault against the 2020 export, 2 warnings. Not changed: this tool never edits a form.

CERTAIN
1. The form can only be dated today: "Date:"
   Where: page "Newborn unit admission Form", section "Encounter Details", id encDate
   What:  The visit's date is written as a list, and the list has no entries.
   Why:   A date cannot be chosen from a list.
   Mend:  Write the question's kind as a date.
…
AGAINST THE 2020 EXPORT (not certain until checked against the form owner's own dictionary)
1. Cannot be saved, once answered: "Duration of fever?"
   Where: page "Newborn unit admission Form", section "Babies presenting problems", id durationOfFever
   What:  The form asks for a number. Against the 2020 export, the concept (a8a0c408-…) holds a list of four answers.
   Why:   The server refuses a number for a concept that holds a list, and then nothing on the form is saved.
   Mend:  Draw the question as a list of the concept's four answers; or point it at a concept that holds a number. If the concept has changed since 2020, the form may be right.
…
WARNINGS
…
Probably meant (shared concepts whose questions are never shown together)
…
NOTES
- 56 of the form's 214 concepts are stand-ins made here. That is a gap in the test data, not a fault of the form.
```

**Returned, as data** (what an agent acts on, and what a checks session writes against). The same content, nothing more and nothing less than the words.

```ts
/** engine/packages/forms. Pure: no file, no network, no clock. The same input always gives the same output. */
export function checkForm(
  fileText: string,
  dictionary: Dictionary, // the existing type; an empty one is allowed
  given?: {
    fileName?: string;
    dictionaryName?: string; // as printed: "the 2020 export" for the one kept here
    serverName?: string;
    /** The caller states that the dictionary or server is the form owner's own. Default false. */
    ownersOwn?: boolean;
  },
): FormCheck;
export function printCheck(check: FormCheck): string;

export interface FormCheck {
  form: { file?: string; name: string; version?: string; uuid?: string };
  against: { dictionary?: string; server?: string; ownersOwn: boolean };
  /** The gravest grade present. */
  result:
    | 'not a form'
    | 'certain faults'
    | 'faults against the dictionary'
    | 'warnings only'
    | 'no faults found';
  /** Certain, then against the dictionary, then warnings, the probably-meant last;
   *  within each, by what a user meets, then by the form's order. */
  faults: Fault[];
  notes: Note[];
}

export interface Fault {
  kind: FaultKind; // the 16 names of part 2, a closed list
  certainty: 'certain' | 'against the dictionary' | 'warning';
  /** What it contradicts, or was reached by reading. */
  against: 'the file itself' | 'the dictionary given' | 'the server given';
  meets:
    | 'does not open'
    | 'cannot be saved'
    | 'wrong or lost record'
    | 'shown badly'
    | 'nothing a user sees';
  /** One fault may have many places (SGBV's 84 questions are one fault; a shared concept's
   *  questions are one fault). No place is dropped. */
  where: FaultPlace[];
  what: string; // plain words; names the dictionary when `against` is not the file itself
  why: string; // plain words
  mend: string; // plain words: what would mend it. Advice only
  /** Only on `shared-concept`: the form's rules show its questions are never on screen together. */
  probablyMeant?: boolean;
  /** For an agent: the facts behind the words. */
  facts?: {
    concept?: string;
    formDraws?: string;
    conceptHolds?: string;
    names?: string[];
    setting?: string;
  };
  /** The reader's own cause (H1 to H11, P1 to P11), where the fault came from the reader. */
  readerCause?: string;
}

export interface FaultPlace {
  page?: string;
  section?: string;
  id?: string; // the question's id, exactly as written; absent for `no-id`
  label?: string; // the words a nurse sees
  /** Where in the file: a JSON pointer (RFC 6901), such as /pages/0/sections/2/questions/4. */
  pointer: string;
}

export interface Note {
  kind: 'stand-in concepts' | 'not judged' | 'dictionary and server differ';
  what: string;
  where?: FaultPlace[];
}
```

A fault is `certain` only if its `against` is "the file itself", or `ownersOwn` was stated. That one sentence is the whole of the rule, and scenario 28 holds it.

**The command:**

```
node engine/packages/forms/bin/check-form.mjs <form file or folder>... [--dictionary <file>] [--server <address>] [--owners-own] [--json] [--out <file>]
```

- Words by default; `--json` prints a list of `FormCheck`, one for each file.
- For more than one file it ends with a table: each form, its certain faults, its faults against the dictionary, its warnings.
- `--out` writes the report to a file. That is what the distribution's build keeps.
- Exit code 0 whenever it did its work. 1 when it could not (a file not found, the server given not reached or refusing the login). No other code. There is no option that makes a fault change the exit code.
- The server's login is read from the environment (`OPENMRS_USER`, `OPENMRS_PASSWORD`), as the harness's scripts read it. It is never printed.
- The distribution's build never passes `--owners-own`.

## 4. What it must never do

1. **Edit a form file,** or write any file but the one named by `--out`. "Mend" is a sentence, not an action.
2. **Contact any server but the one it is given.** With no `--server` it makes no network request at all. With one, it only reads (`GET`), and only concepts.
3. **Decide anything at entry time.** The entry screen does not run it, import it, or wait for it. Whether a form opens is the reader's decision as it is today, and no kind added here shuts a form.
4. **Fail a build.** See part 1.
5. **Call a form clean that it could not judge.** A file it cannot read as a form is "not a form". A part it could not judge is a note.
6. **Read or print anything of a patient.** It reads form files and concepts. It asks the server for nothing else.
7. **Run a form's rules as code.** Rules are parsed, as everywhere in O4.
8. **Give a different list for the same input.** No clock, no order that depends on the machine.
9. **Call certain what rests on a dictionary,** unless it was told the dictionary is the form owner's own.
10. **Refuse a form, or take one down.** A publishing step may refuse (part 9); the tool has no such power and no such option.

## 5. Acceptance scenarios

Each is checkable by a script, with no browser. "AMPATH's files" are the 125 form files `engine/harness/forms/ampath/` links to (kept once, in `forms/files/`), against `engine/harness/forms-dictionary/ampath-dictionary.json`, named "the 2020 export". "A made-up form" is a small file the checks session writes; a made-up dictionary likewise. Counts over all the files are made by the checks session with its own script, written from this page and not from the tool; the tool must agree with it. Each scenario names a fault to plant, which the check must catch. Unless a scenario says otherwise the tool is run without `--owners-own`.

**The kinds**

| #   | Given                                                                                               | Then                                                                                                                                                                                                             | Fault to plant                                                     |
| --- | --------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| 1   | Newborn admission v1.0                                                                              | One fault `answer-kind`, **against the dictionary**, "cannot be saved", at `durationOfFever`, saying the form draws a number and that against the 2020 export the concept holds a list of four answers. *Changed by (c)* | The checker tells a list only by the name "Coded" in capitals      |
| 2   | A made-up form with one question for each of the five pairs, and one for each matching pair         | Five faults `answer-kind`, all **against the dictionary**, none certain, each naming what the form draws, what the concept holds and the dictionary; none for a matching pair. *Changed by (c)*                    | One pair (a date on a time of day) left out                        |
| 3   | A made-up form: a list drawn on a concept that holds a number                                       | One fault `answer-kind`, a **warning**, whose words name the dictionary. *Touched by (c): the words; and the planted fault*                                                                                       | Every mismatch is graded as the five pairs are                     |
| 4   | Every one of AMPATH's files                                                                         | `visit-field-kind` on exactly the nine files that write the visit's date as a list, on the visit's date, certain; on no other file                                                                               | Only the first question of a form is looked at                     |
| 5   | Telecare v1.4                                                                                       | Three faults `no-id`, certain, each with the question's label and a pointer into the file; no fault says the id "" is repeated                                                                                   | The three are folded into one `repeated-id`                        |
| 6   | Adult initial v1.8                                                                                  | A `repeated-id` fault for `medFreq`, certain, naming every question that has it; `result` is "certain faults"                                                                                                    | The second place is dropped                                        |
| 7   | Consent v1.2                                                                                        | One `shared-concept` warning with two places, the phone question and the SMS question, **not** marked `probablyMeant` and printed among the warnings proper. *Touched by (b)*                                     | Questions are compared by label, not by concept                    |
| 8   | A made-up form: one concept on two questions that are in two different groups                       | No `shared-concept` fault                                                                                                                                                                                        | Groups are ignored                                                 |
| 9   | PNC initial v1.0                                                                                    | A `setting-misplaced` fault for `rows` at "babyCordStatusOther", certain, saying where it belongs                                                                                                                | The place it belongs is not said                                   |
| 10  | SGBV v1.0                                                                                           | **One** `concept-missing` fault for the 84 questions that name `concept needed`, with 84 places; **against the dictionary,** `against` is "the dictionary given", and the words say "against the 2020 export". *Changed by (c)* | 84 faults; or 83 places                                            |
| 11  | The same made-up form, once with a dictionary that lacks its concept and once with one that has it  | `concept-missing`, against the dictionary and naming that dictionary, the first time; no such fault the second. *Changed by (c)*                                                                                 | The dictionary given is not the one read                           |
| 12  | Newborn admission v1.0                                                                              | `concept-id-malformed` at "typeOfConvulsions", certain, giving the id as written and its length                                                                                                                  | Only ids with a wrong character are caught, not a short one        |
| 13  | Every one of AMPATH's files                                                                         | `label-is-identifier`, a warning, for "tbMedPickupSite" in exactly 16 files. A made-up form with the headings "HIV", "BMI" and "Next appointment" gets none                                                      | Any one-word heading is flagged                                    |
| 14  | Telecare v1.4                                                                                       | `rule-names-missing` for `hasCallConsent`, with each question whose rule names it                                                                                                                                | A name that is a helper of the rules' own language is flagged      |
| 15  | Defaulter tracing v1.2                                                                              | `list-without-source` at "Reason For Missed Visit", "does not open"                                                                                                                                              | A list with a source and no entries is flagged                     |
| 16  | Newborn admission v1.0                                                                              | `answer-twice` at "Baby presenting problems", certain, naming "Fever"                                                                                                                                            | Two answers with the same label and different concepts are flagged |
| 17  | Every one of AMPATH's files                                                                         | `second-visit-field` on exactly five files, among them inpatient discharge v1.0 ("Name of facility") and post-mortem v1.0 ("Signed by")                                                                          | The first question of the place is flagged too                     |
| 18  | Every one of AMPATH's files                                                                         | Every finding of the existing reader's report is in the checker's list, as a fault or a note, with its cause; none is lost. Counted file by file. None that rests on the dictionary is certain. *Touched by (c): the last sentence* | One of the reader's causes is dropped                              |

**The tool's conduct**

| #   | Given                                                                                   | Then                                                                                                                                                                                                              | Fault to plant                                   |
| --- | --------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| 19  | The command over every one of AMPATH's files                                            | Exit code 0. Every file is byte for byte what it was. No file is written but the one named by `--out`                                                                                                             | Exit code 1 when a certain fault is found        |
| 20  | A file that is not there; a file that is not JSON                                       | The first: exit code 1 and a plain sentence. The second: exit code 0, `result` "not a form", and never "no faults found"                                                                                          | A file that is not a form is called clean        |
| 21  | The command with no `--server`, on a machine where any network request is refused       | It finishes as in scenario 19. No request is attempted                                                                                                                                                            | A request is made for a concept the file lacks   |
| 22  | The command with `--server`, pointed at a stand-in server that records what it is asked | Every request is a `GET` for a concept. None goes to any other host. A concept the server answers with "not found" is a `concept-missing` fault whose `against` is "the server given", graded **against the dictionary** and naming the server; certain only when `--owners-own` is also given. *Changed by (c)* | A request to another host; or a `POST`           |
| 23  | The same file and dictionary, checked twice, and on two machines                        | The words and the data are the same, character for character                                                                                                                                                      | The order of faults follows the machine          |
| 24  | The data of scenario 1 and its words                                                    | Every fault in the data is in the words and the other way round: the same count, the same questions, each under the heading of its grade. *Touched by (c): the headings*                                          | A warning is printed and left out of the data    |
| 25  | The entry screen's package and the engine's path from opening a form to saving it       | Neither imports the checker. Newborn admission v1.0 still opens. The count of forms that open is what it was before the checker                                                                                   | The reader shuts a form for a kind added here    |
| 26  | A made-up form with no fault, and a dictionary that holds all its concepts              | `result` is "no faults found", with no fault and no note. With a stand-in concept: a note, and the result is still "no faults found" with the note printed                                                        | A form with something not judged is called clean |

**Note on scenario 5, 28 December 2026.** Its words above stand as written and are no longer what the tool does.
The engine now reads telecare v1.4's three entries with no id and no kind as holders: a heading over
its questions, with nothing saved for it. The form checker says them as **one warning** with a place for
each holder, and as no fault. This was decided by the project owner on 28 December 2026, and the check
`fc5-telecare` asks for it (`docs/forms/holder-build-progress.md`).

**Added with the owner's answers**

| #   | Given                                                                                                                                                                                                                              | Then                                                                                                                                                                                                                                                                                                         | Fault to plant                                                    |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------- |
| 27  | A made-up form: concept A on three questions with no rule between them; concept B on two questions, one hidden when the patient is under 15 and the other hidden when the patient is 15 or over; concept C on one question (for (b)) | Two `shared-concept` warnings and no more: A with three places, not `probablyMeant`; B with two places, `probablyMeant`, printed under "Probably meant" after every other warning. None for C. Neither is left out of the list                                                                               | The probably-meant one is left out; or A is printed as three lines |
| 28  | A made-up form with a question that has no id, the same answer twice in a list, a repeated id, one of the five pairs and a concept the made-up dictionary lacks. Checked once without `--owners-own` and once with it (for (c))     | Without: the first three are certain both in data and words and do not name the dictionary; the last two are against the dictionary, name it, and `result` counts them apart; nothing that rests on the dictionary is certain. With: all five are certain. Over every one of AMPATH's files against the 2020 export, without the statement: no fault whose `against` is not "the file itself" is certain, and each such fault's words contain "against the 2020 export" | A fault that rests on the dictionary is certain without the statement |

**Added by the architect after the checks were written** (part 13)

| #   | Given                                                                                                                                           | Then                                                                                                                                                                                                                                                                              | Fault to plant                                                  |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| 29  | Maternity admission v1.0, pre-authorization v1.0, ophthalmology v1.0; a made-up form that asks for all three; a made-up form that asks for two  | `visit-field-not-asked`, a **warning**, "nothing a user sees", `against` "the file itself", naming the field not asked and saying what O4 puts there (today's date; the login's place or provider). None for the form that asks for all three; one for the form that asks for two | A form that asks for all three is flagged                       |
| 30  | Medication refill v1.6                                                                                                                          | One `code-as-number` fault at "Facility MFL code", a **warning**, "wrong or lost record"                                                                                                                                                                                          | A code drawn as a number is passed over                         |

**Planted faults** are planted after the build, in the ordinary way: the 30 above at the least.

**No scenario is added for (a).** It gives the tool nothing to do: there is no publishing step, and scenario 19 with part 4, items 4 and 10, already hold that the tool only reports. When a publishing step is specified, its own scenarios hold the refusal.

## 6. What it assumes of the backend, and concepts

The tool needs a backend only when given `--server`. Each assumption was tried at the drafting, by a plain request, against the test backend the engine's suites were written against, which has not moved here yet. Batch 3 tries them again against the test backend it is given before it relies on them.

| #   | It assumes                                                                                                  | Tried?                                                                                                                                                                                                             |
| --- | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | The server tells, for a concept's id, the kind of answer it holds, its answers, and for a number its limits | **Tried and true.** `GET /ws/rest/v1/concept/<id>?v=custom:(uuid,display,retired,datatype:(display),answers:(uuid),allowDecimal,hiAbsolute,lowAbsolute)` gave "Numeric", no answers, decimals allowed, 0 to 250     |
| 2   | For a concept that holds a list, it lists the answers                                                       | **Tried and true.** A concept came back as "Coded" with two answers                                                                                                                                                |
| 3   | For a concept it does not have, it says "not found" and not something else                                  | **Tried and true.** `404` for an id it lacks; the same for the concept of "Duration of fever?", which that test backend does not hold                                                                              |
| 4   | A concept written as a mapping (`CIEL:5089`) can be asked for as written                                    | **Tried and true.** `GET /concept/CIEL:5089` gave `200`; `GET /concept?source=CIEL&code=5089` gave the same concept                                                                                                |
| 5   | It answers none of this without a login                                                                     | **Tried and true.** `401` without one                                                                                                                                                                              |
| 6   | The server holds a form's file and says whether the form is published                                       | **Tried and true,** and not used by this spec: `GET /form` gives `published` and the file's place, and `GET /clobdata/<id>` gives the file. Kept for the publishing step of decision (a)                           |
| 7   | The five pairs are refused by the server when saved                                                         | **Not tried at the drafting.** Each was tried when the engine's refusals were built and is held by green checks (`s10-Ga-refused` and its family). The spec relies on those                                        |
| 8   | The server refuses an answer that is not among its concept's answers                                        | **Not tried:** it needs a made-up patient and a save, and no kind here depends on it. If a kind is wanted for it, it is tried first                                                                                |
| 9   | Asking for several hundred concepts one at a time is quick enough                                           | **Not tried.** PNC initial v1.0 names 844 concepts. Batch 3 measures it; if it is slow, the awkward spot goes in `docs/backend-friction.md`                                                                        |

**A test backend does not hold AMPATH's dictionary** (assumption 3's second half). So against it, `--server` would call most of AMPATH's concepts missing. That is true of that server and says nothing of AMPATH's forms; it is one more reason such a fault is never certain by itself. The checks use a stand-in server for scenario 22, and the dictionary file for everything else. **No check and no session contacts a server of AMPATH's.**

**Concepts: none new.** The tool makes no concept, saves none, and needs none of its own.

## 7. What stays in the entry engine all the same

The checker finds faults before publishing. A form with a fault may still be published, by someone who did not run it or against a dictionary that changed. So the entry engine keeps, unchanged:

- **At Save, the refused question is named, and nothing is saved,** with the words that tell the nurse to tell the administrator. It is the error the owner asked to be shown.
- **A form with a question that has no id is refused at opening,** and a form with a repeated id opens with the repeat reported (both the owner's decisions).
- **The line under a visit date written as a list,** saying the form will be dated today.
- **The reader and its report** (`readForm`), which decide whether a form opens. The checker reads through it and does not change what it decides.

And the entry engine gains nothing from this spec: no new refusal, no new line, no way round. No existing check is loosened, removed or skipped by it.

## 8. How it sits beside the engine

| Piece                                                  | What it does                                                                                              | When it runs                                        | May it shut a form? |
| ------------------------------------------------------ | --------------------------------------------------------------------------------------------------------- | --------------------------------------------------- | ------------------- |
| The reader (`readForm`, `engine/packages/forms`)       | Reads a form's file into the engine's model, with a report                                                | Every time a form is opened                         | Yes, as today       |
| **The checker** (`checkForm`, `engine/packages/forms`) | Calls the reader, adds the kinds the reader does not look for, and lists everything for the form's author | At a builder's desk and in the distribution's build | **No, never**       |
| The entry screen (`engine/packages/forms-ui`)          | Draws, works out, saves, names the question the server refused                                            | At entry                                            | No                  |

- **One reader, not two.** The checker is a second caller of `readForm`, as the census and the logic sheet already are. It does not read a file its own way.
- **The dependency runs one way.** The checker imports the reader and `cannotTake`. The reader, the save and the entry screen never import the checker. Scenario 25 holds that.
- **The new kinds do not enter `FormReport`.** They live in the checker's own list (`FormCheck`). `FormReport` is held line for line by green checks, and a kind added to it is one step from shutting a form at opening, which the owner ruled out. The one exception is the three lines already approved for the reader's report and waiting there (the checks `s10-Cc-report`, `s10-Fd-report`, `s10-Pa-sgbv`, `s10-Pa-five` in `engine/e2e/forms/pending.json`), which are built in the reader as those checks were written, so that no check changes.
- **What the server refuses is said in one place.** The checker reaches kind 1's five pairs only through `cannotTake`, the function the entry screen uses to name a refused question. A pair added there, after a trial against the server, is graded as the five are in the checker and named at Save in the entry screen, at once.
- **Pure, like the rest of the core.** `checkForm` takes text and a dictionary and returns data. The command reads the files and, if given a server, asks it for concepts by `GET` and hands the answers over as a dictionary.
- **What the trial at the drafting showed.** On newborn admission v1.0 the reader reported nine things and none of the three a nurse met: the number on a list, the date written as a list, "Fever" twice. On consent v1.2 it reported nothing of the shared concept. On telecare v1.4 it reported the three questions with no id as one repeated empty id. So of the 16 kinds, eight are carried and re-worded (3, 4, 6, 7, 8, 10, 11, 15), one is the reader's remainder (16), and seven are new work (1, 2, 5, 9, 12, 13, 14).
- **The architect sits again** only if a batch wants a kind to enter the reader's report, or a new pair in `cannotTake` that changes what the entry screen says.

## 9. Decided by the project owner

Three questions were put to the project owner with the draft. The answers, of 24 Dec 2026, in paraphrase:

**(a) Publishing.** A publishing step may refuse a **new** version of a form that the tool shows cannot be opened or cannot be saved. Those two kinds of fault only; every other fault stays a warning to the publisher and stops nothing. Nothing already published is taken down, whatever the tool says of it. Until there is a publishing step, the tool only reports.

**(b) Shared concepts.** Every concept shared by two questions is listed, as a warning, one line for each concept. The ones that are probably meant (the questions never shown together) are set apart from the rest, not left out.

**(c) The dictionary.** Every fault that depends on the dictionary says "against the 2020 export". None of them is called certain until the tool has been run against the form owner's own dictionary. Faults where the file contradicts itself (no id, a repeated id, an answer twice) stay certain.

**And by the owner's rule of the same day:** the tool is apart from the entry engine; it never edits a form file; in the distribution's build it is a report, never a failure of the build.

**What these changed in this page:**

| Answer | Changed                                                                                                                                                                                                                                                                                             |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| (a)    | Part 1, part 4 item 10. No kind, no scenario, no budget. The tool gains no option                                                                                                                                                                                                                   |
| (b)    | Kind 5's words in part 2; `probablyMeant` and the heading "Probably meant" in part 3. **Scenario 7** (says the consent form's is not probably meant). **Scenario 27** added. Scenario 8 stands (part 10, decision 12)                                                                                  |
| (c)    | A third grade, `against the dictionary`, and the statement `--owners-own` (parts 2 and 3). **Grades changed:** kind 1's five pairs, kind 7, and kind 16's held causes that read the dictionary, from certain to against the dictionary. **Scenarios changed:** 1, 2, 10, 11, 22. **Touched:** 3, 18, 24. **Scenario 28** added. Kinds 2, 3, 4, 6, 8, 10, 11, 12, 13 and scenarios 4, 5, 6, 9, 12, 16, 17 keep "certain" |

## 10. Decided by the architect

For the forms engine an architect decides in the owner's place: the architecture, the spec's questions, the approval of its scenarios. Each decision has its reason and is the owner's to overturn. Not the architect's, and brought to the owner: anything that loosens or removes an existing check, a hard rule, anything like real patient data, a raise of the engine's budget. Nothing here is any of those.

**Approval. All 28 scenarios are approved,** 1 to 26 as amended in part 5 and 27 and 28 as written there. Reasons: each is checkable by a script with no browser; each names its planted fault; together they hold every kind, every item of part 4 and each of the owner's three answers; and none asks the entry engine for anything. Two conditions go with the approval, neither a refusal:

- **Scenarios 13 and 17 carry counts ("exactly 16 files", "exactly five files") that are the engine's earlier figures, not this page's.** If the checks session's own script counts otherwise under the rule as written here, the number is corrected by the architect before the build, never by the builder. The same for scenario 4's nine.
- **Scenario 22 is approved for batch 3 only,** and no other step may reach for a server.

**Decided with the owner's answers:**

10. **Three grades, not two.** *Reason:* (c) forbids "certain" for what rests on the dictionary. Folding those faults into the warnings would put "the server refuses this, if the concept is what the 2020 export says" beside "this label looks like an identifier", and a form's author could no longer tell a proven refusal from a guess. A grade of its own keeps both truths: what the server does is known; what the owner's dictionary holds is not.
11. **"Run against the form owner's own dictionary" is a statement made by whoever runs the tool (`--owners-own`), never something the tool infers.** *Reason:* the tool cannot tell whose dictionary a file or a server is. A server's address proves nothing; a test backend answers the same way. Default off, and the distribution's build never passes it, so the build cannot call such a fault certain by accident.
12. **Two questions in two different groups do not share a concept, and scenario 8 stands.** *Reason:* (b) answered whether shared concepts are listed when the questions are not on screen together; it did not speak of groups. In the record a grouped answer is kept inside its group, so a report can tell the two apart, which is the harm kind 5 names. Listing them would add lines that describe no fault. This is the one place where (b)'s "every" is read narrowly; the owner may widen it, and then scenario 8 turns into a third case of scenario 27.
13. **A publishing step's refusal rests on certain faults only:** those whose grade is `certain` and whose `meets` is "does not open" or "cannot be saved". *Reason:* (a) and (c) together. A refusal for a fault the tool itself will not call certain would refuse a form that may be right. A publishing step publishes to a server, and that server's dictionary is the owner's own for that step, so there the dictionary faults are certain honestly. Nothing is built from this now; it is written so that the step, when specified, starts from it.
14. **`visit-field-kind`, `repeated-id` and `rule-names-missing` meet "a wrong or lost record".** *Reason:* the draft gave each its own phrase and the data has five. A checks session needs one. So by (a) none of the three can stop a publication; a form dated only today is published with a warning to its publisher. The owner may think the date deserves more; it is flagged in part 12.
15. **SGBV's `concept needed` stays kind 7, against the dictionary.** *Reason:* a placeholder that is no id could be called a contradiction of the file, and so certain. But a waiting check already holds it as a concept the server lacks, and changing what a check holds is the owner's. So it keeps its kind and takes the kind's new grade.
16. **Budgets unchanged, $71** (part 11). *Reason:* (a) adds no work; (b) adds one mark and a heading to batch 2; (c) adds one rule of one sentence to the first slice. Two scenarios more for the checks session is within its hour.

**Decided at the drafting, kept:**

1. **It is built on the existing reader, in `engine/packages/forms`,** not as a second reader. Two readers of one file would disagree in time, and the reader's causes are already proven by planted faults.
2. **The new kinds go in the checker's list only, not into the reader's report.** Many green checks hold the reader's report line for line. And a kind added to the reader could come to shut a form at opening, which the owner ruled out.
3. **Beside the grade, what a user meets.** A physician reading the list needs "cannot be saved" before the grade.
4. **Kind 1 treats as proven only what the server has been shown to refuse,** by the same function the entry screen uses. Everything else is a warning until tried.
5. **It never fails a build:** one exit code for "did its work", whatever it found. (Now also the owner's rule.)
6. **Asking a live server is done by the command, with `GET` only, and not through the app's data layer.** The data layer is the running app's; this is a command for a builder's desk, like the harness's scripts. The checking itself stays a pure function that is handed what the server said.
7. **A fault with many places is one fault** (SGBV's 84), and no place is dropped.
8. **Stand-in concepts and parts not judged are notes, not faults.** They are this project's, not the form's author's.
9. **No screen.** If a form-building screen is ever wanted, it shows this list and is specified then, with mockups.

## 11. Building it: a first slice, then small batches

**Not before the engine's move has reached `main`.** Every step works in `engine/` and nowhere else. No step edits `forms/` or `foundation/`; no step contacts a server of AMPATH's; made-up forms and dictionaries only, beside AMPATH's public form files read unchanged. Batches of at most three kinds, each against checks written first by a session that is not the builder.

| Order | Step                | What                                                                                                                                                                                                                                             | Who                                                                                     | Budget          |
| ----- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------- | --------------- |
| 1     | **The first slice** | `checkForm`, `printCheck` and the command, with kinds 1, 2, 3 and 16 (so every finding of the reader is carried), the three grades with `--owners-own`, and the conduct of part 4. It meets scenarios 1 to 5, 18 to 26 less 22, and 28             | One session of the most capable kind: the interface is new                              | 90 minutes, $25 |
| 2     | Checks              | All 28 scenarios, written from this page and the interface in part 3 by a session that does **not** read the slice's code. The slice must pass its own scenarios unchanged; the rest are entered as waiting, in the engine's ordinary way, then locked | A session of the next kind, not the slice's builder                                     | 60 minutes, $12 |
| 3     | Batch 1             | Kinds 12, 13, 14 and SGBV's one line (the four checks waiting in `engine/e2e/forms/pending.json`). Scenarios 10, 16, 17                                                                                                                          | A builder of the ordinary kind, against locked checks                                   | 60 minutes, $8  |
| 4     | Batch 2             | Kinds 5, 9, 15, with "probably meant". Scenarios 7, 8, 13, 27                                                                                                                                                                                    | The same kind                                                                           | 60 minutes, $8  |
| 5     | Batch 3             | `--server`. Scenario 22, part 6's assumptions tried again, and assumption 9 measured. Against a stand-in server and a test backend only                                                                                                          | The same kind                                                                           | 60 minutes, $8  |
| 6     | Planted faults      | The 28, and a run of the tool over all of AMPATH's files, read by a person or the architect for false alarms                                                                                                                                     | A session of the checks' kind, not a builder of any batch                               | 60 minutes, $10 |

About **$71** in all, as the draft had it; (a) to (c) do not change it (part 10, decision 16). It does not raise the engine's total: it is work already counted after the engine's first version. A session that spends its budget with its scenarios unmet stops and hands back to the architect: no extension, no third attempt at the same fix, and a builder never redesigns or edits a locked check.

**The remaining scenarios** (6, 9, 11, 12, 14, 15: kinds the reader already finds, re-worded) are met by whichever of the first slice or batch 1 carries the reader's finding into its own kind; the checks session marks which are waiting after the slice, and the planted-faults step confirms none is still waiting at the end.

**The four waiting checks** were written for the reader's report. Batch 1 adds those lines to the reader's report as the checks were written, and the checker carries them like every other line of the reader. So no check is changed. If one holds something batch 1 cannot give without changing it, batch 1 stops and it goes to the architect, and to the owner if a check would change.

**In the distribution's build,** once the planted faults are done: one line that runs the command over `forms/files/` against the 2020 export, without `--owners-own`, with `--out`, and prints how many faults of each grade. It cannot turn the build red.

## 12. Unsure

- **The rough counts in part 2** are from a short script written at the drafting. The checks session's own count decides.
- **Whether "nine", "five" and "16" (scenarios 4, 17, 13) are exact** under the rule as the tool will apply it. See the approval's first condition.
- **The four waiting checks** were read by name and by their one-line descriptions, not their bodies.
- **Which of the reader's held causes read the dictionary** (kind 16's grade) was not listed at this sitting. The first slice lists them from the reader, the checks session lists them from this page's rule ("rests on the dictionary"), and a disagreement comes to the architect.
- **Decision 12 (groups) and decision 14 (a form that can only be dated today does not stop a publication)** are the two readings of the owner's answers most worth the owner's eye.
- **Kind 9's shape rule** will flag a real word written oddly and miss an identifier written in small letters. It is a warning for that reason.
- **Kind 5's "probably meant".** Telling that two questions are never shown together means reading their hide rules, which the engine can do for simple rules only. A pair with rules too tangled to read is printed among the warnings proper, never under "Probably meant".
- **The paths** are read from the branch `engine-move` as it stood at this sitting. If the move changes before it reaches `main`, the paths here follow it and nothing else does.
- **Part 6's trials** were made against a test backend that is not in this repository. Batch 3 repeats them.

## 13. Ruled after the checks were written

On 25 Dec 2026, with the first slice built and the checks written against it, the architect ruled on the two checks the slice fails, on the checks session's readings, and on the slice's own doubts. The rulings, each with its reason, and the brief for batch 1 are in `specs/form-checker-rulings.md`. What they change on this page:

- **Scenarios 29 and 30** are added (part 5), one for each of kinds 14 and 15, which had none. They are written to the pending checks `fc-visit-field-not-asked` and `fc-code-as-number` as those stand.
- **Scenario 1** is read as "at `durationOfFever`, one fault"; the form has a second, true `answer-kind` fault elsewhere.
- **Scenario 10 and kind 7's example:** SGBV v1.0 names `concept needed` 84 times in 25 questions. The one fault has 84 places, not 84 questions.
- **Part 11, batch 1,** does not add the four waiting lines to the reader's report; they stay with the engine's next sprint, and the checker folds the reader's many lines into one fault by itself. Batch 1 also carries kind 4, which scenario 28 needs.
- **"Rests on the dictionary"** (part 2, kind 16) has an exact rule: the reader stops making the finding under any one of five other dictionaries.
