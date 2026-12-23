# Awkward spots met at the backend

One line for each place where the backend made a screen or a script harder than it should be.

- The test backend's form records, encounter types and kinds of visit for AMPATH's forms are
  made by script under AMPATH's identifiers; the form files themselves are not stored on the
  server. The site holds each file and a map from the form record to it (`forms/forms.json`).
- The kinds of visit that the adult return form's rules name are known to the form by
  identifier only, so the test backend gives them test names until names are found for them.
