# One engine, many schemas: can one form engine and one way of building forms serve both AMPATH's forms and the O3 form engine's?

27 Dec 2026. A design sitting by the forms engine's architect. One document: nothing was built,
no check was written or edited, and no form file was changed. Other owners' code was fetched by
`git clone` from github.com and read, never run; versions were asked of the public npm registry.
Two of this repository's own commands were run to count (the census and a form's report); they
read files and print. No server of AMPATH or of OpenMRS was contacted, nobody was asked
anything, and nobody is named. Every patient and every concept in the examples is made up.

This page is for the project owner to judge. The three questions of part 7 were decided on
27 December 2026, each as recommended, and the answers are written there. Every
position is written with its reason so that it can be overturned. This project is not a fork of
OpenMRS and does not speak for it; what is said of the O3 form engine is what its public source
says at the commit named at the foot.

**The question, in paraphrase.** Can one form builder and one form engine load different
schemas, so that AMPATH's forms and those written for the O3 React form engine are both
supported in one place? Or is the difference something AMPATH has to live with?

**Positions already taken by the owner that this page honours.** The ideal is a single React
forms engine that a distribution can extend. Ideally everyone follows one schema, but a
distribution must not be blocked by having to take a change through a community process. The
schema stays as what backs a form. Forms would be built by an agent from an owner's document,
not in a builder program (`docs/design/form-building.md`, on the branch `design-form-building`,
designs that; this page does not redo it and says in part 3 where the two meet). A defective
form is corrected in its schema, never worked round in the entry engine. Sub-forms are of
doubtful value. A form not in use gets no troubleshooting.

**Words used.** A _schema_ is the set of keys a form file may hold and what each means. A
_dialect_ is one group's way of writing the same schema. The _engine here_ is this repository's
forms engine (`engine/packages/forms` and `forms-ui`). The _O3 engine_ is
`@openmrs/esm-form-engine-lib`. The _Angular engine_ is AMPATH's older engine
(`ngx-openmrs-formentry` and its copy published as `@openmrs/ngx-formentry`). A _reader_ is the
part of an engine that takes a form file and gives the engine's own model of the form. A _key_
is a name in a form file (`hide`, `rendering`). The _model_ is what the engine here works from
after the reader: questions of a closed list of kinds, each with a way of saving, and rules as
trees of fifteen closed kinds.

## In short

- **They are not two schemas. They are two dialects of one, and the second grew out of the
  first.** The O3 engine's schema descends from AMPATH's. The public demo content for the O3
  reference application keeps its forms in a folder named `ampathforms`. 112 of AMPATH's 125
  files already carry the O3 engine's `processor` key. The three questions of the worked
  example are, written the plain way, **the same text in both**.
- **In numbers, over AMPATH's 125 files (11,962 questions):** 85.4% of questions use only what
  the O3 engine reads exactly as written; 6.0% use one of twelve re-spellings; 6.1% use
  something the O3 engine has no counterpart for; 3.2% carry a rule that means something
  different there. But the small share is spread thin: **only 6 of the 125 files, and none of
  the 29 in this distribution's map, are free of all three.** So the difference is small per
  question and present in nearly every form.
- **In the other direction, AMPATH's files use none of what the O3 dialect adds:** no
  translations, no post-submission actions, no programme enrolment, no patient identifiers, no
  sub-form pages, no intents. Zero files of 125.
- **The engine here is already half of "one model, a reader for each dialect".** Everything
  past its reader works from the model, and the model names no schema. What ties it to
  AMPATH's dialect is one generated table of keys. Run unchanged on the five public demo forms
  written for the O3 engine, its reader would open one whole and holds four; setting aside
  concepts that AMPATH's dictionary does not have, the schema causes are 23 keys, 6 kinds of
  question, 1 way of saving and 2 helper functions it does not know.
- **Recommendation: alternative (a).** One engine, one model, one reader with a key table for
  each dialect. AMPATH's files stay byte for byte as they are. New forms are written out in the
  shared spelling, with what only one dialect has declared as an extension. The thing to share
  for building is not a builder program: it is the description of a form before any schema,
  the checker, and the dictionary step.
- **What it gives up:** running the O3 engine's own code, and with it any widget or action
  that a site adds as running code; and the O3 form builder program as the place forms are
  made. **Part of the honest answer is "AMPATH lives with it"**, for a short list: rules
  written with the `moment` date library, helpers called the Angular way, alerts, filling in
  the last visit's answer, and decimal-place checks. These work here and will not work in the
  O3 engine as it stands until each form's owner corrects the file or the O3 engine takes the
  feature.
- **The smallest experiment** costs about $25: a second key table, the five public demo forms,
  no screen. Measure: the 88 entries the reader holds for schema causes today fall to 12 or
  fewer, each named as not carried, and AMPATH's census does not move by one figure. The steps
  after come to about $255 in all, predicted now in part 5. None of it raises the engine's
  $2,500; whether to spend it is the owner's decision.
  _Decided, 27 December 2026: the experiment is run now, and nothing after it until AMPATH's forms
  in use are done._
- **Three questions for the owner** are in part 7, each with the answer given on
  27 December 2026.

## The worked example, used throughout

All invented. A cough screen of three questions:

> 1. **Cough today?** One choice of Yes or No. (A coded question.)
> 2. **For how many weeks?** A number from 1 to 52, **hidden unless** the answer to 1 is Yes.
> 3. **Medicines given today.** A group that **repeats**: for each medicine, which medicine (a
>    choice) and for how many days (a number).

The identifiers are written short (`CONCEPT-COUGH`) where a real file holds a long one.

## 1. The two schemas side by side

### The example in AMPATH's dialect

As AMPATH's files most often write it:

```json
[
  {
    "label": "Cough today?",
    "id": "cough",
    "type": "obs",
    "required": "true",
    "questionOptions": {
      "rendering": "select",
      "concept": "CONCEPT-COUGH",
      "answers": [
        { "concept": "CONCEPT-YES", "label": "Yes" },
        { "concept": "CONCEPT-NO", "label": "No" }
      ]
    }
  },
  {
    "label": "For how many weeks?",
    "id": "coughWeeks",
    "type": "obs",
    "questionOptions": {
      "rendering": "number",
      "concept": "CONCEPT-WEEKS",
      "min": "1",
      "max": "52"
    },
    "hide": { "hideWhenExpression": "cough !== 'CONCEPT-YES'" }
  },
  {
    "label": "Medicines given today",
    "id": "medicines",
    "type": "obsGroup",
    "questionOptions": {
      "rendering": "repeating",
      "concept": "CONCEPT-MEDICINE-GROUP"
    },
    "questions": [
      {
        "label": "Medicine",
        "id": "medicine",
        "type": "obs",
        "questionOptions": {
          "rendering": "select",
          "concept": "CONCEPT-MEDICINE",
          "answers": [
            { "concept": "CONCEPT-SYRUP", "label": "Cough syrup" },
            { "concept": "CONCEPT-ANTIBIOTIC", "label": "Antibiotic" }
          ]
        }
      },
      {
        "label": "For how many days?",
        "id": "medicineDays",
        "type": "obs",
        "questionOptions": {
          "rendering": "number",
          "concept": "CONCEPT-DAYS",
          "min": "1"
        }
      }
    ]
  }
]
```

### The example in the O3 dialect

**The same text, key for key.** The O3 engine's types (`src/types/schema.ts`) name `label`,
`id`, `type`, `required`, `questionOptions.rendering`, `concept`, `answers`, `min`, `max`,
`hide.hideWhenExpression`, `type: "obsGroup"` with `rendering: "repeating"` and nested
`questions`, and give each the meaning AMPATH's Angular engine gives it. A form's author
writing for the O3 engine might add `"repeatOptions": { "addText": "Add a medicine", "limit": "5" }`
to question 3 and nothing else.

### Where the example stops being the same

Three small changes that AMPATH's authors make all the time, and each lands in a different
class:

| The change                                                            | AMPATH's dialect                                                                              | The O3 dialect                                                                                   | Class                |
| --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | -------------------- |
| Question 2's rule written the short way                               | `"hide": { "field": "cough", "value": ["CONCEPT-YES"] }` (hidden unless cough is one of them) | Not read. Must be `hideWhenExpression`                                                           | Spelled differently  |
| Warn, without refusing, when the cough has lasted more than two weeks | `"alert": { "alertWhenExpression": "coughWeeks > 2", "message": "Screen for TB" }`            | No such key. Nearest: a validator that gives a warning                                           | One has, one lacks   |
| Refuse a medicine start date in the future, on a date question in 3   | A validator whose rule is `moment(myValue).isAfter(moment())`                                 | `moment` is not provided; the rule errors, the error is logged, and the validator stops refusing | Same word, new sense |

### The example in the engine's own model

What the reader here hands on, in outline (`engine/packages/forms/src/model/model.ts`). It is
the same whichever dialect the file was in:

```text
question "cough"        kind select    saved as obs       concept CONCEPT-COUGH   required
question "coughWeeks"   kind number    saved as obs       concept CONCEPT-WEEKS   min 1, max 52
    shown-unless rule:  comparison( questionValue "cough"  !==  value "CONCEPT-YES" )   type: yes/no
question "medicines"    kind repeating saved as obsGroup  concept CONCEPT-MEDICINE-GROUP
    rows of:  "medicine" (select, obs)   "medicineDays" (number, obs, min 1)
```

The short-way rule of the table above arrives in the model as the same comparison. That is the
whole idea of alternative (a): two spellings, one meaning, held once.

### Where they are the same thing spelled differently: twelve

Counted from AMPATH's 125 files against the O3 engine's types and its default schema
transformer. "Uses" are questions; "forms" are of 125.

| #   | AMPATH writes                                               | The O3 engine reads                                | Uses | Forms | Does the O3 engine accept AMPATH's spelling today? |
| --- | ----------------------------------------------------------- | -------------------------------------------------- | ---- | ----- | -------------------------------------------------- |
| 1   | `answers[].disableWhenExpression`                           | `answers[].disable.disableWhenExpression`          | 182  | 40    | No: ignored                                        |
| 2   | `hide: { field, value }`                                    | `hide.hideWhenExpression`                          | 128  | 19    | No: ignored                                        |
| 3   | `default` on the question                                   | `questionOptions.defaultValue`                     | 207  | 56    | No                                                 |
| 4   | `readOnly`                                                  | `readonly`                                         | 42   | 12    | No                                                 |
| 5   | `questionOptions.dataSource` (a word)                       | `questionOptions.datasource: { name, config }`     | 70   | 53    | No                                                 |
| 6   | `additionalProps.orderTypeUuid`                             | `orderType`                                        | 36   | 19    | No                                                 |
| 7   | `rendering: "encounterLocation"`                            | `rendering: "encounter-location"`                  | 14   | 14    | Set from the question's `type` instead             |
| 8   | "required when" as a validator, `type: conditionalRequired` | `required: { type: "conditionalRequired", ... }`   | 10   | 5     | No (AMPATH also writes the O3 way, 32 times)       |
| 9   | `rendering: "multiCheckbox"`                                | `checkbox` or `checkbox-searchable`                | 926  | 78    | Yes: rewritten on reading                          |
| 10  | `rendering: "numeric"`                                      | `number`                                           | 10   | 7     | Yes                                                |
| 11  | provider, place and date drawn as `ui-select-extended`      | `encounter-provider`, `encounter-location`, a date | 292  | 123   | Yes: set from `type`                               |
| 12  | `required: "true"` (text)                                   | `required: true`                                   | most | 125   | Yes                                                |

Rows 1 to 8, with the mistyped keys named below, are the 714 questions (6.0%) counted as
re-spelled; rows 9 to 12 are counted as
read as written, because the O3 engine already takes AMPATH's spelling. Beside these, 25
questions in 15 forms carry a plainly mistyped key (`hideExpressionWhen`, `allowFutureDate`,
`disableExpression`); those are faults of the form, for its owner, in either dialect.

### Where one has what the other lacks

**AMPATH's dialect has, the O3 engine does not** (uses and forms from the 125 files):

| Feature                                                                                  | Uses | Forms     | In the O3 engine today                                          |
| ---------------------------------------------------------------------------------------- | ---- | --------- | --------------------------------------------------------------- |
| Alerts: a warning under a question (`alert`)                                             | 195  | 35        | No key. A validator may return a warning; nothing reads `alert` |
| Fill in the last visit's answer (`historicalPrepopulate`, with its condition)            | 93   | 11        | Shows the last value; does not fill it                          |
| Decimal-place and whole-number checks (validators `decimal`, `number`)                   | 334  | 26; 2     | Not registered: skipped. `disallowDecimals` covers a part       |
| A number with decimals as its own drawing (`rendering: "decimal"`)                       | 313  | 18        | Not a drawing it lists                                          |
| A time of day (`rendering: "time"`)                                                      | 12   | 11        | Not a drawing it lists (a date may show a time)                 |
| Search against a server address (`remote-select`; a data source with `endpointUrl`)      | 34   | 20; 10    | Named data sources only; a site may register its own            |
| Placeholder text, units, `resetValueOnDisable`, `isSimpleValue`, `showWeeks`, two others | 95   | 9 or more | Not read                                                        |
| Sibling locations (`type: "siblingLocations"`), `rendering: "coded"`                     | 2    | 2         | Not read                                                        |
| Rule vocabulary: the `moment` date library                                               | 361  | 69        | Not provided (it has `dayjs` and its own date helpers)          |

Together: 734 questions (6.1%) use at least one of the first eight rows.

**The O3 dialect has, AMPATH's files do not use** (found in zero of the 125 files unless said):

| Feature                                                                                                                            | What it is                                                                                                                |
| ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Translations (`translations` at the head of the form)                                                                              | A table from a label's text to its text in one language, loaded for the user's language                                   |
| Post-submission actions (`postSubmissionActions`)                                                                                  | Named pieces of running code called after a save. Two come with the engine: enrol in a programme, mark a patient deceased |
| Programme enrolment and state (`type: "programState"`, `meta.programs`)                                                            | A question whose answer is a patient's state in a programme's workflow                                                    |
| Patient identifiers (`type: "patientIdentifier"`, `identifierType`)                                                                | A question whose answer is saved as an identifier of the patient                                                          |
| A comment on an answer, and its date (`showComment`, `type: "obsComment"`; `showDate` is in both)                                  | AMPATH uses the date part 538 times and the comment never                                                                 |
| The provider's role (`type: "encounterRole"`)                                                                                      | A visit field AMPATH's forms do not ask                                                                                   |
| Intents (`behaviours`, `availableIntents`)                                                                                         | One file serving several purposes, each switching rules and required-ness per question                                    |
| Sub-form pages (`isSubform`, `subform`)                                                                                            | A whole other form shown as a page. Distinct from referenced sections, which both have                                    |
| Widgets from outside the engine (`rendering: "extension-widget"`, `extensionId`, `extensionSlotName`)                              | A slot into which a site's own running code draws                                                                         |
| Text, switches and fixed values (`markdown`, `toggle`, `content-switcher`, `fixed-value`)                                          | `fixed-value` appears once in AMPATH's files; the rest never                                                              |
| Repeat limits (`repeatOptions.limit`, `limitExpression`), `inlineRendering`, `defaultPage`, `formOptions`, `readonly` at any level | Layout and small behaviours                                                                                               |
| Rule vocabulary: about thirty helpers of its own (`isDateBefore`, `calcTimeDifference`, `useFieldValue`, `api`, ...)               | Three of AMPATH's forms already call some of them, and in the Angular engine those rules do nothing                       |

**In both, used by AMPATH, and the same:** obs and obs groups, repeating groups, calculated
values (`calculate.calculateExpression`, 309 uses in 54 forms), validators written as rules
(`js_expression`, 3,522 uses in 77 forms), the date validator, the last visit's value
(`historicalExpression`, 1,237 uses in 52 forms, with the same `HD.getObject('prevEnc')`),
visit date, provider and place, diagnoses (106 uses in 64 forms), test orders (34 in 23),
person attributes (36 in 19), files, drugs, problems, side panels (`workspace-launcher`, 119 in
47), and sections taken by reference from another form (`referencedForms`, with content in one
file).

### Where they mean different things by the same word: eight

These are the dangerous ones, because nothing fails: the form opens and quietly does something
else. The first five are from this repository's survey of 19 Dec
(`engine/docs/proposals/ampath-forms-engine-needs.md`, section 5), with its counts.

1. **A rule that names a question the form does not have.** Angular engine: the whole rule
   counts as false. O3 engine: the name is empty and the rest of the rule goes on. Here: the
   reader reports it to the form's author. 211 rules in 58 forms.
2. **A rule that fails while running.** Angular: false, silently. O3: logged to the browser's
   console, and the rule gives nothing. Here: reported before the form is used.
3. **`arrayContains` on a question with one answer.** Angular: works. O3: always "no". 36 rules
   in 22 forms flip.
4. **The growth z-score helpers** take different arguments in the two engines. 18 questions in
   9 forms go blank.
5. **`moment(...)`** is a date in one and an error in the other (361 questions in 69 forms).
6. **"Sub-form"** means a section borrowed from a component file in AMPATH's usage, and a whole
   form embedded as a page in the O3 dialect. The engine here holds a form that names either.
7. **The mark on a saved answer.** The O3 engine writes on each saved answer which question
   saved it (`formFieldPath`, as `rfe-forms-` and the question's id) and looks for that mark
   first when an old encounter is opened, then falls back to the concept. No such mark was
   found in the Angular engine's source. So "the answer to this question" is told by mark in
   one and by concept in the other; the two agree until one form asks one concept twice.
8. **A hidden question's answer.** Here it is emptied and never saved (the design note,
   section 14). The O3 engine tests for hidden questions when it builds what to save. What the
   Angular engine does was not established in this sitting.

379 questions (3.2%) carry a rule with `moment` or a z-score helper; items 1 to 3 are counted
by rule, not by question, in the survey.

### How much of AMPATH's use falls in each class

One script walked every question of the 125 files (nested ones included: 11,962) and marked
it for each class.

| Class                                                                  | Questions | Share | Forms with at least one (of 125) | Of the 29 files in the map |
| ---------------------------------------------------------------------- | --------- | ----- | -------------------------------- | -------------------------- |
| Only what the O3 engine reads as written                               | 10,217    | 85.4% | 6 have nothing else              | 0 have nothing else        |
| A re-spelling (rows 1 to 8, or a mistyped key)                         | 714       | 6.0%  | 100                              | 28                         |
| Something the O3 engine lacks                                          | 734       | 6.1%  | 78                               | 20                         |
| A rule that means something else there (`moment`, z-scores)            | 379       | 3.2%  | 73                               | 26                         |
| What the O3 dialect adds (translations, actions, identifiers, intents) | 0         | 0%    | 0                                | 0                          |

A question can be in two classes, so the middle three rows overlap by 74 questions.

**What the engine here has reached with AMPATH's files,** by its own record: the census reads
all 125 and says 85 would open whole (8 with nothing reported, 77 with things reported) and 40
are held; of the 72 forms likely in use, 56 open; of those 56, 41 are filled, saved and read
back on the test backend. (These are the figures after forms with a group inside a group were
shut, later on 27 December; the last figure was not counted again on a backend.) Its features are counted in 98 rows (the survey's 162 was restated
as 98 on 21 Dec and is no longer the denominator); 83 of the 98 name at least one locked
check, and the proven figure is whatever a fresh run of the suites prints.

**And with the O3 dialect, today, unchanged:** of the five forms of the public demo content,
the reader here would open 1 whole and holds 4. By cause: 126 entries are concepts that
AMPATH's 2020 dictionary export does not have, which is a matter of dictionaries and not of
schema. The schema causes are 88 entries: 64 for keys (23 different keys), 21 for kinds of
question (6 kinds; 16 of the 21 are `markdown`), and 3 rules that call 2 helpers outside the
vocabulary. One of those helpers, `calcPHQ9Score`, is not among the O3 engine's own either: a
site adds it by registering it. That is the O3 engine's own answer to "do not block a
distribution", and part 2 comes back to it.

## 2. The alternatives

What every alternative shares, first, because it removes half the worry. **A form's saved data
does not depend on the schema or on the engine.** In every case what is saved is an OpenMRS
encounter: answers by concept, groups of answers, orders, diagnoses, person attributes. The
reports here read by concept (`docs/design/form-building.md`, part 5; the reports designs). So
no alternative changes what was saved before, and none changes what a report counts, **except
through three narrow doors**: a calculated value worked out differently (z-scores, dates), a
hidden answer saved or not, and a rule that used to refuse a wrong value and no longer does.
Each alternative is judged at those doors.

### (a) One engine model, a reader for each dialect

**What it is.** The engine keeps one model. A reader turns a file of either dialect into it.
Everything else (rules, state, screen, save, edit, checker) never sees a key.

**How far the engine here already is: exactly.** The model (`model/model.ts`) is data only and
names no schema: 21 kinds of question, 9 ways of saving, rules as trees of 15 closed kinds with
types. The rule parser, the typing, the state, the save plan and the edit comparison work from
the model alone. The reader (`reader/read.ts`) looks every key up in a key table
(`reader/key-table.ts`) that is generated from a table in the spec, and reports any key nothing
claims. So the reader is already table-driven, and the half that is missing is: (1) there is
one table, written for AMPATH's dialect, and no notion of "which dialect is this file"; (2) the
closed lists were closed over AMPATH's use, so 6 O3 kinds, 4 O3 ways of saving (identifier,
programme state, comment, provider's role) and about thirty O3 helpers are outside them; (3)
nothing above a question exists for translations, intents or post-submission actions. Item 1
is a reader's matter. Items 2 and 3 are additions to the model, which is the costly part and
the part the experiment measures.

**Because these are two dialects and not two schemas, "a reader for each" is one reader with
two key tables.** Most rows are shared. The tables differ in the twelve re-spellings and in
what each side alone has.

| Matter                    | Under (a)                                                                                                                                                                                                                                                        |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cost                      | The experiment and five steps of part 5: about $255                                                                                                                                                                                                              |
| What breaks               | Nothing of AMPATH's: its files and its table are untouched, and the census must print the same figures. What is never carried: widgets and actions that are a site's running code                                                                                |
| Who maintains it          | This distribution keeps both tables. Each release of the O3 engine that adds a key adds a row or a "not carried" line; the reader reports an unknown key, so a missed release shows as a finding, not as silence                                                 |
| A distribution in a hurry | Adds a row to its own table and, if the model lacks the meaning, an addition to the model in this repository. No community process. The price: the addition is the distribution's to keep                                                                        |
| Saved data                | Unchanged. If O3-dialect forms are saved here, the mark of item 7 must be written as the O3 engine writes it, or an encounter saved here and opened there loses the link from answer to question where one concept is asked twice. A position for the experiment |
| Editing an old encounter  | By the version of the form that saved it, through the same reader. Matching stays by concept and place in the group, as built                                                                                                                                    |
| The form checker          | Works for both at once: it reads the model and the reader's findings. Its kinds of finding need no second copy. A fault that depends on a key's spelling names the dialect                                                                                       |
| Translations              | A new piece of the model: a label's text in each language. Read from the O3 dialect's `translations`; for AMPATH's files, which have none, kept beside the form, not in it                                                                                       |
| Reports                   | Unchanged: by concept. The weave tool of the form-building design reads the model, so it serves both                                                                                                                                                             |

### (b) One schema as the common one, the other converted once

**What it is.** Choose the O3 dialect as the only one. A converter rewrites AMPATH's 125 files
once, with a report of what could not be carried. From then on one schema, one engine.

**What the numbers say it would do.** The eight re-spellings convert by rule: 714 questions.
The `moment` rules mostly convert to the O3 helpers, but each is a rule rewritten by a machine
and so each needs its owner's eye: 361 questions in 69 forms (the survey counts 427 uses, 388 of them
validators). Alerts
could become validators that warn, if the screen shows a warning as AMPATH's users know it: 195.
Filling in the last visit's answer, decimal checks, time, and search against an address have
nowhere to go: about 470 questions would be on the report as not carried.

| Matter                    | Under (b)                                                                                                                                                                                                                                                   |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cost                      | The converter is cheap (about $60). The cost is after it: every converted form in use is a new version that its owner must read and sign, by the owner's own rule that a published file is never edited. 61 forms in use                                    |
| What breaks               | Whatever is on the "not carried" report, silently unless the report is read. And AMPATH's files stop being byte-equal to their source, which `./check guard` holds today                                                                                    |
| Who maintains it          | Nobody, after the day. That is its attraction                                                                                                                                                                                                               |
| A distribution in a hurry | Blocked, exactly as feared: with one schema owned elsewhere, a feature the schema lacks waits for its owner. The O3 engine softens this with registries (below), but a new key or a new place for a rule is not something a registry can add                |
| Saved data                | Unchanged, at the three doors: a `moment` rule converted wrongly lets a wrong date through                                                                                                                                                                  |
| Editing an old encounter  | The old encounter was saved by the old file. It must be opened by the old version (so the old dialect is still read: the reader is not saved after all) or by the converted one (and then what was hidden or required may differ from the day it was saved) |
| The form checker          | Simpler by one table; and the converter's report is a second checker in all but name                                                                                                                                                                        |
| Translations              | Gained at once, in the O3 way                                                                                                                                                                                                                               |
| Reports                   | Unchanged by concept. A converted form is a new version, and the version report of the form-building design would have to be run for each                                                                                                                   |

**Its sound core is kept in the recommendation:** a converter with a report is the right tool
for one job, writing a form out in the other dialect on request (part 3). It is the wrong
foundation, because it makes AMPATH's forms wait on a schema it does not own.

### (c) A common schema that is a superset, with extensions declared and named for their owner

**What it is.** One written schema holding the shared core, and beside it extensions that each
say whose they are: for instance `"x-ampath": { "alert": { ... } }`, or a list at the head of
the form, `"extensions": ["ampath/alerts", "ampath/prepopulate"]`. An engine that does not know
an extension must say so, not pass over it.

**What is good in it.** It is the only alternative that states, in the file, which features a
form needs. The O3 engine's published schema already half allows it: its JSON Schema
(`form.schema.json`, bundled in the builder) does not refuse unknown keys, so an extension key
passes its validation. And the O3 engine has eight places where a site registers running code
without anybody's leave: drawings of a question, validators, ways of saving, post-submission
actions, data sources, helper functions for rules, schema transformers, and whole form
processors.

**What is wrong with it as a foundation.** A superset schema needs someone to own the core, and
that is a community process by definition. And the O3 engine's way of extending is to register
running code; an engine that passes over what it does not know is exactly how a validator
stops refusing without anyone hearing of it.

| Matter                     | Under (c)                                                                                         |
| -------------------------- | ------------------------------------------------------------------------------------------------- |
| Cost                       | Writing the schema is cheap. Agreeing it is not this project's to price                           |
| What breaks                | Nothing here. Elsewhere, an engine that ignores a declared extension does less than the form says |
| Who maintains it           | The core: whoever the community names. Each extension: its distribution                           |
| A distribution in a hurry  | Not blocked: it declares an extension and builds it. This is the alternative's whole point        |
| Saved data, old encounters | As (a)                                                                                            |
| The form checker           | Gains one useful finding: "this form needs an extension this engine does not have"                |
| Translations               | In the core, the O3 way                                                                           |
| Reports                    | Unchanged                                                                                         |

**Its sound core is kept in the recommendation too:** new forms written here declare what only
one dialect has. That is (c) used as a writing rule inside (a), without waiting for anyone to
agree a core.

### (d) Two engines behind one screen

**What it is.** The chart offers one list of forms. A form of AMPATH's dialect opens in the
engine here; a form of the O3 dialect opens in the O3 engine, which the distribution's
foundation can already load.

| Matter                    | Under (d)                                                                                                                                                                                       |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cost                      | The least to start (about $40: the list, the switch, a check that each form opens in the right one). The most to live with                                                                      |
| What breaks               | One clinic, two behaviours: a required question, a hidden answer at save, a wrong date refused or not, each depending on which engine a form happened to open in. The three doors are wide open |
| Who maintains it          | The O3 engine: its community. The engine here: this distribution. The seam between them: this distribution, for ever                                                                            |
| A distribution in a hurry | Not blocked: it writes for whichever engine has the feature. That is also the harm: the choice of engine becomes a property of each form                                                        |
| Saved data                | Both save encounters. The mark of item 7 is written by one and not the other                                                                                                                    |
| Editing an old encounter  | Must open in the engine that saved it, so each encounter has to say which, and that is kept nowhere today                                                                                       |
| The form checker          | Checks the forms of one engine only. O3-dialect forms go unchecked, or get the checker's reader anyway, which is (a)                                                                            |
| Translations              | Two ways at once                                                                                                                                                                                |
| Reports                   | Unchanged by concept; exposed at the three doors                                                                                                                                                |

It is the right answer to one narrow need: a site that must show a form with a widget that is
running code, tomorrow. It is not one engine, and it is the opposite of the owner's ideal.

### (e) AMPATH lives with its own schema and engine

**What it is.** Nothing changes. The engine here reads AMPATH's dialect and nothing else. Forms
written for the O3 engine are not this distribution's concern.

| Matter                    | Under (e)                                                                                                                                                             |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cost                      | Nothing now. Later: every form the wider community shares (a ministry's form, a programme's package) is rebuilt by hand, and the two dialects drift further each year |
| What breaks               | Nothing                                                                                                                                                               |
| Who maintains it          | This distribution, alone                                                                                                                                              |
| A distribution in a hurry | Never blocked                                                                                                                                                         |
| Everything else           | As today                                                                                                                                                              |

It is honest and cheap, and the numbers argue against it: with 85% of questions already the
same text and the remainder a short, counted list, the two are close enough that living apart
is a choice, not a necessity.

## 3. The builder

The owner's position is that forms here are built by an agent from an owner's document. So
"one builder" cannot mean one builder program. The form-building design lays out nine steps;
four things in them could be shared between dialects, and they are not equally worth sharing.

| What could be shared                                                                                 | Is it worth sharing?                                                                                                                                                                                                                                                                                                                                                                            |
| ---------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **The builder program** (the O3 form builder, `@openmrs/esm-form-builder-app`)                       | No, here. As read: it edits the schema directly (a screen of pages, sections and questions; a JSON editor; a check of the file's shape against the bundled JSON Schema; a check that each concept exists; a translations screen). Rules are typed as text. It assumes the O3 engine's lists of types and drawings, and that the person at the screen knows the schema. It remains a fair viewer |
| **The description of a form before any schema**                                                      | **Yes: this is the thing to share.** See below                                                                                                                                                                                                                                                                                                                                                  |
| **The checker**                                                                                      | **Yes.** Under (a) it is shared for nothing: it reads the model                                                                                                                                                                                                                                                                                                                                 |
| **The dictionary step** (finding each question's concept, in the site's dictionary first, then CIEL) | **Yes, and it is already independent of any schema.** A concept is a concept in both dialects. It is also where a form written elsewhere most often fails here: 126 of the 214 held entries of the five demo forms were concepts, not keys                                                                                                                                                      |

**The intermediate description.** The form-building design has the agent write "what I
understood" back to the owner in plain words, then a schema and a build record. Between those
two there is, in effect, a description of the form that is not yet a file: each question, its
kind, its concept, its answers, its rules in words and as a tree, what is required, what is
saved where. **The engine's model is that description.** It is already data only, already
closed, already typed. The position of this page: the build record of the form-building design
should hold the form in the model's terms, and the schema file should be _written out_ from it
by a writer, the reader's mirror. Then "one builder" means: one description, one checker, one
dictionary step, and a writer for each dialect.

This is where the two designs must meet, and only there: **the form-building design says its
step 5 puts out "the schema, in AMPATH's JSON shape". Under this page's recommendation that
becomes "the form in the model's terms, written out in the shared spelling".** Nothing else in
that design changes. If the owner rejects this page, that design stands as written.

**Could one description be written out as either dialect? Yes. What is lost each way:**

| Written out as                           | Carried                                                                                                                                             | Lost, and so listed on the writer's report                                                                                                                                                                                                                                  |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The O3 dialect, for the O3 engine        | The example whole. All twelve re-spellings. Date rules, written with the O3 helpers because the model holds a date operation, not the word `moment` | Alerts (or written as warning validators, if the owner accepts that they look different). Filling in the last visit's answer. Decimal-place checks beyond "no decimals". Time of day. Search against an address. The strictness: a rule the model typed is plain text again |
| AMPATH's dialect, for the Angular engine | The example whole. Alerts, prepopulation, decimal checks                                                                                            | Translations. Post-submission actions. Identifiers and programme states. Intents. Comments on answers. Repeat limits. The O3 helpers with no Angular twin                                                                                                                   |

So a form that keeps to the shared core loses nothing either way, and the writer's report is
the list of what a form's owner chose that only one side has. That report is what a physician
needs to read before a form is lent to another site.

## 4. The recommendation

**Alternative (a): one engine, one model, one reader with a key table for each dialect; and
for new forms, the writing rule borrowed from (c).** In four sentences:

1. AMPATH's 125 files are read as they are, for good, through AMPATH's table. They are not
   converted and not edited.
2. A file of the O3 dialect is read through a second table into the same model. What the model
   cannot hold is reported by name and the form is held, as an AMPATH form with an unknown key
   is held today. Nothing is passed over in silence.
3. A new form built here is held in the model's terms and written out in the shared spelling:
   where the two dialects spell one thing two ways, the O3 engine's spelling; where only one
   has a thing, the key as its owner writes it, and the form says at its head which such
   features it uses.
4. Running code from outside the engine is carried by name only: a post-submission action or a
   helper is on a list in this repository, written and checked here, or it is "not carried".
   This keeps the project's rule that nothing typed into a form is run as a program.

**Why this one.**

- It is the only alternative under which a distribution is never blocked _and_ nothing is
  passed over in silence. (b) blocks. (c) and the O3 engine's registries do not block but rely
  on engines ignoring what they do not know. (d) and (e) do not block and do not unify.
- It is what the numbers describe: one schema in two dialects, 85% identical, a counted
  remainder. A table of spellings is the natural size of that problem.
- It is mostly built. The costly parts of an engine (typed rules, state, save, edit, the
  checker, the screen) are schema-free here already.
- The O3 engine itself points the same way: it has a registry of schema transformers, run on
  every form before use, and its default one already rewrites four of AMPATH's spellings. The
  idea that a file is turned into what the engine wants at the door is not foreign to it.
- It serves the owner's wish for one engine extensible by a distribution, read as: one engine
  _at a site_, whose extension point is a row in a table and an addition to a closed model,
  both in the open.

**What it gives up.**

- **The O3 engine's own code.** Fixes and features made there arrive here only as rows someone
  adds. The work of keeping up is this distribution's, for as long as it wants both dialects.
- **Widgets and actions that are a site's running code** (`extension-widget`, a registered
  drawing, a registered post-submission action). A form that needs one is held here.
- **The O3 form builder as the place forms are made.**
- **The comfort of a single owner of the schema.** Two tables can disagree about a shared key.
  The guard against that is in part 5: shared rows are written once.

**Is the honest answer in part "AMPATH lives with it"? Yes, in two directions.**

- _Living with its own features, kept here and not found elsewhere,_ until each is corrected in
  the form or taken up by others: rules written with `moment` (69 forms); helpers called the
  Angular way (z-scores, 9 forms; `arrayContains` on one answer, 22 forms); alerts (35 forms);
  filling in the last visit's answer (11 forms); decimal-place and whole-number checks (26
  forms); time of day (11); search against an address (20). An AMPATH form using these opens
  correctly here and does not open correctly in the O3 engine as it stands.
- _Living without some of the O3 engine's features:_ widgets from outside, intents (reported,
  not acted on), sub-form pages (held, as the owner doubts their value), and any
  post-submission action not on the list.

Everything else, which is most of both, is shared.

**What would have to be true for this to be wrong.**

1. _The model is not as schema-free as it reads._ If carrying the O3 dialect needs changes
   through the state and the save plan for each feature, the cost is several times the
   prediction and (e) with a converter for borrowed forms is cheaper. The experiment's stop
   tests exactly this.
2. _The O3 dialect's forms in real use lean on running code._ If most forms that sites share
   need an extension widget or a custom action, an engine that holds them serves nobody, and
   (d) is the practical answer for those forms. Five demo forms cannot settle it: one of the
   five uses a widget, and it is the cookbook, written to show every feature.
3. _"A single React forms engine" means the community's own code and nothing else._ Then the
   answer is (b) with AMPATH's features offered upstream one at a time, and the engine here is
   a proving ground and a checker. That is a different project, and question 1 asks it.
4. _The O3 schema moves faster than a table can follow._ Between the survey of 19 Dec and
   today it stood at 5.0.0. If each release brings many keys, upkeep outruns its worth.
5. _Nobody outside AMPATH ever wants a form to cross._ Then the second table is unused, and its
   cost was the experiment's $25 and no more, if the owner stops there.

## 5. What it would take

**Where the money stands.** The forms engine's total is $2,500. About $830 was spent before
the form checker, and the checker's line has grown to about $110
(`specs/form-checker-rulings.md`). This page raises nothing. The work below would cost about
$255 if every step took its whole budget. Whether that is taken from what remains, set against
the sprints still owed to AMPATH's own forms (20 of 61 forms in use are not yet saved and read
back), or not spent at all, is the owner's decision. _Decided, 27 December 2026: the experiment
now, and none of the steps after it until AMPATH's forms in use are done._

### The experiment: can the reader here read the O3 dialect without the model moving?

_Ruled, 27 December 2026 (`docs/one-engine/experiment-rulings.md`), after the checks were written
(`docs/one-engine/experiment-checks.md`). The figures below are as first written and are kept so
that the change can be seen. Three of them are restated there: today 2 of 5 open, not 1, because
the made-up dictionary no longer masks the surgery form; the keys are 25 and 2 refused values,
not 23; and the prediction is 3 of 5, not 4, because `calcPHQ9Score` has no definition this
project has read and does not join until step 2. Also ruled there: what a form writes for every
intent is acted on, as a re-spelling of plain keys, and named intents are reported; patient
identifier, programme `meta`, post-submission action and comment hold the cookbook beside the
widget and the content switcher; a kind of question the model gains is accepted by the O3 table
only, so that AMPATH's census cannot move; and the stop is counted over the lines the command
prints. One short checks sitting, about $3, restates the checks before the builder starts._

- **What is done.** A second key table, for the O3 dialect, in which every key of the five
  public demo forms is classed as the AMPATH table classes its own: acted on, read and not
  acted on, or not carried, each with its reason. The reader chooses a table by a mark the
  caller gives, never by guessing from the file. Shared rows are written once and used by both.
  The helpers the forms call that the model can already express (`calcEDD`) join the
  vocabulary. No screen, no backend, no save.
- **The forms.** The five of the public demo content for the O3 reference application, at the
  commit named at the foot, copied into the checks' own folder with their source noted, and
  read against a small made-up dictionary holding their concepts, so that concepts do not mask
  the schema.
- **The measure.** Printed by the census, not judged by a person. Today: 1 of 5 would open
  whole; 88 entries held for schema causes (64 keys, 21 kinds, 3 rules). **Predicted after: 4
  of 5 would open whole; 12 or fewer entries held, all in the cookbook form, each a feature
  named "not carried" in part 4 (the widget, the content switcher, intents).** And the census
  of AMPATH's 125 files prints 8, 83 and 34 as it does today, with not one finding changed.
- **The stop.** If more than 8 of the 23 keys cannot be classed without a change to the model
  beyond adding a kind of question or a way of saving, the sitting stops and reports: the claim
  that the model is schema-free has failed, and the recommendation with it. If AMPATH's census
  moves, the sitting stops.
- **Budget.** A checks session first, 30 minutes, $4, writes the checks from this page (the
  two censuses, the classed table, a planted fault: a shared row changed for one dialect must
  turn a check red). A builder of the ordinary kind, 90 minutes, $14, two tries at one fix. The
  architect's ruling on what the builder asks, $7. **About $25.**
- **Why this and not five AMPATH forms opened in the O3 engine.** That direction was already
  measured from source by the survey of 19 Dec, and its answer is known: they open and quietly
  do less. Running it would cost a full O3 site and tell the owner what part 1 already counts.

### The steps after, predicted now

Each is a checks session and then a builder, as the engine's sprints have been. Each ends in a
figure a command prints. They are taken only if the step before met its prediction, and only
in this order. None starts before the owner has answered question 3.

| Step | What                                                                                                                                                                                                             | Predicted result, to be counted against                                                                                                         | Budget   |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| E    | The experiment above                                                                                                                                                                                             | 4 of 5 would open whole; 12 or fewer held entries; AMPATH's census unmoved                                                                      | $25      |
| 1    | Open, fill, save and read back on the test backend, through the screen, with made-up concepts loaded: the kinds `markdown`, `toggle`, `fixed-value`, `checkbox-searchable`; the answer's mark written the O3 way | 3 of the 5 demo forms filled, saved and read back (ward admission, surgery, the cookbook's library). The count of AMPATH's forms stays 41 of 61 | $45      |
| 2    | The ways of saving AMPATH's forms do not use: patient identifier, programme state, comment on an answer, provider's role; and the two post-submission actions that come with the O3 engine, as named entries     | 4 of 5 saved and read back (mental health joins, with `calcPHQ9Score` added to the list of helpers). The cookbook: every page but the widget's  | $55      |
| 3    | Translations: a label in each language in the model; read from the O3 dialect's `translations`; for AMPATH's files, kept beside the form                                                                         | One demo form and one AMPATH form shown in a second language, every label, with a count of labels lacking a translation                         | $35      |
| 4    | The writer: a form in the model's terms written out in the shared spelling, with its report. Proof by round trip: written out, read back, the two models equal                                                   | Round trip equal for the 5 demo forms and for 20 of the 29 files in the map; for the other 9, the report names what did not survive             | $55      |
| 5    | The crossing, once, as evidence: three AMPATH forms in use written out by step 4 and opened in the O3 engine in a throwaway site, with the writer's report beside what is seen                                   | Every difference seen is on the report. One not on the report is a finding against the writer, not a thing to mend in a form                    | $40      |
|      | **Total, if every step takes its whole budget**                                                                                                                                                                  |                                                                                                                                                 | **$255** |

**The overall prediction, made now:** after step 2, 4 of the 5 public demo forms are filled,
saved and read back by the engine here; the fifth never is, by decision; AMPATH's figures have
not moved; and the model has gained 4 kinds of question, 4 ways of saving and one new piece
(labels by language), with no change to how a rule is typed or run. If the model needed more
than that, this page was wrong about what it would take, and says so here in advance.

**What is not in any step:** intents (reported, not acted on); sub-form pages (held); widgets
from outside (held); following the O3 engine's releases after 5.0.0 (a row or two at a time,
when a form in use needs it, by the owner's rule that a form not in use gets no
troubleshooting).

## 6. What this means for the community

Soberly. This project is one distribution's work. It is not a fork of OpenMRS, has no standing
in its community, and nothing here was discussed with anyone there. The O3 engine and its
schema are theirs to steer.

**What could be offered upstream, as offers, through that community's own process and only
with the owner's word:**

- **The counts.** The side-by-side of part 1 and the survey of 19 Dec say, with numbers from
  125 forms in real use, where a form moved from the Angular engine to the O3 engine quietly
  does less. That is useful to any site making the same move, whatever engine it ends with.
- **Three small changes to the O3 engine's default transformer,** each a re-spelling it does
  not yet accept: the answer-level `disableWhenExpression` (1,153 rules in 40 of AMPATH's
  forms), the short `hide: { field, value }` (128 in 19), and `default` (207 in 56). Each is
  the kind of rewrite that transformer already does for four others.
- **A statement of what each key means,** in the form of the classed key table: the published
  JSON Schema says what shape a form may have; it does not say what a key does. A table that
  does, with a made-up form for each row, would serve builders and checkers of any kind.
- **The checker's idea,** not its code: that a rule naming a question the form does not have,
  or a key no engine reads, is told to the form's author before the form is used.

**What stays a distribution's own:** AMPATH's forms and their owners' corrections; AMPATH's
features until someone else wants them (alerts, filling in the last visit, decimal checks,
rules written with `moment`); the engine here and its rule that nothing typed is run; the
weave between forms and reports; and every decision about which forms are in use.

**What is not claimed:** that the O3 engine should adopt anything of this; that the dialect
table is a standard; that a form which opens here is a form the O3 engine's maintainers would
call valid.

## 7. Three questions for the owner

**Question 1. When you say a single forms engine, do you mean one engine at a site that reads
both ways of writing a form, or the community's own engine and no other?**

An example. A neighbouring programme shares a mental health screening form written for the O3
engine. Under the first meaning, the engine here opens it through a second table of keys, and
tells its author about anything it cannot carry. Under the second, AMPATH's forms are converted
to the O3 engine's schema once, AMPATH's missing features are proposed to that engine's
maintainers one at a time, and the engine here becomes a checker and a proving ground.

- (i) One engine at a site, reading both. **_Decided, 27 December 2026._** It keeps
  AMPATH's forms untouched and never makes AMPATH wait on anyone.
- (ii) The community's engine only, with AMPATH's forms converted. About 470 questions would have nowhere to go on the day, and each converted form in use needs its
  owner's signature.
- (iii) Neither: AMPATH's dialect only, as today.

**Question 2. When a new form is built here, and the two dialects spell one thing two ways,
which spelling is written into the file?**

An example. "Hide 'for how many weeks?' unless the patient has a cough." AMPATH's files
sometimes write this the short way (a field and a list of values), which only the Angular
engine reads; the long way (a rule in words) is read by both.

- (i) The spelling both read, and where there is none, the O3 engine's; with AMPATH-only
  features (an alert, say) written as AMPATH writes them and listed at the head of the form.
  **_Decided, 27 December 2026._** A new form then opens in the O3 engine with nothing lost but what the list
  names. The cost: a new AMPATH form using none of those features may no longer open correctly
  in AMPATH's old Angular application.
- (ii) AMPATH's old spelling throughout, so that new forms still open in the Angular
  application. The cost: every new form adds to what must one day be re-spelled.
- (iii) Both files written each time, one for each engine. The cost: two files to keep equal.

**Question 3. Should the $25 experiment be run now, or only after the rest of AMPATH's forms
in use are saved and read back?**

An example of what waiting risks. The model is still growing: 20 of the 61 forms in use are
not yet saved and read back, and each sprint adds to it. If it has quietly taken AMPATH's
spellings into its shape, that is cheapest to learn now and dearest to learn after five more
sprints.

- (i) The experiment now, and nothing after it until AMPATH's 61 are done. **_Decided,
  27 December 2026._** $25, one figure, and the owner knows whether the idea holds.
- (ii) Nothing now. The whole question waits until AMPATH's forms are finished.
- (iii) The experiment and steps 1 and 2 now ($125), because a form from elsewhere is wanted
  soon.

## 8. What I am unsure of

- **Five demo forms are a thin sample of the O3 dialect in use.** One was written to show every
  feature and one is a library of fragments. No other public site's O3 forms were read.
- **The classes were marked by a script reading keys and rule text,** not by running either
  engine. A re-spelling the O3 engine handles in a place not read would be counted against it.
  The eight differences of meaning lean on the survey of 19 Dec for five of their counts.
- **The O3 engine's rule runner was read in outline only** (it compiles and evaluates through
  the O3 framework). Whether a site could register `moment` as a helper and so make AMPATH's
  date rules run there unchanged was not tried; if it can, the "AMPATH lives with it" list
  for dates is shorter, at the price of a registered library.
- **What the Angular engine does with a hidden answer at save** was not established.
- **"83 of 98 rows name a check" is not "83 features proven".** The suites were not run in this
  sitting; the proven figure is the engine's to print.
- **The prediction of what the model must gain** (4 kinds, 4 ways of saving, labels by
  language) was made from reading, and is the thing the experiment exists to test.
- **The budgets** are sized by the form checker's batches ($8 for an hour of building), not by
  the engine's own sprints, whose costs were not found in this repository.
- **The time of this sitting** could not be told from the session's own clock, which moved
  less than the work plainly took.

## Where this was read

| What                         | Where                                                                                                                                                                             | Version or commit                                                                   |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| AMPATH's forms               | `forms/files/` here (125 files, read-only), from `AMPATH/openmrs-content-amrs`                                                                                                    | `136a9ba`                                                                           |
| The engine here              | `engine/packages/forms`, `engine/e2e/forms/features.json`, `engine/docs/proposals/`, `specs/`                                                                                     | this branch's parent, `78cabdb`                                                     |
| The O3 engine                | `openmrs/openmrs-esm-form-engine-lib`: `src/types/schema.ts`, `src/transformers/`, `src/registry/`, `src/utils/expression-runner.ts`, `src/adapters/`, `src/hooks/useFormJson.ts` | `9b14c5d` (19 Dec 2026); npm latest 5.0.0                                           |
| The O3 form builder          | `openmrs/openmrs-esm-form-builder`: `src/form.schema.json`, `src/components/`, `src/constants.ts`                                                                                 | `1be5bf3` (19 Dec 2026); npm latest 3.6.0                                           |
| AMPATH's Angular engine      | `AMPATH/ngx-openmrs-formentry`: the question factory, the hiders, the expression runner                                                                                           | `c996a7a` (9 Jan 2026), 2.12.27; the copy `@openmrs/ngx-formentry` is 20.1.0 on npm |
| Five forms for the O3 engine | `openmrs/openmrs-content-referenceapplication-demo`, `configuration/backend_configuration/ampathforms/`                                                                           | `820387c` (10 Dec 2026)                                                             |
| The form-building design     | `docs/design/form-building.md` on the branch `design-form-building`, as it stood during this sitting                                                                              | read in outline only                                                                |

The counts of part 1 came from two short scripts written for this sitting and not kept: one
counts every key and value of the 125 files, the other marks each question for each class.
Their rules are the tables of part 1; anyone can write them again from those tables.
