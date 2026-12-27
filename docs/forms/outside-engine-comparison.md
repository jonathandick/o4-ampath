# An outside comparison of two other engines, set beside O4's

An architect's sitting of 27 Dec 2026. No product code and no check was changed. Everything tried
here was tried on the engine's copy in `engine/`, at main `ba38545`, where the two holds of
`docs/forms/nested-groups-finding.md` are ruled and not yet built: 91 of the 125 files open and 34
are held.

**What reached the project owner.** A developer in the OpenMRS community built a harness that runs
each of AMPATH's 125 forms through AMPATH's Angular engine and through the community's O3 React
engine, and compares the two. Neither is O4's engine. It compares about 9,600 rules (hide,
calculate, validator and last-visit rules) and what each engine would send for the same filled-in
form. Rerun on the day of this sitting, as passed on in substance:

- The rules agree about 89% of the time. The largest gap is `moment`, which the React engine does
  not have: 370 rules in 69 forms.
- A name that is not in the form reads as empty in the React engine and fails the whole rule in the
  Angular one: about 230 rules.
- The React engine puts the visit type, age, sex and the like over a question's answer of the same
  id, so such a question cannot be read by a rule: 19 forms have one, about 100 rules name one.
- What is sent: about 22,700 fields match. They differ on a group with no id, whose members the
  React engine sends twice (342 fields in 3 forms); on calculated values; on shared ids; on time
  fields (the React engine sends hours and minutes, the Angular one a full date and time); and on
  the provider's role and the defaults for provider and date.
- The React engine fails outright on 8 forms, 3 of which have a question in a group that reuses the
  group's id. The Angular engine fails on 2.
- The harness and its reports are not public. Their author is willing to share the reports.

Nothing of those reports was seen by this sitting. The figures above are as told, not checked.

## 1. What O4's engine does on each point today

Three marks say how each fact is known. **Run:** a throwaway script outside the repository drove
the core (`readForm`, `workOut`, `planSave`, `parseRule`, `evaluateRule`) over the 125 files in
`forms/files/` or over a made-up form. **Read:** from the engine's code or a design page, not run.
**Not checked:** said so. No screen, browser or server was run.

| Point                                     | What O4 does today                                                                                                                                                            | How known          |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| `moment` in a rule                        | Read as a date operation, with a closed list of methods. Worked out on days, never by a clock. No form is held because a rule says `moment`                                   | Run                |
| A name that is not in the form            | Reported to the form's author; the form opens. The rule "cannot be said" when the name is reached, and that becomes the place's "no": not hidden, not refused, not calculated | Run                |
| A question whose id is a name O4 gives    | The form's own question wins: a rule that names `visitType`, `age` or `sex` reads the answer of the question of that id, where the form has one                               | Run                |
| A group with no id                        | One such group in a form: opens, and its questions are sent once, inside the group. Two or more: the form is held                                                             | Run                |
| An id on two questions                    | Held when a rule that gives a value names it and cannot tell which is meant, or when the id is empty. Otherwise opens, reported, and each question keeps its own answer       | Run and read       |
| A question in a group with the group's id | Opens, reported. The question is sent once, inside its group                                                                                                                  | Run                |
| A time of day                             | Sent as hours and minutes, as the React engine is said to send it. Not a full date and time                                                                                   | Run                |
| A date with a time                        | The time is cut and nothing says so: the finding of 27 Dec 2026, and the hold that follows from it                                                                            | The finding page   |
| The provider's role                       | One role for every form, a setting of the site (`providerRole` in `forms/forms.json`). AMPATH's forms never ask it                                                            | Read               |
| Provider, place and date, where unasked   | Provider and place from the login; the date is today. The state lists each as filled in by O4                                                                                 | Run                |
| A form that fails outright                | None of the 125 made the reader, the state or the plan throw. 34 are held with their reasons, which is the engine saying no and not a failure                                 | Run, empty answers |

### `moment`

- **Run, over the 125:** 449 rule texts in 69 forms, on 376 questions, contain `moment`. The forms
  agree with the outside figure (69). The counts do not (370 there; 427 uses in this repository's
  survey; 361 questions on the design page): each counts a different thing, and none was reconciled.
- **Run, made up:** a validator that refuses a date after today refused 5 Jan 2027 and let 5 Jan
  2026 through; a calculation of the days between two dates gave 7.
- **Run, over the 125:** seven held findings have `moment` in their rule's text, and none is held
  because `moment` is not understood. Three are held for a helper outside the vocabulary and four
  for the type of what the rule gives. One of the four, in MNCH immunization v1.1, fills a date
  question with a date written out as text.
- **Read:** the meanings are in `engine/specs/o4-forms-s5-amendment.md`. Some differ from the
  Angular engine on purpose, and are marked there: an empty date is never "now"; a difference of
  dates with one date empty cannot be said.

### A name that is not in the form

- **Run, over the 125:** the reader reports 370 such findings in 57 forms. The survey counted 211
  rules in 58 forms; the outside comparison about 230 rules. Again three counts on three bases.
- **Run, made up:** a hide rule, the same rule under "not", and a validator, each naming a missing
  question: nothing was hidden and nothing refused. Under "not" the React engine would hide, by the
  outside account; O4 and the Angular engine do not.
- **Run:** O4 takes the parts of a rule in the order written and stops where the answer is settled,
  as a script would. A missing name that is never reached does not spoil the rule.
- So O4 agrees with the Angular engine in direction here. Rule by rule it is not known.

### A question whose id is a name the engine gives

O4 gives a rule seven names: `age`, `sex`, `birthdate`, `encDate`, `visitTypeUuid`, `visitType`,
`identifiers`.

- **Run, over the 125:** 17 forms have a question with the id `visitType`, one has `age` (newborn
  admission v1.0) and one has `sex` (post mortem v1.0): 19 forms, the outside figure. No form has a
  question called `birthdate`, `visitTypeUuid` or `identifiers`. 120 forms have a question called
  `encDate`: the encounter's date itself.
- **Rules that name one:** 254 rule texts (88 different ones) in 12 of the 17 `visitType` forms; 189
  are hide rules and 65 validators; 114 are in forms that open today. No rule names the `age` or
  `sex` question of the two other forms. The outside figure is about 100; the difference was not
  explained, and may be the 88.
- **Run, made up:** with questions called `sex`, `visitType` and `age` answered differently from
  the patient and the visit, three hide rules followed the questions' answers.
- **Read:** `reader/read.ts` turns the name into the form's own question where the form has one.
  `encDate` is the answer of the date question where the form asks it, or else the encounter's date.

### A group with no id, and members sent twice

- **Run, over the 125:** 10 groups with no id, in 3 forms, the outside figure: cancer screening and
  early diagnosis v1.0 (8 groups), paediatric return v2.1 (1, "Comorbid illness") and TB treatment
  v1.0 (1). They hold 132 questions directly. The outside 342 fields were not matched.
- **Run, made up:** one group with no id and two questions: each question is in the plan once,
  inside the group. Two such groups: held, since both carry the empty id.
- **Of the three forms:** cancer screening is held for that reason. TB treatment v1.0 is held for a
  rule's type. Paediatric return v2.1 opens today; its one group with no id is the outer group of
  the finding of 27 Dec 2026, and the form is to be held for the group inside it.
- This is not the "holder" of that finding. A holder has no id, no kind and no concept (6 in 3
  forms: telecare v1.4, Ebola screening v1.0, post exposure prophylaxis follow up v1.0). A group
  with no id has a kind and a concept, and is saved.
- **Not checked:** reading such a group back from a server, and editing it.

### An id on two questions

- **Run, over the 125:** 30 forms write some id on two or more questions; 15 of them are in use.
  Three of the 30 are held with that cause.
- **Run, made up:** the same id on two questions that no rule names: opens, reported, and the
  second question has an address of its own.
- **Three forms** have a question in a group that reuses the group's id (`muac`): ANC initial v1.0,
  PNC initial v1.0 and PNC return v1.1, all in use. That is the count of the React engine's
  failures of this kind. In O4 all three open today, the question is sent once inside its group
  (run, made up; and the check `s8-Ae` on PNC return v1.1), and all three are to be held for a
  group inside a group.

### A time, and a date with a time

- **Run, over the 125:** 10 questions drawn as `time` (7 on a concept that holds a time, 2 on a
  number, which O4 holds, 1 on a concept the dictionary copy lacks), 2 as `Time` (held for the
  spelling) and 6 as `datetime` (the finding of 27 Dec 2026). No file uses `showTime`.
- **Run, made up:** a time of 10:30 is sent as the text `10:30`. **Read:** the server's answer is
  read by its clock digits, never through a date.
- By the outside account the Angular engine sends a full date and time here. Section 4 takes it up.

### The role, the provider, the place and the date

- **Run, made up:** a form that asks none of them is sent with the provider and place of the login
  and the instant of saving, cut to the whole second. A date question answered with today is sent
  the same way. A date question answered with an earlier day is sent as that day alone, which the
  server holds as its midnight.
- **Read:** the role is the site's one setting. This repository's survey says the Angular engine's
  code sets no role itself; what a running one sends was not known here.
- **Not checked:** what either other engine sends for any of these.

### Forms that fail outright, against O4's held list

The outside account names no form. All that can be said from here:

- O4 did not throw on any of the 125, with no answers given (run).
- The three forms with a reused group id open in O4 today.
- Whether the two forms the Angular engine fails on are among O4's 34 held is not known. Section 4
  says why it matters.

## 2. Where this comparison would be worth more than what O4 has

O4 checks its engine against the form files and against a specification read from the Angular
engine's code. It has never set its answers beside those of a running Angular engine. The rule
that the Angular engine is read here and never run stands. Reports made by someone else's run are
data, and reading them does not break it.

| Report                                                                                                | The gap it closes                                                                                                                                                               | What O4 would do with it                                                                                                                                                                                        |
| ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| For each rule: the form, the question, the place, the answers given, and what the Angular engine gave | The meanings of rules are read from code. No rule's outcome was ever compared with a real one. The one sweep that goes rule by rule asks only "yes or no, never cannot be said" | A core check with no server: give O4 the same answers, compare the outcome. Each difference is sorted once into decided (the meanings pages mark those), the form's fault, or O4's fault. Only the third is red |
| For each form: the answers given and what the Angular engine would send                               | "The plan is right" is held against O4's own reading back. Nothing outside O4 says what should be sent                                                                          | A core check: O4's plan beside it, concept by concept, group by group. It would have shown both silent losses of 27 Dec 2026 without anyone looking for them                                                    |
| The list of rules that name something not in the form                                                 | Three counts that do not agree (370, 211, about 230)                                                                                                                            | Set beside the reader's own list. A rule on one list and not the other is a finding either way                                                                                                                  |
| The names of the 8 and the 2 forms that fail, with the error                                          | O4's held list was never compared with what stops another engine                                                                                                                | Read once. A form that stops the Angular engine and opens in O4 is looked at by hand                                                                                                                            |
| The differences in what is sent, by kind (role, provider, date, time)                                 | What a running Angular engine sends for these is not known here                                                                                                                 | Read once, and each set beside section 1. Decisions follow for the project owner where O4 differs                                                                                                               |
| The React engine's side of all of it                                                                  | Little. O4 does not run that engine and does not aim to match it                                                                                                                | Kept as evidence for the design page on the two schemas, whose counts it would confirm or correct                                                                                                               |

**What it would not close.** The comparison sees no server and no screen, as O4's core sweep does
not. It says what the Angular engine does, not what is right: where O4 differs on purpose, the
report shows a difference that stays. And an oracle made from one run of one version is true of
that version only.

**What must be true of the reports first.**

1. **Made-up answers only.** The answers filled in must come from a generator, never from a real
   encounter, and no patient, provider or place of a real site may appear, in a value, a path or a
   log line.
2. **Said in writing by their author** that this is so, and how the answers were made.
3. **A licence, or a plain permission, in writing.** Two levels are useful and the project owner
   should ask which is given: to keep the reports, or figures drawn from them, in this public
   repository; or only to read them. With the second, nothing of them is committed: O4 writes its
   own checks from what was learned, and its pages say that an outside report was read.
4. **Which versions:** the commit of each engine and of the form files. O4's files are at one
   commit of AMPATH's public repository (`forms/SOURCE.md`); a report over other files is still
   useful, and less exact.
5. **A shape a script can read** (one row for each rule; one record for each form), and the
   meaning of each column. A page of totals closes no gap.
6. **Before anything is committed,** the files go through the same search every copied file went
   through (`engine/scripts/scrub-for-publication.mjs`) and `./check guard`.
7. No name of a person comes with them into the repository.

## 3. What the project owner could ask for, in order of worth

The asking is the project owner's alone. This sitting contacted nobody.

1. For every rule, what the Angular engine gave, with the answers that were filled in. One file,
   one row for each rule. This is the most valuable thing: it is the only measure of O4's rules
   that does not come from O4.
2. For every form, the answers filled in and what the Angular engine would send. With it, O4 can
   check what it saves against something other than itself.
3. How the answers were made up, and a word in writing that none comes from a real patient.
4. Whether O4 may keep the reports, or figures from them, in its public repository, or may only
   read them.
5. Which versions of the two engines and of the forms were run.
6. The names of the 8 forms the React engine fails on and the 2 the Angular engine fails on, with
   the error for each.
7. The list of rules that name something the form does not have.
8. For time fields, the role, the provider and the date: one example of what each engine sends.
9. The React engine's side of the same reports. Useful, and last.
10. Later, if the author is willing: whether the harness could one day be pointed at a third
    engine. Not for now; the reports come first.

## 4. What in it suggests a fault in O4 not yet known

Each is a suspicion, not a finding. A check is proposed for each and none was built.

**A. A comparison with an empty answer, under "not" or before "or".** Run, on made-up rules: with
an answer empty, a rule of the shape "not (answer greater than 3)" cannot be said in O4, so a hide
rule does not hide; and "answer greater than 3, or another thing that is true" cannot be said
either. A script, and so the Angular engine, gives a plain yes to both. That an empty side cannot
be said is O4's decided meaning. How many of AMPATH's rules it turns the other way from the Angular
engine, on a form as it is first opened, was never counted. _The check:_ a core sweep over every
rule of every form that opens, with every answer empty and then one answer at a time given,
listing each hide and validator whose outcome is "cannot be said"; each is read against the rule's
text. The report of point 1 in section 3 would do the same with no reading.

**B. A time that another engine saved.** If the Angular engine saves a time as a full date and
time, an encounter it saved holds a date, a clock and a zone. O4 reads the clock digits of what
the server writes. Whether those digits are the time the clinician entered, on a server in
another zone than the clinician's, is not known. _The check:_ on the test backend, an answer on a
time concept saved as a full date and time with an offset that is not zero; opened to edit in O4;
the time shown is the one entered, and saving with nothing changed changes nothing.

**C. A time of day on a concept that holds a date and time.** Run, made up: the reader does not
hold it, and the plan sends `10:30` to a concept of date and time. By the dictionary copy none of
AMPATH's ten `time` questions is on such a concept, and one is on a concept the copy lacks. _The
check:_ a made-up form of this shape is held, or the server keeps what was entered; and the tenth
question's concept is looked up.

**D. A hidden question's answer.** O4 empties it and never sends it. What the Angular engine does
was not established (the design page on the two schemas says so). If it sends it, an encounter
edited in O4 could lose an answer the other engine kept. _The check:_ the report of point 2, for
any form where an answered question is then hidden.

**E. A form the Angular engine fails on that O4 opens.** O4's reading is specified from that
engine's code. If the engine itself cannot open a form and O4 can, O4 may be reading the file more
generously than its author's own engine ever did, and a form is never opened on a weaker reading.
_The check:_ the two names, set beside O4's report for each.

**F. The three counts of names not in the form.** If the outside list and the reader's list differ
by more than their bases, one of them takes a name for a question that is not one, or misses one.
_The check:_ the two lists, rule by rule.

**G. An earlier day as the encounter's date.** O4 sends the day alone, and the server holds its
midnight. This is decided. If the Angular engine sends a time with it, two encounters of one day
may sort differently in the two. Not a fault by itself. _The check:_ point 8 of section 3.

## What was not tried

The outside reports themselves; either other engine, run or read, in this sitting; the screen; a
server; the foundation's copy of the engine; the suites, whose figures are those of
`engine/README.md`; reading back or editing a group with no id; the difference between the outside
count of 342 fields and the 132 questions counted here.
