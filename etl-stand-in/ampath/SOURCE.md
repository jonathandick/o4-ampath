# Where these three files are from

They are copies of files of AMPATH's public report server, kept here **unedited**. Nothing else of that repository is kept in this one.

- Repository: `AMPATH/etl-rest-server` (https://github.com/AMPATH/etl-rest-server)
- Commit: `e2db4e4cd9d0d9cffc30cc87b318494fd220fdb9`
- Fetched on 27 Dec 2026 by `git clone` with a sparse checkout of these three paths and no other.
- Changed: nothing. Each file is byte-equal to the commit's own (git's fingerprint of each kept file equals the commit's).

| Kept here as                         | Path in AMPATH's repository                                              | SHA-256 of the file                                                |
| ------------------------------------ | ------------------------------------------------------------------------ | ------------------------------------------------------------------ |
| `patient-reminder.service.js`        | `service/patient-reminder.service.js`                                    | `3a4fa34ecbbf865e858dcbf0f3f9095caeff3bcbdc844072950cae03764572e3` |
| `clinical-reminder-report.json`      | `app/reporting-framework/json-reports/clinical-reminder-report.json`     | `eba109e9a2c203ef7a5c67b5c33debd9675749b85f434f65d16775423b1b5876` |
| `labs-and-imaging-dataset-base.json` | `app/reporting-framework/json-reports/labs-and-imaging-dataset-base.json` | `6d331bf0b52402ebe2fecabe52a0cb445bdb99a0ba7367ecc50f79e82fc3b9eb` |

Before any of the three was read it was tested by counts: a name beside an identifier, a date of birth, a long number in quotation marks, an address or telephone number, a password or key. Every count was 0, but for one date in the report file, which is a date of a rule (`2023-04-01`).

**Do not edit, format or mend these files.** A check holds each to its fingerprint (`ca4-copied-files`). The words and the spelling are AMPATH's. How they are run is in `../README.md`.
