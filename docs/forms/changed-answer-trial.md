# A changed answer sent as voided and added: the trial of section 18

**Verdicts**

1. **As one request: DOES NOT pass.** One of the eight rows, the date changed with a number
   changed, is refused most of the time when sent the new way, and is taken today.
2. **As two requests (the answers first, with no date; then the date and location alone), as
   section 17 part 3 rules for such an edit: every row that changes the date or location passes
   sent the new way**, 20 of 20, with no member left under a voided group. See the last part of
   this page.

Nothing was built. It goes back to an architect.

The ruling tried is section 18 of `nested-groups-finding.md` (on the branch
`refused-edit-ruling-3`): a changed answer is sent as the held observation voided plus a new
observation added, inside its group where it has one, and never as an identity with a value.

## How it was tried

Plain REST calls in the kept script `changed-answer-trial.mjs`, shaped as the data layer shapes an
edit. As in the engine's plan, when the date changes every kept answer is a replacement too, so
every one of them went as voided and added. The Docker test backend of
`engine/openmrs/docker-compose.yml`, reset by `engine/harness/reset.sh`, made-up patients only.
Every row was run 10 times, a new patient each time. Each try was judged from the database's rows
for that patient, before and after, the voided too, and from the encounter as the REST read-back
lists it. "As meant" asks for: each live observation with its value, its path, its group and its
day; the old one voided; one new one and no spare copy; the orders, diagnoses, provider and date.

The encounter held: a number, another number, a text, a coded answer, a date answer, a number with
its own date, two ticks, a group of two, and two rows of a repeating group each with a group
inside it; one diagnosis and one test order.

```sh
cd engine && harness/reset.sh && cd .. && node docs/forms/changed-answer-trial.mjs 10
```

The whole table takes longer than ten minutes. The engine, its checks and its screen were not
changed. `planEdit` and `editEncounter` were not run: step 2 did not start. The two-request rows are in a second script.

## The eight rows, sent the new way

| Row | The edit                                                   | Taken | As meant |
| --- | ---------------------------------------------------------- | ----- | -------- |
| R1  | number; diagnosis replaced                                 | 10    | 10       |
| R2  | number; diagnosis replaced; test swapped                   | 10    | 10       |
| R3  | number; test swapped                                       | 10    | 10       |
| R4  | date; number; diagnosis replaced; test swapped             | 10    | 10       |
| R5  | date; number; test swapped                                 | 10    | 10       |
| R6  | date; number; diagnosis replaced                           | 10    | 10       |
| R7  | **date; number**                                           | **1** | **0**    |
| R8  | provider saved alone; then number, diagnosis, test swapped | 10    | 10       |

**R7.** Refused with 500, "possible non-threadsafe access to session". A first run of the same
row was taken 2 of 10. No refusal kept anything. A try that was taken held something else: the two
inner groups of the old rows left unvoided under their voided outer groups, eight new rows made
and voided again, and the read-back listing other observations than the database holds. The
server's log gives the refusal from `HibernateObsDAO.saveObs`, reached through
`ObsServiceImpl.saveNewOrVoidedObs` and through `saveExistingObs` (openmrs-api 2.8.10).

**It needs a group.** R7 again, on encounters holding less (10 tries each):

| Row | The encounter holds      | Taken | Observations as meant when taken   |
| --- | ------------------------ | ----- | ---------------------------------- |
| F0  | no group                 | 10    | yes, all 10                        |
| F1  | one plain group, no rows | 8     | yes; two spare copies made, voided |
| R7  | a group and two rows     | 1     | no                                 |

## Everything else sent the new way: taken and as meant, 10 of 10 each

- A text, a coded answer, a date answer, a tick, and an answer with its own date, each changed:
  alone; with the diagnosis replaced and the test swapped; and with the date changed as well.
- A number changed alone; with a diagnosis added; with a test added; with a test struck.
- A changed answer inside a held group; every member of a group; a member of a row of a repeating
  group; a member of a group inside a row. Each alone, with the diagnosis and test, and with the
  date as well. **The struck member holds in both places**, inside its group and at the top level.

So with the date unchanged, every row tried passed. None of the date rows with a changed answer
beside a diagnosis or a test failed either; the one that failed has neither.

## The other reading of the ruling does not pass either

Not part of the verdict. On a date change only the changed number was voided and added, and each
unchanged answer was sent again by identity, as today (rows D4 to D7, as R4 to R7).

- D4, D5, D6 (with a diagnosis, a test or both): taken 10 of 10, and **every unchanged answer was
  left under the old date**.
- D7 (date and number alone): taken 10 of 10, and held what today's sending holds (below).

## As sent today, for comparison

- O1, number and diagnosis replaced: refused 10 of 10 with 400, "Editing the fields
  [valueNumeric] on Obs is not allowed".
- O3, number and test swapped: refused 10 of 10 with 500, and **the struck order was kept**.
- O7, date and number: taken 10 of 10.

So the fault of section 18 reproduces, and the new sending cures it in O1's and O3's shapes.

## Found on the way

**Today's sending of a date change with a changed number leaves old observations unvoided in the
database** (O7, 10 of 10). Where the encounter holds a group, the server remakes the group under
the new date and voids the old group, but members of the old group stay unvoided under it, dated
the old day; with rows inside rows, the old inner groups stay too. The encounter's own listing does
not show them, so the screen and the engine's compare read as saved. Anything that reads
observations directly would find the answers twice. Only this shape was looked at for it (date and
number, today's sending); what else does it was not tried, nor what `GET /obs` lists.

## Sent as two requests

Section 17 part 3 already rules that every edit that changes the date or location and anything
else goes as two requests. The rows that carry a date or location change were run again that way,
by `changed-answer-two-requests.mjs`: request 1 is the answers (voided and added), with the
diagnoses and orders and no date; request 2 is the date and location alone. 20 tries for each row,
a new made-up patient each time, the backend reset first, four rows running side by side.

```sh
cd engine && harness/reset.sh && cd .. && node docs/forms/changed-answer-two-requests.mjs 20
```

Five encounters were used: **none** (no group), **plain** (one group), **repeating** (two rows),
**nested** (two rows, each with a group inside) and **all** (the plain group and the nested rows,
the encounter of the tables above). Each also holds the answers outside any group.

"As meant" asks for: each live observation with its value, path, group and day (an answer with its
own date keeps it); no unvoided member under a voided group; no live group dated the old day; the
old changed one voided; nothing twice; the orders, diagnoses, provider, date and location; and the
read-back listing what the database holds. Spare voided copies were not counted here.

Two forms of request 1 were tried: **full**, every kept answer voided and added (the plan with the
date taken out), and **lean**, only the changed answers. **Both pass.**

| Rows, new way, two requests                                            | Rows | As meant |
| ---------------------------------------------------------------------- | ---- | -------- |
| R4 to R7 on each of the five encounters, full and lean                 | 40   | 20 of 20 |
| one member or all, in each kind of group; with and without dx and test | 24   | 20 of 20 |
| a member struck at the top level, with diagnosis and test              | 4    | 20 of 20 |
| text, coded, date answer, tick and own-date answer, diagnosis and test | 10   | 20 of 20 |
| location and number; date, location and number                         | 4    | 20 of 20 |

Both requests were taken every time on these 82 rows.

**Today's sending as two requests does not leave the unvoided members.** The date with a number
changed, sent by identity and value, full and lean, on all five encounters: 20 of 20 as meant, all
ten rows. Beside a diagnosis and a test it is still refused at request 1, 20 of 20 with "Editing
the fields [valueNumeric] on Obs is not allowed", **and part of it is kept**: section 18's fault,
which splitting the date off does not touch.

The date alone in one request, as the engine sends it today, was as meant 20 of 20 on all five.

**The control: the same edit (date and number) as one request**, same script, same backend:

| Encounter | New way, as meant of 20        | Today's way, as meant of 20 |
| --------- | ------------------------------ | --------------------------- |
| none      | 20                             | 20                          |
| plain     | 16 (4 refused)                 | 3 (17 left members)         |
| repeating | 10 (10 refused)                | 0 (all left members)        |
| nested    | 0 (12 refused, 8 left members) | 0 (all left members)        |
| all       | 0 (17 refused, 3 left members) | 0 (all left members)        |

So it is the date in the same request as the answers that brings both faults.

Not tried: request 2 failing after request 1 was taken (the half-saved state of section 16);
`planEdit`, `editEncounter` and the screen; a changed provider beside these.

## For the architect

- The new sending cures every shape refused today that was tried, with the date unchanged.
- With the date or location changed it needs section 17 part 3's two requests, and with them
  every row tried passes. The mend and the two requests have to be built together, or the two
  requests first: the mend alone would refuse an edit that is taken today.
- The two requests also stop today's sending from leaving unvoided members, on these rows.
