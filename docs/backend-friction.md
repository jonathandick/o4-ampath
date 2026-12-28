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
  is changed. Met on the Docker backend with made-up data (`docs/forms/refused-edit-trial.md`, on
  the branch `backend-tries`). The date or location alone, and the answers alone, are taken. The
  forms engine is to send such an edit as two requests, the answers first and then the date and
  location, and to say plainly when a refusal recorded nothing
  (`docs/forms/nested-groups-finding.md`, section 16). Not yet built: until then the screen says
  that it is not known whether the form was recorded.
