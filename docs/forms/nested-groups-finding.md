# An answer in a group inside a group is not saved, and nothing says so

An architect's sitting of 27 Dec 2026, on a report from the session that mended two forms through
the corrections list (branch `corrections-two-forms`, commit `1bf75b1`). No product code and no
check was changed. Everything here was tried on the engine's copy in `engine/`, at main `752c4ac`.

**The finding is confirmed.** A form with a group inside a group opens today. The questions inside
the inner group are asked. Their answers are left out of what is saved, Save goes through, and
nothing tells the user. That breaks the project owner's standing rule for a form that cannot save
truly: nothing is saved, the specific error is shown, no workaround, no partial save; and a form is
never opened on a weaker reading.

## 1. What was tried, and what it showed

_Since the hold (H12) was built: the forms of the table below that have a group inside a group no
longer open, paediatric return v2.1 is off the site's list, and 56 forms in use open. The table
and the count are as found before it._

### The four questions, for each form named

"Core only" means the engine's core was driven from a throwaway script outside the repository:
`readForm` with the dictionary copy, `workOut` on the answers, then the plan's parts
(`planParts` of `engine/packages/forms/src/save/plan.ts`, which `planSave` returns unchanged). No
screen, no browser and no server was run by this sitting.

| Form                   | In use | Opens today | On the site's list | Is the answer in the save plan                                            | Does the screen draw the question                 | Does reading back show it             | Does anything tell the user |
| ---------------------- | ------ | ----------- | ------------------ | ------------------------------------------------------------------------- | ------------------------------------------------- | ------------------------------------- | --------------------------- |
| Paediatric return v2.1 | yes    | yes         | yes                | No: 8 of its 9 tried, all 8 shown and answered, none in the plan          | Yes, by reading the screen's code                 | No: nothing was sent, so none is held | No stop, no finding         |
| ANC initial v1.0       | yes    | yes         | no                 | No: 3 of its 9 shown and answered, none in the plan; 6 could not be shown | Yes, wrongly: rows are shared (below), by reading | No                                    | No stop, no finding         |
| ANC return v1.0        | yes    | yes         | no                 | The same                                                                  | The same                                          | No                                    | No stop, no finding         |
| PNC initial v1.0       | yes    | yes         | no                 | The same                                                                  | The same                                          | No                                    | No stop, no finding         |
| PNC return v1.1        | yes    | yes         | no                 | The same                                                                  | The same                                          | No                                    | No stop, no finding         |
| ANC encounter v1.1     | no     | yes         | no                 | The same                                                                  | The same                                          | No                                    | No stop, no finding         |
| Telecare v1.4          | yes    | no          | yes                | No: 2 of 6 shown and answered at the core, none in the plan               | Not drawn: the form does not open                 | No                                    | The form is shut            |

One correction to the report: by the survey the engine's count uses, **ANC encounter v1.1 is not a
form in use**. It has the shape and loses the answers the same way.

**How each was tried.**

- _The save plan: core only._ In each form the answers that show the inner group were given first
  (paediatric return: "Mental health disorders" ticked at "Comorbid illness:"; ANC and PNC: "Yes" to
  other illnesses, then "Hypertension" in a row of "Record any illness:"). Each question of the
  inner group was then answered. The state says each is shown and holds the answer. The plan holds
  the outer group and the questions written directly in it, and nothing of the inner group. There
  is no stop naming the question or either group, and no finding in the state. A question written
  directly in a group of the same form, answered the same way, is in the plan.
- _Why: by reading the code._ `planQuestions` (`save/plan.ts`) takes a group's members with
  `planOne`, which plans one question's own answer. An inner group has no answer of its own, so it
  comes back empty, and its questions are never visited. No stop is raised on that path.
- _The screen: by reading the code only, not run._ A plain group draws each of its questions
  through the same row component as any other (`PlainGroup` in
  `engine/packages/forms-ui/src/questions.ts`), an inner group among them. So paediatric return's
  inner groups are drawn, with their "Add" button and rows.
- _Reading back: by reading the code only._ What is read back is what was sent. The comparison is
  between the plan and what the server holds, and the plan does not have these answers, so the
  save is called confirmed. Opened again, the questions are empty.

**A second gap, found on the way: a repeating group inside a repeating group** (ANC and PNC:
"Hypertension drugs started, detailed" inside a row of "Record any illness:"). The state gives an
inner question the address `question#row` with the inner row alone (`lay` in
`state/work-out.ts`), and the screen keeps the inner group's rows by the group's id alone
(`RepeatingGroup`). So the inner rows of every outer row are one and the same: by the code, a drug
entered under the first illness is drawn again under the second. At the core, with "Hypertension"
in the first outer row and "Diabetes" in the second, the diabetes questions came out hidden,
because the inner group is worked out once and not for each outer row. This shape cannot be put
right in the plan alone.

**Seen in passing in AMPATH's files, not checked further.** In the four ANC and PNC forms the
inner group "Mental health drugs started, detailed" is shown only when "Chronic Illness:" holds an
answer that its list does not offer, so its three questions can never be shown; and "Other" in
that list has the concept of "Hypertension". Neither is this finding. A later sitting may confirm
them and list them for AMPATH.

### The count

A read-only script walked every question of the 125 files in `forms/files/`. A question has the
shape when it holds no questions itself and sits inside two or more questions that do.

| Which forms                        | Forms | Questions |
| ---------------------------------- | ----- | --------- |
| All 125 files                      | 8     | 71        |
| In use, by the survey (72 forms)   | 6     | 53        |
| In use, and open today (61 forms)  | 5     | 45        |
| On the site's list                 | 2     | 17        |
| On the site's list, and open today | 1     | 9         |

- In use and open: paediatric return v2.1, ANC initial v1.0, ANC return v1.0, PNC initial v1.0, PNC
  return v1.1: nine questions each.
- In use and shut: telecare v1.4, eight. Six sit in a group inside a group. Two sit in a group
  inside a holder (section 3), and are one group deep once the holder is read through.
- Not in use: ANC encounter v1.1 (opens) and MNCH clinical encounter v1.1 (shut), nine each.

Three shapes are in the 53: a repeating group in a plain group (paediatric return, 9), a plain
group in a plain group (telecare, 6), and a repeating group in a repeating group (ANC and PNC, 36).

### Why the suites did not catch it

This is a miss. The gap was known and written down, and no check was made red or pending for it.

- `engine/e2e/forms/checks/s10-hidden-group.check.ts` builds a group inside a group and asks the
  state about it. Its comment says that an answer in a group inside a plain group is in no plan
  today, and the check steps over the plan for that form (`if (what !== PLAIN) continue`). It
  points to a page of the old home that has not moved here.
- `docs/engine-move.md` records the planted fault R1a, "in a group inside a group only the outer
  one is looked at", as slipping in the old home and here.
- The count has the right step: "every question shown and answered is in the plan"
  (`notSent` in `engine/e2e/forms-count/support/one-form.ts`). It stops each form at its first
  failure. All five forms are on `failing.json` for an earlier cause (an answer the form's own
  rule refuses, or one the test server refuses), so none reached that step.
- `engine/e2e/forms/features.json` has rows for groups and for repeating groups, and none for a
  group inside a group. The reader holds a form for a kind of question it does not know; a shape
  it does not know passes.
- The form checker has no rule for it.

**The check that would have caught it:** one that goes question by question, not form by form. For
every form in use that opens, and every question in it, give the answers that show the question,
answer it, and hold that the answer is in the plan or that a stop names it. It needs no server and
does not end at a form's first failure. The checks brief in section 5 asks for it.

## 2. The ruling

_Step (i) is built. Slices A and B are not._

**The fault is the engine's.** AMPATH's files are well formed here: a group inside a group is
ordinary in its schema, and its own engine saves one (section 3). Nothing is added to the list
kept for AMPATH.

**The rule the engine must keep, from now on:** an answer that is shown and given is in what is
sent, or the save is refused and names it. No path of the plan may drop one silently. And a form
with a shape whose saving is not built does not open: it is held, with the reason.

Two first steps were weighed.

|                           | (i) Hold such forms until nested groups are built                                                                                                              | (ii) Build the saving of nested groups now                                                                                                                                                                                      |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| What it is                | The reader holds a form that has a group inside a group, with the reason. The plan refuses, by name, any answer it would otherwise leave out                   | The plan, the state, the screen's rows, the edit, the reading back and the comparison learn two levels                                                                                                                          |
| Cost                      | One sitting. Small and certain: one held reason and one stop                                                                                                   | Three sittings or more. A repeating group in a repeating group needs new addresses and paths through the state, the store, the screen, the plan, the edit and the reading back; the data layer reads one level of members today |
| Forms in use it takes off | Paediatric return v2.1 off the site's list; ANC initial, ANC return, PNC initial and PNC return no longer open (the count's 61 become 56). Telecare stays shut | None, once done. Until done, all five stay open and go on losing answers                                                                                                                                                        |
| Against the standing rule | Keeps it at once                                                                                                                                               | Breaks it for as long as the building takes                                                                                                                                                                                     |

**Chosen: (i) first, then (ii) in two slices.** The rule is broken today, on a form on the site's
list, and (i) ends that in one sitting. Building under a deadline while the form loses answers is
the workaround the rule forbids. (ii) follows at once, the smaller slice first:

- **Slice A:** a plain or repeating group inside a plain group. The addresses the state gives are
  already distinct. It brings paediatric return v2.1 back, and is half of what telecare needs.
- **Slice B:** a repeating group inside a repeating group. It brings the four ANC and PNC forms
  back. None is on the site's list, so it can wait for slice A.

Taking paediatric return v2.1 off the site's list is the project owner's to decide (section 6).
The plan's refusal needs no decision: it takes nothing off and only stops a silent loss.

**The site does not run `engine/` yet;** it builds from the pinned foundation. A change in
`engine/` does not reach the site by itself. Until the move is done, the site's own list
(`forms/forms.json`) is where a form is taken off.

## 3. Telecare's holders

Telecare v1.4 writes three entries that have a label and questions and nothing else: no id, no
`type`, no `questionOptions`, so no concept. They are "Reproductive and Breastfeeding History",
"Child Breastfeeding History" and "Next appointment". Two other files have the same thing, and
neither opens today: Ebola screening v1.0 (in use, two holders) and post exposure prophylaxis
follow up v1.0 (not in use, one).

**What AMPATH's Angular engine does, from reading its code, never run.** Read in
`openmrs/openmrs-ngx-formentry` at commit `47469a3`, the copy that
`engine/docs/proposals/ampath-forms-engine-needs.md` names as the one AMPATH's O3 site runs.

- `getQuestions` in `projects/ngx-formentry/src/form-entry/form-factory/question.factory.ts`
  (lines 879 to 915) makes a question only of an entry that has `questionOptions`. For any other
  entry it walks what the entry holds, and adds the questions it finds to the same list. So a
  holder is not a question. Its label is not drawn. The questions inside it are drawn where the
  holder stands, as if written directly in the section.
- It saves nothing for the holder. Each question inside is saved as it would be in the section: an
  observation of the encounter, with no group above it. A group inside the holder ("Family
  planning, detailed") is saved as an ordinary group.
- A group inside a group is saved as a group whose member is a group: `getGroupPayload` takes each
  child's payload through `getObsNodePayload`, which handles a group again
  (`form-entry/value-adapters/obs-adapter-helper.ts`, lines 498 to 542 and 602 to 667).

**What O4's engine should do.** Read a holder as that engine does: the questions inside it stand
in the place the holder stands in, and are saved as written there. The holder saves nothing and
has no answer. This is not a weaker reading: every question in it is asked and every answer saved,
on the concept AMPATH wrote, where AMPATH's own engine puts it. The one thing O4 may add is the
holder's label as a heading over its questions, which AMPATH's engine does not draw; that is for
the project owner (section 6). The reader says in the form's report that it read a holder, for the
list kept for AMPATH: an entry with no id and no kind is still a slip in AMPATH's file, and the
corrections branch already lists it there.

**It is not the same piece of work.** A holder is the reader's alone, and small: it adds no level
to what is saved. Nested groups are in the plan, the state, the screen and the edit. Telecare
needs both: after its holders are read through, "Chronic illness, detailed" and "Problem taking
medication detailed:" are still plain groups inside the plain group "Reason for calling patient:".
So telecare opens after the holder's reading and slice A, not before. It also needs its correction
from the corrections branch.

## 4. What was not tried

- The screen, in a browser: nothing was drawn. What the screen does is from its code.
- A save on a server, and reading back from one. The plan is what is sent, and the plan was tried.
- The engine's copy the site runs (the pinned foundation). `engine/` at main was tried.
- Opening to edit an encounter that another engine saved with a group inside a group. By the code,
  the data layer reads a group's members one level deep.
- "Drug" in paediatric return's "Additional medication orders": its list comes from the server.
- The mental health and diabetes questions of the ANC and PNC forms could not be shown at the
  core, for the two reasons given in section 1.
- AMPATH's Angular engine was read, not run. AMPATH's own older copy
  (`AMPATH/ngx-openmrs-formentry`) was not read.
- The suites were not run by this sitting; their figures are the ones `engine/README.md` gives.

## 5. The briefs

### The checks sitting, which comes first

One sitting, 60 minutes. Checks only: no product code. Written from this page and the engine's
exported names, not from the engine's code.

1. **No answer left out, question by question** (core suite, no server). For each of the forms in
   use that open, and each question that is saved as an observation: give the answers that show
   it, answer it, and hold that it is in the plan at its place, or that a stop names it. Where a
   question cannot be shown by answers alone, say so in a list the check prints, not a pass. Red
   today for the 5 forms and the questions section 1 counts; it goes on the pending list by name.
2. **Made-up forms, one for each shape:** a plain group in a plain group, a repeating group in a
   plain group, a repeating group in a repeating group with two outer rows and different inner
   rows in each. For each: shown; answered; in the plan as a group that is a member of a group;
   two outer rows keep their own inner rows; an answer cleared is gone. Pending, for slices A
   and B.
3. **For the hold:** a made-up form with a group in a group does not open, and the held reason
   names the inner group; and a plan never returns "planned" while a shown, given answer is
   missing from it. Pending, for the hold's builder.
4. **For the holder:** a made-up form with an entry that has only a label and questions: its
   questions are asked in its place and saved with no group above them; the report says a holder
   was read. Pending.
5. A row in `features.json` for a group inside a group, and one for a holder.

Stops: do not edit an existing check, `s10-hidden-group` among them; do not shrink `failing.json`;
if check 1 finds a question outside this page's count, stop and report it as a finding.

### The builder of the hold: option (i)

One sitting, 90 minutes, after the checks sitting and after the project owner's answer to
question 1.

- In the plan: a member of a group that is itself a group raises a stop of the kind `notBuilt`
  that names the inner group, where today it returns nothing. No answer is dropped without a stop.
- In the reader: a form with a group inside a group is held, with the words "a group inside a
  group is not built: its answers would not be saved", naming the inner group.
- If the owner says yes to question 1: paediatric return v2.1 comes off `forms/forms.json`, with a
  line in `forms/SOURCE.md` saying why and when it returns.
- The count's figures change: 56 forms open, and the five leave `failing.json` as forms that do
  not open. Say each change in `engine/README.md`.

Stops: if a form that has no group in a group stops opening, stop. If the pending checks of
section 5, item 3 do not go green by this change alone, stop. Do not start slice A in this sitting.
Do not make the held reason softer than a hold.

### The builders of option (ii), after the hold

- **Slice A**, two sittings: plain and repeating groups inside a plain group. The plan walks a
  group's members to any depth; the edit voids an inner group with its members; reading back
  finds a member of a member; the data layer reads members two levels deep. Sent as AMPATH's
  engine sends it: a group that is a member of a group. Done when the made-up forms' checks and
  check 1 are green for paediatric return v2.1, and the hold lets that shape open. Stop if the
  server refuses a group inside a group; stop if an existing check changes its figure.
- **Slice B**, an architect's sitting first: the address and the path of a row inside a row is a
  design choice that touches every saved path, and is not to be made by a builder alone. When
  ANC return v1.0 reopens, `s5-4f-date-rules-of-open-forms` is red again, the harness and the
  README go back to expecting it, and that is not a regression.
- **The holder**, one sitting, apart from both: the reader only.

## 6. For the project owner

**Question 1.** The paediatric return visit form (v2.1) is on the site's list and opens today.
When a clinician ticks "Mental health disorders" under "Comorbid illness" and records the mental
health drug, how often it is taken and the number of mg, or adds a row under "Additional
medication orders", the form saves and says nothing, and those answers are not kept. Everything
else on the form is kept. Until the engine can save these answers, should the form be taken off
the site's list, so that it cannot be opened at all?

_Recommendation:_ yes, take it off now. Your standing rule says a form that cannot save truly is
not opened, and a clinician cannot tell today that part of what was entered is gone. It comes back
when slice A is built and checked, which is the next work after the hold. The cost is that no
paediatric return visit can be recorded on this form in O4 until then.

**Question 2.** The telecare form (v1.4) has three headings that AMPATH's file writes in the place
of a question: "Reproductive and Breastfeeding History", "Child Breastfeeding History" and "Next
appointment". AMPATH's own engine does not show these headings; it shows the questions under
them, such as "Next appointment" date, straight in the section. When O4 opens this form, should it
show each heading above its questions, or show the questions without it, as AMPATH's engine does?

_Recommendation:_ show the heading. It is AMPATH's own wording, it changes nothing that is saved,
and a clinician reads the form more easily with it. Either way the form stays shut until its
groups inside a group can be saved.

## 7. A second silent loss: the time of a date with a time

A later sitting of the same day, on a report from the checks sitting that followed this page.
Tried on `engine/` at main `38bc4e2`, the same way as section 1: core only, by a throwaway script
outside the repository. No product code and no check was changed.

**The finding is confirmed.** A question drawn as a date with a time
(`"rendering": "datetime"`) is read as a date. Given 21 Dec 2026 at 10:30, the state holds the
answer with its time, refuses nothing, and the plan sends the day alone: `2026-12-21`, or
`2026-12-21T00:00:00.000Z` when the server says the concept holds a date and time. There is no
stop and no finding. On a concept that holds a date and time, a midnight nobody entered is saved
in place of the time that was.

| Form                         | In use | Opens today | On the site's list | Questions | Tried at the core                                   |
| ---------------------------- | ------ | ----------- | ------------------ | --------- | --------------------------------------------------- |
| Pre operation checklist v1.0 | yes    | yes         | no                 | 3         | All 3 shown and answered: the time is cut from each |
| Maternity admission v1.2     | no     | yes         | no                 | 2         | Both shown and answered: the time is cut from each  |
| CWC follow up v1.1           | no     | no          | no                 | 1         | Not tried: the form is held for another reason      |

**The count:** 6 questions in 3 of the 125 files; 3 questions in 1 form in use, which opens; none
on the site's list. The questions were made to show first ("Yes" to pre-medication and to regular
medication in the pre operation checklist; the referral and membrane answers in maternity
admission).

**Why: by reading the code.** The reader's table gives the kind `datetime` the value type of a
date (`reader/read.ts`). The plan sends the first ten characters of a date
(`value.slice(0, 10)` in `save/plan.ts`). The comparison after a save holds a date equal when the
days are equal (`save/edit.ts`), so a save is called confirmed.

**The screen, by reading the code only:** a question with the value type of a date is drawn as a
day picker (`DateQuestion`, an input of type `date`). So on the screen "Time given:" takes a day
and no time. The loss at the core needs an answer with a time, which the screen cannot give; what
a clinician meets is a question that asks for a time and has no place for one. Both are a weaker
reading, and neither is said.

**AMPATH's engine, read, not run** (the same copy and commit as section 3): `datetime` is not on
the list of kinds in `toModel` and falls to a text box; its date picker shows a time when a
question of kind `date` has `showTime`. What AMPATH means by `datetime` is a thing to ask AMPATH,
with the three questions of the pre operation checklist as the example. It is not listed as a
fault in AMPATH's file by this sitting.

**Not this finding.** 48 questions in 29 files (27 in 19 forms in use) are of kind `date` on a
concept that holds a date and time. The clinician gives a day and the day is sent at midnight,
which is decided already. Nothing entered is lost there.

### Why the suites did not catch it

A miss of the same kind as section 1: known, written down, and not made a check.

- `engine/e2e/forms/features.json`, row F008, says in its own words that `datetime` has no check
  that asks about it.
- The count answers such a question with a time (`T10:30` in `support/answer.ts`), then asks only
  whether something is in the plan at that place, not whether it is what was given. The server's
  comparison is by day.
- The pre operation checklist is on `failing.json` for the test data, and stops before that step.

### The ruling

The engine's fault, under the same standing rule. **Hold first, then build.**

- **The hold** is small and goes into the same builder's sitting as the hold of section 5, with 20
  minutes added to its budget. The reader holds a form with a question of kind `datetime`, with
  the words "a date with a time is not built: the time would not be saved", naming the question.
  The plan refuses, by name, a date answer that carries a time it would cut. It takes the pre
  operation checklist and maternity admission v1.2 out of the forms that open. Neither is on the
  site's list, so nothing a clinician is offered today changes and there is no question for the
  project owner.
- **The build** is one sitting, after slice A, since no form on the site's list waits for it: the
  screen takes a day and a time; the state refuses a malformed one; the plan sends the instant;
  reading back, the edit and the comparison keep the time. Before it, one architect's line is
  needed on which clock the time is on. The engine already settled that for a time of day (the
  `s9-Fc-zones` check); the build follows it and stops if it does not fit.
- **Stops for both:** a form with no such question changes nothing; no existing check is edited;
  kind `date` on a concept of date and time stays as decided.
- **Checks first.** The checks session has this form's check pending under its own name. It also
  needs: a made-up form whose date with a time is held at opening; and, for the build, entered
  with a time, sent with it, read back with it, an edit that changes only the time.

### One sweep for the rest

Two silent losses came by one road: the engine read a form's question more coarsely than the form
wrote it, and no check compared what was given with what was sent. One sweep finds the rest of
that family. It is the check of section 5, item 1, **widened from presence to the whole value**:

- over every form that opens, in use or not, question by question, with the answers that show it;
- the answer given is the fullest its kind allows: a date with a time that is not midnight, a
  number with decimals where the question takes them, digits that begin with 0, every tick of a
  list, a row in every level of rows, the answer's own date where it has one;
- what the plan holds at the question's place equals what was given, by the question's kind, or a
  stop names the question. "Something is there" is not a pass.

As section 5 words it ("in the plan at its place"), the check is the presence half only. It would
have found section 1 and not this. So it should be widened, by the checks session, in its own
file and under its own pending names, not by editing another check. The count's `notSent` has the
same half, and is left as it is.

The sweep has two limits, to be said where it prints. It finds what is cut between the state and
the plan, not what the screen never lets a clinician enter: that needs the reader's table read
beside the screen's, kind by kind, once. And it sees no server. A third thing costs nothing and
would have found both: every row of `features.json` whose own words admit that nothing checks a
thing becomes a pending check or a hold. F008 said so in plain words.

### What was not tried

The screen in a browser; a server; the foundation's copy; CWC follow up v1.1; the checks
session's new check, which is not on main and was not read; AMPATH's engine was read, not run.

## 8. The hold and the checks that were green

A third sitting of 27 Dec 2026. The checks sitting (branch `nested-groups-checks`, commit
`5486ebf`) stood a throwaway hold in over the exported names, and fourteen checks that were green
went red. This section reads each of the fourteen on main `8d03990` and rules on it. No product
code and no check was changed. The stand-in itself was not run by this sitting.

### What the project owner decided on 27 Dec 2026

- Paediatric return v2.1 comes off the site's list now. It returns when a group inside a group is
  saved (slice A).
- Telecare's holders show their headings above their questions.

### Corrections to sections 1 and 4, from the checks sitting

- The mental health questions can never be shown in the two ANC forms in use only. In both PNC
  forms they are shown, and lost with the rest.
- So the questions that can be answered and are lost are 9 in paediatric return v2.1 ("Drug"
  among them), 9 in each PNC form and 6 in each ANC form: 39 of the 45.
- A saved form opened to edit, with an inner answer added and nothing else changed, is told that
  nothing changed. The edit loses the answer as the save does, and says less.

### How the hold is shaped

- **It holds at the reader, for every one of the three shapes.** Holding at the plan alone would
  open a form that cannot save all it asks, which is the weaker reading the rule forbids. No shape
  can be let through.
- **It has causes of its own**, never `H2`: one for a group inside a group and one for a date with
  a time. This page calls them H10 and H11; the builder takes the next two that are free. One
  finding for each inner group, and one for each question of date and time, at its place.
- **The reader still hands the model of a held form**, as it does today. Most of the fourteen need
  nothing else.
- **The form checker carries the two new causes**, as it carries every other. That is the
  builder's work, not a check's.

With that shape, one of the fourteen stays green as it is, and thirteen must change. None is
deleted, and no assertion is taken out of any of them.

### The fourteen, one by one

"Held for this alone" means: the form's held findings are of cause H10 or H11 and no other.

| Check                 | What it asserts today                                                                                                    | Does the hold contradict it                                                                    | The exact change that keeps what it guards                                                                                                                                                                  |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `corrected-telecare`  | Telecare is held for `H2` three times, `H8` and `H9` as written, and without `H9` once corrected, "and for nothing else" | Yes. Telecare has two inner groups, and a hold that kept quiet about them here would be untrue | Each list gains H10 twice. The title says: for its holders and its two groups inside a group, and nothing else                                                                                              |
| `s10-Ra-not-required` | In a hidden group, and in a group inside one, a question is not shown, not required and does not hold Save               | Only in that it asks the made-up group in a group to open                                      | For that one made-up form the model is taken from a read that is held for this alone. Every assertion stays, for both forms                                                                                 |
| `s10-Ra-again`        | Shown again, the question is required and holds Save until answered                                                      | The same                                                                                       | The same change                                                                                                                                                                                             |
| `s10-Ra-answer`       | An answer it held is dropped when hidden and stays gone                                                                  | The same                                                                                       | The same change                                                                                                                                                                                             |
| `s10-Ra-pnc`          | PNC initial v1.0: "TB Treatment plan:" follows its group, hidden and shown                                               | Only in that it asks PNC initial to open                                                       | The model is taken from the file, held for this alone. Every assertion stays                                                                                                                                |
| `s7-Rm-open`          | Paediatric return v2.1 and ANC return v1.0 open; none of the 57 forms open before sprint 7 is held                       | Yes: it is the hold's purpose                                                                  | The two are held for this alone. Of the 57, none is held, but for the forms this page names, each held for this alone. The names are a closed list in the check                                             |
| `s7-Id-own-group`     | An id on a group and on the question in it: the form opens and reports it, made up and in PNC return v1.1                | Only for PNC return v1.1                                                                       | PNC return v1.1 is held for this alone and still reports the id once, with the same words. The made-up half is untouched                                                                                    |
| `s8-Na-settings`      | Eight forms that settings held shut open, each with a line for each setting                                              | For three of the eight: ANC initial, PNC initial, paediatric return                            | Those three are held for this alone, and each still has its line. The other five open as before                                                                                                             |
| `s8-Ae`               | PNC return v1.1 opens; `muac` in its group is shown, saved inside its group, read back, refused when out of range        | Only in the first line, which asks PNC return to open                                          | The model is taken from the file, held for this alone. The made-up small form and every assertion on it stay                                                                                                |
| `s8-Na-eight`         | Eight forms that hung on shared names open                                                                               | For two of the eight: paediatric return and PNC return                                         | Those two are held for this alone; the other six open                                                                                                                                                       |
| `s8-Na-open`          | None of the 69 forms open before sprint 8 is held                                                                        | Yes                                                                                            | As `s7-Rm-open`: none is held, but for the named forms, each held for this alone                                                                                                                            |
| `fc18-none-lost`      | Every finding of the reader is carried by the form checker, with its cause and place                                     | No. It is red only until the form checker carries the new causes                               | **No change.** The builder teaches the form checker H10 and H11; the check then guards them too                                                                                                             |
| `fd-ampath-findings`  | Every finding of the 125 files is the one kept in `ampath-findings.json`: none gone, none new                            | Yes: the hold adds findings                                                                    | The kept file gains the hold's findings and nothing else. The checks sitting shows the difference between the old and new kept file, line by line, and it holds only H10 and H11, in the eleven files below |
| `fd-no-leak`          | The same kept findings, read with the dialect's mark                                                                     | Yes, by the same file                                                                          | It follows the same kept file; the check's own lines do not change                                                                                                                                          |

**The forms the closed list names.** A group inside a group: ANC encounter v1.1, ANC initial v1.0,
ANC return v1.0, paediatric return v2.1, PNC initial v1.0, PNC return v1.1, newly held; MNCH
clinical encounter v1.1 and telecare v1.4, held already and now for this too. A date with a time:
pre operation checklist v1.0 and maternity admission v1.2, newly held; CWC follow up v1.1, held
already. Eight forms are newly held and eleven gain a finding.

**Hidden by the hold, not mended.** ANC return v1.0 has two date rules that cannot be worked out
with an empty date; `s5-4f-date-rules-of-open-forms` is green only because the form is shut, and
goes red again when it reopens:

- `!isEmpty(medDate) && (new moment(myValue)).diff(new moment(medDate),'weeks') < 2`
- `!isEmpty(medDate) && (new moment(myValue)).diff(new moment(medDate),'weeks') > 24`

**The stand-in's list may be short.** By this sitting's count a fifteenth check must move:
`fd-ampath-census`, with `PREDICTED.ampath` in `e2e/form-dialects/support/measure.ts`. The checks
sitting runs the whole of every suite with the stand-in shaped as above before it changes
anything, and reports any check this table does not name. A check not named here is not changed.

### The figures that move

All eight newly held forms open today with things reported, so they leave that figure.

| Figure                           | Today       | After the hold for a group in a group | After the hold for a date with a time as well |
| -------------------------------- | ----------- | ------------------------------------- | --------------------------------------------- |
| The census of AMPATH's 125 files | 8 / 83 / 34 | 8 / 77 / 40                           | 8 / 75 / 42                                   |
| Forms in use that open           | 61          | 56                                    | 55                                            |
| The count                        | 41 of 61    | 41 of 56                              | 41 of 55                                      |

The six forms in use that leave are all on the count's failing list today, so the 41 stays, and
six leave `failing.json` as forms that do not open. These are predictions; the builder prints
them and stops if one differs.

The pages that state them: `engine/README.md` (the count's row), the top `README.md` ("41 of the
61"), `docs/design/one-engine-many-schemas.md` (91 open whole, 8 and 83, 34 held, 61 and 41), and
this page, sections 1 and 2. `docs/engine-move.md` and `docs/one-engine/experiment-rulings.md`
state them as what was printed on a day, and are records: they are not rewritten.

### The order of work

1. The project owner's yes to the question below.
2. The checks sitting changes the thirteen, each exactly as the table says, and the kept file. It
   runs every suite with the stand-in first. Its commit goes on one branch with the builder's, so
   that main never holds these checks red or unguarded.
3. The hold's builder (section 5, with section 7's 20 minutes): the two causes in the reader, the
   named stop in the plan and the same refusal in the edit, the form checker's two causes,
   paediatric return v2.1 off `forms/forms.json` with its line in `forms/SOURCE.md`, the figures
   on the pages above. Stops as in section 5, and: stop if any check outside the table goes red.
4. Slice A, which brings paediatric return v2.1 back. The checks changed here are then changed
   back for that shape, by the same road.

### For the project owner

**Question 3.** To stop the forms that lose answers from opening, thirteen checks that pass today
have to be changed, because each of them says, somewhere, that one of those forms opens. They are:
`corrected-telecare`, `s10-Ra-not-required`, `s10-Ra-again`, `s10-Ra-answer`, `s10-Ra-pnc`,
`s7-Rm-open`, `s7-Id-own-group`, `s8-Na-settings`, `s8-Ae`, `s8-Na-eight`, `s8-Na-open`,
`fd-ampath-findings` and `fd-no-leak`, and by my count also `fd-ampath-census`, whose figures
8 / 83 / 34 become 8 / 75 / 42. An example: `s8-Na-open` says today that none of the 69 forms that
opened before still fails to open. After the change it says that none fails to open except the
eight forms named on this page, and that each of those is shut for this one reason and no other.
Nothing a check looks at is taken away: where a check used such a form to look at something else,
it still looks at it. May these checks be changed in this way, and only in this way?

_Recommendation:_ yes. The alternative is to leave the forms opening and losing answers, which
your standing rule forbids. Each change is the smallest one that lets the form be shut, each keeps
what the check was guarding, and the list of shut forms is closed and written in the checks, so a
ninth form that stopped opening would still turn them red.

## 9. The hold for a date with a time, and four more green checks

A fourth sitting of 27 Dec 2026. The project owner said yes to question 3 that day. The checks
sitting then measured each hold with a stand-in. Its sweep over the 91 forms that open found no
cause beyond the two of this page, in the same eight forms. The hold for a date with a time turned
red four green core checks that section 8 does not name. This section reads the four on main
`8f404f6` and rules on each. No product code and no check was changed, and no suite was run.

### The four, one by one

"Held for this alone" is as in section 8. The shape of the hold is section 8's: `datetime` stays
on the closed list of kinds, since the kind is known and only its saving is not built, and the
hold has a cause of its own, H11, never `H2`.

| Check                       | What it asserts today                                                                                                                               | Does the hold contradict it                                                         | The exact change that keeps what it guards                                                                                                                             |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `s6-question-kinds`         | Every kind on the list of 22 is known, `datetime` among them, and the four off it are held with `H2`                                                | No. It is red only if the stand-in holds with `H2` or takes `datetime` off the list | **No change.** The builder holds with H11 and leaves the list of kinds as it is                                                                                        |
| `s5-20d-disabled-encounter` | A provider and a place that cannot be typed in do not hold a form; in the made-up form both keep their answer; maternity admission v1.2 is not held | Only in its last line: that form has two questions of date and time                 | The last line says maternity admission v1.2 is held for this alone. The made-up half is untouched, and the line still shows that the two locked questions hold nothing |
| `s5-Le-open-stay-open`      | The 27 forms that opened at sprint 5 still open; counselling v1.0 is held for `H8` alone                                                            | Yes, for the forms of the 27 that have a date with a time                           | Of the 27, every one that is held is on the closed list of section 8 and is held for this alone. The line on counselling v1.0 is untouched                             |
| `s6-Dn-before`              | None of the 43 forms open before sprint 6 is held; counselling v1.0 is held for `H8` alone                                                          | Yes, the same way                                                                   | The same change, over the 43                                                                                                                                           |

So three more checks must change, and one stays green by the shape of the hold.

### Two steps without a third change

The checks sitting changes the fourteen for the group hold now and leaves the time hold pending.
That can be done so that no check is changed twice but one.

- **`s7-Rm-open`, `s8-Na-open`, and the two above.** Each is written once, in this form: of the
  forms open before, every one that is held is on the closed list of eight and is held for this
  alone. It does not say that a listed form is held; the hold's own checks say that. Written so,
  it is green after the group hold with six forms held, and stays green after the time hold with
  eight, with no second edit. The first line of `s7-Rm-open`, on paediatric return v2.1 and ANC
  return v1.0, is the group hold's alone and is written once.
- **`s5-20d-disabled-encounter`.** It is changed at the second step only, with the time hold.
- **`fd-ampath-census` and the kept findings.** These are exact, so they move twice: 8 / 77 / 40
  with the findings of H10 in eight files, then 8 / 75 / 42 with the findings of H11 in three more.
  The second move is the one the owner's yes already names, and is not a new kind of change. There
  is no third.

### The order of work, as it now stands

1. Now: the checks sitting changes the fourteen for the group hold, the list checks in the form
   above. The group hold's builder follows on the same branch.
2. After the owner's yes to question 4: the checks sitting changes `s5-20d-disabled-encounter`,
   `s5-Le-open-stay-open` and `s6-Dn-before`, and moves the census and the kept findings the
   second time. The time hold's builder follows on the same branch.
3. Each builder stops if a check outside sections 8 and 9 goes red.

### For the project owner

**Question 4.** Stopping the two forms that lose the time of a date and time from opening needs
three more checks changed that pass today: `s5-20d-disabled-encounter`, `s5-Le-open-stay-open`
and `s6-Dn-before`. An example: `s5-Le-open-stay-open` says today that the 27 forms that opened at
an early stage of the work all still open. One of the forms to be shut is among them. After the
change it says that any of the 27 that does not open is one of the eight forms named on this page,
shut for the reason given here and for no other. As before, nothing a check looks at is taken
away. May these three be changed in this way, and only in this way?

_Recommendation:_ yes, for the same reason as question 3. A fourth check that went red,
`s6-question-kinds`, needs no change: the hold is built so that it stays as it is.

## 10. The checks that remain, and each hold's closed list

A fifth sitting of 27 Dec 2026. The checks sitting ran the core, form checker and dialect suites
with a stand-in shaped as section 8 says. The fourteen moved as predicted, and it reported more.
This section rules on those, on main `95600d9`. No product code and no check was changed, and no
suite was run by this sitting. The backend and browser suites and the count were run by no one.

**The causes' names.** H10 and H11 are taken. The hold for a group inside a group is **H12** and
the hold for a date with a time is **H13**. Read sections 8 and 9 so.

### `fc25-forms-open`

It asserts that newborn admission v1.0 opens, and that 91 of the 125 files open, as before the
form checker. It guards against the checker's work shutting a form. Both holds contradict the
figure: 91 becomes 85, then 83.

The change, written once for both steps: the forms that open, together with the forms held for
this alone (H12 or H13 and no other cause), are 91 of the 125. Newborn admission v1.0 opens, as
now. A form shut for any other reason still turns it red, and so would a hold that reached a form
it should not: the six and the two are counted, not excused by name. No second edit at the time
hold.

### The time hold and the O3 dialect's demo form

The experiment's surgery form has "Time of Procedure", a date with a time. Held, the experiment
would read 2 of 5 and five of its green checks would move.

**Ruled: in this step the time hold is for forms read in AMPATH's dialect. A form read in the O3
dialect is not held for it; the reader reports it instead**, with the same words, as a thing
reported. The grounds:

- The rule protects a clinician from a form that cannot save truly. The five demo forms are on no
  site's list, and no site reads the O3 dialect. No clinician can meet one.
- The experiment asked whether the engine can read the other schema. It did not ask whether every
  answer is saved, and its figure of 3 of 5 is a figure about reading.
- It is said, not hidden: the report of that form carries the line, and the experiment's page
  gains one sentence saying that one of its three forms asks for a time the engine would not save.

Two stops go with it. No form read in the O3 dialect goes on any site's list while this stands:
the hold reaches that dialect in the sitting that would first put one before a clinician, or when
a date with a time is built, whichever comes first. And if the reported line itself moves a green
dialect check, the checks sitting stops and reports it; the line then goes on the experiment's
page alone.

With that, `fd-held-named`, `fd-held-twelve`, `fd-never-guessed`, `fd-open-four` and
`fd-three-features` do not move. This sets the letter of the standing rule aside for forms no
clinician can open, so it is put to the project owner in question 6.

### `s5-4f-date-rules-of-open-forms` turns green

It is the one check that is red on purpose: two date rules in ANC return v1.0 cannot be worked
out. It looks only at forms that open. The group hold shuts ANC return v1.0, so it turns green.
**Nothing was mended. The fault is hidden behind the hold.**

- The check is not edited.
- `engine/harness/check-engine.sh` expects one red check by that name, and `engine/README.md` says
  so. Both change with the group hold: the core suite is expected to have no red check, and the
  README says in the same place that `s5-4f-date-rules-of-open-forms` is green because ANC return
  v1.0 is shut, that its two date rules are not mended, and that it goes red again when that form
  reopens.
- The two rules are written by name on the list kept with the hold (the page's closed list of
  forms), so that they are not lost while the form is shut.
- Slice B's brief gains a line: when ANC return v1.0 reopens, this check is red again, the harness
  and the README go back to expecting it, and that is not a regression.

### The group hold: the complete list

Approved by the project owner on 27 Dec 2026, fourteen: `corrected-telecare`,
`s10-Ra-not-required`, `s10-Ra-again`, `s10-Ra-answer`, `s10-Ra-pnc`, `s7-Rm-open`,
`s7-Id-own-group`, `s8-Na-settings`, `s8-Ae`, `s8-Na-eight`, `s8-Na-open`, `fd-ampath-findings`,
`fd-no-leak`, `fd-ampath-census`.

To be approved before the group hold lands, two:

1. `fc25-forms-open`, changed as above.
2. The expected red of `s5-4f-date-rules-of-open-forms`, in the harness and the README, as above.
   The check itself is not changed.

No change: `fc18-none-lost`.

### The time hold: the complete list

To be approved before the time hold lands: `s5-20d-disabled-encounter`, `s5-Le-open-stay-open`
and `s6-Dn-before`, as section 9 says. Moving a second time, as already approved:
`fd-ampath-census` (to 8 / 75 / 42) and the kept findings behind `fd-ampath-findings` and
`fd-no-leak`. No change: `s6-question-kinds`; `fc25-forms-open`, `s7-Rm-open` and `s8-Na-open`,
written once; and the five dialect checks, if question 6 is answered yes.

### For the project owner

**Question 5** (before the group hold lands). Two more things have to change for the forms that
lose answers in a group inside a group to be shut.

First, the check `fc25-forms-open` says today that 91 of AMPATH's 125 forms open. Six of them will
be shut. After the change it says that the forms that open, together with the forms shut for the
reasons on this page and no other, are 91. So a form shut for any other reason still turns it red.

Second, one check, `s5-4f-date-rules-of-open-forms`, is red on purpose today: it shows two date
rules in the ANC return form that cannot be worked out. It looks only at forms that open. When the
ANC return form is shut, it will turn green, though nothing was mended. The check stays as it is.
The command that runs the checks, and the page beside it, will say that it is green only because
that form is shut, name the two rules, and expect it red again when the form reopens.

May these two be done in this way, and only in this way?

_Recommendation:_ yes to both. The first keeps what the check guards. The second is the honest
way to carry a fault that the hold hides: said in the place where the figure is read.

**Question 6** (before the time hold lands). Section 9's question 4 stands: three checks change
for the two AMPATH forms that lose the time of a date and time. One more thing. The experiment on
the other form schema has five made-up demonstration forms, on no site's list, which no clinician
can open. One of them, a surgery form, asks "Time of Procedure" as a date and time. If the hold
shut it too, the experiment's result would read 2 of 5 forms where it reads 3, and five of its
checks would have to change. I have ruled that for now the hold applies to AMPATH's forms only,
and that for a demonstration form the engine says in its report that the time would not be saved,
without shutting it; and that no form of that schema may be offered to a clinician while this
stands. That sets your rule aside for forms nobody can open. Is that acceptable?

_Recommendation:_ yes. Your rule protects a clinician's record, and no clinician can reach these
forms. The loss is stated in the form's report and on the experiment's page, and the bar on
offering such a form is written down. If you say no, the surgery form is shut, the experiment
reads 2 of 5, and the five checks `fd-held-named`, `fd-held-twelve`, `fd-never-guessed`,
`fd-open-four` and `fd-three-features` come back to you by name.

## 11. The checks as changed for the holds

A checks sitting of 27 Dec 2026, on the project owner's answers to questions 3 to 6. Checks only: no
product code. Each hold was stood in for by a throwaway in a copy outside the repository, shaped as
section 8 says. **Until a hold is built, the checks changed for it are red. Main takes each step only
together with its builder's work.**

### Step 1, the hold for a group inside a group

The fourteen and `fc25-forms-open` are changed as sections 8 to 10 say. The closed list of eight, each
form with the one hold that shuts it, is in `engine/e2e/forms/support/holds.ts`. Two rows of section 8
name a form that its check does not ask about, and the check was kept the stricter way:

- `s7-Rm-open`: the "v2.1" in it is **adult** return v2.1, which has no group inside a group. It must
  still open. Only ANC return v1.0 is held.
- `s8-Na-eight`: the paediatric form in it is paediatric **initial** v2.0, which must still open. One
  of the eight is held, PNC return v1.1, and seven open.

`fc25-forms-open` counts as section 10 says. The count alone would not notice a ninth form shut by a
hold that reached too far, as section 10 means it to: such a form leaves one side of the sum and joins
the other. So the check also asks that each form it counts as held is on the closed list.

**The finding, word for word.** The kept file holds a digest of each finding, so the builder's words
must be these, or `fd-ampath-findings` and `fd-no-leak` stay red:

- `cause`: `H12`
- `where`: the page, the section and the question as for any other finding at the inner group, and the
  key `pages.sections.questions.questionOptions.rendering`
- `what`, with the inner group's label, or its id where it has none, and `toDo`:

```text
"Diabetes drugs started, detailed": a group inside a group is not built: its answers would not be saved.
For the form's author: nothing is wrong in the form; it opens when the engine can save this.
```

**The kept file, old to new.** 22 findings are new, all of H12; none is gone; no other form changes.

| Form                         | State before           | State after | New findings                                          |
| ---------------------------- | ---------------------- | ----------- | ----------------------------------------------------- |
| ANC encounter v1.1           | opens, things reported | held        | `hyperdetailed`, `diabetesdetailed`, `mentaldetailed` |
| ANC initial v1.0             | opens, things reported | held        | the same three                                        |
| ANC return v1.0              | opens, things reported | held        | the same three                                        |
| MNCH clinical encounter v1.1 | held                   | held        | the same three                                        |
| Paediatric return v2.1       | opens, things reported | held        | `mentaldetailed`, `__uKyEKyzLv`                       |
| PNC initial v1.0             | opens, things reported | held        | `hyperdetailed`, `diabetesdetailed`, `mentaldetailed` |
| PNC return v1.1              | opens, things reported | held        | the same three                                        |
| Telecare v1.4                | held                   | held        | `__towzspFKE`, `__9CEqoEGoH`                          |

### What stops the group hold from landing, to be ruled

1. **`s10-Ra-again` cannot be green as section 8 has it.** Its row keeps every assertion for both
   forms. One of them says that the made-up group in a group, answered, gives a plan. The hold's named
   stop refuses that plan, and `nested-plan-never-silent` asks that it does. The model is taken from
   the held form, as the row says, and the assertion is left alone: the check stays red under the hold
   at that one line. What it guards (that no answer is still asked for) would be kept by asking, for
   that form, that the only stop left is the hold's own, on the inner group.
2. **The form checker cannot carry the new cause with every green check unchanged.** Carried as a
   fault, as every other held finding is, it adds 22 certain faults, and `fc24-same-faults` (1,043
   places), `fc31-totals` (737) and `fc32-counts-every-form` (737) are red. Carried as a note, "the
   engine has not built this", those three are green, and `fc18-none-lost` is red: its title takes a
   note, but it does not read a note's place. The note says the truer thing, since AMPATH's files are
   well formed here (section 2). None of the four is covered by the project owner's answers, and none
   was changed.
3. **The list of causes is read from a page.** `s6-closed-lists` holds the engine's list of held causes
   equal to the table in `engine/specs/o4-forms-s1-amendment.md`. The builder adds a row there for each
   new cause, in the same commit, and the check does not change.

## 13. Slice B: a group inside a repeating group

An architect's sitting of 27 Dec 2026, on branch `slice-b-design`, made from `slice-a` at `6237e63`.
No product code and no check was changed, and no suite was run. Section 12 is on the branch
`hold-rulings-12` and is not repeated here; this section takes the next number.

### What the forms have

A read-only script walked the 125 files again, counting every question that holds questions.

| Form                         | In use | Its shape                                                                                                            | After slice B                        |
| ---------------------------- | ------ | -------------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| ANC initial v1.0             | yes    | Rows in rows: `illnessGroup` repeats and holds `hyperdetailed`, `diabetesdetailed`, `mentaldetailed`, each repeating | Covered. Reopens.                    |
| ANC return v1.0              | yes    | The same                                                                                                             | Covered. Reopens.                    |
| PNC initial v1.0             | yes    | The same                                                                                                             | Covered. Reopens.                    |
| PNC return v1.1              | yes    | The same                                                                                                             | Covered. Reopens.                    |
| ANC encounter v1.1           | no     | The same                                                                                                             | Covered. Reopens.                    |
| MNCH clinical encounter v1.1 | no     | The same                                                                                                             | Its H12 findings go. Shut otherwise. |

- The four forms in use were held for H12 alone, so each opens when its shape is built. None is on
  the site's list, and this slice puts none there.
- **A plain group inside a repeating group is in no file.** It is the same address with one row
  fewer, so it is built with the rest and held to a made-up form's check.
- **Three deep is in no file**, in use or not: no group has two groups above it. **It stays held**,
  under H12 and with the same words. It is not designed here and the builder does not attempt it.

### The address in the state

**An address is the question's key, then one `#row` for each repeating group the question is
inside, outermost first.**

| Where the question is                              | Address         |
| -------------------------------------------------- | --------------- |
| In no repeating group                              | `deep`          |
| In a repeating group (as today)                    | `direct#1`      |
| In a plain group inside row 1 of a repeating group | `deep#1`        |
| In row 0 of a repeating group inside row 1         | `deep#1#0`      |
| The inner group itself, as a member of row 1       | `inner#1`       |
| The date beside an answer                          | `date_deep#1#0` |

- No address that exists today changes. If one does, the builder stops.
- In the state, a question's `row` stays and is its innermost row. A new `outerRows`, a list of
  numbers outermost first, is present only when there is a row above that one. The same two are on a
  planned observation. Nothing that reads `row` today reads differently for a form one level deep.
- **Which rows there are.** The screen tells it as today, in `rows`, by the group's id. For a group
  inside a row the key is the group's id and the outer row, `inner#0` and `inner#1` beside `outer`.
  A bare `inner` for a group that is inside a repeating group says nothing and
  is not read: there is one way to say it. Without `rows`, a row is there when any address under it
  holds an answer: an outer row for `deep#1#0` as for `direct#1`, and inner row `i` of outer row `o`
  for any `x#o#i`.
- Row numbers need not run on, at either level, and a row keeps its number for the life of the
  encounter. A new inner row takes one more than the highest in its own outer row.
- **Worked out for each outer row.** `lay` (`state/work-out.ts`) lays the inner group once for each
  outer row, with that row's own inner rows. Shown, required, disabled and calculated are worked out
  at each address.
- **What a rule sees.** A name is read from the rows the asker and the named question share. From a
  question in inner row `#o#i`: a name in the same inner group is the one at `#o#i`; a name in the
  outer group is the one at `#o`. From a question in outer row `#o`, a name inside the inner group
  is the list over that outer row's inner rows. From outside both groups it is the list over every
  row, outer rows in order and inner rows within each, read as a name in a repeating group is read
  from outside today. The inner group's own rule is asked at `inner#o`, so it is shown in one outer
  row and hidden in the next.
- A required group that repeats is met by one row with an answer, as today, asked of each outer row.

### The plan

- An inner group is planned as AMPATH's engine sends it: **a group observation that is a member of
  the outer row's group observation**, its answers its members. One for each inner row that has
  something in it. A plain inner group is one member of its row.
- **The path** is the key, then each row, outermost first: `o4-forms-<key>-<o>-<i>`. The inner
  row's group observation has `o4-forms-<inner key>-<o>-<i>`; a plain inner group in row `o` has
  `o4-forms-<inner key>-<o>`. `pathOf(question, row)` takes a number as today, or the list of rows.
  No path that exists today changes: every encounter saved before this slice is read as before.
- An inner row with nothing in it is not saved. An outer row whose only content is an inner row is
  saved, holding that group alone.
- `planGroup` takes the rows above it. `stopGroupsInRows` stays for what is still held: a group with
  two groups above it, at any place, raises the named stop of the kind `notBuilt`.

### Reading back, and how a row is told from another

A row has no identity on the server but its observations. **Each observation O4 writes carries its
place in its path, so the path tells the rows apart, and membership ties them:**

- An answer at `…-<key>-1-0` is in inner row 0 of outer row 1. Two inner rows with the same concept
  and the same value, in one outer row or in two, differ in their paths and are never taken for one
  another.
- **Reading a path.** A path ends in as many row numbers as the question has repeating groups above
  it (a repeating group counts itself). `questionAt` (`save/edit.ts`) tries the fewest first, as
  today: the whole rest as a key in no repeat, then one number taken off for a key one repeat deep,
  then two for a key two deep. A reading stands only when the key's depth is the count of numbers
  taken off.
- **The tie.** An answer read at `#1#0` must be a member of the group observation at the inner
  group's path `-1-0`, and that one a member of the outer group's at `-1`. In the edit, a held
  observation is matched to a wanted one by path and concept as today, and only if the path of the
  group that holds it is the path of the group it is planned in. One that fails is not matched: it
  is voided, and what is wanted is added in its right place. `differences` (`save/compare.ts`)
  already holds the planned group's path against the held one's after each save, at any depth.
- The data layer already reads a member of a member (`encounters.ts`, two levels of `groupMembers`
  under an observation). That is as deep as this slice goes. A member's own date and reference range
  are not read back, as before.

### The edit

Each is what the edit does today one level up, by path and identity. Slice A built the sending of a
member inside held groups (`inGroup`, `above`) and the voiding of a group with its members named, to
any depth.

| What the user did                               | What the edit holds                                                                  |
| ----------------------------------------------- | ------------------------------------------------------------------------------------ |
| Changed an answer in an inner row               | A replacement by identity, with the inner row's group and, above it, the outer row's |
| Added an answer to a held inner row             | Added in the inner row's held group, the outer row's above it                        |
| Added an inner row to a held outer row          | The inner group with its members, added in the outer row's held group                |
| Added an outer row with inner rows              | One group with groups among its members, added whole                                 |
| Cleared an answer                               | That observation voided, and no other                                                |
| Cleared a row's last answer, or removed the row | The inner group voided with its members; the outer row and its other members kept    |
| Removed an outer row                            | Its group voided with every member, inner groups and their members named             |
| Hid the inner group by its outer row's answer   | As removing each of that outer row's inner rows                                      |

Nothing is renumbered: the rows that stay keep their paths and are kept, not sent.

### What the screen draws

- Each outer row draws its own inner group: its own rows, its own "Add", and a way to remove each
  inner row. A row added under the first illness is not drawn under the second.
- The store keeps an inner group's rows for each outer row (`rows(group, outerRows)`, held under
  the key given above), and hands them to the core in `rows` in that shape.
- Every drawn question carries its whole address (`data-o4-address`), so the lists that go by
  address (what is refused, where the first refusal is) need no second way.
- Removing an outer row removes its inner rows and their answers from the store. A new inner row
  takes its focus as a new row does today.
- An inner row's legend says which row it is within its outer row, so that a screen reader's user
  hears "Hypertension drugs, 2" inside "Illness, 1", by the words the rows use today.
- A saved encounter opened to edit draws the rows its answers' addresses name, at both levels.

### The hold, and the checks that are red on purpose

- The reader holds a form only for a group with two groups above it. The words, the cause and the
  finding's shape do not change.
- The four forms in use, and ANC encounter v1.1, come off the kept list of held forms (the last
  part of this section). The checks that read it follow.
- **`s5-4f-date-rules-of-open-forms` is red again** when ANC return v1.0 reopens. Its two date
  rules are not mended. The harness and the README go back to expecting it. That is not a
  regression, and the builder does not mend the rules or edit the check.
- The count: the five forms open again, and are on `failing.json` or off it by what the count then
  finds. The builder says each figure that moves in `engine/README.md`.

### The interface, and when it is done

What other code may rest on after this slice:

1. The address and the path as written above, and `row` with `outerRows`.
2. `rows` keyed by the group's id, with `#<outer row>` for a group inside a row.
3. A planned observation for an inner group is among its outer row's `members`.
4. A held form for three deep, as today's hold.

Done when all of these are so:

- The pending checks `nested-rows-in-rows`, `nested-rows-in-rows-rule` and
  `nested-rows-in-rows-cleared` are green and their entries deleted; `nested-hold-rows-in-rows`,
  `nested-plan-never-silent` and `nested-edit-never-silent` stay green.
- The further checks below, written before the build, are green.
- Every check green before the slice is green, but for `s5-4f-date-rules-of-open-forms` and the
  checks that read the kept list.
- The four forms in use open, and the walk that goes question by question loses nothing in them.
- On the Docker backend, with made-up data: one of the four forms saved with two outer rows, each
  with inner rows; then an inner answer changed, an inner row added and one removed, an outer row
  removed; each taken, and what the backend holds compared the same.
- The screen was looked at in a browser with two outer rows drawn.

### The builder's budget and stops

Three sittings of 90 minutes, a middle-tier builder, after the checks sitting.

1. The state and the plan: the address, `lay`, what a rule sees, `planGroup`, the path.
2. Reading back, the edit, the comparison, the narrowed hold, the harness and README.
3. The screen and its store, then the try on the Docker backend.

Stops, each reported and not worked round:

- An address or a path of a form one level deep changes, or an encounter saved before reads
  differently.
- A green check not named above changes its result or its figure.
- The server refuses a group in a group in a group's row, or hands it back in another shape.
- What a rule sees cannot be done as written without changing how a rule outside a group reads a
  one-level group.
- Do not build three deep. Do not edit a check. Do not touch `forms/forms.json`. Do not mend ANC
  return's date rules. Do not build the stop of section 14.

### The checks

**Already written and pending for this slice:** the three `nested-rows-in-rows*` entries of
`engine/e2e/forms/pending.json`. They ask the state for the inner question's places and do not
write the address. Their `BEGUN` tells the inner rows as `inner: [0]`; its comment names it as the
one place to change. Green and staying so: the three never-silent and hold checks named above.

**For a checks sitting to write first**, pending until the build:

1. `BEGUN` in `nested-groups.check.ts` tells the rows by the key above. No assertion changes.
2. The address and the path, written out: `deep#0#0` and `deep#1#0`, `o4-forms-deep-1-0`, and the
   inner group a member of the outer row's. With it, a one-level form's addresses and paths as they
   are today, held to the letter.
3. A plain group in a repeating group, made up: saved in each row; the form opens.
4. Three deep, made up: held, and the reason names the innermost group.
5. Through the record, as `clearedInTheRecord` does: each row of the edit's table above, with what
   is voided and added named by identity, and nothing else touched.
6. The same answer in two places: two outer rows with the same inner concept and value; the one in
   the second cleared; the second's observation is voided and the first's is kept.
7. Rows that do not run on: outer rows 0 and 2, inner rows 1 and 3; saved, read back, and opened
   again at the same addresses.
8. An observation held in the wrong group for its path: not matched, voided, and the wanted one
   added in its place.
9. A required question in an inner group: refused in the outer row whose inner row lacks it, and
   not in the other. A rule in an inner row that names a question beside it and one of its outer row.
10. The four forms in use, by the walk: opens and loses nothing, with two illnesses in two rows.
11. The screen's suite: an inner row added in the second outer row is drawn there alone; an outer
    row removed takes its inner rows; a saved encounter draws its rows.
12. The backend suite: rows in rows saved, read back, and the edit's table, on the Docker backend.

## 14. A ruling: the date changed, a group emptied and filled, in one edit

**Withdrawn in part by section 16.** Its trial was made and found another condition; the stop
described here is not built.

Slice A's builder met it on the Docker backend (`slice-a-progress.md`). An edit that in one request
changes the encounter's date, voids every member a group holds, and adds another member to that
group is answered 500, "possible non-threadsafe access to session". Nothing is changed on the
server. A group one level deep does the same, so it is not from nesting, and forms on the site's
list today can meet it. It was found by hand-written requests and one made-up form. This sitting
tried nothing.

### What the engine does

**It refuses the combination by name, before anything is sent.** `planEdit` raises a stop when the
edit holds all three: a changed date; a held group that is kept and of which every held member is
voided; and an observation added in that group. The stop names the group's question. Its words say
that the date and these answers cannot be changed in one save on this server, that nothing was
saved, and what to do: save the date, open the encounter again, and then change the answers; or the
other way round. Each of those two saves is whole, is read back, and is confirmed by itself.

**The engine does not send two requests.** The grounds:

- The standing rule is that nothing is saved in part. Two requests can end between them. Answers
  first: the answers are changed and stand under the old date. Date first: the date is changed and
  the answers are as they were.
- A change of the encounter's date may make the server write its observations again. The second
  request would then go by identities read before the first. That was not tried, and it is not a
  thing to rest a save on.
- The engine would be the one cutting a save in two, without the user knowing. With the stop, the
  user makes two saves and sees each.

A refusal by name is the rule's own form: nothing saved, the specific error shown. It is not a
workaround.

### What must be found out first

One short sitting on the Docker backend, made-up data, before the stop is built. The stop's
condition is drawn from one case, and must not be wider or narrower than what the server refuses.

1. The date changed and every member voided, none added. The date changed, some members voided,
   one added. The date unchanged, every member voided, one added (taken, by slice A's note: say so
   again).
2. The date changed and a member's value changed in a group of one member. The edit sends that as a
   replacement, not as a void and an addition. If the server refuses this too, the case is common,
   and this ruling comes back to an architect before anything is built.
3. Whether the date change alone gives the observations new identities.
4. That the refusal is whole on a form on the site's list: read back, nothing changed, the screen
   says that the save failed, and the answers typed are still on the screen.

Then one builder's sitting of 60 minutes: the stop, its words, a check for each row of item 1, and
one that the same edit without the date change is planned. Stop if item 2 is refused.

### Paediatric return v2.1 and the site's list

**This need not be settled before paediatric return v2.1 is offered again, on one condition.** The
condition is item 4 above, tried on that form: the refusal changes nothing, and the screen says the
save failed and keeps the answers.

- No answer is lost and none is saved in part. This is not the silent loss that the hold was for.
- It is not new with that form. Every form on the list that has a group can meet it today. Holding
  paediatric return back for it would hold nothing else back, and would not be even-handed.
- What is wrong today is that the message is the server's and not specific. That is put right by
  the stop, in its own sitting, for every form at once.

If item 4 fails in any part, this becomes a hold on the listing, and on more than this form: it
goes to the project owner as a finding of its own. Whether the form goes back on the list is his
decision in any case.

## 15. The checks that speak of the hold: the narrowed hold, and one kept list

Slice A opened a plain or repeating group inside a plain group. Paediatric return v2.1 opens, and
telecare v1.4 has no H12 finding. Nine checks say otherwise and are red for that alone. Each was
read. No check was changed by this sitting. **The project owner is being asked whether a check that
holds a list or a count may follow his decision without a card for each. This section does not
assume his answer:** it gives the smallest change to each check as it stands, then a shape in which
a later reopening changes one kept file.

### The smallest change to each, as the checks stand

| Check                 | Where                                                  | The smallest change                                                                                                                                                                                             |
| --------------------- | ------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `corrected-telecare`  | `forms/checks/corrected-forms.check.ts`                | The two `GROUP_HOLD` leave each of the two lists of causes: `H2, H2, H2, H8, H9` as written and `H2, H2, H2, H8` corrected. The title loses "and its two groups inside a group". Nothing else.                  |
| `s10-Ra-not-required` | `forms/checks/s10-hidden-group.check.ts`               | One line, shared by the three: `modelOf` opens both made-up forms (`opened(form).model`), where it takes the second from a held read. Its comment says so. No assertion changes.                                |
| `s10-Ra-again`        | the same                                               | The same line and no other. Its assertion that the answered form gives a plan holds again as first written. The one-line change of section 12 (a) is not needed, and its question to the owner falls away.      |
| `s10-Ra-answer`       | the same                                               | The same line and no other.                                                                                                                                                                                     |
| `s8-Na-settings`      | `forms/checks/s8-settings.check.ts`                    | `poc pediatric return encounter form v2.1.json` leaves the list `GROUPED`. The title says six open and two are held, where it says five and three.                                                              |
| `fd-ampath-census`    | `form-dialects/checks/ampath-unmoved.check.ts`         | `PREDICTED.ampath` in `form-dialects/support/measure.ts` is `[8, 78, 39]`, and the title's two figures with it.                                                                                                 |
| `fd-ampath-findings`  | the same, reading `form-dialects/ampath-findings.json` | The kept file alone: paediatric return v2.1 goes back to "would open whole, with things reported" and loses its two H12 lines; telecare v1.4 loses its two. Four lines gone, none new. The check is not edited. |
| `fd-no-leak`          | `form-dialects/checks/mark.check.ts`                   | Nothing of its own: it reads the same kept file.                                                                                                                                                                |
| `fc18-none-lost`      | `form-checker/checks/every-form.check.ts`              | Nothing for the narrowing. It names no form and no figure. It is red for the note's place, as before slice A, and its change is section 12 (b)'s, which waits on the owner. It then reads 18 places, not 22.    |

Also to change with them, in `forms/support/holds.ts`: paediatric return v2.1 leaves `CLOSED_LIST`,
and the comment's "eight" is seven. `fc25-forms-open` and the other checks that read that list then
follow without an edit.

### One kept list

Today the same fact is written in six places: `CLOSED_LIST`, the list in `s8-Na-settings`, the
causes in `corrected-telecare`, the census's figures, the kept findings, and the harness's
expectation of `s5-4f-date-rules-of-open-forms`. Slice B would change each again.

**A kept file, `engine/e2e/forms/holds.json`,** read by `forms/support/holds.ts` and by nothing
else. As it would stand after slice A:

```json
{
  "shapes": {
    "H12": {
      "words": "a group inside a group is not built: its answers would not be saved",
      "held": ["a group in a repeating group", "a group three deep"],
      "built": [
        "a plain group in a plain group",
        "a repeating group in a plain group"
      ]
    }
  },
  "forms": [
    {
      "file": "poc anc return visit form v1.0.json",
      "cause": "H12",
      "at": ["hyperdetailed", "diabetesdetailed", "mentaldetailed"],
      "alone": true,
      "hides": ["s5-4f-date-rules-of-open-forms"]
    },
    {
      "file": "poc mnch clinical encounter form v1.1.json",
      "cause": "H12",
      "at": ["hyperdetailed", "diabetesdetailed", "mentaldetailed"],
      "alone": false
    }
  ],
  "censusWithNoHold": [8, 83, 34]
}
```

- `forms` has every form that carries a finding of a hold: six for H12 after slice A (ANC
  encounter v1.1, ANC initial v1.0, ANC return v1.0, PNC initial v1.0, PNC return v1.1, each alone;
  MNCH clinical encounter v1.1, not alone), eighteen places. The two forms of H13 join it when that
  hold is built.
- `at` is the question each finding is at. `alone` says that the form opens but for this.
- `hides` names a check that is green only because the form is shut.
- `censusWithNoHold` is the census with neither hold, by section 8's figures: to be confirmed by
  the checks sitting against a run.

**What the checks ask of it,** through `holds.ts`, so that no check names a held form or a figure
of the hold:

1. `CLOSED_LIST` is the forms with `alone`. `heldFile` is as now.
2. A new `underHolds(file)`: a form on the list with `alone` is read as `heldFile` reads it; any
   other must open. `s8-Na-settings`, `s10-Ra-pnc`, `s7-Rm-open`, `s8-Na-eight` and the others that
   name a held form ask it, and their titles say "opens, or is held for a hold on the kept list
   alone" with no count.
3. A new `holdCausesOf(file)`: the causes the list gives a form, one for each place.
   `corrected-telecare` asks that telecare's causes are these and `H2, H2, H2, H8, H9`.
4. A made-up form's check asks `opened` or `heldFor` by its shape's place in `shapes`.
5. `fd-ampath-census`: the census is `censusWithNoHold`, with one form moved from "things reported"
   to "held" for each form with `alone`. Five give 8 / 78 / 39.
6. `fd-ampath-findings` and `fd-no-leak`: the kept findings file holds each form as it is with no
   hold. The check adds, for each form on the list, one finding of the cause at each place in `at`,
   with the words, and the state "held" where `alone`. A finding of a hold at a form or a place not
   on the list is red, and so is a listed one that is missing.
7. `fc18-none-lost`, once section 12 (b) is answered: the causes whose note is read with its places
   are the keys of `shapes`.
8. The harness expects each check in `hides` green while its form is listed, and red when it is
   not. `engine/README.md` says so once.

**What stays strict.** The list is closed as `CLOSED_LIST` is: a form shut by a hold and not on it
turns `fc25-forms-open` red, and a form on it that opens turns the hold's own checks red. One new
check holds the file itself: each listed file exists, each `at` is a question of that file with the
held shape, and the count of forms and places is what the file's own `counts` says (`{ "forms": 6, "places": 18 }`
after slice A), so that an edit of the list is seen in a diff as a changed figure.

**What a reopening then changes.** Slice B takes five forms off `forms`, moves "a group in a
repeating group" from `held` to `built`, and changes `counts`: one file. The census
reads 8 / 83 / 34, the kept findings are not regenerated, `corrected-telecare` and the `s10-Ra`
checks are not opened, and the harness expects `s5-4f-date-rules-of-open-forms` red because ANC
return v1.0 is no longer listed.

**What this costs, said plainly.** Moving to the list is itself an edit of about a dozen checks and
of the kept findings file, in one checks sitting. Each keeps what it guards; none loses an
assertion; the figures that were written in checks become figures worked out from the file. That
edit goes to the project owner as one card. Whether a later change of the list alone needs a card
is his question, asked apart. Under either answer the later change is one file and one diff.

**The order.** If slice B is built before the list is made, the nine are first changed as the table
says, and slice B's reopenings change them again by hand. If the list is made first, the table's
changes are made inside that one sitting and are not made twice. The second is recommended.

## 16. A ruling after the trial: the refusal that comes and goes

Section 14's trial was made (`docs/forms/refused-edit-trial.md`, on the branch `backend-tries`).
What it found is not what section 14 expected, so section 14's stop is **not built**, and this
section takes its place. This sitting read the trial, the data layer's `send` and `editEncounter`
(`engine/packages/core/src/data/encounters.ts`) and the panel's `saveEdit` and `refusedSend`
(`engine/packages/forms-ui/src/panel.ts`). It tried nothing and changed no code and no check.

### What the trial found, as far as this ruling rests on it

- The 500 "possible non-threadsafe access to session" is met when one request changes the
  encounter's date or location **and** adds an answer inside a group the encounter already holds,
  and the added answer is a number. No member need be struck out.
- It is not certain. With every held member struck out it came every time; with some or none it
  came in part of the tries; with location alone changed it came in part of the tries.
- Text added in the group was never refused. Other kinds of answer were not tried.
- The date or location changed alone was never refused. Answers changed with the date and location
  unchanged were never refused.
- A change of date or location gives every observation a new identity.
- Every refused edit that was read back had changed nothing on the server.

### (a) What the engine does: two requests, answers first

**An edit that meets the condition is sent as two requests: first everything but the date and
location, then the date and location alone.** Section 14's refusal by name is withdrawn.

**The condition**, read from the plan and nothing else: `edit.encounter.date` or
`edit.encounter.location` is set, and some entry of `edit.add` has `inGroup`. The kind of answer
is not part of it. Every other edit is sent in one request, as today.

Why not the refusal by name. A stop that follows the trial's table stops an ordinary edit: a
corrected date and one more number in a group. It would stop edits the server would have taken. On
paediatric return v2.1 the group's numbers are required, so the user could not save the date first
as section 14's words would tell them to. A stop this wide is a part of editing taken away, and
that is not what a refusal by name is for.

Why not a retry. With every held member struck out the server refused every time, so no number of
tries passes. For the other rows, the cause is not known, and sending again and again is a wager on
something not understood. The engine sends nothing a second time by itself. A second try is the
user's, after the screen has told them that nothing was recorded (part b).

Why the kind of answer is left out of the condition. Only numbers and text were tried as the added
answer. A condition that named numbers would send a date, a time or a coded answer in one request
on no evidence. The cost of leaving the kind out is that some edits the server would take whole
(text added in a group, with the date) go in two requests. That cost is bounded by what follows.

**The order, and why the trial's finding on identities settles it.** Section 14 turned two requests
down on two grounds. One was that the date change may rewrite identities, so the second request
would go by identities read before the first. The trial shows it does rewrite them. That fixes the
order and removes the ground:

1. **First request:** the voids, replacements and additions, the provider, the diagnoses and the
   orders. No date, no location. It goes by the identities read when the form was opened, and
   nothing has rewritten them.
2. **Read back and compare**, exactly as a single edit is compared today.
3. **Second request:** `encounterDatetime` and `location` as planned, and nothing else. It names
   no observation, so no identity is used after the server has rewritten it.
4. **Read back and compare again.** The answers must still be what is on the screen (they now have
   new identities, and the comparison is by answer, not identity), and the encounter's date and
   location as held must be those sent. Today's comparison leaves the date and location out
   (`isField`); the builder adds them for this path.

Nothing is matched across the date change, so no matching rule is needed. The other order (date
first) would need the second request planned again from a fresh read. That can be done, but it is
more to get wrong for no gain.

**The other ground: a save in part.** It stands, and it is met by saying what happened, each time:

- The first request is refused, or its read-back differs or cannot be made: the edit stops there,
  as a single edit does today. The second request is not sent. Nothing of the date or location has
  changed.
- The first is confirmed and the second is refused: the encounter is read back. The screen then
  says that the answers were saved and the date (or location) was not, with the date the form
  still holds (words in the question below). The panel takes the read-back as the saved encounter.
  The date the user chose stays on the screen. "Save changes" then plans against what is now held,
  finds only the date, and sends the date alone.
- The first is confirmed and the outcome of the second is not known (no answer, or the read-back
  cannot be made): the screen says the answers were saved and that it is not known whether the
  date was changed, and the rule of part b for "not known" holds.

The state between the two is one the user could have made with two saves: the answers corrected,
under the old date. The user has already agreed to the date change and seen the list of changed
answers, in the confirmation the panel shows today, before anything is sent. So the engine is not
cutting a save in two unseen: it tells where it stopped, in words that say which half is held.

**A short further trial is needed before the builder starts.** Docker backend, made-up data, short
scripts that are not kept, the trial page's own method. It must show:

1. For each row of the trial's tables that was refused at all: the same edit sent as the two
   requests above, both taken, every time.
2. That what is then held equals what the single request holds when it is taken: the same answers,
   and the same date on each observation. An observation with no date of its own, added in the
   first request, must end under the new encounter date. An observation with a date of its own
   must keep it.
3. The second request with the date and the location both changed.
4. The first request carrying a provider change, a diagnosis and a test order beside the answers.
5. The second request sent straight after the first, with no pause beyond the read-back.

If any second request is refused, or item 2 differs in any observation, the builder does not
start and this comes back to an architect. Then one builder's sitting: the condition, the two
requests, the two read-backs, the three messages, and part b with it.

### (b) What the screen says after the server answers with an error

**Where a read-back shows the encounter unchanged, the screen says plainly that nothing was
recorded and that the answers are kept.** This holds for an edit of a saved encounter only. A new
form has no identity to read back; its "Look and save" stays as it is.

The rule, for a refused `editEncounter`:

- **The server itself answered with an error other than 400** (`reached` is true; a 400 is already
  known as nothing recorded): read the encounter. If it equals the encounter as read when the form
  was opened, nothing was recorded. "Equals" means the same date, location, providers in force,
  and the same observations, diagnoses and orders not struck out, by identity and value. Any
  change the server makes adds, strikes out or re-identifies something, so equality is enough. The
  screen says so, the answers stay, and "Save changes" stays open: a second try is safe, because
  it starts from what is known to be held.
- **The read shows something else:** the server holds something that is neither the form as
  opened nor confirmed as the edit. This is today's "not confirmed" case and keeps its words.
- **The read cannot be made**, or **no answer came from the server at all** (the connection
  failed, or a 502, 503 or 504 came from something in front of the server): it is not known. A
  request that got no answer may still be at work on the server, so a read made straight after
  proves nothing. The screen says it is not known. The next press of "Save changes" **reads the
  encounter before it sends anything**: unchanged, it sends; changed, it tells the user so and
  sends nothing. Today a second press sends the first plan again on identities that may be stale.

This is built in the panel (`saveEdit`, where it calls `refusedSend`), not in `send`: `send`
cannot know what the encounter held. `nothingRecorded` keeps its meaning.

**For the project owner: the words.** These are what a clinician reads. The recommendation is
given; the choice is the owner's.

> When the server refuses a change to a saved form, and O4 has then read the form on the server
> and found it exactly as it was, may the screen say this?
>
> **"Not saved. Nothing was recorded: the server refused the change, and the form on the server
> is as it was before. Your answers are still here. You can press 'Save changes' again."**
>
> Example: a nurse opens a saved paediatric return form, corrects the date and adds the adherence
> numbers, and saves. The server refuses. Today the screen says: "No answer came from the server.
> It is not known whether the form was recorded. Your answers are still here." That says less than
> is known: the server did answer, and nothing was recorded.
>
> And when the read cannot be made, may it say this?
>
> **"The server refused the change, and O4 could not then read the form to see what was
> recorded. It is not known whether your changes were saved. Your answers are still here. When
> you press 'Save changes', O4 will read the form first and send nothing twice."**
>
> And when the answers were saved and the date was refused?
>
> **"Your answers were saved. The date was not changed: the server refused it. The form is still
> dated 12 March 2026. Your new date is still here. Press 'Save changes' to send the date
> again."**
>
> Recommended: yes to all three, as worded. The first is the one that matters most: it replaces
> "not known" with what is known, and only when O4 has checked.

### (c) The false "Not confirmed as saved" on a tick list

**In `saveEdit`, the `same` comparison treats every list answer as the same list whatever its
order.** Today it does so only for diagnoses and tests. The change is to drop that condition: a
value that is a list is sorted before it is compared, for every question.

What still matters, and stays compared:

- **Which answers are in the list.** One more, one fewer or one different is a difference.
- **How many times each is there.** The lists are sorted, not made into sets, so an answer the
  server holds twice and the screen once is still a difference.

Why this is correct and not a loosening. A list answer is a set of ticks, each saved as its own
observation. The server does not keep an order among them and may list them in any. The order on
the screen is the form's order of choices, not something the user entered. The same function
feeds the list of changes the user confirms, so a re-ordering is no longer told as a change
either. If the builder finds a list answer whose order is entered by the user, that one is not
changed and comes back to an architect.

Not ruled, and to be tried with the trial of part a: whether the rows of a repeating group come
back in another order after a date change, since each gets a new identity. If they do, the same
false message would come from that, and it needs a ruling of its own.

### (d) The site's list meanwhile

**Paediatric return v2.1 may stay on the list. The decision is the project owner's**, as section
14 says for any part of item 4 that fails, and one part did.

The grounds for the recommendation:

- Nothing is lost, nothing is saved in part, and nothing is silent.
- The message is wrong on the side of caution. It says less than is known and never more. It does
  not tell the user that something was saved when it was not.
- It is not particular to this form. Every form on the list with a group that takes a number can
  meet it. Taking this one form off would not be even-handed, and taking all of them off would
  remove far more than the message costs.
- What the user loses is a kind of edit, most of the time, on this form: the date corrected and
  the group's numbers added in one save. The date alone, and answers alone, are taken.

The condition: parts a and b are built next, before other forms work, so that the understated
message does not stand for long.

**The four ANC and PNC forms** are not held back by this finding, on the same grounds. Whatever
else each one waits for is unchanged. It would be better that part b is in before they are listed,
since it is the smaller piece and mends the message for every form; that is a preference and not
a hold.

### (e) The backend, and what may one day be reported

The line in `docs/backend-friction.md` is rewritten with this section.

What could be reported to the backend's maintainers, and **only the project owner reports
anything to anyone**:

- The request: one `POST /encounter/{uuid}` that changes `encounterDatetime` or `location` and
  carries a held group with a new numeric member.
- The answer: 500, "possible non-threadsafe access to session", in part of the tries; every try
  when the same request also strikes out every held member. Nothing is changed.
- What was expected: the edit taken, or a 4xx that says what is wrong with it.
- The backend's version and the modules of the Docker test backend, and a script of plain REST
  requests that shows it on made-up data. The trial's scripts were not kept; the further trial of
  part a should keep one, with no patient data in it, for this purpose.

### (f) The checks to write first

Behaviour only. No check counts tries or forms; counts are in `npm run figures`.

Of the plan and the sending, with a stand-in backend:

1. An edit that changes the date and adds an answer in a held group is sent as two requests; the
   first has no date and no location; the second has only those.
2. The same with the location in place of the date, and with both.
3. An edit that changes the date and changes a value, with nothing added in a held group, is sent
   as one request. So is an addition in a held group with the date unchanged.
4. The second request is not sent when the first is refused, when its read-back differs, and when
   its read-back cannot be made.
5. After both are taken, the edit is told as saved only if the answers held are those on the
   screen and the date and location held are those sent.

Of the screen:

6. First taken, second refused: the screen says the answers were saved and the date was not, and
   names the date still held; "Save changes" then sends the date alone.
7. An edit refused with a 500, the read-back equal to the form as opened: the screen says nothing
   was recorded, the answers are still on the screen, and "Save changes" is open.
8. The same, the read-back not equal: the "not confirmed" words, and not "nothing was recorded".
9. The same, the read-back not made: the "not known" words; the next "Save changes" reads before
   it sends, and sends nothing when what it reads has changed.
10. No answer at all to the edit: "not known", even when a read made straight after is equal.
11. An edit taken, the server listing a question's two ticks in the other order: told as saved,
    and the re-ordering is not in the list of changes.
12. An edit taken, the server holding one tick fewer, or one tick twice: "not confirmed".

On the Docker backend, once, in the engine's own suite: the edit of check 1 on a group of numbers
with every held member struck out, which the single request never passed, ends saved and read
back as entered.

## 17. A ruling after the second trial: what a refusal proves, and the date sent apart

The further trial section 16 asked for was made (`docs/forms/two-request-trial.md` and its script,
on the branch `two-request-trial`). Its verdict: section 16's two requests do not pass their own
item 2, and, apart from that and graver, **a refusal answered 400 can record part of an edit**.
This sitting read the trial, the data layer's `send`, `createEncounter` and `editEncounter`
(`engine/packages/core/src/data/encounters.ts`), the panel's `refusedSend`, `sendPlan` and
`saveEdit` (`engine/packages/forms-ui/src/panel.ts`), `readAnswers`
(`engine/packages/forms/src/save/edit.ts`) and the form files on the site's list. It tried nothing
and changed no code and no check.

### (1) What a refusal proves: nothing, until the encounter is read

#### What happens today

An edit that changes the provider and strikes out a held diagnosis is answered 400, every time.
When the same request also adds a test order, the server keeps part of it all the same: a held
test order the edit struck out is struck out, and where the request also changed the date, the
date is changed. The new order, the provider change and the answers are not recorded.

`send` marks every POST answered 400 as `nothingRecorded`. For an edit, `saveEdit` hands that to
`refusedSend` with no plan, which ends in the words: "Not saved. Nothing was recorded. The server
refused the form, and the server did not say which answer. Your answers are still here." **In the
case above that sentence is false.** The encounter is not read after the refusal, so the panel
goes on holding the encounter as it was opened, and the next "Save changes" plans against a record
the server no longer holds.

#### The rule

**After every refusal of an edit that the server itself answered, whatever the status, the panel
reads the encounter and says only what the read shows. No status is taken as "nothing was
recorded" for an edit.** This replaces "a 400 is already known as nothing recorded" in section
16, part b, and widens that part's rule from "an error other than 400" to every answered refusal.

Why. The mark rests on trials of a create, and was carried to edits on no trial of its own. One
shape is now known where it is false, and the trial's last line says that which other 400s record
part was not tried. A rule that names the known shape would be right until the next one is met.
The read costs one request, on a path that is already a failure; a false "nothing was recorded"
costs a clinician acting on a record that is not what the screen says.

What the panel does, for a refused `editEncounter` (the two requests of a date change are each
treated so):

1. **No answer came at all** (`reached` is false: the connection failed, or a 502, 503 or 504):
   as section 16, part b. It is not known; a read made straight after proves nothing, because the
   request may still be at work. The "not known" words, and the next "Save changes" reads before
   it sends.
2. **The server answered with a refusal:** check the session and the visit as `refusedSend` does
   today (a session that has ended, or a visit that has ended, is still said first, but **without
   the words "Nothing was recorded"** unless step 3 has shown it). Then read the encounter.
3. **The read equals the encounter as opened** (section 16's "equals": date, location, providers
   in force, and the observations, diagnoses and orders not struck out, by identity and value):
   nothing was recorded, and the screen says so. This is the only way those words are reached for
   an edit.
4. **The read differs from the encounter as opened:** part was recorded. The screen says so, with
   two named lists (below), and the panel takes the read as the saved encounter from then on.
5. **The read cannot be made:** not known; section 16's second message.

`nothingRecorded` stays in the data layer for a create (see below) and is **not read by the panel
for an edit**. The three places where `editEncounter` sets it to true by hand (a refused GET
before anything is sent: the providers, the diagnoses, the patient) are true and stay, but the
panel still reads the encounter: one rule, no exceptions to remember.

The read-back must be able to see everything the server may have changed. Today's `READ_BACK` asks
for no `obsDatetime` on group members, so a member's own date is invisible to it. The builder adds
it at both depths; that is a change to what is asked of the backend, not to the backend.

#### The two lists: feasible from what the panel has

`saveEdit` already holds three sets of answers by address: `before` (the encounter as opened),
`wanted` (the screen), and, after a read, `after`. Its `changes` function turns a pair into words
("label, old to new"), and its `differences` loop compares `wanted` with `after`. A partial record
is told from the same three, address by address:

- `after` equals `wanted`, and `before` did not: **recorded**.
- `after` equals `before`, and `wanted` does not: **not recorded**.
- `after` is neither: **held as something else**, said with all three values.

Diagnoses and tests are answers in these sets already (list values, compared without order). The
date, the location and the provider are left out of them (`isField`), so the builder compares
those three directly, held against opened against meant, and puts them in the same lists. An
order is named by its test, as `testNames` does. So a named list is feasible with no new compare:
the builder writes one function that sorts each address into one of the three and uses it here,
for section 16's "answers saved, date not" and for the plain "not confirmed".

**A struck order with no new one in its place leads the list.** It is the change with a
consequence outside the form: the laboratory no longer has the test.

#### What the user does next, and what "Save changes" sends

The answers stay on the screen as the user left them. The panel now holds the read as the saved
encounter, so the next "Save changes" plans against what the server holds and sends **only what
is still not recorded**, by identities read after the refusal. Nothing is sent twice. Where the
rest is an edit the engine refuses by name (part 2 makes the known shape one), the stop says so
before anything is sent. The screen does not say "Do not save again": the difference is
understood and listed, which is what separates this from "not confirmed".

#### A refused create

**The rule for a new form is not changed in this sitting, and it must be tried before it is
trusted further.** "A create answered 400 records nothing" rests on the amendment's trials 1 and 2. The part recorded above needs rows the encounter already holds (a held order to strike, a held
date to change), which a create has not. But those trials were made before the engine sent
diagnoses and orders with a create, and the edit shows that this server's "whole or not at all"
has a hole where orders are concerned.

What must be tried, Docker backend, made-up data: a create refused with 400 by each cause the
engine knows (a number outside the server's limits; a concept the server lacks; a coded answer
that is not one of the concept's), carrying in turn observations alone, a diagnosis, a test
order, and both; and a create carrying a diagnosis and an order refused for the diagnosis or the
order itself. After each: the search at the plan's instant that the panel's look makes
(`findAt`), **and the patient's orders and diagnoses asked for directly**, since an order might
be kept with no encounter to find it by. If every one leaves nothing, the create's rule stands
and the page says on what it now rests. If any leaves anything, a refused create comes back to an
architect with that row; the likely rule is the look after every answered refusal.

#### Which forms on the site's list can plan such an edit today

The edit needs a form with a diagnosis question and a test-order question (every form has the
provider), and a saved encounter that holds a diagnosis. Read from the form files on the list
(`forms/forms.json`) against `site/forms-here.json`; this was read, not run through `planEdit`:

- **Open and save here, and can plan it:** adult initial v1.8, adult return v2.1, paediatric
  initial v2.0, paediatric return v2.1, youth AHD v1.3, youth return v2.2.
- **Have both questions but cannot save here today:** paediatric AHD v1.3 and youth initial v2.1
  (the engine refuses the save for a required answer), HIV exposed infant follow-up v1.4 (the
  test server lacks its concepts). On a server where they save, they can plan it too.
- **The rest of the list** has no test-order question beside a diagnosis question, so it can meet
  the 400 (provider changed, diagnosis struck) but not, as far as the trial shows, the part
  recorded. The lab order form has orders and no diagnosis question.

The false message needs all of this in one "Save changes": the provider changed, a held diagnosis
removed, a test added, **and** either a held test removed or the form's date changed.

#### Whether anything must be shut meanwhile

**No form is taken off the list, on one condition: the stop of part 2 is built first, alone,
before anything else in this section.** That stop refuses, before anything is sent, every edit
that changes the provider and strikes out a diagnosis. Every row of the trial that recorded part
is such an edit, and the server never took one (it was refused in every try of every row), so the
stop takes nothing from the user that the server would have given. It is one condition in the
plan's stops and one sentence; it waits for no trial. ~~With it in, no known edit reaches the false
message.~~ **That sentence was false: an ordinary edit with no provider change reaches it (section
18, part 3).** The read after every refusal is the cure, and not only for shapes nobody has met.

If the stop cannot be built at once, the choice is the project owner's, between leaving the six
forms listed with the fault written here and taking them off. Taking them off removes most of the
site's clinical forms for an edit that needs four things changed at once; the recommendation is
to build the stop at once instead.

#### For the project owner

**This paragraph is replaced by the one in section 18, part 3.** Its "unusual combination" and
its "this closes every case that is known" do not stand.

> **O4 can today tell a clinician "Nothing was recorded" when something was.** It happens when a
> saved form is edited and, in one press of "Save changes", the clinician changes the provider,
> removes a diagnosis, adds a test, and also either removes a test or changes the form's date.
> The server refuses the whole change, but keeps part of it: the removed test stays removed, and
> the date stays changed. The new test, the new provider and the answers are not saved. O4 then
> says "Not saved. Nothing was recorded." So a patient can be left with a test cancelled and its
> replacement never ordered, under a date that was changed, while the screen says nothing
> happened. Six forms on the site's list can do this: adult initial, adult return, paediatric
> initial, paediatric return, youth AHD and youth return. It was found on the test server with
> made-up data, by trying; it has not been seen in use, and it needs an unusual combination of
> changes. The fault that keeps part of a refused change is the server's; the false sentence is
> O4's. The cure is in two steps. First, at once: O4 refuses that combination before sending
> anything and tells the clinician to make the provider change in a separate save; this closes
> every case that is known. Second: after any refused change, O4 reads the form on the server
> and says exactly what was and was not saved, so that no case not yet met can produce the false
> sentence. The recommendation is to keep the forms listed and build the first step now. If you
> would rather take the six forms off the list until it is built, that is yours to decide.

### (2) The provider changed and a diagnosis struck out: refused by name

**An edit whose plan has both `edit.encounter.provider` and an entry in `edit.diagnoses.void` is
stopped before anything is sent.** The engine does not split it and does not reorder it.

Why a stop here, when section 16 withdrew one. Section 16's objection was that the stop would
refuse edits the server takes, because that refusal comes and goes. This one does not: every try
of every row with the two together was refused, and each of the two without the other was taken.
The stop refuses only what the server always refuses, and it does so before the server can keep
part of it.

Why not split it in the engine. The provider, the diagnoses and the orders all go in the first of
the two requests, so the split of part 3 does not part them. Parting them would be a third
request with a third half-saved state to explain, for an edit that changes who saw the patient
and what was diagnosed at once, which is rare. One more press by the user costs less than that
machinery, and it can be built today.

The stop is a stop of the plan like the laboratory's begun order: `saveEdit` holds the save and
says why. It is built first and alone (part 1).

**What a short trial must show**, since the stop's words tell the user to make two saves and
those two saves in sequence were not tried:

1. The provider changed alone and taken; then, in a second edit, a held diagnosis struck out,
   with a diagnosis added, an order struck and an order added. Taken every time, and held as
   meant.
2. The other order: the diagnosis struck first, then the provider changed alone. If this is
   refused, **an encounter that has ever had a diagnosis struck out cannot have its provider
   changed at all**, which is wider than this stop and comes back to an architect.
3. For any refusal met in 1 or 2: the encounter read before and after, to see whether part was
   recorded.
4. The same edit with a diagnosis **replaced** (one struck, another added at the same place) and
   with a diagnosis only added, to be sure the stop's condition is neither too narrow nor too
   wide. The trial's rows say that adding alone is taken.

The words below tell the user to save the provider first. That order is chosen on reasoning
only: at that moment the encounter holds no newly struck diagnosis. Item 1 confirms it or the
words change.

### (3) The date: always apart, and the record that is right

**The right record is the one the two requests leave.** For an edit with no new order, a single
request that changes the date moves every held observation with no date of its own to the new
date, and so do the two requests: the trial found them the same in every such row. That is the
backend's own rule, and it is the meaning the engine gives it: an observation with no date of its
own is "at the encounter". Only when a new test order rides in the same request are the held
observations left behind under the old date, with the server answering 200. Nothing in the
request asks for that; it is the backend's fault, and it is silent.

**So every edit that changes the date or the location and anything else is sent as two requests,
answers first.** The condition of section 16, part a (an entry of `edit.add` with `inGroup`) is
withdrawn and this takes its place: `edit.encounter.date` or `edit.encounter.location` is set,
and the edit has anything else at all (a void, a replacement, an addition, a provider, a
diagnosis, an order). An edit of the date or location alone is one request, as today. An edit
that leaves both alone is one request, as today.

Why all, and not only the shapes found. Two shapes are known where the single request goes wrong
(the 500 of section 16, and the observations left behind), found by two trials that each looked
for something else. A list of shapes would be right until the third. The two requests were taken
every time in every row tried, and what they leave is what the backend's own rule gives. One
rule, read from two fields of the plan, is also less for the builder to get wrong. The cost is a
second request and a second read on these edits, and the half-saved state between them, which
section 16 already tells in words.

The first request is the plan as made today with the date and location taken out of it (the
unchanged answers sent again by identity, as the trial's main rows did). The trial also took the
leaner first request every time; the builder does not need it.

**An observation's own date equal to the old encounter date.** It is not kept, by one request or
two: the observation moves with the encounter. The server holds nothing that tells "its own date,
which happens to be the visit's day" from "no date of its own", and the engine's own read does
the same (`heldFrom` drops an `obsDatetime` equal to the encounter's). What is lost if nothing is
done: a clinician records, say, a result dated 12 March on a form dated 12 March, the form's date
is later corrected to 9 March, and the result's date becomes 9 March. By reading only, the panel
would then compare the 12 March still on the screen with the 9 March held and say "Not confirmed
as saved. Do not save again": alarming, and no help. This was not run.

The ruling: **the engine sends nothing more, and says it before and after.**

- Before: the confirmation the panel already shows for a date change gains one line for each
  answer whose own date, as held or as entered, is the form's old day: that this date will move
  with the form's date, with both days named.
- After: for such an address the value expected in the read is the new day. It is told in the
  saved message among the changes, and it is not a difference.
- The user who wants the old day back sets it in a further edit. It is then a date on another
  day than the encounter's, which the trial found is kept. The short trial shows this once.

Why not have the engine restore it. That would be a third request, naming observations by
identities the date change has just rewritten: the matching across the date change that section
16 would not build. It is the backend's to own, and goes in the friction page.

### (4) The rows that come back in another order

**No false "not confirmed" follows from re-ordered rows, by reading; nothing changes but one
check.** `readAnswers` puts each held observation at an address made from its `formFieldPath`,
and the row number is read from that path (`addressAt(key, found.rows)`), not from the order of
the listing. Diagnoses are compared by path, concept, rank and certainty, and orders by concept
and orderer. The order of the listing reaches a value in one place only: the ticks of a list
answer, taken in the order held. Section 16, part c mends exactly that, so part c is now needed
for every form with a tick list and a date change, not only where it was first seen.

One thing for the builder to keep an eye on: the own date of a tick list is taken from the first
tick held (`at[0]?.date`). All ticks of one question are sent with one date, so the order should
not matter; the check below would show it if it did.

This was read, not run through the panel. The check is item 13 below.

### (5) What stands of section 16, and what is withdrawn

**Part a** stands in its order (answers first, then the date and location alone), its two reads,
its three outcomes, and its reasons against a retry. Withdrawn: its condition (replaced in part
3); the expectation in its trial's item 2 that the two ways hold the same (they do not, and the
two requests hold the right one); and "the edit stops there, as a single edit does today" for a
refused first request, which now follows part 1.

**Part b** stands, widened: "an error other than 400" becomes every answered refusal, and "a 400
is already known as nothing recorded" is withdrawn for an edit. "The read shows something else"
no longer ends in the "not confirmed" words: it ends in the two lists of part 1. "Not confirmed"
remains for an edit the server **took** whose read differs from the screen.

**Part c** stands whole. **Part d** stands, with part 1's condition added. **Part e** is replaced
by part 7.

**The twelve checks:** 1, 2, 4, 5, 6, 9, 10, 11 and 12 stand as written. 3 is withdrawn (its
first half is now two requests; its second half is check 14 below). 7 stands and gains the 400.
8 is withdrawn and replaced by check 16. The check on the Docker backend stands.

**The further trial.** Short, Docker backend, made-up data, the trial page's method, the script
kept beside the page:

- Part 2's four items.
- Part 1's refused creates.
- The first-request shape (no date) refused 400 for an ordinary cause (a number outside the
  limits) while it adds an order and strikes one: is part recorded? This gates nothing, since the
  read tells it either way; it says how often the two lists will be seen.
- Part 3's own date set back after the date change, once.

**What waits for it:** nothing in the build order below except the last words of the stop (which
save comes first) and the create's rule. The builder starts on the stop now.

**The checks to write first.** Behaviour only; no check counts tries or forms.

13. An edit taken with the date changed, the server listing the rows of a repeating group, the
    members of a row and the ticks in another order: told as saved, and no re-ordering is in the
    list of changes.
14. An edit that changes the date and one value outside any group is sent as two requests. An
    edit of the date alone is one request. An addition in a held group with the date unchanged
    is one request.
15. An edit that changes the provider and strikes out a diagnosis sends nothing: the stop's
    words are on the screen, the answers stay, and no request to change the encounter is made.
    With the diagnosis put back, the provider change is sent.
16. An edit refused with a 400, the read equal to the form as opened: "nothing was recorded".
    The same with the read showing a held order struck out and the date changed: the partial
    words, the struck order first, the new order and the provider under "not saved", and never
    the words "nothing was recorded".
17. After check 16's partial record, "Save changes" plans against the read: it does not strike
    the order again, and sends nothing the read shows as held.
18. An edit refused, the session ended: the screen does not say "nothing was recorded" unless
    the read showed it.
19. A date change on a form where an answer's own date is the old day: the confirmation names
    that date and both days; after the save the new day is told as a change and the edit is told
    as saved.
20. The read-back sees a group member's own date: a member held with another date than entered
    is a difference.

**The builder's brief.** Middle tier, in this order, each piece with its checks first:

1. **The stop** (check 15). In the plan's stops or in `saveEdit` where the begun order is held:
   provider set and a diagnosis to void. Words of part 6. Alone, at once, its own commit.
2. **The read after every refusal** (checks 7, 9, 10, 16, 17, 18, 20). In `saveEdit`, where it
   calls `refusedSend`: steps 1 to 5 of part 1. One function sorts each address into recorded,
   not recorded, or held as something else, from `before`, `wanted` and `after`, with the date,
   location and provider compared beside them. On a partial record the read becomes the saved
   encounter. `obsDatetime` is added to the members in `READ_BACK`, and `heldFrom` reads it.
   `send` and `nothingRecorded` are not changed; the panel stops reading the mark for an edit.
3. **The two requests** (checks 1, 2, 4, 5, 6, 14, 19, and the Docker check). The condition of
   part 3; otherwise section 16, part a, as written, each refusal going through piece 2. The
   own-date line in the confirmation and its expected value in the compare.
4. **Part c** (checks 11, 12, 13).

No backend change. If a piece cannot be built as written, it comes back to an architect and is
not bent to fit.

### (6) The words, for the project owner

> A card on three messages is already with you (section 16). **Those three stand as worded.**
> The first ("Not saved. Nothing was recorded: the server refused the change, and the form on
> the server is as it was before…") will now be shown after any refusal, and only when O4 has
> read the form and found it unchanged. Three more are needed.
>
> **When the provider is changed and a diagnosis removed in one save** (the server never takes
> this, and can keep part of it):
>
> **"Not sent. The server does not take a change of provider and the removal of a diagnosis in
> one save. Nothing has been sent. Put the diagnosis back and save the change of provider. Then
> remove the diagnosis and save again."**
>
> **When the server refused a change but kept part of it:**
>
> **"Only part of your changes was saved. The server refused the change, but O4 has read the
> form and found that part of it was kept. Saved: the test CD4 count is no longer ordered; the
> form's date is now 9 March 2026. Not saved: the test Viral load was not ordered; the provider
> is still [name]. Your answers are still here. Check this list, then press 'Save changes' to
> send what was not saved."**
>
> Example: the case of part 1's paragraph. Today the screen says "Not saved. Nothing was
> recorded."
>
> **When a form's date is changed and an answer carries that same date as its own** (the server
> cannot tell the two apart, and moves it), a line in the confirmation shown before the date is
> changed:
>
> **"The date of 'CD4 result' is 12 March 2026, the form's old date. It will change with the
> form's date to 9 March 2026. To keep 12 March, set it again after saving."**
>
> Recommended: yes to all three, as worded. The first is the one to settle today, since it is
> built first. In the second, a removed test with no new one in its place is always named first.

### (7) The friction page, and what may be reported

`docs/backend-friction.md` is rewritten with this section: the line on the 500 now says that
every date-changing edit is to go as two requests, and four lines are added (the 400 that keeps
part; the provider and the struck diagnosis; the observations left behind beside a new order;
the own date equal to the encounter's).

What could be reported to the backend's maintainers, **and only the project owner reports
anything to anyone**. In order of weight:

1. **A 400 that keeps part of the request.** One `POST /encounter/{uuid}` that replaces the
   provider, voids a held diagnosis, voids a held order and adds an order, with or without a new
   `encounterDatetime`. Answered 400, "diagnoses on class org.openmrs.Encounter =>
   ConstraintViolationException", every time. Afterwards the held order is voided and the date is
   changed; nothing else of the request is held. Expected: a refused request changes nothing.
2. **The 400 itself:** a provider replaced and a held diagnosis voided in one request is refused
   every time; each alone is taken. Expected: taken.
3. **A 200 that leaves observations behind:** `encounterDatetime` changed with a new order in
   the same request leaves held observations under the old date; without the order they move.
4. **The 500** of section 16, part e, unchanged.
5. An `obsDatetime` equal to the encounter's is not told from none, so it moves with the
   encounter. This may be by design; it is reported as a question.

For each: the backend's version and the modules of the Docker test backend, and the trial's
script, which is kept (`docs/forms/two-request-trial.mjs`, plain REST requests on made-up data;
the rows W0 to W-sdx show the first two, E3 the third, A1 the fourth, D3 the fifth). No patient
data is in it. Whether to report, where and when is the owner's.

## 18. A ruling after the third trial: a changed answer, and the refusal that keeps part

Two things are new since section 17. The third trial (`docs/forms/refusal-trial-3.md`, on the
branch `refusal-trial-3`) found that any ordinary 400 on an edit that strikes a held test order and
adds one keeps the strike, with no provider change in it. And the builder of section 17's stop,
sending edits through the engine's own `planEdit` and `editEncounter` on the Docker backend, found
that **an ordinary edit is refused**: a held number changed together with a diagnosis replaced or
a test swapped, every time, the server saying "Editing the fields [valueNumeric] on Obs is not
allowed". Where the edit swapped a test, the refusal kept the strike, and the data layer marked
it `nothingRecorded`.

This sitting read those, `editEncounter` and `EditToSend`
(`engine/packages/core/src/data/encounters.ts`), and the backend's public source as it stands
today (the platform's `EncounterServiceImpl`, `ObsServiceImpl`, `ImmutableEntityInterceptor` and
`ImmutableObsInterceptor`, `OrderServiceImpl`; the REST module's `EncounterResource1_8` and
`ObsResource1_8`). The Docker backend's own versions were not matched to that source. It tried
nothing and changed no code and no check.

### (1) The cause: the engine has the server edit a held observation in place

#### What reading finds

**The engine sends a changed answer as the held observation's identity with a new value**
(`editEncounter`, the loop over `edit.replace`: `{ uuid, value }`, inside its group where it has
one). Its comment says the backend then makes the new observation, pointing back to the old. That
is true only some of the time, and reading shows why:

1. The REST module turns `{ uuid, value }` into the **held** observation, loaded by identity, with
   its value changed in memory (`ObsResource1_8.getByUniqueId`, then the setter for `value`). At
   that moment the request has edited a saved observation in place.
2. The platform forbids exactly that. `ImmutableObsInterceptor` lets five fields of a saved
   observation change (`voided`, `dateVoided`, `voidedBy`, `voidReason`, `groupMembers`); whenever
   changes are written to the database and a saved, unvoided observation has any other field
   changed, it throws "Editing the fields … on Obs is not allowed". The server's sentence is this
   guard's, word for word.
3. The edit survives only if the platform reaches its own repair first. The encounter service's
   `saveEncounter`, for each held observation, calls `ObsService.saveObs`, which for a changed one
   copies it to a new observation, sets the held one aside and voids it (`saveExistingObs`). After
   that nothing forbidden is left to write.
4. `saveEncounter` saves **new orders before it saves observations**. So with a new order in the
   request, work is done on the database while the changed observation still waits. With a
   diagnosis in the request the same refusal comes; reading did not find the statement that
   brings it on (diagnoses are saved after observations in `saveEncounter`, so it is earlier,
   likely where the REST module turns the diagnoses into objects).

So: **changed alone, or with the date, nothing touches the database between the in-place edit
and the repair, and the edit is taken. Beside a diagnosis or an order, something does, and the
guard refuses.** A struck answer never meets the guard, because `voided` is a field it allows; a
new answer never meets it, because it is not yet saved. Only the engine's replacement does.

What reading did not settle, and is said as not settled: which statement writes early in the
diagnosis case; why a date changed beside a new order does not meet the same guard (the platform
sets the held observations' dates in place too, and that edit is answered 200 with the
observations left behind, section 17 part 3); and how a refused request comes to keep a struck
order or a date. The likely reading of the last is that the request's in-memory changes to held
rows are written by a piece of work that finishes on its own before the refusal (a new order's
number is drawn in its own transaction); it fits the trial's table, where a new order is what
makes anything stick, and it was not proven.

#### The ruling: it is the engine's to mend, at the root

**A changed answer is sent as the held observation struck out and a new observation added. The
engine no longer sends an identity with a value.** The backend's rule for a saved observation is
that only its voiding may change; the engine's replacement asks the server to break that rule
and mend it in passing, and the mending is not reliable beside a diagnosis or an order. The
engine already sends both halves in every edit, and they use only what the guard allows.

What is sent in place of each entry of `edit.replace`:

- **Outside a group:** `{ uuid: held, voided: true }` and, beside it in `obs`, the new
  observation as a create sends it (`toSend`): the concept, the new value, the same form
  namespace and path, the own date where the answer has one, and no identity of the old.
- **Inside a held group:** both go inside the group named by identity, to any depth, as a new
  member in a held group goes today:
  `{ uuid: group, groupMembers: [{ uuid: held, voided: true }, { …the new member… }] }`.
  Today a struck member of a group that stays is sent at the top level; the trial below tries
  the struck member in both places and the builder takes the one that holds.
- **Every member of a group changed:** as above, member by member. The group is not struck.

The plan keeps `replace` (the panel's words "label, old to new" rest on it); the change is in
what `editEncounter` sends for it, plus the concept, namespace and path each replacement must
now carry. `planEdit` supplies them from the held observation.

What is given up: the new observation no longer points back to the old (`previousVersion`), and
the platform no longer marks it as an amendment. The old one is still there, voided, at the same
place in the form, with its time and who voided it, so the history can be read; the engine reads
neither field. This goes in the friction page.

**What a short trial must show before the builder starts** (Docker backend, made-up data,
through `planEdit` and `editEncounter` with the changed sending, the script kept beside its
page; each row several times, a new patient each time, the encounter and the database's rows
read before and after):

1. The builder's eight rows, sent the new way: number and diagnosis replaced; number, diagnosis
   replaced and test swapped; date, number, diagnosis and test; date, number and test; date,
   number and diagnosis; and after a provider saved alone, the rest. **Each taken every time and
   held as meant.** If any is still refused, the cause is not what this part says and it comes
   back to an architect with the server's text.
2. What is taken today stays taken: a number changed alone; with the date; a text, a coded
   answer, a date answer and a tick list changed; an answer with its own date.
3. A member changed in a held group, and in a group inside a repeating group, with the struck
   member sent inside the group and at the top level: which holds, and that the group's other
   members and its place in the form are as before.
4. The same rows with a diagnosis only added, a test only added, a test only struck: so that the
   mend is known across the shapes, not only the ones first met.
5. After each: no observation held twice at one place, none lost, and the read-back equal to
   the screen by the panel's own compare.

If the trial passes, the mend is a piece of its own (part 4). If it does not, the engine keeps
today's sending, and part 2's protection is all there is until an architect rules again.

### (2) Until then: what protects, in order

**An ordinary edit, a number changed and a diagnosis replaced, is refused today, and stays
refused until the mend.** The user's way through is two saves: the changed answers first (taken
alone), then the diagnoses and tests (taken together, with or without the date). Nothing below
changes that; it makes what the screen says true, and keeps a test from being lost.

**a. The read after every answered refusal (section 17, piece 2) is enough to make every message
true, and nothing else is.** It rests on no list of shapes: whatever the server kept, the read
shows it. Section 17 already says "whatever the status"; said again so no builder narrows it:
**a 500 is an answered refusal** (`reached` is true), it kept the date and the struck order in
the builder's rows, and it goes through the same read. Only no answer at all (a failed
connection, 502, 503, 504) stays "not known". The comment on `editEncounter`, "A refusal changes
nothing", is false and is corrected with this piece.

The read does not undo anything. After it the screen truly says that the test is cancelled and
its replacement not ordered; the test is still cancelled. And the next "Save changes" sends the
rest, which is the changed number beside the new order, and is refused again (keeping nothing
more: a new order with no strike and no date keeps nothing). So one line is added to the words
after a refusal where the plan held a changed answer beside a diagnosis or an order: to save the
changed answers first, then the diagnoses and tests. It is a hint, true on every row tried, and
it goes when the mend is in. Its wording is the owner's (part 3).

**b. One further stop is worth building at once; no other is.** The trial's table (20 of 20 in
every row, and the builder's rows agree with it) says a refused edit keeps something only when
it **adds a test order** and, with it, **strikes a held test order or changes the date**. Each
half alone keeps nothing when refused. So:

**An edit whose plan adds a test order and also strikes out a test order or changes the form's
date is stopped before anything is sent**, like the provider and the struck diagnosis. The user
saves the removal (or the date) first, then adds the test.

Why this one. It is one condition on the plan and one sentence, buildable today, and it removes
the harm itself and not only the false sentence: with it, no refusal the trials know can cancel
a test. What it takes away is one press: a test swapped in one save, which the server takes when
nothing else is wrong. That is a cost to the user for the server's fault, and it is why the stop
is temporary: it is looked at again by an architect when the read and the mend are both on main.
It is not proof; it is as wide as the table, and the read stays the cure.

**Stops that would be wrong guesses, and are not built:** "a changed answer beside a diagnosis
or an order". It is the shape refused today, but only numbers were tried, not every kind of
answer nor a diagnosis or test only added; a stop drawn from those rows would refuse edits the
server takes or miss ones it refuses, and the mend removes the cause whole. The hint in (a) says
the same to the user without refusing anything. Likewise no stop for any other cause of a 400.

### (3) Section 17's sentence, and whether the six forms stay offered for editing

**"With the stop in, no known edit reaches the false message" was false, and is struck in
section 17.** Section 17's stop closes one cause of a 400. The false message needs only this, in
one "Save changes", on a saved form: a held test removed, a test added, and any refusal; and the
commonest refusal is now known to be a number changed in the same save. No provider change, no
date change, no rare cause. With the date changed too, the date is kept as well. The six forms
(adult initial v1.8, adult return v2.1, paediatric initial v2.0, paediatric return v2.1, youth
AHD v1.3, youth return v2.2) can all plan it. The lab order form can plan a test swapped but has
no number to change, so it needs another cause of refusal; the stop of part 2b covers it too.

**The middle way considered: refuse the edit of any saved form that holds a test order, until
the read is on main.** It is sure, and it is small to build. What it takes away: every
correction, of anything, to every saved form on which a test was ordered, which on the return
forms is a large share of them; and it does nothing for a form that holds no test yet and has
one added beside a date change (the date is kept by a refusal). Part 2b's stop is narrower and
closes that case too, at the cost of resting on the trial's table. So the order of preference
is: 2b's stop at once; the middle way if the owner wants no reliance on the table; the forms
taken off for editing if he wants none on any stop.

#### For the project owner

> **This replaces the paragraph of section 17, which understated the fault.** On the test site
> today, with made-up data, O4 can tell a clinician "Not saved. Nothing was recorded" when a
> test has in fact been cancelled. It takes an ordinary correction to a saved form: change a
> number, remove one test and add another, press "Save changes". The server refuses the save,
> cancels the removed test all the same, and does not order the new one. If the form's date was
> changed too, the date stays changed. Six forms can do this: adult initial, adult return,
> paediatric initial, paediatric return, youth AHD and youth return. There are two faults. The
> first is O4's: the way it sends a changed answer makes the server refuse whenever a diagnosis
> or a test is changed in the same save, so that today a number and a diagnosis cannot be
> corrected together at all, only in two saves. The second is the server's: a refused save can
> keep part of itself. The stop already built (provider and diagnosis) does not cover this; the
> sentence that said it closed every known case was wrong. Three things are to be built, in this
> order. At once, a small stop: O4 will not send a save that adds a test and also removes a test
> or changes the date, and asks for two saves; by everything two trials found, that is the only
> way a refused save cancels a test. Next, after any refused save O4 reads the form on the
> server and says exactly what was and was not saved, which makes the screen true whatever the
> server does. Then, after a short trial, O4 sends a changed answer in the way the server's own
> rules expect, which should end the refusals of ordinary corrections. The recommendation is to
> keep the six forms offered for editing and build the small stop today: the site is a test
> site, the data is made up, and the stop costs a clinician one extra press. If you would rather
> not rely on the trials' table, the surer choice is to refuse the editing of any saved form
> that holds a test until the second step is in; that takes away every correction to such forms
> for that time. The decision is yours.

### (4) What changes in section 17's pieces, their order and their checks

**The order now**, each piece with its checks first, each its own commit:

1. **The stop for the provider and a struck diagnosis.** Built, as section 17 wrote it; the third
   trial confirmed its condition and its words. Nothing changes.
2. **1b, the stop for an added test** (part 2b; check 21). At once, alone. In the plan's stops
   beside piece 1: `edit.orders.add` is not empty, and either `edit.orders.void` is not empty or
   `edit.encounter.date` is set. Nothing is sent; the answers stay.
3. **The read after every answered refusal** (section 17's piece 2, unchanged in what it does;
   checks 7, 9, 10, 16, 17, 18, 20, and 22). A 500 is an answered refusal. The hint of part 2a
   is added to the words after a refusal whose plan had an entry in `replace` and anything in
   `diagnoses` or `orders`. The comment on `editEncounter` is corrected.
4. **The trial of part 1**, by a trial sitting, while 2 and 3 are built. It gates only piece 5.
5. **The mend: a changed answer struck and added** (part 1; checks 23 and 24). In
   `editEncounter`, the loop over `edit.replace`; `Replacement` gains the concept, namespace and
   path from the held observation. The hint of piece 3 is taken out in the same commit.
6. **The two requests** (section 17's piece 3). Unchanged, except that its first request now
   carries no replacement of the old kind.
7. **Section 16, part c** (section 17's piece 4). Unchanged.

The mend goes before the two requests because it is what ends the refusal of ordinary edits; the
two requests cure a rarer fault. Piece 1b is looked at again by an architect when pieces 3 and 5
are on main: whether one press is still worth paying.

**Section 17's checks.** 13, 14, 15, 17, 19 and 20 stand as written. Changed:

- **16** gains two cases. The partial record **with no provider change**: a number changed and a
  test swapped, refused 400, the read showing the held order struck: the partial words, the
  struck order first, never "nothing was recorded". And the same refused with a **500**, the
  read showing the date changed and the order struck: the same words, not "not known". Until
  piece 1b is withdrawn the screen cannot plan these two in one save, so the check drives them
  where the stop does not reach (the keeping server answers a refusal and keeps part for a plan
  the stop lets through, such as a struck test with a refusal that keeps a date; the checks
  sitting chooses the row, and says in the check why).
- **18** stands, and is tried with a 500 as well as a 400.

New:

21. An edit that adds a test and removes a held test sends nothing: the stop's words are on the
    screen, the answers stay, no request to change the encounter is made. The same for a test
    added beside a changed date. A test added alone is sent; a test removed alone is sent; a
    test removed beside a changed date is sent.
22. After a refusal whose plan held a changed answer beside a diagnosis or a test, the read
    equal to the form as opened: "nothing was recorded" and the hint. With no changed answer in
    the plan, no hint.
23. An edit that changes a held number sends that observation struck out and a new one with
    the new value, the same concept and the same place in the form; no observation in the
    request carries both an identity and a value. The same for a member of a held group, sent
    inside its group. The saved message still says "label, old to new".
24. On the Docker backend: a number changed, a diagnosis replaced and a test swapped, each in
    its own save while piece 1b stands and the first two in one save: told as saved, and held as
    meant. A number changed alone is still told as saved.

Checks 21 and 22 can be written now; 23 and 24 wait for the trial's verdict on where a struck
member goes, and are written against the request as the trial found it.

**The words, for the project owner** (the owner's to settle; 1b's first, since it is built
first):

> **When a test is added in the same save as a test removed or a change of the form's date:**
> "Not sent. On this server a save that adds a test and also removes a test or changes the
> form's date can lose a test if anything in it is refused. Nothing has been sent. Save the
> removal or the date first. Then add the new test and save again."
>
> **Added to the words after a refused change, where answers and diagnoses or tests were
> changed together:** "This server may refuse answers changed in the same save as diagnoses or
> tests. Save the changed answers first, then the diagnoses and tests."

### (5) The friction page, and what the owner alone could report

`docs/backend-friction.md` is rewritten with this section: the line on the 400 that keeps part
now says it needs no provider change and leads; two lines are added (a changed answer refused
beside a diagnosis or an order; a coded answer outside its concept's answers taken).

What could be reported to the backend's maintainers, gravest first. **Only the project owner
reports anything to anyone.** This list replaces section 17 part 7's order; its items 2 to 5
stand behind these.

1. **A refused edit keeps part of the request.** One `POST /encounter/{uuid}` that voids a held
   order and adds an order, refused for any cause (400 for a number over the concept's limit, a
   concept or ordered test the server lacks, or the refusal of item 2; 500 in one row). The held
   order is voided afterwards; with `encounterDatetime` in the request, the date is changed. A
   new order in the request is what makes anything stay. Expected: a refused request changes
   nothing. Rows 3-1 to 3-17 of the kept script (`TRIAL=3`).
2. **An observation's value changed in the same request as a diagnosis or an order is
   refused**, "Editing the fields [valueNumeric] on Obs is not allowed"; the same change alone
   or with `encounterDatetime` is taken. By reading: the REST module edits the held observation
   in place, the encounter service saves new orders before it replaces changed observations,
   and the immutable-observation guard fires in between. Expected: taken, as the REST module's
   way of changing an observation's value is taken elsewhere; or refused always, and
   documented. This one the engine can avoid on its own side (part 1), so it is reported as a
   fault that others will meet, not as one that blocks.
3. **A coded answer that is not among its concept's answers is taken** (201) on a create. It
   may be by design; reported as a question.

For each: the Docker test backend's versions and modules, and the kept script. The builder's
rows of this section were sent through the engine and have no kept script yet; the trial of
part 1 leaves one. No patient data is in any of it. Whether to report, where and when is the
owner's.

## 19. A ruling after the mend's trial: the mark a corrected number carries, and the date alone

Since section 18: the mend was tried (`docs/forms/changed-answer-trial.md`, on the branch
`changed-answer-mend`); the two requests of section 17 part 3 were built (the branch
`two-requests`, not yet on main); and the checks sitting wrote checks 23 and 24 and the screen's
two, ten pending checks in all (the branch `changed-answer-checks`), and on the way tried two
things on the Docker backend that section 18 did not know. This sitting read those, sprint 5's
amendment (`engine/specs/o4-forms-s5-amendment.md`, Q1 and the row `stampLater`) and the check
`s5-5g-held-range`. It tried nothing and changed no code and no check.

**The two facts.**

- **A. The mark.** The server marks a number (NORMAL, HIGH and so on) and keeps the range it
  judged by, once, when the observation is first made. A number changed in place keeps the mark and the range it was first saved with. A number struck out and added is a new observation, and the
  server judges it afresh **by the patient's age on the day of the save, not on the day of the
  visit**. Tried: a pulse on a form 200 days old, the child 5 then and 6 now, comes back marked by
  the range of age 6.
- **B. The date alone.** On a form where one answer has a date of its own, a change of the form's
  date and nothing else is planned today as one request that carries the date and every answer
  again, each by its identity with its value. `dateApart` gives `null` for it, so it is not split.

### (1) The mend is withdrawn. The engine sends the answers apart from the diagnoses and tests

#### What A does to the mend

Sprint 5 settled, as Q1, that **a held answer is judged by the range held with it, before and
after it is changed**, so that the alert on the screen and the mark in the record agree and both
are the visit's. `s5-5g-held-range` holds it on the Docker backend and is green. The mend breaks
it at the root: every corrected number becomes a new observation, so every correction to a
child's old form is judged by today's age. Where the child has crossed into another age band and
the value lies between the two bands' limits, the record's mark turns (NORMAL to HIGH, or the
other way), the screen shows no alert before the save (it judges by the held range) and one
after. The mark is then wrong in the record: it says what the value would mean for the child
today, on a form that says what was found then.

The mend also gives up the pointer from the new observation to the old (`previousVersion`), which
section 18 accepted. With A beside it, the mend costs two things the record has today.

It is worth saying what A is not. A new answer added to an old form, and an old form entered
late, are already marked by today's age, with or without the mend: that is the server's rule for
every new observation, and Q1 says so ("a new answer is judged by the range fetched for the
patient"). The mend would widen that rule from answers that are new to answers that are
corrected. The rule itself goes in the friction page (part 3).

#### The four ways weighed

| The way                                                                                           | A clinician                                                                                                                  | The record                                                                                                                                                 | Reports that read the mark                                    | The twelve checks                                                            |
| ------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| **a. The mend, the new observation sent with the mark and range the engine held**                 | One save. Right alert before and after, if the server keeps what is sent                                                     | Right only if the server takes a sent mark and range and does not judge again; not known. No pointer to the old. The engine becomes the author of the mark | Right if the server keeps it; otherwise as the plain mend     | Eleven change, and `s5-5i-edit-requests` with them (it forbids a sent mark)  |
| **b. Struck and added only beside a diagnosis or test; in place otherwise**                       | One save. The mark of a corrected number depends on what else was in the save, which no clinician can foresee                | Two kinds of corrected answer: some keep range and pointer, some lose both                                                                                 | Wrong for the second kind, and no way to tell the kinds apart | Most stand; `s5-5g-held-range` stands only because it changes a number alone |
| **c. No mend: the refusal, the read and the hint**                                                | A number and a diagnosis corrected together are refused every time; two saves by hand. A refused swap of tests still cancels | Always right                                                                                                                                               | Right                                                         | None changes                                                                 |
| **d. No mend: the engine does the two saves itself, answers first, then the diagnoses and tests** | One save. If the second request is refused, told which half is held                                                          | Always right: range, mark and pointer as today                                                                                                             | Right                                                         | None changes                                                                 |

The plain mend of section 18 is the first row without its condition: one save, the mark by
today's age, no pointer, and all twelve checks changed.

#### The ruling

**Way d. A changed answer is still sent as the held observation's identity with its new value,
and never in a request that also carries a diagnosis or a test order.** Where a plan holds both,
the engine sends the observations first and the diagnoses and orders second.

The reasons, in order of weight:

1. **The record stays the visit's.** In place, the server's own repair copies the held
   observation, range and all, and points the copy at the old one. That is Q1, and it is what
   `s5-5g-held-range` and the six `previousVersion` checks hold today.
2. **It is the server's own way of correcting a value.** Section 18 called the in-place edit a
   breach the server mends in passing. Read again with A: the REST module's edit of a value is the
   server's own road for amending an observation (section 18, part 1, item 3), and the repair is
   what gives the amendment its history.
   What is unreliable is only its place in one request beside a new order or a diagnosis (section
   18, part 1, items 3 and 4). The cure for a fault of ordering inside one request is not to share
   the request.
3. **The evidence is already there for each half.** A changed answer alone is taken (section 18;
   ten rows of today's sending as two requests, 20 of 20). A
   diagnosis replaced and a test swapped alone are taken (the approved scenario S6-Of; the hint's
   second save). The hint of section 18 part 2a tells the clinician to do exactly this by hand,
   and was true on every row tried. Way d is the hint, done by the engine.
4. **Nothing atomic is lost that was had.** One request is not all-or-nothing on this server: a
   refused one keeps a struck test. The engine already reads after each request and says what is
   held (the read after a refusal; the two requests of the date), so a stop between requests is
   told truly with what is built.
5. **No settled rule and no green check is given up**, so nothing here waits on a permission
   except the hint's three checks (part 4).

Why not the others. **a** rests on a server behaviour nobody has seen, makes the engine the
author of a clinical mark the server is meant to derive, and still loses the pointer. **b** has
two behaviours where a clinician sees one act, and keeps A for the commonest combined correction.
**c** is honest and safe for the record but leaves an ordinary correction refused every time,
and each refusal that swaps a test cancels one.

What way d costs: a second request (a third when the date or place changes too), a read between
each, and a half-saved state when a later request is refused. That state is one the clinician
could have made with two saves, and it is told.

#### What is sent

`requestsOf(edit, held)` takes the place of `dateApart` and gives one, two or three plans, sent
in this order, each only after the one before is taken and the read after it holds it as meant:

1. **The observations:** `void`, `replace`, `add`, and the provider, as `dateApart`'s first plan
   holds them today.
2. **The diagnoses and orders**, and nothing else. A request of its own **only when** the plan
   has an entry of `replace` that truly changes a value or an own date (the test `dateApart`
   already makes) **and** anything in `diagnoses` or `orders`. Otherwise they ride in request 1,
   as today: an answer added or struck beside a test is taken in one request and stays one.
3. **The date and the place alone**, whenever either changed and anything else did (section 17
   part 3, as built).

`editEncounter` is not changed in what it sends for a replacement. The first request stays as
the `two-requests` branch builds it, the unchanged answers sent again with their own values where
the date changed: it was taken 20 of 20, and `s9-Fb-date-saved` holds how the times in it are
written. The stop for a provider changed with a diagnosis struck (section 17) stands and is
judged on the whole plan, before anything is sent. Piece 1b stays out.

**What is said when a later request is refused or not answered:** the two lists the read after a
refusal already gives (what is held, what is not), and the next "Save changes" sends the rest
alone. No new sentence is ruled here; if the builder finds one is needed, its wording is the
owner's. The hint of section 18 part 2a is taken out: no request can now meet that refusal.

#### The trials

**Needed before the builder starts (short; a trial sitting; Docker backend, made-up patients,
plain REST calls shaped as the data layer shapes them, the script kept beside its page, 20 tries
a row, a new patient each time, the database's rows read before and after):**

1. On the trial's five encounters: a number; a member of a group, of a group inside a row, of a
   row; a text, a coded answer, a date answer, a tick and an answer with its own date; each
   changed beside a diagnosis replaced and a test swapped, sent as request 1 then request 2. Then
   the same with the date changed, as three requests. **Each taken every time and held as meant**
   by the trial page's own list, and in addition: **each changed observation points back to the
   old one, and a changed number carries the range of the one it replaced.**
2. One row for A itself: a child's pulse on a form 200 days old, the birth date moved so that the
   child has crossed a band, corrected beside a diagnosis replaced: the mark and range are the
   held ones.
3. Request 2 with a provider changed in request 1, and request 2 holding only a diagnosis added,
   only a test added, only a test struck.

If any row is refused or differs, the builder does not start and it comes back to an architect.

**Not needed unless the owner chooses one request over way d** (30 minutes, same backend): add
one new pulse observation to a child's old encounter with `interpretation` and a reference range
in the request, where today's band would judge otherwise; read it back. It settles way a: whether
the REST module takes the two fields on a new observation at all, and whether the server keeps
them or judges again.

### (2) B: a date or place changed alone is sent alone, whatever dates the answers have

**The request is the date (or place) and names no observation**, also where an answer has a date
of its own. In `planEdit`, the branch that returns the bare date no longer asks whether a kept
answer has its own date.

Why. The server moves with the form only the observations dated the form's old day; an own date
on another day is kept, which the trial saw in the second request of every one of its 82 rows,
on encounters holding such an answer. An own date equal to the old day moves, and section 17
part 3 already rules that it is said before and after and not fought. So sending every answer
again protects nothing; it is every answer's identity with a value in a request for one changed date, each a
chance for the faults of section 17.

`changed-23-date-alone` holds this and stands as written. If a green check holds today's sending
of this shape, the builder does not edit it: it comes back with its name.

### (3) The order of building, and the ten pending checks

Each piece with its checks first, each its own commit:

1. **The two requests onto main**, as built. Nothing in this section changes them.
2. **B**, the date alone. Small, at once. `changed-23-date-alone` leaves the pending list.
3. **The trial of part 1**, while 2 is built. It gates pieces 4 and 5.
4. **The checks sitting turns its pending checks** (below) and writes 25 and 26.
5. **Way d:** `requestsOf` in the forms package beside `dateApart` (which it then replaces); the
   panel's loop over the plans with the read between, as it does for two; the hint out, with the
   owner's yes for its three checks; the comment on `editEncounter` that a refusal changes
   nothing corrected if it still stands.
6. **Section 16, part c**, as before.
7. **The friction page:** the line on a changed answer refused beside a diagnosis or order now
   says how the engine avoids it; one line added, that every new observation is marked by the
   patient's age on the day it is saved and not on the observation's day, so an answer added to
   an old form, or a form entered late, can carry a mark that was not true at the visit. Whether
   the ranges' own rule of age could be written against the observation's day is a question for
   whoever keeps the dictionary; it was not read or tried. Reporting is the owner's alone.

**The ten pending checks.** None is deleted; the rule they were written to hold (no identity
with a value) is withdrawn, so six are turned and four stand.

- `changed-23-alone`, `changed-23-member`: turned. Two requests: the first holds the changed
  answers by identity with the new value, members inside their groups as today, and no diagnosis
  or order; the second holds the diagnoses and orders and no observation. `noneChangedInPlace`
  goes; in its place: no request holds both a truly changed replacement and a diagnosis or order.
  `inRequests` asks `requestsOf`.
- `changed-23-date`: turned. Three requests: observations, then diagnoses and orders, then the
  date alone. It no longer asks that unchanged answers be absent from the first.
- `changed-23-date-alone`: stands (part 2).
- `changed-24-beside`, `changed-24-member`, `changed-24-date-beside`: what they ask of the
  record stands. They gain: the new observation points back to the old, and a number keeps the
  held range. Their words on how it is sent are turned as check 23's.
- `changed-24-date`: loses its clause on an identity with a value, and is then green today.
- `changed-24-screen`, `changed-22-no-hint`: stand as written.

New:

25. On the Docker backend, a child's pulse saved under one band and corrected under another,
    beside a diagnosis replaced, in one press: saved; the mark and range are the held ones, and
    the alert before and after agrees. `s5-5g-held-range` is not touched.
26. Request 2 refused or not answered after request 1 was taken: the screen names the answers as
    held and the diagnoses and tests as not, never "nothing was recorded"; the next save sends
    the diagnoses and tests alone.

### (4) For the project owner

> **A choice about how O4 corrects a number on a saved form.** Section 18 planned to end the
> refused corrections by having O4 strike out the old answer and add a new one. A trial showed
> that works, and the checks sitting then found what it costs. The server decides whether a
> number is normal or high once, when the answer is first made, by the patient's age on the day
> it is saved. Take a child seen at age 5 with a pulse that should read 113: normal at 5. The
> pulse was mistyped, and 200 days later, the child now 6, someone corrects it to 113. Struck
> out and added, the server judges 113 by the limits for a child of 6 and the record says HIGH,
> on a visit where it was normal. O4 would show no alert before the save and one after, and any
> report that counts high pulses would count this one. Corrected the way O4 does it today, the
> answer keeps the limits it was first judged by and stays normal, and it keeps its link to the
> answer it replaced. So the recommendation is to drop the strike-and-add and cure the refusals
> another way: when a save changes an answer and also a diagnosis or a test, O4 sends the
> answers first and the diagnoses and tests straight after, as two requests in one press. This
> is what the screen's hint tells a clinician to do by hand today. If the second half is
> refused, O4 reads the form and says which half is saved. It needs one short trial before it is
> built. **With the recommendation you are asked to allow one thing:** the hint "save the
> changed answers first" is taken out, and with it the three checks that say it is given,
> `refused-22-test`, `refused-22-diagnosis` and `refused-22-partly`; they stop asserting the
> hint, and the true words after a refusal stay held by the other checks of the read. None of
> the twelve checks below changes. **If you would rather have one request and accept the
> cost**, you are asked to allow these twelve to change, by name. Six stop asserting that a
> corrected answer points back to the one it replaced, and keep everything else (the old one
> struck out, the new value once, in its place, nothing else touched): `s5-P2-provider-answer`,
> `s3-12-changed`, `s3-14-two-edits`, `s3-12-member-changed`, `s4-15f-date-and-answer`,
> `s4-15f-location-and-answer`. One stops asserting sprint 5's rule that a corrected number is
> judged by the limits held with it, and would assert that it is judged by today's age; it
> keeps the alert as the form is opened: `s5-5g-held-range`. Five stop asserting what the
> request holds for the answers (the changed answer by its identity, or each unchanged time
> sent again) and keep what is read back and shown: `s9-Fb-date-saved`, `s8-browser-Ha`,
> `s8-browser-Hb`, `s8-browser-Hc`, `s8-browser-Hd` (this last group is described from the checks'
> own titles; the checks sitting's report has the exact lines). One thing is true whichever you choose,
> and is the server's: an answer newly added to an old form, or a form entered long after the
> visit, is judged by the patient's age today. O4 shows its alert by the same limits, so screen
> and record agree, but the mark may not be the visit's. Whether to report that is yours.

## 20. A ruling after the checks: the date that has numbers in groups judged again

Since section 19 the checks sitting wrote its checks for the answers sent first (the branch
`requests-in-order-checks`) and, on the way, tried one thing on the Docker backend that no page
knew. This sitting read that branch, section 19, sprint 5's amendment (Q1) and the backend's
source. It tried nothing and changed no code and no check.

**The fact (B).** A child's form saved when the child was 5, opened when the child is 6. The
form's date is changed and nothing else. Every number **inside a group** is judged again by the
server: its range becomes the range for a child of 6, and its mark follows (NORMAL becomes HIGH
where the value lies between the two limits), whether the number was changed or not. Numbers
outside any group keep their range and mark. It happens with the code on main today, and with
the date sent alone. The three-requests trial could not see it: no patient's age moved in its
rows that changed a date. `changed-24-date-member-range` holds it and is pending.

### (1) Why it happens, and what the engine can do

#### The cause, read in the source

Read: `openmrs-core` at its main branch (commit 29ee09c) and at the heads of its branches 2.7.x
(49b2bb1) and 2.8.x (8f2ff81), and the REST module at e3f39cc, as cloned from github.com. The
three core branches agree in every line named here. **Not checked:** which core version the test
backend's image runs; the behaviour seen on it fits the source exactly.

1. **The date reaches every observation, whatever the request names.**
   `EncounterServiceImpl.saveEncounter`, when the saved date differs from the new one, sets the
   new date on every observation of the encounter whose own date equals the old one, members of
   groups included. It does the same for the place. This is the core's own step, after the REST
   module has finished: it does not depend on what the request holds.
2. **An observation whose field was set is remade.** `ObsServiceImpl.saveObs` on a held
   observation that was changed makes a copy (`Obs.newInstance`), saves the copy and strikes
   the old one out. The copy carries the old one's range and mark, and points back to it.
3. **The copy of a top-level observation is written straight to the database**
   (`dao.saveObs(newObs)`), so nothing judges it again. Its range and mark are the copied ones.
4. **The copy of a group is written with new copies of all its members**, changed or not
   (`newInstance` copies every member), and those member copies are saved one by one **through
   the observation service** (`saveObsGroup`). Every call to that service passes the validator,
   and the validator (`ObsValidator.validateConceptReferenceRange`) tells a new observation
   from a held one by one test: it has no identity yet. A member copy has none. So the
   validator treats it as newly entered: it throws away the copied range, sets the range for
   the patient as they are today, and sets the mark from that.

So the server does not mean to judge members again. Its copy of a group passes through a door
meant for new observations, and the copied range is overwritten there. A top-level copy does not
pass that door. That is the whole difference.

What follows from the same lines, **read and not tried**:

- **A place changed does the same** as a date changed: it sets the place on each observation,
  the group is remade, the members are judged again.
- **Adding or striking a member does not** remake its group (neither marks the group as
  changed), and a member changed in place is saved as itself and keeps its range. This fits
  what `s5-5g-held-range` and check 25 hold.
- **A date or place change can be refused outright.** The validator also holds every number,
  in a group or not, against the absolute limits of the range for the patient today. A value
  inside the limits at 5 and outside them at 6 would have the whole request refused.
- **The old range is not lost from the database.** The member struck out keeps the range it
  was judged by, and the new one points back to it. No screen reads it.

#### The four things the engine could do

| The way                                                      | By the source                                                                                                                                                                                                                            | A clinician                                                                                                                        | The record and reports                                                                                         |
| ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| **a. Send the held mark and range**                          | Cannot work. The REST module shows an observation's range and has no way to set one. It takes a mark, and the validator overwrites it from the range, on a new observation and on a changed one. There is no later request that mends it | Nothing changes                                                                                                                    | Nothing changes                                                                                                |
| **b. A request that does not cascade**                       | Cannot work. The cascade is the core's (item 1), not the request's. Moving a group's own date first remakes the group the same way. Not sending members changes nothing: the date-alone request already names none                       | Nothing changes                                                                                                                    | Nothing changes                                                                                                |
| **c. Say it before the date is changed, by name, and after** | The engine can know exactly: it holds each member's range and mark, and it already fetches the range for the patient today. A number is named when its value, judged by today's range, gets another mark than the one held               | The date can be corrected. The clinician is told which numbers will be marked otherwise, before confirming, and sees the new marks | The mark is today's, not the visit's, on the numbers named. A report that counts by mark counts them as marked |
| **d. Hold such a date change, by name**                      | The same test as c                                                                                                                                                                                                                       | A wrong date on such a form cannot be corrected in O4 at all, and there is no second way through                                   | The marks stay the visit's. The date stays wrong, and every report that reads the date reads it wrong          |

#### The ruling

**Way c, on the confirmation the date change already has.** Ways a and b are closed by the
source; the short trial below confirms that on the backend, and nothing is built on them.

1. **The test.** When an edit changes the form's date (and, if the trial's row for it shows the
   same, the place), the engine takes every number the form holds inside a group that will be
   sent as held (not struck out by this edit), and judges its value, as it will be after the
   edit, by the range fetched for the patient today. Where that mark differs from the mark held
   with it, the number is named. A held number with no range of its own is not named (Q1's
   added line already judges it by today's range).
2. **Before.** The confirmation of a changed date names each such number with its value, the
   mark it has and the mark it will get. With none to name, the confirmation is as today.
3. **After.** The form is read as after any save; the screen's alert is then judged by the
   range the server now holds, so screen and record agree, as Q1 asks. Nothing more is said.
4. **A range that changed while the mark did not** is not said: nothing a clinician or a report
   sees has changed. It is in the friction line.
5. **Not a hold of every date change on a form with numbers in groups.** The fault needs a
   patient who has crossed an age band since the form was saved and a value between the two
   bands' limits. Most forms corrected are neither, and a hold would stop every one of them.
   Until way c is built the fault stands as it has on main; it is not a reason to hold the two
   requests, way d of section 19 or anything now being built.

Why c and not d. Both leave something wrong in the record: c a mark, d a date. The date is what
the clinician came to correct and what every report by period reads; the mark is derived, the
value itself is untouched, and the range of the visit stays in the database on the struck
observation. The project's holds (sections 8 to 10) stop a save that would lose something
silently. Here nothing typed is lost and it is not silent. Section 17 part 3 ruled the same way
for an answer's own date that moves with the form's: said before and after, not fought. But the
record's mark is then knowingly not the visit's, so the choice between c and d is put to the
owner (part 5), and **nothing of c is built before his answer**: its words are his too.

**The mend is not the engine's.** The range's rule of age is written in the dictionary, against
the patient's age today. If it were written against the day of the observation, a number
judged again would be judged by the age on the form's new date, which is the right range for a
corrected date. Whether the server's rule language can say that was not read to the end and not
tried. And the server could keep the copied range when it remakes a group; that is the
maintainers'. Neither is changed from here.

#### The trial that settles it

Short; a trial sitting; the Docker backend, made-up patients, plain REST calls, the script kept
beside its page, a new patient each row, the database's rows read before and after. Ten tries a
row are enough: nothing here has been seen to come and go.

1. Way a: a new number added to a child's old group with a mark in the request; and a held
   member sent with a mark. Expected by the source: the mark is overwritten each time.
2. Way b: the group's own date moved first by a request to the observation, then the form's
   date. Expected: the members are judged again at the first request.
3. The place changed alone, the child across a band. Expected: as the date.
4. The date changed where a number's value lies outside today's absolute limits, once in a
   group and once outside. Expected: refused. If so it comes back to an architect: the read
   after a refusal would say it truly, but no words tell the clinician why.
5. A member added to and one struck from a group, date and place unchanged, the child across a
   band: the other members keep range and mark.
6. The remade member points back to the one struck out, and that one still carries the range
   of the visit.

If rows 1 or 2 show a way through, it comes back to an architect before anything is built.

### (2) The seven screen checks: they may be re-shaped, by the checks sitting, without waiting

The seven were written for the read after a refusal, on the branches `read-after-refusal` and
`two-requests`, and have never been on main. Each changes a number and a test, and has the
made-up server refuse or lose the **first** request and keep the struck test from it. Under
section 19 the first request of such an edit carries the answers only, so the made-up server
keeps a struck test from a request that named none: the fixture describes a server that cannot
be, and the checks go red for that and not for any fault.

**Ruling.** The checks sitting re-shapes them: the made-up server's answer (the refusal, the
lost answer, what it keeps) is moved to the request that carries the tests, which is request 2,
with request 1 taken. What each check is there to catch is kept, and each planted fault must
still turn it red. **It does not wait for the owner:** his yes is for a check that is on main
or that he approved, and for words; these were never on main, the rule they hold is not
loosened, and no word of the screen changes except in `refused-22-partly`, whose hint he is
already asked about in section 19 part 4. They are re-shaped in the same commit series that
brings them to main, and the commit says so.

What each must still assert, after the answers were taken by request 1:

- **`refused-16-ordinary-400`** (a number changed, one test removed for another, a 400): the
  two lists; under "Saved:" the number with its new value and the struck test; under "Not
  saved:" the new test; never "Nothing was recorded", not "it is not known"; the answers on the
  screen kept. The fault it catches stands: a refusal looked into only where the provider
  changed. The number moves from the second list to the first, because it is now true.
- **`refused-16-ordinary-500`** (the same with the date changed, a 500): the same lists. The
  date goes in request 3, which is not sent after request 2 is refused, so the made-up server
  no longer keeps a date and the date is under "Not saved:". Its fault stands: a 500 taken for
  no answer. That a refusal can keep a changed date is still held by `refused-16-partly` and
  its kin, which change no answer.
- **`refused-22-partly`**: the two lists where request 2 is refused and keeps the struck test.
  Its assertion of the hint follows the owner's answer to section 19 part 4: with his yes it
  asserts that the hint is not given and the next save sends the rest alone; until then that
  one line is left as written and the check stays pending under its name.
- **`refused-9-changed`** (a number changed, a test struck, a 400, the struck test kept, the
  read failing): "it is not known" is not said of the answers, which were read as saved after
  request 1; of the tests the screen says that the form could not be read; never "Nothing was
  recorded"; the next save reads, finds the test struck, sends nothing and says something
  else than before; the pulse stays 90 on the screen. Its fault stands: a 400 needs no read,
  or a changed form is written over.
- **`refused-10-late`** (a number changed, a test added, no answer, the request coming through
  afterwards): the lost answer is request 2's. "It is not known" of the tests; then the request
  arrives; the next save reads, finds the test ordered, sends no edit; the test is ordered
  once and the pulse is held once as 90. Its fault stands: the edit sent a second time. The
  checks sitting adds a twin where request 1 is the one that comes through late: the next save
  reads, finds the answers held, and sends the tests alone, the pulse held once.
- **`refused-18-visit-400`, `refused-18-visit-500`** (the visit ended; a test struck and a
  number changed): the screen says the visit was ended and never "Nothing was recorded"; the
  pulse stays 90 on the screen. If the ended visit refuses request 1, nothing is kept and the
  fixture keeps nothing; if the checks sitting keeps "kept in part", the refusal is request 2's.
  Either shape holds the sentence; the sitting keeps one of each status in the second shape, so
  that an ended visit met at request 2 is held once.

For all seven: the count of edits sent and the order of calls are asserted as section 19 has
them (answers, read, tests, read), so a builder who sends one request cannot pass.

### (3) The words when request 2 gets no answer

Section 19 said "refused or not answered: the two lists". For no answer that is wrong, and
section 17 governs: **no answer proves nothing, and a read made straight after proves nothing
either**, since the request may still come through. So:

- **Request 2 refused (any status, an answer came):** the form is read; the two lists, as
  section 19 says. "Not saved:" is true, because the read shows it.
- **Request 2 not answered:** the answers are said as saved (the read after request 1 showed
  them), and of the diagnoses and tests the screen says that it is not known whether they were
  recorded. "Not saved:" is never said, and "Nothing was recorded" never. The next "Save
  changes" reads before it sends, and sends only what the read shows missing; if the lost
  request has come through, it sends nothing.
- **Request 3 (the date or place) not answered:** the same rule, one step on: answers,
  diagnoses and tests as saved; of the date, not known.

The rule for the words: the two fragments the screen has ("Your answers were saved", "It is not
known whether") are joined, the second naming the diagnoses and tests (or the date). If the
sentence held today speaks of the whole form, it cannot stand beside "saved", and a narrowed
sentence is needed; proposed, for the owner with part 5: "Your answers were saved. It is not
known whether the diagnoses and tests were recorded. Press Save changes to check." Check 26 on
`requests-in-order-checks` accepts either "not known" or "Not saved:" today; the checks
sitting narrows it: "not known" where no answer came, "Not saved:" where a refusal was read.

### (4) Section 19's order of building

It stands, with three changes. Nothing built or being built is held by B.

1. The two requests onto main, **with the seven checks re-shaped as part 2** in the same
   series.
2. B of section 19 (the date alone). Unchanged; it neither causes nor cures this section's B.
3. The trial of section 19 part 1, **and this section's short trial beside it**.
4. The checks sitting turns its pending checks; check 26 narrowed as part 3.
5. Way d of section 19, with the words of part 3 for no answer.
6. Section 16 part c.
7. **New, after the owner's answer:** way c (or the hold), checks first. With way c,
   `changed-24-date-member-range` is turned: it asserts that the number is named before the
   save with the mark it will get, and that after the save screen and record agree. With the
   hold it asserts that nothing is sent. Until then it stays pending as written and holds up
   nobody.
8. The friction page: this section's line, added now.

### (5) For the project owner

> **A fault of the server that O4 cannot prevent, and a choice about what O4 does beside it.**
> When the date of a saved form is corrected, the server makes every number that sits inside a
> group again, and in doing so judges it afresh by the patient's age today. Take a child seen
> at 5, with a pulse of 113 in a group of vital signs: normal at 5. Months later, the child now
> 6, someone notices the form carries the wrong day and corrects the date, touching nothing
> else. The record now says the pulse is HIGH, by the limits for a child of 6, on a visit where
> it was normal. A pulse outside any group on the same form stays normal. It happens with O4 as
> it is on main today, and it would happen with any program that corrects a date through the
> server. The cause was read in the server's source: its copy of a group passes a check meant
> for newly entered numbers, which replaces the limits. O4 cannot send the old limits (the
> server has no way to take them) and cannot change the date in a way that avoids it; a short
> trial will confirm both. What O4 can do is know beforehand exactly which numbers will be
> marked differently. **The recommendation:** when the date is changed, O4's confirmation
> names them ("Pulse 113, normal, will be marked high: the server judges it again by the
> patient's age today") and the clinician decides; the date can still be corrected.
> **The other choice:** O4 refuses such a date change, naming the numbers. The marks then stay
> right and a wrong date on that child's form cannot be corrected in O4 at all. **You are asked
> to decide** between the two, and to approve the words: the line in the confirmation, and one
> sentence for a save whose second half got no answer ("Your answers were saved. It is not
> known whether the diagnoses and tests were recorded. Press Save changes to check.").
> Nothing is asked of you for the seven screen checks the checks sitting re-shapes: they were
> never on main, and they keep what they catch. It is rare: it needs a patient who has crossed
> an age band since the visit and a value between the two bands' limits, so it is not a reason
> to stop date corrections meanwhile. **Only you could report to the server's maintainers**
> that a group remade on a change of date or place has its members' limits replaced while a
> number outside a group keeps its own, and ask whoever keeps the dictionary whether the limits'
> rule of age can be written against the day of the visit, which would make the fresh judging
> harmless.
