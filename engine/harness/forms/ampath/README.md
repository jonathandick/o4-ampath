# AMPATH's form files, as their authors wrote them

Form definitions from `AMPATH/openmrs-content-amrs`, commit `136a9baebbf94391aa967f291618f8384c79c806`, path `configuration/backend_configuration/ampathforms/`. They are form definitions, not patient data. Each file here is byte for byte the file at that commit; Prettier is told to leave this folder alone (`.prettierignore`), so that what the reader meets is what AMPATH wrote.

| File                                  | Why it is here                                                    |
| ------------------------------------- | ----------------------------------------------------------------- |
| `poc triage encounter form v1.2.json` | The forms engine's first form (sprint 1, `specs/o4-forms.md`) |
| The other 124 `.json` files           | Added by session 1C (20 Dec 2026) for sprint 1's checks of all 125 forms (`e2e/forms/`) |

To check a file against its source:

```sh
git clone https://github.com/AMPATH/openmrs-content-amrs.git amrs && git -C amrs checkout 136a9ba
cmp "amrs/configuration/backend_configuration/ampathforms/poc triage encounter form v1.2.json" \
  "harness/forms/ampath/poc triage encounter form v1.2.json"
```

All 125 files at that commit are here (16 MB). They were vendored rather than fetched by the checks, so that `npm run check:forms` needs no network; `e2e/forms/forms-sha256.json` holds each file's hash at the commit, and the check `s13-files-pinned` fails if one is added, removed or changed.
