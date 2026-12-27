# F3: how much of AMPATH's forms is the same questions asked again

Step F3 of [the design](../../design/form-building.md). A measurement: one script that reads and
prints, and this page. No form file was changed and nothing was built into the product. Every
recurring set is listed in [sets.md](sets.md).

**In plain words.** Much of AMPATH's forms is the same questions asked again. Counting one version
of each form, 59 of every 100 questions sit in a section or group whose exact concepts appear
together in at least one other form; with near-matches allowed, 71. Among the 29 forms in use it
is 70 and 76. The copies have mostly not stayed the same. Of 231 sets that recur exactly, 68 are
still identical, 6 differ only in wording, order or how a question is drawn, and 157 differ in
what is recorded or asked: the answers offered, whether an answer is required, when a question
shows, or what is refused. In 57 of the 231 the copies offer different answers or disagree on
whether an answer is required, which is drift beyond any difference in how a rule is written.

## What "the same set" means here

- A **question** is known by its concept. The visit's date, place and provider, and facts kept on
  the person's record, have no concept and are known by their kind. Questions with no usable
  concept (60, such as `concept needed`) are left out.
- A **place** is one section, or one group inside it, of one form. Its set is the concepts in it,
  with those of its groups. A set has at least two concepts.
- **Strict:** two places hold the same set when their concepts are exactly the same.
- **Loose:** the strict sets are taken, most widespread first. Each joins the first earlier group
  whose starting set shares at least two concepts with it and at least half of the two combined;
  otherwise it starts a group. A group's concepts are those in at least half of its copies.
- A set **recurs** when two or more forms hold it. A form is its file name without the version, so
  versions of one form are never counted as reuse. The copy taken is the version in use, else the
  latest. `test.json` and `test tb.json` are left out, and the two "test form v10.0" files are
  folded into the forms they are named after. That makes ten forms with several versions; without
  that folding it is the design's nine.
- Sets can sit inside one another (a group and its section), so the counts of sets are not counts
  of separate things. The share of questions counts each question once.

## The counts

|                                          | Strict | Loose |
| ---------------------------------------- | -----: | ----: |
| Sets recurring in 2 or more forms        |    231 |   191 |
| of which 3 or more questions             |    177 |   145 |
| in 10 forms or more                      |     30 |    39 |
| in 2 or more forms in use                |    105 |    80 |
| Copies identical                         |     68 |    25 |
| Differ in wording, order or drawing only |      6 |     3 |
| Differ in what is recorded or asked      |    157 |   163 |
| Answers or required differ               |     57 |    80 |

How the copies differ, by the number of sets showing each difference (a set can show several):

| Difference                     |            Strict | Loose |
| ------------------------------ | ----------------: | ----: |
| Hide rule                      |               129 |   144 |
| Validators and limits          |                63 |    70 |
| Answer lists                   |                44 |    62 |
| Required                       |                22 |    43 |
| Answer wording                 |                47 |    68 |
| Label wording                  |                29 |    70 |
| Drawn as                       |                23 |    30 |
| Order                          |                 3 |    40 |
| Which questions are in the set | 0 (by definition) |   106 |

The three most telling differences:

1. **One list, five lists.** The reason for stopping antiretrovirals is offered in five different
   answer lists across the copies of the ART plan set. The adult initial form offers "lost to
   followup"; the adult return form does not. The regimen started also has five lists.
2. **Required on one form, not on another.** The partner-violence questions must be answered on the
   adult initial form and need not be on the PrEP follow-up form.
3. **Different limits for one measurement.** Diastolic blood pressure accepts 0 to 200 on the adult
   initial form and 0 to 150 on the theatre nursing notes. A dose in milligrams accepts up to 2000
   on one and 1000 on the medication refill form.

## The ten most repeated sets

Loose definition. A **shape** is one distinct copy.

| Set | What it is                                        | Forms | In use | Shapes |
| --- | ------------------------------------------------- | ----: | -----: | -----: |
| L1  | visit date, provider, place                       |    92 |     24 |     33 |
| L2  | referrals made, and "other"                       |    20 |     12 |     15 |
| L3  | reason TB prophylaxis stopped, and toxicity cause |    20 |      9 |      9 |
| L4  | partner violence screen                           |    19 |     10 |      6 |
| L5  | drug side effects                                 |    18 |      8 |     10 |
| L6  | medication added: drug, frequency, numbers        |    17 |      9 |      5 |
| L7  | current TB regimen and dose                       |    17 |      9 |      5 |
| L8  | ART plan, reasons and regimen                     |    15 |      9 |     14 |
| L9  | where TB medicines are picked up                  |    15 |      9 |      3 |
| L10 | diabetes treatment and dose                       |    15 |      8 |      2 |

## The ten most worth a library entry

Chosen by judgement from the measured table, in this order of weight: a report's definition page
reads it; many forms in use hold it; it is one thing a programme could own; the copies have drifted
in what is recorded.

|     | Set (number in sets.md)                        | Forms / in use / shapes | Why                                                              |
| --: | ---------------------------------------------- | ----------------------- | ---------------------------------------------------------------- |
|   1 | ART plan, reasons and regimen (L8)             | 15 / 9 / 14             | Read by reports (1255, 1250); five answer lists for one question |
|   2 | On ART: regimen, reason, line (L25)            | 13 / 8 / 12             | Read by reports (1088); six answer lists for the current regimen |
|   3 | Transfer out (L21)                             | 14 / 8 / 4              | Read by reports (1285); few shapes, so cheap to agree            |
|   4 | Visit date, provider, place (L1)               | 92 / 24 / 33            | On nearly every form; the design's own first example             |
|   5 | TB screen: symptoms, status, chest X-ray (L11) | 15 / 8 / 10             | A programme's screen; answers and required differ                |
|   6 | TB treatment plan and regimen (L12)            | 14 / 9 / 10             | Ten questions, in 9 forms in use; rules differ                   |
|   7 | Referrals made (L2)                            | 20 / 12 / 15            | Most forms in use of any clinical set; eleven answer lists       |
|   8 | Partner violence screen (L4)                   | 19 / 10 / 6             | A screen that reads as one unit; required differs                |
|   9 | Vital signs (L14)                              | 14 / 8 / 6              | Limits differ, which decides what can be saved                   |
|  10 | Drug side effects (L5)                         | 18 / 8 / 10             | Five answer lists for the type of side effect                    |

Beside these, **the return date needs an entry of one question.** It is the fact the design names
first, and it is mostly not part of a recurring group, so a table of sets of two or more does not
show it: 48 forms (19 in use) ask it, in 26 shapes (23 counting only what is recorded), under 9
labels, required on 32 and not on 16.

The reach of an entry is narrower than the counts suggest. The large clinical sets are held by much
the same forms: the adult, youth and paediatric HIV visit forms and the antenatal and postnatal
ones. A library would mostly keep that one family of forms in step.

## The form that names sub-forms

`poc mdt form v1.3.json` names three (Morisky adherence, mental health, enhanced adherence), and
**takes nothing from them by reference:** none of its pages, sections or questions points into one,
and its sections are written out in full. The three named component files are not among the 125, so
whether its questions match them cannot be checked. The design records that the entry engine's
reader refuses the file because it names them. That was not tried here.

## Measured beside predicted

| Predicted (design, step F3)               | Measured              |                      |
| ----------------------------------------- | --------------------- | -------------------- |
| At least 5 sets recur in 10 forms or more | 30 strict, 39 loose   | Met, many times over |
| The return date takes more than 3 shapes  | 26 shapes in 48 forms | Met                  |
| Stop if fewer than 3 sets recur           | 231 strict, 191 loose | Not stopped          |

The design says the return date is in 54 forms. That counts files: 52 here name it, and the two
left-out test files make 54.

## What the script cannot see

- **Whether two copies were meant to be the same.** It sees that concepts appear together.
- **Meaning.** Two concepts for one fact count as two questions, so reuse is undercounted. One
  concept used for unlike things (`FREETEXT GENERAL`, 49 shapes) is counted as one.
- **Whether two rules do the same thing.** Rules are compared as text, after each question's
  identifier is replaced by its concept. Two ways of writing one rule count as a difference, so the
  hide-rule and validator numbers are upper limits. No rule is run.
- **Questions that recur apart.** Only one section or group is a set; questions asked together
  across two sections are missed, and so is any single question (see the return date).
- **Some differences are not compared:** defaults, earlier values offered, calculations,
  read-only and disabled marks, help text, and the headings around a set.
- **Which differences were wanted.** A children's form may offer other answers on purpose.
- **What a server does.** The files were read, not loaded.
- **Which terms read what** is taken from the concept numbers in the definition pages under
  `docs/reports/moh-731/`; no term is confirmed.

## The command, and what it printed

```sh
node tools/form-building/f3/recurring-sets.ts            # the summary and the loose sets
node tools/form-building/f3/recurring-sets.ts --strict   # the strict sets as well
node tools/form-building/f3/recurring-sets.ts --detail 8 # one loose set, every difference
```

Node 22.18 or later; no package is installed. The first command's summary, up to its table:

```text
Files read: 123 (left out: test.json, test tb.json). Forms once versions are folded together: 107. Forms in use: 29.
Forms present in more than one version: 10: poc clinical encounter form (6); poc death reporting form (2); poc maternity admission form (3); poc maternity labour and delivery form (2); poc mental health screening form (2); poc mnch clinical encounter form (2); poc nutrition assessment form (2); poc tb treatment form (2); poc triage encounter form (3); poc ward admission form (2).
Obs questions with no usable concept, left out: 60.
Names sub-forms: poc mdt form v1.3.json: component_morisky-adherence-score-v1.0, component_mental-health-v1.0, component_enhanced-adherence-v1.0; pages or questions that refer into them: 0.

Strict (exactly the same concepts): 231 sets recur in 2 or more forms; 177 of them have 3 or more questions; 30 recur in 10 forms or more; 105 are in 2 or more forms in use.
  copies: 68 identical, 6 differ in wording, order or drawing only, 157 differ in what is recorded or asked.
  sets whose copies offer different answers or differ on required: 57.
  sets differing in: answers offered 44, required 22, hide rule 129, validators and limits 63, label 29, answer wording 47, drawn as 23, which questions 0, order 3.
Loose (half or more of the combined concepts shared): 191 sets recur in 2 or more forms; 145 of them have 3 or more questions; 39 recur in 10 forms or more; 80 are in 2 or more forms in use.
  copies: 25 identical, 3 differ in wording, order or drawing only, 163 differ in what is recorded or asked.
  sets whose copies offer different answers or differ on required: 80.
  sets differing in: answers offered 62, required 43, hide rule 144, validators and limits 70, label 70, answer wording 68, drawn as 30, which questions 106, order 40.
Asked again, all forms: strict 4946 of 8406 questions (59%); loose 5927 of 8406 questions (71%).
Asked again, forms in use: strict 2235 of 3188 questions (70%); loose 2428 of 3188 questions (76%).

Single questions asked in the most forms; a shape is one combination of the things compared:
| Question | Forms | In use | Shapes | Shapes of what is recorded | Labels | Required / not |
|---|--:|--:|--:|--:|--:|---|
| encounterProvider | 106 | 29 | 6 | 3 | 3 | 99 / 7 |
| encounterDatetime | 105 | 29 | 13 | 3 | 7 | 100 / 5 |
| encounterLocation | 105 | 29 | 7 | 3 | 4 | 97 / 8 |
| FREETEXT GENERAL | 63 | 23 | 49 | 46 | 31 | 7 / 56 |
| RETURN VISIT DATE | 48 | 19 | 26 | 23 | 9 | 32 / 16 |
| THERAPEUTIC PLAN NOTES | 46 | 21 | 23 | 8 | 17 | 8 / 38 |
| CLINICAL COMMENTS, GENERAL | 37 | 10 | 26 | 11 | 21 | 4 / 33 |
| REFERRALS ORDERED | 36 | 16 | 28 | 27 | 10 | 0 / 36 |
| CURRENT VISIT TYPE | 32 | 10 | 23 | 15 | 10 | 19 / 13 |
| MEDICATION ADDED | 26 | 10 | 9 | 7 | 4 | 0 / 26 |
| LAST MENSTRUAL PERIOD DATE | 25 | 9 | 12 | 12 | 2 | 2 / 23 |
| PHYSICAL EXAM NOTE, FREETEXT | 25 | 5 | 17 | 9 | 11 | 2 / 23 |
Return date, files naming it, every version counted: 52.
```
