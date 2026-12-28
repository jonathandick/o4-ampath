# Awkward spots met at the backend

One line for each place where the backend made a screen or a script harder than it should be.

- The test backend's form records, encounter types and kinds of visit for AMPATH's forms are
  made by script under AMPATH's identifiers; the form files themselves are not stored on the
  server. The site holds each file and a map from the form record to it (`forms/forms.json`).
- AMPATH's content package does not name the kinds of visit its own forms' rules use. The names
  came from another of its public repositories, and seven were found nowhere.
- A form opens only when the server has every concept it names. The test server has those of eight
  of the 125 forms, so most forms the engine can draw still say here that they cannot be opened.
- The adult return form orders a viral load and a CD4 count and has no question for either result.
  The made-up results are saved as a laboratory encounter on the backend's own concepts.
- An encounter that holds a diagnosis cannot be removed for good through the REST API (the
  database refuses); it can only be struck out. So a visit cut off while loading is emptied and
  filled again, not made again.
- The test server refuses an arm circumference under 60 (its limits, 60 to 450, fit millimetres), and the
  triage form v1.2 asks for it in centimetres.
- Asked for the reference ranges of several concepts at once, the server refuses the whole request
  if it lacks one of them. The forms engine then says that the form did not open. The distribution
  works round it: for a form it has counted as not opening here (`site/forms-here.json`), its form
  module says so and why, and does not ask the engine to open it.
- An edit that in one request changes an encounter's date or location and adds a number inside a
  group the encounter already holds is answered 500, "possible non-threadsafe access to session",
  in part of the tries, and in every try when it also voids every member the group holds. Nothing
  is changed. Met on the Docker backend with made-up data (`docs/forms/refused-edit-trial.md`, and
  `docs/forms/two-request-trial.md` on the branch `two-request-trial`). The date or location alone,
  and the answers alone, are taken. The forms engine sends every edit that changes the date or
  location and anything else as two requests, the date and location last
  (`docs/forms/nested-groups-finding.md`, sections 16 and 17).
- A refused edit does not mean nothing was recorded. When the refused request adds a test order,
  a held order it struck out stays struck out, and a date it changed stays changed; the rest is
  not held. Any refusal does it (400 or 500), with no change of provider: a test can be cancelled
  and its replacement never ordered. The forms engine reads the encounter after every refused edit
  and says what the read shows (`docs/forms/nested-groups-finding.md`, section 17, part 1). A
  further stop, for a save that adds a test and also strikes one or changes the date, was ruled
  (section 18) and then left out (section 19); it is not built.
- An edit that changes a held answer's value in the same request as a diagnosis or a test order is
  refused, "Editing the fields [valueNumeric] on Obs is not allowed"; the value alone, or with the
  date, is taken. So a number and a diagnosis cannot be corrected in one request. The server's REST
  layer edits the held observation in place and its guard against that fires before its own
  repair. Sending a changed answer as the held one struck out and a new one added was ruled
  (section 18) and then withdrawn (section 19): a changed answer stays an edit in place, to be sent
  before the diagnoses and tests, in a request of its own, with the date and location last. That
  order of the first two is not yet built; until it is, the screen hints at saving in two steps.
- An edit that replaces the provider and strikes out a held diagnosis in one request is answered
  400 every time; each alone is taken, in either order. The forms engine is to stop such an edit
  before sending it and ask for two saves (section 17, part 2). Built.
- A coded answer that is not one of its concept's answers is taken by the server (201).
- An edit that changes the date and adds a test order in one request is answered 200 and leaves
  the observations the encounter already held under the old date. Without the order they move to
  the new date. Two requests avoid it.
- An observation's own date equal to the encounter's date is not told from no date of its own:
  when the encounter's date is changed, it moves too. The forms engine says so before the date is
  changed (section 17, part 3).
- After a change of date the server lists the rows of a repeating group, their members and the
  ticks of a list in another order, each under a new identity. The place each holds in the form
  is kept.
- A change of an encounter's date has the server judge again, by the patient's age today, every
  number inside a group the encounter holds, changed or not: range and mark are replaced (NORMAL
  can become HIGH on a child who has crossed an age band). Numbers outside a group keep theirs.
  Read in the core's source: a remade group saves copies of its members through the door for new
  observations, where the validator sets a fresh range; a place changed should do the same (not
  tried). The REST API takes no range, and overwrites a mark that is sent. Met on the Docker
  backend with made-up data (`changed-24-date-member-range`). The forms engine cannot prevent it;
  by the owner's decision it is to name such numbers before the date is changed
  (`docs/forms/nested-groups-finding.md`, section 20). Not yet on main.
- A request that changes the encounter's date or location and also names a member of a group is
  answered 200 and damages the record: each member named is held twice (the old one stays live
  under the struck group), and each member not named is struck out and not made anew. The
  encounter as REST reads it does not list the old ones; `GET /obs?patient=` does. The date or
  location alone does not do it, nor a member named with the date unchanged
  (`docs/forms/date-rejudges-trial.md`, `docs/misses.md`). The forms engine sends the date and
  location last, naming no observation; records already damaged are not mended.
- The encounter read gives the reference range of a number inside a group only where
  `referenceRange` is asked for at each level of `groupMembers`, not only on the top observations.
  The forms engine on main asks for it on the top ones alone, so it holds no range for a number in
  a group. Not yet on main.
