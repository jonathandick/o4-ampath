# Misses

A fault found after the checks said that all was well, one entry each, newest first: what was wrong,
how it was found, what cured it and where, which check now holds it, and what is still not covered.
A check that is not on main is said to be so.

**Two things are true of every entry below.**

- **The site has these cures since its forms are made from `engine/`** (`docs/site-from-engine.md`, 28
  December 2026). A site built before that has none of them: its forms came from the pinned foundation,
  whose pin was last moved before them. Entry 3 was tried on both sites; the others on neither.
- Everything was found on the Docker test backend, on made-up patients. None was seen in use.

## 28 December 2026: three about a server whose clock is not on UTC

AMPATH's servers are on Africa/Nairobi (UTC+3); every test server of ours ran on UTC. All three came to
light through a server on +03:00, AMPATH's public image in a trial (`docs/trials/ampath-backend-image.md`)
and then our own test backend set to Nairobi time (`docs/forms/backend-on-nairobi-time.md`). None was met
by a person at the screen.

### 5. A form saved for an earlier day was told as not saved as sent

**What was wrong.** For a form dated by day alone, the engine compared what the server held with
midnight UTC. A server on +03:00 holds that day at its own midnight, so a right save was called wrong.

**How it was found.** By the trial of AMPATH's image: its backend suite and forms count showed it. That
the screen would say the same was read in the code and not tried.

**What cured it.** A day sent with no time is compared as a day in the zone the server writes
(`7f1f5ac`).

**Which checks hold it.** `day-zone-same`, `day-zone-other-day` and `day-zone-time` in the core suite;
`day-zone-screen-same` and `day-zone-screen-other-day` on the screen.

**Not covered.** The screen checks use a made-up server. No screen was tried on a real +03:00 server.

### 6. A form of an earlier day was sent twice after a save that got no answer

**What was wrong.** Before sending again, the form looks for the encounter. For an earlier day it looked
at 00:00 UTC, found nothing on a server ahead of UTC, and sent the form a second time.

**How it was found.** It is the assumption of entry 5 again, in the look: a fault that came of the same
finding, and not of anyone using the screen.

**What cured it.** The time looked for is written with no zone, which the server reads by its own clock
(`00b393e`).

**Which checks hold it.** `look-zone-screen-held` and `look-zone-screen-none` on the screen.

**Not covered.** Both use a made-up server. No check loses an answer from a real +03:00 server.

### 7. A day on a date-and-time concept was held three hours off

**What was wrong.** A day answered on a concept that holds a date with a time was sent as 00:00 UTC, so a
server on +03:00 held 03:00. The form read back the right day; the record held a time nobody entered.

**How it was found.** By the backend suite's first run on Nairobi time (`s7-date-on-time`).

**What cured it.** The day is sent as 00:00 with no zone (`4556332`).

**Which checks hold it.** `s8-Zd-core` and `s8-Zd` hold that the day is sent with no zone;
`s7-date-on-time` holds what the server keeps, and sees the fault only in
`npm run check:forms-backend:nairobi`; `older-day-instant` holds that a record saved the old way still
opens as its day.

**Not covered.** Records already saved keep their 03:00. `./check engine` does not run the Nairobi
command.

## 28 December 2026: four about the correction of a saved form

The rulings are in `docs/forms/nested-groups-finding.md`, sections 16 to 20, and the project owner's
answers on the decisions page, 28 December.

### 1. A refused change could keep part, while the screen said that nothing was recorded

**What was wrong.** When the server refused a change to a saved form with a 400, the screen said "Not
saved. Nothing was recorded." without looking. The server can keep part of what it refuses: where the
change took one test off and added another, the old test stayed cancelled and the new one was not
ordered; where it also changed the date, the date stayed changed. No rare case was needed: a refused
number beside a swap of tests did it, 20 of 20.

**How it was found.** By trials of another fault, which read the database after each refusal
(`docs/forms/two-request-trial.md`, `docs/forms/refusal-trial-3.md`). The rule had been carried over
from trials of a new form, where it is true, to changes, where nobody had tried it.

**What cured it.** After every refusal the server answers, whatever its status, the form is read, and
the screen says what the read shows: nothing recorded, or two lists of what was and was not saved, or
not known. On main at `3d0332b`.

**Which checks hold it.** On the screen, `refused-16-partly`, `refused-16-ordinary-400` and `-500`,
`refused-16-unchanged-400`, `refused-7-unchanged-500`, and the `refused-9-…`, `refused-10-…`,
`refused-17-…`, `refused-18-…` and `refused-20-…` checks beside them.

**Not covered.**

- **The server still keeps part.** The screen is now true; the test is still cancelled.
- The commonest cause of such a refusal is still there: a changed answer in the same save as a
  diagnosis or a test is refused. The cure that is ruled (the answers sent first, section 19) is not
  on main. Until then the screen gives a hint to save in two steps.
- These checks use a made-up server that keeps what the trials saw kept. No check has the real one
  keep part of a refusal and the screen say so.

### 2. A change of provider with a diagnosis removed was refused every time

**What was wrong.** The server never takes the two in one save, nor a provider changed with a
diagnosis replaced. The engine sent it all the same, had it refused, and could leave part of it held
(entry 1). Nothing told the user what to do instead.

**How it was found.** By the same trial's rows with several changes in one save
(`docs/forms/two-request-trial.md`). The checks had tried a provider changed and a diagnosis changed,
each alone.

**What cured it.** A stop: such a change is not sent, and the screen says to save the change of
provider first and to remove the diagnosis after. Two saves were taken 20 of 20, in either order. On
main at `3d0332b`.

**Which checks hold it.** `refused-15-stop` and `refused-15-replaced`; that the stop is no wider than
the server's refusal, the `refused-15-not-…` checks.

**Not covered.**

- It is a stop and not a mend: the user makes two saves.
- No check on the Docker backend holds that the server still refuses the two together, or that the two
  saves the words advise are taken. Both rest on the trial. If the server were mended, the stop would
  stay and nobody would be told.

### 3. A change of date or place that named a member of a group was told as saved, and damaged the record

**What was wrong.** The gravest of the four, because the server answers 200. A request that changes
the form's date or place **and** names a member of a group has the group struck out and made anew.
Each member it names is then held twice, the old one still live under the struck group; each member
it does not name is struck out and not made anew, so the reading is gone. The engine sent such a
request whenever an answer was changed, added or removed together with the date or place, and when
only the date changed on a form where an answer has a date of its own. The form as it is read back
does not list the old ones, so a doubled reading looked right on the form; a chart or report that
reads observations counts it twice.

**How it was found.** By a trial of something else (entry 4) that read the database's rows and not
only the form (`docs/forms/date-rejudges-trial.md`, "Found beside the brief"). The checks compared the
form read back with what was entered, and the leftover readings are not in it.

**What cured it.** Two changes on main. At `ecfd50b`, the date and place go last, in a request of
their own, after everything else was sent and read back. At `8e056ed`, a date or place changed alone
names no observation, also where an answer has its own date.

**Which checks hold it.** For the first: `refused-1-date`, `refused-2-place`, `refused-2-both` and the
`refused-14-…` checks on the screen, and `refused-server-apart` on the Docker backend, for one shape.
**For the second, no check on main:** `changed-23-date-alone` was written for it and is not on main
yet. It is on the branch `requests-in-order-checks`, which also re-shapes checks that run on main, and
waits for that.

**Not covered.**

- **Records already damaged are not mended.** A reading held twice can be found through the server's
  REST calls; a lost one only by reading the database (`docs/forms/damaged-records-look.md`).
- **The checks that sent the damaging request no longer do** (28 December): `s4-15f-date-and-answer` and
  `s4-15f-location-and-answer`, which passed while each left three readings held twice, now hold that the
  request is refused; `s9-Fb-date-saved` sends the date last and alone.
- The form as it is read back still does not list a leftover reading. `s4-15f-edit-path-grouped` and the
  two above ask the server for one, on one form each time; a check that only reads the form back would
  not see it.
- The call that sends a change (`editEncounter`) now refuses the shape before anything is sent
  (`docs/forms/shape-refused.md`), so another caller of it cannot do the damage again.
- The server's fault stands, for any other program that writes to it.

### 4. A change of date or place has numbers in groups judged again by today's age. NOT CURED

**What is wrong.** The server marks a number normal, high or low when it is first saved. When a form's
date or place changes, it makes every group anew and judges the numbers in it again, by the
patient's age today. A pulse of 113 is normal at 5 and high at 6: correct the date of last year's
form, and the record says high for a visit where it was normal. A number outside any group keeps its
mark. The value itself is not touched.

**How it was found.** By the checks sitting, writing checks for something else, with a child whose
birth date was moved across an age band. The earlier trials changed dates and never an age. The later
trial found no way to change the date or place without it.

**What will be done.** The project owner chose, on 28 December, a warning and not a refusal: before
the date or place is changed, the screen names each number whose mark will differ. **It is not built.**
Until it is, nothing on the screen says so.

**Which check holds it.** None on main. On the branch `requests-in-order-checks`,
`changed-24-date-member-range` holds that today's range foretells the mark the server will give, so that
a warning can be true, and the checks of the warning itself are in the screen suite's
`date-judged-again.scenario.ts`.

**Not covered.**

- Today: everything above. With the warning built, the mark is still today's and not the visit's; the
  user will only know it beforehand.
- Marks already changed by an earlier correction are not told or put back. The struck reading keeps the
  visit's mark in the database, one step back or more, and no screen reads it.
- A number outside today's absolute limits has the whole change of date refused (400), in a group or
  not. No words tell the user why.
