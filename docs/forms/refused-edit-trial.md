# The refused edit: the trial of section 14

The trial that `nested-groups-finding.md`, section 14, asks for before its stop is built (that
section is on the branch `slice-b-design`). Docker backend, made-up data.

**The condition is not the one section 14 expects, so the stop is not built.** It goes back to an
architect. Item 4 also fails in one part.

## In short

- The refusal (500, "possible non-threadsafe access to session") is **not certain**. The same kind
  of edit is refused one time and taken the next.
- It was met when all of these held:
  1. the edit changes the encounter's **date or location**;
  2. it **adds an answer inside a group the encounter already holds**;
  3. the added answer is a **number**.
- No member need be struck out. With every held member struck out, the refusal came every time.
- Every refused edit that was read back had changed nothing on the server.
- On the screen it is not reported as a failed save: the screen says that no answer came.

Section 14's condition (date changed, every held member voided, one added) is **too narrow** on
two counts: some or no members voided is refused too, and a change of location alone is refused.

## How it was tried

The engine's `planEdit` and the data layer's `editEncounter`, on made-up forms whose group holds
numbers, and each encounter read before and after, from short scripts that are not kept. Each row
is 20 new encounters, each edited once. The date was moved three days back.

## Items 1 and 2

| Edit (group of number questions)                                          | Refused, of 20 |
| ------------------------------------------------------------------------- | -------------- |
| Date; every held member voided, one added                                 | 20             |
| Date; some voided, one added                                              | 11             |
| Date; none voided, one added                                              | 3              |
| Location only; none voided, one added                                     | 6              |
| Date; an inner group added to a held outer group                          | 8              |
| Date unchanged; every member voided, one added                            | 0              |
| Date unchanged; none voided, one added                                    | 0              |
| Date unchanged; an inner group struck, another added                      | 0              |
| Date; every member voided, none added (the group is struck with them)     | 0              |
| Date; some voided, none added                                             | 0              |
| Date; one value replaced, one voided, none added                          | 0              |
| Date; an answer added outside every group                                 | 0              |
| Date; a group that is new with this edit                                  | 0              |
| **Item 2.** Date; the value changed in a group of one member              | 0              |
| Date; one or both values changed in a group of two                        | 0              |
| Date alone, or location alone                                             | 0              |

With the date changed, every member voided and none added, a hand-altered plan that kept the
group itself was also taken (tried once; the engine does not plan that).

## The kind of answer

The same edits by plain REST requests of the same shape, date changed, a group of two held answers
and one added. Refused, of 20:

| Held in the group | Added  | All voided | One voided | None voided |
| ----------------- | ------ | ---------- | ---------- | ----------- |
| numbers           | number | 20         | 9 to 13    | 7 to 8      |
| coded and text    | number | 20         | 7          | 8           |
| numbers           | text   | 0          | 0          | 0           |
| coded and text    | text   | 0          | 0          | 0           |

A number outside the group made no difference. **Not tried:** an added date, time, date with time,
coded answer beside held numbers, a diagnosis or an order. Why the server does this was not
looked into.

## Item 3

A change of date or of location alone gives every observation, the groups among them, a **new
identity**.

## Item 4: a form on the site's list, on the screen

Paediatric return v2.1, in the checks' site with its file added for this run only. A saved
encounter held "ART adherence" with the assessment alone. It was opened, the date changed, the
required answers given (the group's numbers among them) and saved. Three of four tries were
refused; one was taken.

| Asked                                    | Found                                                |
| ---------------------------------------- | ---------------------------------------------------- |
| Read back, nothing changed               | **Yes**                                              |
| The answers typed are still on the screen | **Yes**                                             |
| The screen says that the save failed     | **No**                                               |

The screen says: "No answer came from the server. It is not known whether the form was recorded.
Your answers are still here." A server did answer, and nothing was recorded. "Save changes" stays
open. The cause is in the data layer: only a 400 to a POST is taken as "nothing recorded"
(`packages/core/src/data/encounters.ts`, `send`).

Section 14 says that if item 4 fails in any part it becomes a hold on the listing and goes to the
project owner. **It does.** It is not particular to this form.

## For the architect

- A stop that follows the table would be: date or location changed, and a number added inside a
  held group. It refuses some edits the server would have taken, since the refusal is not certain.
- The two saves section 14 tells the user to make were each taken in every try: the date alone,
  and an addition with the date unchanged.
- Whether a refused edit should be told as "nothing was recorded" is a separate matter from the
  stop. Every refusal of this kind that was read back had recorded nothing; other 500s were not
  tried.

## Found on the way, not part of the trial

An edit that the server took was told as **"Not confirmed as saved … Do not save again"** because
the server listed two ticked answers of one question in another order: "entered Legal counsel,
Other, held Other, Legal counsel". Seen on post exposure prophylaxis v1.0, in the checks' site.
`saveEdit` in `packages/forms-ui/src/panel.ts` compares lists without regard to order for
diagnoses and tests only, not for a tick list. It was not changed.
