# A changed answer sent apart from the diagnoses and tests: the trial of section 19

**Verdict: YES, the way passes.** Every request of every row was taken, 20 tries of 20, and the
record was as meant. No row was refused or differed. Nothing was built.

The ruling tried is section 19 of `nested-groups-finding.md` (on the branch
`changed-answer-ruling`), its part "Trials": a changed answer is sent as the held observation's
identity with its new value, in place, in a request that carries no diagnosis and no test order.

## How it was tried

Plain REST calls in the kept script `three-requests-trial.mjs`, shaped by hand as `editEncounter`
on the branch `two-requests` shapes them: a member inside its group, and that group inside the
groups it is in; a changed provider as the old row struck and the new one added; a diagnosis
added beside a kept one with a version 7 identity.

- **Request 1:** the observations only (and the provider, where it changed). With a changed date,
  every kept answer is sent again too, by identity with its own value.
- **Request 2:** the diagnoses and orders only.
- **Request 3,** where the date changed: the date alone.

The Docker test backend of `engine/openmrs/docker-compose.yml`, reset by
`engine/harness/reset.sh`, made-up patients only, a new one for each try, four rows side by side.

```sh
cd engine && harness/reset.sh && cd .. && node docs/forms/three-requests-trial.mjs 20
```

After **each** request the database's rows for the patient, the voided too, were held against
what was meant: each live observation with its value, path, group and day, nothing twice; no
unvoided member under a voided group; orders, diagnoses, provider, date and location; the old
changed observation voided and the new one leading back to it (`previousVersion`); and **every**
number, changed or not, with the range and mark it had before the edit. At the end the encounter
as REST lists it was held against the live rows.

The five encounters are the earlier trial's: **none** (no group), **plain** (one group),
**repeating** (two rows), **nested** (two rows, each with a group inside) and **all** (the plain
group and the nested rows). Each also holds the answers outside any group. One difference: every
number here is a pulse (CIEL 5087), so that each carries a range.

## (i) Each kind of answer changed, beside a diagnosis replaced and a test swapped

Each cell is tries as meant, of 20; every request of every try was taken. "Same" is two requests;
"date" is the same edit with the date changed, three requests.

| Changed                    | none, same | none, date | plain, same | plain, date | repeating, same | repeating, date | nested, same | nested, date | all, same | all, date |
| -------------------------- | ---------- | ---------- | ----------- | ----------- | --------------- | --------------- | ------------ | ------------ | --------- | --------- |
| number                     | 20         | 20         | 20          | 20          | 20              | 20              | 20           | 20           | 20        | 20        |
| text                       | 20         | 20         | 20          | 20          | 20              | 20              | 20           | 20           | 20        | 20        |
| coded answer               | 20         | 20         | 20          | 20          | 20              | 20              | 20           | 20           | 20        | 20        |
| date answer                | 20         | 20         | 20          | 20          | 20              | 20              | 20           | 20           | 20        | 20        |
| tick                       | 20         | 20         | 20          | 20          | 20              | 20              | 20           | 20           | 20        | 20        |
| answer with its own date   | 20         | 20         | 20          | 20          | 20              | 20              | 20           | 20           | 20        | 20        |
| member of a group          |            |            | 20          | 20          |                 |                 |              |              | 20        | 20        |
| member of a group in a row |            |            |             |             |                 |                 | 20           | 20           | 20        | 20        |
| member of a row            |            |            |             |             | 20              | 20              | 20           | 20           | 20        | 20        |

The questions section 19 adds:

- **Points back:** yes, every time. With the date the same, the new observation's
  `previousVersion` is the old one. With the date changed, it is **two steps** back: request 3
  remakes every observation, so the live one points to the one request 1 made, and that one to
  the old.
- **Range and mark:** every number kept both, the changed ones included. In these rows each
  changed number stays inside the adult normal range and the patient's age does not move, so
  this shows nothing was lost; row (ii) is the one that tells held from today's.
- **Nothing twice, no member left under a voided group:** none, after any request.

One thing seen that is not a fault of the meant record: in the date rows that change a **member
of a group** (of a group, of a row, or of a group in a row), request 3 leaves one more voided row
than the answers need, 20 of 20. In the one try looked at, the server had carried the already
replaced member into the remade group as a voided copy. It is voided, and the encounter does not
list it.

## (ii) The mark: a child's pulse on an old form

The pulse 113 saved on a form dated 200 days ago, the child 5 on that day; the birth date then
moved so that the child is 6 today. Changed to 114 in place (request 1), the diagnosis replaced
(request 2).

| Row            | Requests taken | As meant |
| -------------- | -------------- | -------- |
| child-age-band | 20/20, 20/20   | 20 of 20 |

The corrected 114 is **NORMAL**, with the held range (critical 65 and 131, normal 81 to 117), and
points back to the 113. The control, a new 114 added the same day on another encounter of the
same child, is **HIGH** by the range for age 6 (critical 59 and 123, normal 74 to 111).

One limit of the setting up: the backend's clock cannot be moved, so the first saving was made
today, with the birth date set so that the child's age then was the age on the visit's day.

## (iii) Request 2 in other shapes

On the **all** encounter, request 1 changing a number.

| Request 1                   | Request 2                     | Requests taken | As meant |
| --------------------------- | ----------------------------- | -------------- | -------- |
| number and provider changed | diagnosis added, test swapped | 20/20, 20/20   | 20 of 20 |
| number                      | a diagnosis added only        | 20/20, 20/20   | 20 of 20 |
| number                      | a test added only             | 20/20, 20/20   | 20 of 20 |
| number                      | a test struck only            | 20/20, 20/20   | 20 of 20 |

A further row, not part of the verdict: after a provider change in request 1, request 2 with a
diagnosis **replaced** and a test swapped was also taken and as meant, 20 of 20. The engine plans
no such edit (section 17's stop, which section 19 keeps).

## Controls: the same script sees the faults

The same edits in one request, on the **all** encounter. Not part of the verdict.

| Row                                              | Result                                                                                                                         |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| number and diagnosis replaced, one request       | refused 20 of 20, 400: "[diagnoses on class org.openmrs.Encounter => Editing the fields [valueNumeric] on Obs is not allowed]" |
| every answer, number changed, and date, together | taken 20 of 20, as meant 0: 6 unvoided members under voided groups, 10 live observations too many, and REST lists otherwise    |

## Not tried

- `planEdit`, `editEncounter`, `dateApart` and the screen: none was run; the requests were shaped
  by hand from their code.
- A later request refused or not answered after an earlier one was taken.
- A changed date together with a changed provider, or with a diagnosis or test only added or
  struck; a changed location.
- An answer added or struck in the same save as a changed answer.
- A changed number that crosses a limit of its range, but for the child's row, which stays
  NORMAL by the held range.
- A struck provider row taken back by its identity.
