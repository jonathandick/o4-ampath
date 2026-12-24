# Where WHO's growth tables come from

Sprint 0, session A (the design note, section 7), 20 Dec 2026. Recorded, not added to the repo. Fetching and checksums by a helper; nothing here was run against a form.

## What uses them

AMPATH's forms at `136a9ba` call four z-score helpers: `calcBMIForAgeZscore` (10 calls), `calcHeightForAgeZscore` (6), `calcWeightForHeightZscore` (5) and `calcWeightForAgeZscore` (1, in "poc children nutrition form v1.0"). The triage form v1.2 uses the first three.

## The old engine holds no table

- `AMPATH/ngx-openmrs-formentry` at `c996a7a11003cb3bd033532065f854c109c0dbfa`: the helpers are in `projects/ngx-formentry/src/form-entry/helpers/js-expression-helper.ts` (sha256 `0a3b17afffad0f0111c0a277774b46d07d906abeacaa64f094503873bb02b2c4`). Each takes its table as an argument (`bmiForAgeRef`, `weightForHeightRef`, `heightForAgeRef`), so the tables are handed in by the application that hosts the engine. No table file is in the repository or its history. `calcWeightForAgeZscore` is not there at all, at this commit or in the history: the one form that calls it calls a helper the engine does not have.
- `openmrs/openmrs-ngx-formentry` at `47469a3ea12225d2ef7b5224bb0de20b2f7b929e`: the same three helpers (file sha256 `c31f0e35849f36ea9a9fc3884e4951502bd8fba7b3ef1c643ce42d525b7be7b4`, different from AMPATH's: it adds a check that the length is inside the table). No table file. Its test file's weight-for-height rows are made up, not WHO's (at 80 cm its median is 12.3; WHO's is 10.5781 for boys).
- Which files the hosting application hands in was **not traced** in this session.

## WHO's own copies

**WHO's site** (not fetched: `www.who.int` and `cdn.who.int` are not allowed by this session's network, so no checksum was computed from them):

- Child growth standards, 0 to 5 years, expanded z-score tables: https://www.who.int/tools/child-growth-standards (exact file names not confirmed).
- Growth reference, 5 to 19 years (BMI-for-age, height-for-age, weight-for-age to 10 years): https://www.who.int/tools/growth-reference-data-for-5to19-years (exact file names not confirmed).

**WHO's repositories on GitHub** (fetched; the tables as WHO's own R packages ship them, tab-separated, with the L, M and S columns from which every z-score is computed; sex 1 is boys and 2 girls, by WHO's convention, not checked against a WHO document here):

`WorldHealthOrganization/anthro` at `b776d8a12b1c97369c748b561159fd2ec4f4db58`, folder `data-raw/growthstandards/`:

| File          | Covers                                                                                                                            | Rows per sex | sha256                                                             |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------- | -----------: | ------------------------------------------------------------------ |
| wfhanthro.txt | weight-for-height (standing), 65.0 to 120.0 cm, 0.1 cm step                                                                       |          551 | `0050d31041c2f7d4f8a34f27e8066fd73a24806835b9e4a0de1a7ee46d54d582` |
| wflanthro.txt | weight-for-length (lying), 45.0 to 110.0 cm, 0.1 cm step (added by session 2E; same repository and commit; not in the first list) |          651 | `ad470cf41b147bd2a16026e57fd17968df7bf746b9f0bf2ff85df95239643778` |
| lenanthro.txt | length/height-for-age, 0 to 1,826 days                                                                                            |        1,827 | `709f7a11881451daf7820f022d363d5bdb93746b5361d6bd9218af6ff838e0c2` |
| bmianthro.txt | BMI-for-age, 0 to 1,826 days                                                                                                      |        1,827 | `78a4364e99303114fb2c458d28d64c6d10ac33832a5d5b2d437bc5cea1c93a0d` |
| weianthro.txt | weight-for-age, 0 to 1,826 days                                                                                                   |        1,827 | `bc15a6a623dd1d5beaeed1497666332aa54bc4ccd15ff9658c487d79694ab77b` |

`WorldHealthOrganization/anthroplus` at `7cfcdb39026e9a55de55732bc3cf14c82261bcf7`, folder `data-raw/growthstandards/`:

| File           | Covers                           | Rows per sex | sha256                                                             |
| -------------- | -------------------------------- | -----------: | ------------------------------------------------------------------ |
| hfawho2007.txt | height-for-age, 60 to 229 months |          170 | `9ac02aa4908f8ec3c6ba2362a4c7e1356043408b2873548ca22eedc016c235ad` |
| wfawho2007.txt | weight-for-age, 60 to 121 months |           62 | `9234dc640ba54001a9afd42ef15ab675b211a721c8f3c0a07c3431fd9cea0e1c` |
| bfawho2007.txt | BMI-for-age, 60 to 229 months    |          170 | `70ef3260df08e48ce560c28cff4e733db78fb952cbd881eba63c9d3a15f38a6a` |

## Not settled here

- Whether what AMPATH's application hands the engine is these tables, another cut of them (WHO also publishes tables of SD lines, not L, M and S), or something else. The z-score a form saves depends on it.
- WHO's site's own files and their checksums, which need `www.who.int` or `cdn.who.int` allowed.
- Weight-for-height above 120 cm and below 65 cm is outside WHO's table; what the old engine does there is for the meaning tables.
