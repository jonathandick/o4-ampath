# AMPATH's forms' dictionary

Sprint 0, session A of the forms engine (the design note, section 7; `specs/o4-forms.md`, "Concepts"). 20 Dec 2026.

`ampath-dictionary.json` has one entry for every concept named by the 125 form files of `AMPATH/openmrs-content-amrs` at commit `136a9baebbf94391aa967f291618f8384c79c806`. Each entry is taken from the first public source that defines it, in the spec's order, and says which:

1. `content-package`: the same repository's `concepts/*.csv`, with `conceptsets/` (set members) and `conceptreferencerange/` (age-dependent ranges, kept as `ranges` with their criteria).
2. `ampath-2020-export`: the concept tables of `metadata/latest-concepts.sql` in `AMPATH/ampath-openmrs-data-importer` at `7791a43b2b285c70acb57c0b4077d878c54f8a99`, AMPATH's dictionary as of 7 Oct 2020. Only the concept tables are read (`export-sql.mjs` has the list). The file also holds a `concept_proposal` table and the repository a file `enc prov with errors.csv`; neither is dictionary content, both may hold what was written about real patients, and neither is read. The clone used a sparse checkout, so the second was never on disk.
3. `ciel`: CIEL on Open Concept Lab, for identifiers written in CIEL's form (`5088AAAA…`) or as `CIEL:5088`.
4. `stand-in`: none of the three defines it. Name from the form's label, datatype from how its question is drawn (`datatypeFrom` says which rendering), answers from the forms (`answersFrom`). A stand-in is test data, not a new concept offered to anyone.

"Named" means: a question's `questionOptions.concept`, an answer's `concept`, a `selectableOrders[].concept`, and every concept inside a last-visit lookup (`getValue('a')`, `getValue('group.member')`, `getValue('a', 'b')`). `namedAs` lists the roles; `select-concept-answers` marks a question whose answers the engine takes from the dictionary.

## The count by source

| Source               | Questions | Answers only | Orderables only | Last-visit only |       All |
| -------------------- | --------: | -----------: | --------------: | --------------: | --------: |
| Content package      |       380 |          445 |               0 |               0 |       825 |
| AMPATH's 2020 export |     1,021 |        1,585 |              12 |               4 |     2,622 |
| CIEL on OCL          |        40 |          127 |               0 |               0 |       167 |
| Stand-in             |       248 |          430 |               0 |               0 |       678 |
| **All**              | **1,689** |    **2,587** |          **12** |           **4** | **4,292** |

80.2% have a public source; 15.8% are stand-ins. The survey (`docs/proposals/ampath-distribution-survey.md`, section 8) counted 4,289, 822 in the package and 681 nowhere. The differences: its script read the package's CSVs as comma-separated, and `cwcconcepts.csv` is tab-separated (3 more in the package, 3 fewer nowhere); it did not read last-visit lookups (3 concepts are named only there, all in the export; one more is named as an orderable too).

## Things found while building it

- **Stand-ins whose renderings disagree** (the first was taken; each says so): 3 identifiers drawn two ways in different forms, and the placeholder `concept needed`, drawn five ways.
- **Two CIEL concepts the forms name are retired on Open Concept Lab:** `127706` "Renal diabetes" and `142616` "Delayed milestone". They are kept, marked `retired`.
- **The package gives one concept the datatype "Number"** (`76e978d5…`, "WARD BED NUMBER"; OpenMRS's datatype is "Numeric") **and one no datatype** (`943dd63b…`, "URINALYSIS RESULTS, FREE TEXT"). Kept as the source says.
- **The 2020 export holds the triage form's three z-scores as whole numbers from −4 to 4** (`allowDecimal` false). A backend with these definitions refuses 1.5, and a child below −4 cannot be recorded. Whether AMPATH's server today says the same is not known.
- **No identifier is written with spaces around it** in a concept field; 68 stand-ins are not identifiers in the usual form (61 in capitals, 7 broken, such as `concept needed`).

## Triage's concepts in the test backend

(Session 5D, 21 Dec 2026: `ampath-newborn-review-v1.0.json` beside it holds the 108 concepts of the newborn and infant review form v1.0, made the same way. One, typed Boolean in the 2020 dictionary, is loaded as Coded; the file says why.)

`harness/data/concepts/ampath-triage-v1.2.json` holds the 183 concepts that "poc triage encounter form v1.2" names (41 of them questions; 7 stand-ins), with AMPATH's identifiers. `harness/add-concepts.mjs` adds them after every reset (`harness/reset.sh`); nothing in the backend's code or image changes. Two things differ from the dictionary, and the loader says each when it happens:

- **A name the backend already gives another concept** (95 of the 183 at the reset of 20 Dec: CIEL's "FEVER", "HEIGHT (CM)" and others) gets " (AMPATH test data)" added, since OpenMRS allows no two concepts one name.
- **A class the backend lacks** ("Old Diagnosis", one concept) becomes Misc.

A coded question's answers in the harness are only those of its answers that the form names, so that every answer exists; the dictionary keeps the source's whole list.

## The adult HIV return form v2.1's concepts

(Session 7A, 22 Dec 2026; `specs/o4-forms-s7-amendment.md`, part 5.) `harness/data/concepts/o4-s7-ampath-return-v2.1.json` holds the 777 concepts that v2.1 needs and no earlier file has. `harness/forms/s7-concepts.md` lists every concept of the form with where it came from. Both are written by `s7-concepts.mjs`, not `to-harness.mjs`, because three things are new:

- **A stand-in is named after an existing concept where one was found** on Open Concept Lab, CIEL first (`s7-existing.json`, judged by the session, not by a clinician). `ampath-dictionary.json` is not changed: there they are still stand-ins.
- **`moreAnswers`:** answers this form gives to a concept that another form's file already loads.
- **Answers taken from the dictionary:** the 94 of "criteria for new WHO stage", read from the 2020 export.

```sh
node harness/forms-dictionary/s7-concepts.mjs concept-tables.sql   # the file made under "Rebuilding"
npx prettier --write harness/data/concepts harness/forms/s7-concepts.md
```

## Rebuilding

```sh
git clone https://github.com/AMPATH/openmrs-content-amrs.git amrs && git -C amrs checkout 136a9ba
git clone --filter=blob:none --no-checkout https://github.com/AMPATH/ampath-openmrs-data-importer.git imp
git -C imp sparse-checkout set --no-cone /metadata/latest-concepts.sql && git -C imp checkout 7791a43
# Keep only the allow-listed concept tables, without printing any line, then delete the original.
awk '/^REPLACE INTO `(concept|concept_name|concept_datatype|concept_class|concept_answer|concept_numeric|concept_set|concept_reference_map|concept_reference_term|concept_reference_source)` VALUES /' \
  imp/metadata/latest-concepts.sql > concept-tables.sql && rm -rf imp
node harness/forms-dictionary/build.mjs amrs --list-ciel > ciel-ids.txt
node harness/forms-dictionary/fetch-ciel.mjs ciel-ids.txt ciel-cache.json
node harness/forms-dictionary/build.mjs amrs concept-tables.sql ciel-cache.json \
  harness/forms-dictionary/ampath-dictionary.json \
  --subset "poc triage encounter form v1.2.json" triage.json
node harness/forms-dictionary/to-harness.mjs triage.json "poc triage encounter form v1.2" \
  harness/data/concepts/ampath-triage-v1.2.json
npx prettier --write harness/forms-dictionary harness/data/concepts
node harness/forms-dictionary/check.mjs amrs
```

`check.mjs` reads the forms again on its own and fails unless every concept they name has exactly one entry, no entry is unnamed, every source is one of the four, and the counts agree.

Where WHO's growth tables come from is in `who-growth-tables.md`.
