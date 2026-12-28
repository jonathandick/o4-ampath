# A look for damaged records

28 December 2026, main at `8e056ed`, the engine's Docker test backend, made-up patients only. The damage
looked for is the one of `date-rejudges-trial.md`: a date or place changed in one request that also names
a member of a group. The script is `scripts/find-doubled-readings.mjs`. It only reads, and mends nothing.

## What was found

1. **After the suites, the look found nothing:** 50 patients, 995 encounters, 4,783 observations. The
   database holds the same 4,783 live observations for those patients, so none was missed.
2. **That says nothing of the suites themselves.** Each check removes its made-up patient at the end,
   and removing a patient strikes every observation, the leftovers too. The 50 are the backend's own
   demonstration patients, whom no check edits.
3. **The database shows that two green checks do the damage each time they run:**
   `s4-15f-date-and-answer` and `s4-15f-location-and-answer`
   (`engine/e2e/forms-backend/checks/s4-date-answer.check.ts`). Each left **three readings held twice** in
   its patient's record until the patient was removed. Run alone, each did so again. They were also
   seen live, under a struck group, while the two ran.

**Why those two do it.** They hand the engine's plan straight to the call that sends it, in one request:
the date (or place), the changed pulse, and every other answer by its identity. The form's panel has
sent such a change as two requests since `ecfd50b`; the two checks do not go through the panel. They
are green because they compare the form as it is read back, where the leftovers are not listed. They
were not changed here. A checks sitting should have them send the two requests, and look for leftovers.

No other suite check left this trace among the 358 patients the suites made and removed.

## Can the script see damage? Yes, tried

After the suites, records were damaged on purpose, by the kept trial script and one made-up save:

| Record                                                                  | Damage           | The script                        |
| ----------------------------------------------------------------------- | ---------------- | --------------------------------- |
| Trial row 1h: the date and one of two members named                     | 1 doubled,1 lost | the doubled one; not the lost one |
| Rows 1i and 1k: both members named                                      | 2 doubled each   | all four                          |
| Row 1m: one member struck, one named                                    | 1 doubled        | found                             |
| Row 6: the date alone                                                   | none             | nothing said, rightly             |
| A group of the adult return form that holds a one-answer question twice | 1 held twice     | found                             |
| The same group with it once                                             | none             | nothing said, rightly             |
| Row 1h's patient after being removed                                    | hidden           | counted as removed, not as clean  |

## What it cannot see

- **A lost reading.** A member that was struck and not made anew leaves nothing live. In the trial's
  rows a lost reading had a doubled one beside it in the same group, so an encounter the script names
  should be read for losses too. A request that only strikes a member beside the date might leave a loss
  and no doubled reading; that was not tried.
- **A removed patient or encounter.** What was wrong with it is struck with it.
- **Two readings in one group where the form's file is not known.** They are told as "to look at", and
  only where both stand at the same place in the form.
- **Whose fault it is.** A person or another program may have written the same reading twice.
- **Patients whose identifier does not begin with 100,** unless their ids are given. On this backend
  every one does.

## How a lost reading might still be found

**In the database, by reading it.** When the server makes a group anew it strikes each old member with
the reason "Replaced with a new one because it was changed", and the new one points back to it
(`previous_version`). A lost member has that reason and **nothing pointing back to it**:

```sql
select m.uuid, m.encounter_id
from obs m join obs g on g.obs_id = m.obs_group_id
where m.voided = 1 and g.voided = 1
  and m.void_reason = 'Replaced with a new one because it was changed'
  and not exists (select 1 from obs n where n.previous_version = m.obs_id);
```

Tried here: it gives the one reading lost in row 1h and no other, among some 6,000 struck observations.
The value is still on the struck row, so it could be put back by hand. A member that a user struck in
the same request has no such reason, and is not taken for a loss.

**A doubled reading that was later struck by a removal** can be told in the same way: its group has the
reason above, and it has the removal's own ("web service call"). That is how the two checks were found.

**By REST, not by a look.** A struck reading can be opened by its id, with its value and reason, but no
list gives it: neither the patient's observations nor the struck group's members name it. Somebody
would need the id already.

Neither query was tried on another version of the server than this one, where the words of the reason
could differ.

## How to run it

```sh
node scripts/find-doubled-readings.mjs             # every patient the search lists
node scripts/find-doubled-readings.mjs <id> [...]  # these patients
```

It exits 0 when it found nothing, 2 when it found something and 1 when it could not look. It took about
two seconds here. It prints ids and the names of concepts, no patient's name and no value.

Before the look the backend was reset once; then the backend, browser and count suites ran, in that
order, with no reset between them.
