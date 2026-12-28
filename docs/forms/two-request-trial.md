# Two requests, answers first: the further trial of section 16

**Verdict: DOES NOT pass. Item 2 differs, so the builder does not start; it goes back to an
architect.** Both requests were taken every time on every row the earlier trial found refused.
What differs is which observations move to the new date.

Two things for the architect, in order of weight:

1. **A 400 can record part of a request.** A provider change and a diagnosis struck out in one
   request are refused with 400, and if that request also adds a test order, the server **keeps
   some of it**: a held test order is struck out, and a single request also changes the date.
   This happens today, in one request or two. The data layer takes a 400 as "nothing recorded"
   (`send` in `engine/packages/core/src/data/encounters.ts`), and section 16, part b, rests on
   that.
2. **Item 2.** With a new test order in the edit, a single request that changes the date leaves
   the **held** observations under the **old** date. Two requests move them to the new date. The
   two ways do not hold the same, and it is the single request that is wrong.

## How it was tried

`two-request-trial.mjs`, beside this page: plain REST requests of the shape the data layer's
`editEncounter` sends, filled as `planEdit` fills an edit that changes the date or location (every
kept answer sent again by its own identity). For one edit holding every kind of entry, the script's
body was compared with `editEncounter`'s and is the same. The engine's code and checks were not
changed; its screen was not run.

The Docker test backend of `engine/openmrs/docker-compose.yml`, reset by `engine/harness/reset.sh`,
made-up data. Each row is 20 new encounters saved in one request and 20 as two requests, the second
sent straight after the first's read-back. The date was moved from 12 March to 9 March 2026 unless
the row says otherwise. To run it again, see the head of the script.

"Holds" compares the two ways without identities: date, location, providers, every observation's
concept, place, value and **own instant** (group members too), diagnoses and test orders. Where no
single request was taken, the two requests are compared with what should be held.

## Item 1: the rows the earlier trial found refused

| Row    | Edit                                                                     | One request, taken of 20 | Two requests, both taken of 20 | Holds       |
| ------ | ------------------------------------------------------------------------ | ------------------------ | ------------------------------ | ----------- |
| A1     | numbers; date; every member voided, one number added                     | 0                        | 20                             | as expected |
| A2     | numbers; date; one voided, one added                                     | 9                        | 20                             | same        |
| A3     | numbers; date; none voided, one added                                    | 16                       | 20                             | same        |
| A4     | numbers; location only; none voided, one added                           | 14                       | 20                             | same        |
| A5     | date; an inner group added to a held outer group                         | 18                       | 20                             | same        |
| K-all  | coded and text held; date; all voided, number added                      | 0                        | 20                             | as expected |
| K-some | the same, one voided                                                     | 13                       | 20                             | same        |
| K-none | the same, none voided                                                    | 14                       | 20                             | same        |
| P1     | paediatric return's adherence group, assessment held; five numbers added | 4                        | 20                             | same        |

A2n, A3n, A4n, K-noneN and P1n are the same edits with the first request **without** the unchanged
answers sent again (as a plan made with the date unchanged would be): taken 20 of 20 each, and the
same held. **Item 1 passes.** How often one request is refused varies from run to run.

## Item 2: what is held, and each observation's date

| Row | Edit                                              | One request | Two requests | Holds                   |
| --- | ------------------------------------------------- | ----------- | ------------ | ----------------------- |
| D1  | own dates on another day, held and added          | 8           | 20           | same, as expected       |
| D2  | own date equal to the **new** encounter date      | 9           | 20           | same, as expected       |
| D3  | own date equal to the **old** encounter date      | 5           | 20           | same, **own date lost** |
| D4  | D3, first request without the unchanged answers   | 10          | 20           | same, **own date lost** |
| D5  | encounter held at 09:30, own dates on another day | 12          | 20           | same, as expected       |
| D6  | own dates on another day; date moved later        | 7           | 20           | same, as expected       |
| E0  | text added outside any group; date (control)      | 20          | 20           | same                    |
| E1  | E0 with a provider change                         | 20          | 20           | same                    |
| E2  | E0 with a diagnosis added                         | 20          | 20           | same                    |
| E3  | E0 with a **test order** added                    | 20          | 20           | **differs**             |

- An observation with no date of its own, added in the first request, ends under the new date.
- An observation with its own date, on a day other than the old encounter date, keeps it.
- **E3, and X1 to X3 below: differs.** One request puts the added observations under the new date
  and leaves the held ones, groups among them, under 12 March. Two requests put all of them under
  9 March. In the single request this is silent: the server answers 200. The condition of section
  16 does not split E3 (nothing is added in a group), so this stays as it is after the build unless
  the architect rules on it.
- **D3, D4: an own date equal to the old encounter date is not kept**, by either way. The
  observation moves with the encounter. Whether such a date counts as "its own" is for the
  architect: the server holds nothing that tells the two apart.

**Item 2 does not pass**, on E3 and X1 to X3.

## Items 3, 4 and 5

| Row | Edit                                                     | One request | Two requests | Holds                |
| --- | -------------------------------------------------------- | ----------- | ------------ | -------------------- |
| B1  | date **and location**; as A1                             | 0           | 20           | as expected          |
| B3  | date and location; as A3                                 | 10          | 20           | same                 |
| B5  | date and location; as A5                                 | 15          | 20           | same                 |
| BP  | date and location; as P1                                 | 4           | 20           | same                 |
| X1  | provider change, diagnosis, test order; all voided; date | 20          | 20           | **differs** (item 2) |
| X2  | the same, none voided; date and location                 | 20          | 20           | **differs** (item 2) |
| X3  | X2, date moved later (20 March)                          | 20          | 20           | **differs** (item 2) |
| X5  | held diagnosis and order kept; date later; number added  | 15          | 20           | same                 |

- **Item 3 passes.**
- **Item 4:** both requests were taken every time, with the provider, diagnosis and order as
  meant. What is held differs from the single request as item 2 says. See also the next part.
- **Item 5 passes:** every two-request run sent the second straight after the read-back. None was
  refused (700 of 700 second requests taken).

## The 400 that records part of a request

Found by going past item 4: a held diagnosis or order struck out in the same edit. Every run of
every row here was refused, 20 of 20, both as one request and at the first of two (so the second
was not sent). The server's words: `diagnoses on class org.openmrs.Encounter =>
org.hibernate.exception.ConstraintViolationException`.

"Changed" is what the encounter held afterwards that it had not held before. "Full" is: provider
changed, held diagnosis struck and another added, held order struck and another added, a text
added, date moved later.

| Row    | The request                                    | One request: changed  | First of two: changed |
| ------ | ---------------------------------------------- | --------------------- | --------------------- |
| X4     | full, with a number added in a held group      | date, held order gone | held order gone       |
| W0     | full                                           | date, held order gone | held order gone       |
| W-dx   | full, no diagnosis added                       | date, held order gone | held order gone       |
| W-obs  | full, no text added                            | date, held order gone | held order gone       |
| W-date | full, date unchanged                           | held order gone       | held order gone       |
| W-sor  | full, held order not struck                    | date                  | nothing               |
| W-ord  | full, no order added                           | nothing               | nothing               |
| X6     | provider changed, diagnosis struck, text added | nothing               | nothing               |
| X7     | X6 with the date                               | nothing               | nothing               |
| X8     | X7 with the held order struck                  | nothing               | nothing               |
| W-prov | full, no provider change                       | taken                 | both taken            |
| W-sdx  | full, held diagnosis not struck                | taken                 | both taken            |

So: the refusal needs the **provider change** and the **struck diagnosis** together; the partial
record needs an **added order** in the same request. The new order, the provider change and the
text were not recorded. W-prov and W-sdx differ between the two ways as E3 does.

Two requests do not cure it: provider, diagnoses and orders all go in the first.

## The rows of a repeating group

R1: three rows of a group and a group of three ticks, one number added to the second row, date
changed. One request taken 12 of 20, two requests 20 of 20, the same held.

**Yes, the rows come back listed in another order** after the date change (20 of 20), as do members
within a row and the ticks. Reading the same encounter twice gave the same order, so it is the
making again that reorders. Each row keeps its number in its place (`formFieldPath`), and the
code of `readAnswers` addresses rows by that number, so a re-ordered listing of rows should
give no false message. That was not run through the panel. The ticks are part c's matter.

## The other refusals

Of 900 single requests, 467 were refused: 267 with the 500 "possible non-threadsafe access to
session" and 200 with the 400 above. Every 500 left the encounter as it was, identities and all.
No second request was refused.

## Also seen, by reading only

The data layer's read-back asks for no `obsDatetime` on group members (`READ_BACK` in
`encounters.ts`), so it cannot see a member's own date. Step 4 of section 16's two read-backs
would not see one either.

## Not tried

- The engine's screen, panel and `planEdit` themselves; the site.
- A refused **second** request (none occurred), and an answer that never comes.
- An added date, time or date with time; a number with decimals.
- A date moved to today, or to or from an encounter under a visit; a form that creates rather than
  edits (the 400 above was met on edits only).
- Which other 400s record part of a request.
