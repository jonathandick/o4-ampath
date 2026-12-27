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
  design choice that touches every saved path, and is not to be made by a builder alone.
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

### Step 2, the hold for a date with a time

`s5-20d-disabled-encounter`, `s5-Le-open-stay-open` and `s6-Dn-before` are changed as section 9 says,
and the census and the kept file move the second time, to 8 / 75 / 42. No check changed at step 1 is
changed again, but for `fd-ampath-census` and the kept file. A new check, `fd-time-reported`, asks that
a form read in the O3 dialect is not held for such a question and that its report says so once, at the
question, in the words that hold the form in AMPATH's dialect. It waits on
`engine/e2e/form-dialects/pending.json` until the hold is built.

The finding is step 1's, with the cause `H13` and these words; in the O3 dialect it is among the things
reported, with the same `what`:

```text
"Time given:": a date with a time is not built: the time would not be saved.
For the form's author: nothing is wrong in the form; it opens when the engine can save this.
```

**The kept file, old to new.** Six findings are new, all of H13; none is gone; no other form changes.

| Form                         | State before           | State after | New findings                                                      |
| ---------------------------- | ---------------------- | ----------- | ----------------------------------------------------------------- |
| CWC follow up v1.1           | held                   | held        | `hepb_birthdose_datetime`                                         |
| Maternity admission v1.2     | opens, things reported | held        | `referralArrivalTime`, `romDateTime`                              |
| Pre operation checklist v1.0 | opens, things reported | held        | `timeGiven`, `regularMedicationTimeGiven`, `timeArrivedReception` |

### What stops the hold for a date with a time from landing, to be ruled

- **`fd-never-guessed` goes red,** and section 10 says it does not move. It reads the five O3 forms with
  no mark, and a file with no mark is read in AMPATH's dialect. So the surgery form is held for H13
  there, and one of the five opens where the check asks for two. It is not covered by the project
  owner's answers, and it was not changed.
- The reported line in the O3 dialect moved no other green check.
- The second and third points of step 1 hold here too: six certain faults more, or a note.

## 12. Rulings on what stops the two holds, and each hold's final list

A sixth sitting of 27 Dec 2026, on branch `hold-checks` at `295cf8a`. It rules on the four points
section 11 left open, by reading the checks. No product code and no check was changed, and no suite
was run. Three checks need the project owner's yes; his three questions are at the end.

### (a) `s10-Ra-again`: one line changes, for the made-up group in a group alone

**What the line guards.** The check's title ends "Save is held for it until it is answered". The
line `plan7(whole).planned` is `true` is the "until": with both questions answered, nothing still
asks for an answer. It does not guard what the plan holds for the group in a group. The check has
said since it was written that this is asked of the plain group alone.

**Can it keep the line on a made-up form the hold does not touch?** It already does: the plain group
keeps the line, and the plan's contents, unchanged. For the second form there is no such form. The
check is about a group inside a hidden group, and the hold shuts every group inside a group.

**Ruled: the checks sitting's proposal, made exact.** For the made-up group in a group only, the line
becomes: the plan is refused, and every stop is of the kind `notBuilt`. So no stop is of the kind
`required`, and none names `own`. One line is added for both forms: with both answered, the state of
`own` and of `inside` holds no refusal. That is the same guard read where the hold does not reach. If
the added line is red under the stand-in, it is left out and reported, and the rest stands.

**What is taken away, said plainly:** the check no longer says that the made-up group in a group,
answered, gives a plan. Under the hold it does not, and `nested-plan-never-silent` says so. Section
8's row said every assertion stays. That was wrong for this one line, and it goes to the project
owner as question 7.

### (b) The form checker carries the hold as a note; `fc18-none-lost` changes

**Is "the engine has not built this shape" a fault in AMPATH's form? No.** The form checker's own
page settles it (`specs/form-checker.md`, part 2 and decision 8):

- A certain fault is a file that contradicts itself or the engine's table of settings. These files do
  neither: section 2 found them well formed.
- "Something in the file the engine has not built" is on that page's list of things that are not
  faults of the form and are listed under "Notes". Such parts "are this project's, not the form's
  author's".
- The checker already carries one finding of the reader as a note with its cause: `P11`, the stand-in
  concepts.
- The earlier ruling against moving findings into notes (`specs/form-checker-rulings.md`, B2) was
  against changing what a form's owner had already been told. Here nothing moves. Each form's result
  line reads as it read before the hold.

So section 8's sentence, that the form checker carries the new causes as it carries every other, is
corrected: **it carries H12 and H13 as a note, not as a fault.** `fc24-same-faults`, `fc31-totals`
and `fc32-counts-every-form` do not move: 737 certain faults and 1,043 places stand.

**The note.** One for each form and cause, of the kind `not judged`, with `readerCause`, and in
`where` the place of every inner group (or every question of date and time). Only a note's words are
printed, so the words name each group and say three things: the answers would not be saved, the form
does not open in this engine until that is built, and nothing is wrong in the form. A note is never
cut or hidden (B2, rule 5). **The hold is not hidden from the checker's report.**

**Is there a way that moves none of the four? No.** Each was tried on paper:

- Any fault, of any grade or kind, adds to a total that one of the three holds exactly.
- A note is read by `fc18-none-lost` with no place, and the reader's finding has a place.
- Taking the place off the reader's finding would say less to the form's author, and would move the
  kept findings again.
- Leaving the cause out of the checker hides the hold, and `fc18-none-lost` is red all the same.

**The smallest change is to `fc18-none-lost` alone.** Its title already says "as a fault or a note,
with its cause and its place"; its lines read a note's cause and not its place. The change: for a
note whose cause is H12 or H13, each place in the note's `where` is read as a fault's place is. For
every other cause it reads as today. It is written once, for both holds.

**What changes in what it accepts, said plainly:** for these two causes it is satisfied by a note at
the right place, where for any other finding with a place it asks for a fault. Nothing it looks at
today is taken away. It was not named in any answer of the project owner's: question 8.

If a green check counts notes and turns red for this note, the builder stops and reports.

### (c) `fd-never-guessed` moves with the hold for a date with a time

**What it guards.** A file with no mark is never guessed to be in the O3 dialect. It reads the five
demonstration forms with no mark and asks that AMPATH's table reads them: 64 held entries for keys,
21 for kinds, no other cause, and two forms not held.

**Ruled: the check moves, and section 10 was wrong to say that all five dialect checks stay.**
Section 10's ruling, and the project owner's answer 6, are about a form read in the O3 dialect. A
file with no mark is read in AMPATH's dialect, and in that dialect a date with a time shuts the form.
The surgery form has one such question, "Time of Procedure". Shut for H13 with no mark, and reported
but open with the O3 mark, is exactly the difference this check exists to show. To let it open
unmarked the reader would have to know the file as an O3 form without being told. That is the guess
the check forbids.

**The change.** The causes held are 64 of `H1`, 21 of `H2`, two or three of `H4`, one of `H13`, and
no other. `ipd_admission_request-core_demo.json` opens. `surgery-core_demo.json` is held for H13
alone. The other three are held as now.

**What is taken away, said plainly:** the check no longer says that the surgery form opens when read
with no mark. The experiment's own figure, three of five with the mark, does not move, and
`fd-held-named`, `fd-held-twelve`, `fd-open-four` and `fd-three-features` stay as they are. Question 9.

### (d) The corrections to section 8, and `fc25-forms-open`

All three are confirmed, by reading the files and the checks.

- **`s7-Rm-open`.** The check's "v2.1" is adult return v2.1. That file has no group inside a group
  and no date with a time, and must open. Only ANC return v1.0 is held. Section 8's row named
  paediatric return v2.1 in error.
- **`s8-Na-eight`.** The paediatric form among its eight is paediatric initial v2.0, with neither
  shape. Seven open, and PNC return v1.1 is held. Section 8's "two of the eight" was wrong.
- **`fc25-forms-open`.** The count alone is blind to a hold that reaches a ninth form: that form
  leaves one side of the sum and joins the other. The added line, that each form counted as held is
  on the closed list, is what section 10 meant the count to do. It adds and takes nothing away.

Each is the stricter reading and stays inside the project owner's answers to questions 3 and 5. None
goes back to him.

### The hold for a group inside a group (H12): the final list

Approved already, and changed on this branch:

1. The fourteen of question 3: `corrected-telecare`, `s10-Ra-not-required`, `s10-Ra-again` (as far
   as section 8's row goes), `s10-Ra-answer`, `s10-Ra-pnc`, `s7-Rm-open`, `s7-Id-own-group`,
   `s8-Na-settings`, `s8-Ae`, `s8-Na-eight`, `s8-Na-open`, `fd-ampath-findings`, `fd-no-leak`,
   `fd-ampath-census`.
2. Of question 5: `fc25-forms-open`; and the expected red of `s5-4f-date-rules-of-open-forms` in the
   harness and the README, which is the builder's work. That check is not edited.

Needs the project owner:

1. `s10-Ra-again`, the one line of (a). Question 7.
2. `fc18-none-lost`, as (b) says. Question 8.

Not changed: `fc24-same-faults`, `fc31-totals`, `fc32-counts-every-form`, `s6-question-kinds`, and
`s6-closed-lists` (the builder adds the cause's row to the page it reads). This list is closed. A
check not on it that goes red stops the builder.

### The hold for a date with a time (H13): the final list

Approved already, and changed on this branch:

1. Of question 6: `s5-20d-disabled-encounter`, `s5-Le-open-stay-open`, `s6-Dn-before`.
2. Moving a second time, under question 3: `fd-ampath-census` to 8 / 75 / 42, and the kept findings
   behind `fd-ampath-findings` and `fd-no-leak`.

New, and waiting on the hold: `fd-time-reported`. It changes no check that was green.

Needs the project owner:

1. `fd-never-guessed`, as (c) says. Question 9.
2. `fc18-none-lost` is not edited a second time. Question 8 covers both causes.

Not changed: `s6-question-kinds`; `fc25-forms-open`, `s7-Rm-open` and `s8-Na-open`, written once;
`fd-held-named`, `fd-held-twelve`, `fd-open-four`, `fd-three-features`; `fc24-same-faults`,
`fc31-totals`, `fc32-counts-every-form`. This list is closed in the same way.

### The builder of the group hold may start now

Nothing ruled here touches the reader, the plan or the edit. The builder starts on section 8's item
3: the cause H12 in the reader with section 11's words, its row in
`engine/specs/o4-forms-s1-amendment.md`, the stop of the kind `notBuilt` in the plan, the same
refusal in the edit, paediatric return v2.1 off the site's list, the harness and the README, and the
figures. The form checker's note comes last, built as (b) says.

Its stop:

- It edits no check and no pending list, but to delete the entries its work turns green.
- When its work is done, exactly two checks are red: `s10-Ra-again`, at the one line of (a), and
  `fc18-none-lost`, for the places of H12. Any other red check, or either of these red for another
  reason, is a stop and a report.
- Nothing goes to main until questions 7 and 8 are answered and the checks sitting has changed those
  two checks on the same branch.
- If the answer to question 8 is no, the note becomes a fault, and `fc24-same-faults`, `fc31-totals`
  and `fc32-counts-every-form` come back to the project owner by name, with 759 and 1,065.
- It does not start the hold for a date with a time, and section 5's stops stand.

### For the project owner

**Question 7** (before the hold for a group inside a group lands). You approved changing the check
`s10-Ra-again`, and I told you nothing it looks at would be taken away. For one line of it that was
wrong. The check uses two made-up forms: one with a plain group, and one with a group inside a
group. Among other things it says of each: once the required question is answered, the form can be
saved. For the made-up form with a group inside a group that is no longer true. Refusing to save
such a form is the whole purpose of the hold. An example: today the check fills in both required
answers and expects the save to go ahead. After the change it expects, for that one made-up form,
that the save is refused, and that the only reason given is "a group inside a group is not built",
never "an answer is still missing". For the plain group everything stays as it is. So the check
still shows that answering the question lifts the demand for an answer. It no longer says that this
made-up form can be saved. May `s10-Ra-again` be changed in this way, and only in this way?

_Recommendation:_ yes. The line that goes says something the hold makes false on purpose. What the
check was written to guard is kept, on the plain group in full and on the other form as far as the
hold allows.

**Question 8** (before the hold for a group inside a group lands). The form checker is the tool that
reads a form and lists what is wrong with it for the form's author. It must also say that these
forms do not open. There are two ways. One is to list "a group inside a group" as a certain fault in
AMPATH's form. Then three checks that hold the tool's totals must change, `fc24-same-faults`,
`fc31-totals` and `fc32-counts-every-form`: certain faults 737 to 759, places 1,043 to 1,065. The
other is to print it as a note: the form is sound, this engine has not built this yet, and the form
does not open until it has. Then those three stay, and one check changes, `fc18-none-lost`. It makes
sure nothing the engine found is missing from the tool's list. An example: for the ANC return form
the engine finds three groups inside a group. Today that check would look for three faults at those
three places. After the change it accepts, for this reason and for a date with a time only, one note
that names the three places. I have ruled for the note. May `fc18-none-lost` be changed in this way,
and only in this way?

_Recommendation:_ yes. Nothing is wrong in AMPATH's forms here, and counting 22 certain faults
against them would tell their authors to mend what is not broken. The note is printed with every
place and can never be hidden or shortened. If you say no, it is carried as a fault, and the three
other checks come back to you by name with the new totals.

**Question 9** (before the hold for a date with a time lands). In question 6 I told you that none of
the five checks of the experiment on the other form schema would change. One does:
`fd-never-guessed`. It reads the five demonstration forms without telling the engine which schema
they are in. It asks that the engine does not guess and reads them as AMPATH's, with the same
findings as before, two of the five opening. One of those two is the surgery form, which asks "Time
of Procedure" as a date and time. Read as an AMPATH form, it is now shut for that question, as any
AMPATH form is. So after the change the check says: one of the five opens, and the surgery form is
shut for its date and time and for nothing else. It no longer says that the surgery form opens when
read that way. The experiment's own result does not change: told the schema, three of five open, and
the surgery form's report says the time would not be saved. May `fd-never-guessed` be changed in
this way, and only in this way?

_Recommendation:_ yes. The only way to keep the check as it is would be for the engine to treat the
surgery form differently without being told its schema, which is the guessing this check forbids.
The other four checks stay unchanged.
