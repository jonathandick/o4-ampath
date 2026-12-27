# Where the five demo forms came from

- **Source:** the public repository `openmrs/openmrs-content-referenceapplication-demo` on GitHub,
  commit `820387ccefa82b2370ed089875bae8e38b65e754` (10 Dec 2026), folder
  `configuration/backend_configuration/ampathforms/`. It is the commit that
  `docs/design/one-engine-many-schemas.md` names at its foot. Fetched by `git clone`.
- **What is here:** all five `.json` files of that folder at that commit, in `forms/`, each byte for
  byte as it is there. They are form definitions for a demonstration; they hold no patient.
- **Licence:** no licence file was found in that repository at that commit. The files are included
  unchanged, with this note of their source.
- **How they are held equal:** `forms-sha256.json`, and the check `fd-forms-pinned`. **Do not run
  Prettier over `forms/`:** it would change one of the five.

`made-up-dictionary.json` is made up. `make-dictionary.mjs` writes it from the forms: the identifiers
are the forms' own; the names, datatypes, answers and sets are guessed, and no dictionary was asked.
`worked-example.json` is the design's cough screen, with made-up identifiers.
