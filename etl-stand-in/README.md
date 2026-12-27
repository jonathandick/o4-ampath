# The stand-in for AMPATH's report server

A small server of ours that answers, in AMPATH's shape, the one question AMPATH's reminders module asks of AMPATH's report server when a chart is opened. **It is not AMPATH's server, and every patient it knows is made up.** The design is `docs/design/chart-from-the-replica.md`; the checks are `docs/chart-alerts/checks.md`.

- `ampath/`: unedited copies of three of AMPATH's files, with their source, commit and fingerprints in `ampath/SOURCE.md`. Never edited, formatted or mended.
- `src/ampath-program.ts`: loads AMPATH's program file as it is, and lists what it is given in the place of what it asks for.
- `src/query.ts`: puts AMPATH's query together from its two report files; `src/clinical-reminder.sql` is what it makes, kept so that a change is seen.
- `src/empty/`: an empty stand-in for a file of AMPATH's server that the program imports.

## Every difference from AMPATH's server

1. **Who may ask.** AMPATH's server asks for its own right to view patients. The stand-in asks the record itself whether it would show this patient to the logged-in user.
2. **PrEP.** Not asked. No made-up patient has a programme enrolment; every patient is taken as an HIV patient.
3. **The laboratory systems** are never asked. The list of unfinished viral loads is always empty.
4. **The tables the replica lacks stand empty:** the laboratory table, the two tables of the record for programmes and relationships, the summary's extension, the cervical screening table, the table of calls before an appointment, and the predictions.
5. **What the program asks for when it loads.** moment and lodash are the real libraries at the versions in this folder's lock file; which versions AMPATH's server pins was not read. bluebird is answered with Node's own `Promise`. Five files of AMPATH's server, and a sixth it imports, are answered with empty stand-ins: nobody has an enrolment, a family testing visit or a cervical screening row, and **AMPATH's cervical screening query is never run.**
6. **How the query is made.** AMPATH's framework is not copied. `src/query.ts` joins the report files' own text. Where AMPATH's server pastes the day into the query, the day is bound as a value. One row is asked for. Two columns for reminders 21 and 22 are read as the CASE their words spell.
7. **A list of what is worked out here** (`src/clinical/worked-out-here.json`): a reminder AMPATH's program gives passes only if its title is on it. A reminder held back is named beside the answer, never among the reminders.
8. **A guard on `TPT Initiation Reminder`:** left out, in silence, where the visit's row says the patient is on TPT and the start date is empty.
9. **The answer** has AMPATH's `result` whole, leaves out `schemas`, `sqlQuery` and `results` (a query's text is never sent), and adds an `o4` block and the header `X-O4-Stand-In: made-up data`.

The login it reads the replica with, and its place behind the site's own web server, are a demonstration's. A real site would not do this.
