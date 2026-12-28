# A changed answer sent as voided and added: the trial of section 18

**Verdict: DOES NOT pass. One of the eight rows, the date changed with a number changed, is
refused most of the time when sent the new way, and is taken today. Nothing was built. It goes
back to an architect.**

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
changed. `planEdit` and `editEncounter` were not run: step 2 did not start.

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

## For the architect

- The new sending cures every shape refused today that was tried, with the date unchanged.
- A date change with a changed answer on an encounter with a group is taken today and would be
  refused, sometimes or mostly, after the change. Section 17 already rules that a date change goes
  as two requests, answers first; whether that removes R7's shape was **not tried**: it needs its
  own trial of the first request without the date followed by the date alone.
- A rule that sends the new way only when the date and location are unchanged would fit the rows
  here. It leaves the date rows that are refused today refused, and was not tried as such.
