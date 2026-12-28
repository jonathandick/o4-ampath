# The saving function refuses a date or place change that names an observation

28 December 2026. The interface that two checks expect, written before it is built. The project owner's
answer is on the decisions page (28 December, the last part); the fault is in `date-rejudges-trial.md`,
"Found beside the brief", and in `docs/misses.md`, entry 3.

## The interface

`editEncounter(uuid, edit, backend)` in `engine/packages/core/src/data/encounters.ts` refuses an edit
whose `encounter` holds a new `date` or a new `location` **and** which names any observation: an entry in
`void`, in `replace` or in `add`, whether the observation is in a group or not. It decides from the edit
alone, first of all, and sends nothing, not even a read. The caller is told as of any other refusal, by the
value returned and not by an error thrown: a `BackendRefusal`, `{ ok: false, reached: false, message,
nothingRecorded: true }`. `reached` is false and there is no `status`, because no server was asked;
`nothingRecorded` is true, because that is known; `message` says in a sentence what was refused and that
the date or place is to be sent last and alone. The sentence is for whoever writes a caller, as the
server's own words in that field are, and is not shown to a user; the checks hold only that there is one.

**Not refused:** the date or place alone; with a change of provider; observations, diagnoses and tests
with no new date or place. A date or place beside a diagnosis or a test and no observation is not ruled
here, and stays as it is.

Two comments in that file will want a line: `nothingRecorded` is described as true only for a create
answered with 400, and as not to be trusted for an edit. It can be trusted where `status` is missing and
it is true.

## The checks

All in `engine/e2e/forms-backend/checks/s4-date-answer.check.ts`, on the Docker backend, a made-up patient.

- **`s4-15f-date-and-answer`** (pending). Four edits with a new date: the engine's own plan whole, one
  answer changed, one struck out, one added. Each is refused as above and nothing is sent. Then the
  encounter is as it was, the same date, place and observations by identity, and every reading is held
  once: nothing is in force for the patient that the encounter does not list. **Red on main:** the first
  edit is sent and told as saved, `{ ok: true }`.
- **`s4-15f-location-and-answer`** (pending). The same with a new place, red for the same reason.
- **`s4-15f-edit-path-grouped`** (new, green). The date and an answer in a group changed in one edit and
  sent as the engine parts it: both requests are taken, the date last and alone, and every reading is held
  once. It must stay green when the refusal is built. The nearest before it are `changed-24-date-beside`,
  which holds the same of a larger change (a diagnosis and a test too, so three requests), and
  `changed-24-date-member-range`, which sends this one and does not look for readings held twice.

While the two are pending, `features.json` names the new check in their place, for it may name none that is
pending.

**Tried, and taken out again.** With a refusal as above in the function for the length of a run, the two
turn green as they stand. With the two's asking for the refusal taken out, on main's code, each of the other
parts is red by itself: the date or place is new, every identity is another, and three readings are held
twice. With the whole edit of the new check sent in one request, it is red, for three readings held twice.

## What stands in the builder's way: one more check sends the shape

**`s9-Fb-date-saved`** (`engine/e2e/forms-backend/checks/s9-slips.check.ts`) changes the date and a number in
one edit, on a form with a repeating group, and sends the plan whole through this function
(`sendEdit9`, `engine/e2e/forms/support/s9-forms-backend.ts`). It is green on main and **goes red with the
refusal**. It was the only one of the backend suite that did. It is not among the checks that may change, so
it was not touched. What it is there to hold, that each time is sent as the clock says it, can be held of the
first of the engine's two requests; whether it may change is the project owner's to say, and the refusal
cannot go on main with a green run before that.
