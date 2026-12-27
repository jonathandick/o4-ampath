> Read from the code by an agent. Not confirmed by anyone who knows the report. It may only warn.

# MOH 731: everything flagged, for the reports team

24 Dec 2026. Every oddity flagged on the pages in this folder, one line each, most consequential first by my judgement. Each is what the code does as I read it, never run; none is a correction. The page named at the end of each line gives the place in the code and a made-up patient. For the project owner to pass on or not.

"Most consequential" means: likely to move a count a clinic would notice, for many patients, every month.

## Likely to move a count

1. **Found wrong for the newer program on re-reading; see [pages-mended](../steps/pages-mended.md):** the newer HIV summary program reads the form's own start date of TB prophylaxis (6984) and has the line for the family planning date (1190) turned into a comment, so only the older program does what this item says, and made-up patient F of line 3.4, who rests on it, stands for the older program alone. _As first written:_ The code, as read, takes a family planning method's start date as a TPT start date when "ever on TB prophylaxis" is Yes at the same visit, and never reads the form's own past-TPT start date; please check. ([3.4](starting-tpt.md))
2. The code, as read, counts a patient as Not Established whenever the month's visit saved no categorization answer, even if an earlier visit said Established; please check. ([3.5](differentiated-service-delivery.md))
3. The code, as read, counts under Community and Facility every patient who ever had a model saved at the facility, including patients who have died, transferred, been lost or are not on ART, and goes on counting them every month; please check. ([3.5](differentiated-service-delivery.md))
4. The code, as read, never counts as a new ART start a patient who reports past antiretrovirals and starts treatment the same day: the start date becomes 1 January 1900 before "Start ARVs" is looked at; please check. ([3.1](starting-art.md))
5. The code, as read, counts in no month an ART start that is recorded at the following visit ("started since last visit"); please check. ([3.1](starting-art.md))
6. The code, as read, counts as screened for TB only patients who started ART in the same month, not everyone screened; please check. ([3.3](tb-screening.md))
7. The code, as read, counts as starting TPT only patients who started ART in the same month and were screened in it; a patient who starts TPT a month later is counted in no month; please check. ([3.4](starting-tpt.md))
8. The code, as read, does not see therapeutic or supplemental food unless it is saved on the same visit record as the nutrition status; food recorded by the clinician after a triage weighing is missed; please check. ([3.6](nutrition-and-hiv.md))
9. The code, as read, puts a woman in the pregnant & lactating nutrition cell only on the answer "Yes", while the HIV forms' pregnancy question appears to answer "Pregnant"; pregnant women may never reach that cell; please check. ([3.6](nutrition-and-hiv.md))
10. The code, as read, keeps a patient who dies during the month as active for that month; death counts only from the next month; please check. ([index](index.md))
11. The code, as read, counts a malnourished patient only in a month when a nutrition status was saved, and only by the latest one in the month; SAM found in February with no status in March is not counted in March; please check. ([3.6](nutrition-and-hiv.md))
12. The code, as read, treats a report of past treatment as a current regimen, so such a patient is on ART from that visit on; please check. ([3.2](currently-on-art.md))
13. The code, as read, leaves a patient off ART after "Stop all" when a later visit says "Restart" but saves no regimen answer; please check. ([3.2](currently-on-art.md))
14. The code, as read, reads the service delivery model only from answers saved at the report's own locations, so a model changed at another facility is not seen and one patient can be counted at two facilities; please check. ([3.5](differentiated-service-delivery.md))
15. The code, as read, can count one patient as both Established and Not Established, and another as neither, so the two cells need not add up to Currently on ART; please check. ([3.5](differentiated-service-delivery.md))
16. The code, as read, counts "Continue" on the TB prophylaxis plan as a TPT start on that day when no earlier start is on record; please check. ([3.4](starting-tpt.md))
17. The code, as read, lets a TPT restart replace the start date, so a patient restarting is counted as starting; please check. ([3.4](starting-tpt.md))
18. The code, as read, leaves out of the nutrition line any patient whose name contains the letters "test"; please check. ([3.6](nutrition-and-hiv.md))
19. The code, as read, gives a start date of 1 January 1900 to a patient whose first sign of treatment is a regimen answer with no start; such a patient is never a new start; please check. ([3.1](starting-art.md))
20. The code, as read, counts a new ART start only if the patient is still active at the month's end; please check. ([3.1](starting-art.md))
21. The code, as read, measures lateness from the visit's time of day when there is no return date, and from midnight when there is one, so the 30-day edge can fall a day apart for the two; please check. ([index](index.md))

## More than one definition of the same line

22. The server, as read, holds three sets of MOH 731 definitions (the "Ver. July 2023" folder these pages follow, an older folder, and a third set of files named `moh-731-2023-…`); which one a clinic's report comes from, the code read does not say; please check. ([index](index.md))
23. The older definition of "Screened for TB, under 15", as read, asks for a TPT start this month where the 2023 one asks for an ART start, though the 2023 file calls itself a copy; please check. ([3.3](tb-screening.md))
24. The older definition of Starting TPT, as read, has no screening condition and no "active" condition of its own; please check. ([3.4](starting-tpt.md))
25. The older definition of Community and Facility, as read, counts saved answers, voided ones included, not patients, and does not count standard care or fast track as facility; please check. ([3.5](differentiated-service-delivery.md))
26. The older definition of Nutrition, as read, counts saved answers, not patients; does not ask that the patient be on ART; and takes the age today; please check. ([3.6](nutrition-and-hiv.md))

## Smaller, or unlikely to move a count

27. The code, as read, takes the nutrition status from the report's locations and "active and on ART" from anywhere, so a patient in care elsewhere and weighed here once is counted here; please check. ([3.6](nutrition-and-hiv.md))
28. The code, as read, tests pregnant & lactating before age, so a breastfeeding girl of 16 is not in the 10–17 nutrition cell; please check. ([3.6](nutrition-and-hiv.md))
29. The code, as read, takes the higher-numbered answer where one record holds two nutrition statuses, so SAM and MAM together are MAM; please check. ([3.6](nutrition-and-hiv.md))
30. The code, as read, puts a patient whose sex is recorded as neither M nor F in no cell of lines 3.1 to 3.4; please check. ([3.2](currently-on-art.md))
31. The code, as read, looks for a sputum or chest X-ray order by matching the digits 12, 307, 8064, 2311 or 2323 anywhere in the orders text, so another number containing them would match; please check. ([3.3](tb-screening.md))
32. The code, as read, reads six concepts for TB screening that are in none of the 125 forms held here; please check. ([3.3](tb-screening.md))
33. The code, as read, lists visit kind 34 as clinical but never reads visits of that kind; please check. ([index](index.md))
34. The code, as read, has a status of "unknown" that no case seems to reach; please check. ([index](index.md))
35. The procedure, as read, is named v1_4, calls its table version "v1.0" and deletes from a table named v1_2; please check. ([index](index.md))
36. The code, as read, shows in the Community and Facility list of names the patient's age today, not at the month's end; please check. ([3.5](differentiated-service-delivery.md))
37. The code, as read, takes the two patient numbers in the list of names from different places in the two files of line 3.5; please check. ([3.5](differentiated-service-delivery.md))
38. The code, as read, makes Community plus Facility from a different crowd of patients than Established plus Not Established, though they are one line of the form; please check. ([3.5](differentiated-service-delivery.md))

## Added after AMPATH's programs were run on made-up patients (step 2)

- Under which kind of visit (encounter type number) does the antenatal encounter form v1.1 save:
  10, or one of the newer antenatal kinds (264, 265)? The HIV summary program's list of clinical
  kinds holds 10 and not 264 or 265. If the form saves under a newer kind, a woman seen only on
  that form gets no summary row and is counted in no line of section 3. See
  `docs/reports/steps/2.md`.
- Which HIV summary program runs today? The monthly dataset program v1_4 reads fifteen columns
  that the summary program v15_12 does not make. See `docs/reports/steps/2.md`.

## Added when the pages of lines 3.2 and 3.1 were put right

Read in the newer HIV summary program; the first has since been run on a made-up patient (`docs/reports/steps/patients-i-to-n.md`), the others have not.

- The newer program, as read, judges a patient who returns late and is given no new return date by the old date, which has passed; please check. ([3.2](currently-on-art.md))
- The code, as read, leaves a patient answered "Transfer care to other centre" active until a transfer-form record exists; please check. ([index](index.md))
- The newer program, as read, makes the transfer-out date of some patients from another patient's return date (`@cur_rtc_date` where `cur_rtc_date` seems meant, lines 2379, 2380 and 2382); please check. ([index](index.md))
- The code, as read, takes a patient off ART when the regimen answered is not one of 46 numbers; please check that every regimen on the forms is among them. ([3.2](currently-on-art.md))
- The code, as read, counts a change of regimen at a patient's first visit as a new ART start; please check. ([3.1](starting-art.md))

## Added when the order of records within a day was decided for our own programs

27 Dec 2026. Shown on one made-up patient, in one run on MySQL 5.7.44 (patient `minute-2`, `docs/reports/steps/extraction-step-3.md`).

- **Where a patient has two clinical visits at the same date and time, the newer summary program states no order between them, and the visit saved first (the lower record number) decided the patient's state.** So a patient whose first-saved visit says "Stop all" and whose second continues a regimen came out not on ART. Nothing in the program asks for this order, so another server or another day may give the other answer; please check. ([3.2](currently-on-art.md#the-order-of-records-within-a-day))
- **Our own programs differ here on purpose.** By the project owner's rule of 27 Dec 2026 they take the visit saved later (the higher record number), and count that patient on ART. A comparison with AMPATH's summary will show such patients as differences, and they are not faults in either copy of the data. How many real patients have two clinical visits at the same time and opposite answers is not known.

## A question about the database server

- **Which database product, version and character sets run the summary programs?** On MariaDB 10.11
  and on MySQL 5.6 the newer and older summary programs let a value from one patient through to the
  next patient's row in some columns (the date ART began among them), where a rule sets a variable
  to a fixed value inside a branch. On MySQL 5.7 and 8.0 they do not. Shown on made-up patients in
  `docs/reports/steps/start-date-crossing.md`. Whether AMPATH's own server does this cannot be told
  from public files.

## A patient's ART start date left empty by the patient before

- **In the newer summary program, the rule for the date ART began (lines 1186 to 1194) tests whether
  its carried value is empty before the branch that empties it for a new patient.** So where two
  patients in a row would each get a date from the same branch, the second gets none. Three
  identical made-up patients, each with one visit: date, none, date. The same on MariaDB 10.11,
  MySQL 5.7 and MySQL 8.0, so AMPATH's own server would show it whatever it runs. Shown in
  `docs/reports/steps/start-date-crossing.md`. Other rules of the same shape were not counted.

## Three summary columns that depend on which patient was built before

- **In the newer summary program, a patient's `hiv_start_date`, `arv_start_date` and
  `arv_start_location_id` can come out empty, or taken from a later visit, depending on the patient
  the program built just before.** Shown on MySQL 5.7 by building the same sixteen rows of fourteen
  made-up patients in batches of twenty and then one patient at a time: 18 cells differ (10, 4 and
  4). No other patient's value gets in; the patient's own is lost. _(25 Dec: true of these three columns; another column does carry another patient's day. See the last section.)_ The cause is in the wording of
  the rules, so it does not depend on the server. The monthly program reads `arv_start_date` for
  the viral load lines. Shown in `docs/reports/steps/replica-on-mysql.md`
  (`reports/2b.sh --alone`). Sixteen rows is little: other columns were not ruled out.
- **Three more columns have the same wording:** `ipt_start_date` (lines 1342 to 1349),
  `tb_tx_start_date` (1379 to 1388) and `pcp_prophylaxis_start_date` (1408 to 1416). Each rule,
  copied whole and run over three identical made-up patients on MySQL 5.7: day, none, day.
  `ipt_start_date` feeds line 3.4. Found by reading for one shape of wording; there may be others.
- **On the server question above: the character sets decide as well as the version.** MySQL 5.6
  shows the carrying-over in three of nine pairs of character sets and not in the pair AMPATH's
  public files point to (`etl` latin1, the record utf8, the client utf8). So the question is for
  the version and the character sets of the database, the record and the client that loads the
  programs.

## For a move to MySQL 8.0, if one is planned

- **The monthly program does not run on MySQL 8.0.** `functions/get_arv_names.sql`, lines 11 to
  128, has twenty patterns written with word-boundary marks that 8.0's pattern library does not
  know (error 3685); the monthly program calls the function at its lines 358 and 412. The summary
  programs run and give the same rows as on 5.7, given three server settings named in
  `docs/reports/steps/replica-mysql-8.md`. One of the three matters most: without it the monthly
  program ends with no error and no rows.

## Added after the programs were timed on made-up patients

25 Dec 2026. AMPATH's public programs unchanged, on MySQL 5.7.44 only, on made-up patients: 10,000 (about 200,000 visits) and 100,000 (about 2 million). Every patient is one of fourteen invented ones, varied. So these show neither how long anything takes on AMPATH's server nor how many of its real rows are affected: its version, indexes, settings and data are not known. The four sittings are set side by side in `docs/reports/steps/extraction-measurements.md`.

- **Does AMPATH's copy of the record have an index on the date an answer was struck out, and one on
  the visit record's date of change?** The flattening program (`flat_tables/flat_obs_v1.3.sql`;
  lines not recorded) searches for struck-out answers every round, and with no index reads every
  answer. At 100,000 made-up patients a round with nothing changed took about 75 seconds; with an
  index on the first date (on our copy, `obs.date_voided`) about 16; with a second on the visit
  record's date of change, which the listing and summary steps search, about 3. The figure with both
  is three rounds with nothing changed only. A round here leaves out the scheduler's waits, seven
  other summaries and any other work on the server. Shown in `docs/reports/steps/extraction-e2.md`.
- **The monthly program can run about 25 times slower when the server's stored figures about the
  summary table are stale,** most plausibly after the table has been rebuilt from empty (a
  judgement). At 100,000 made-up patients: 80 seconds a batch of a hundred against 3.2, about 22
  hours in place of one (reckoned from three batches). The stale figures were made on purpose; a
  milder wrong set gave 8.6 seconds. The slow state was met unprovoked at 10,000 (12 seconds a batch
  against 2.4), not at 100,000. `analyze table` on the summary table reset the figures in under a
  second; it was not timed as a cure. Which step of the program, by line, is not recorded. Whether a
  server that is in use all day ever gets into this state cannot be shown here. Shown in
  `docs/reports/steps/extraction-e1.md` and `extraction-e2.md`.
- **In the newer summary program, `visit_num` and `prev_clinical_datetime_hiv` come out empty after a
  patient's first visit, for every patient in the first batch of each call** (lines not recorded).
  The variables are given no first value. A round of twenty patients or fewer is one batch. At
  10,000: 348 rows each after a set of rounds; at 100,000: 849 each, among the patients compared.
  The monthly program's `prev_month_arvs_names` is lost the same way for a call's first batch of a
  hundred. How often AMPATH's rounds are that small is not known. Shown in
  `docs/reports/steps/extraction-e1.md` and `extraction-e2.md`.
- **In the newer summary program, `prev_arv_end_date` can hold another patient's day, on MySQL 5.7
  too** (lines 1197 to 1200: no branch for a new patient). An earlier page said no other patient's
  value got in on MySQL; for this column that was wrong. At 10,000: at least 22,420 of 201,609 rows,
  of 2,236 patients, held a day from before the patient's own first visit. The monthly program does
  not read it, nor do lines 3.1 and 3.2. How many rows of real data would be affected cannot be
  told. Shown in `docs/reports/steps/extraction-e1.md`; seen again in `extraction-e2.md`.
- **An answer struck out alone, with nothing put in its place, is never corrected in the summary.**
  The flat table is put right; the visit record's date of change does not move, so nothing lists the
  patient. Seen for a return date: 3 of 3 (`extraction-e1.md`), 6 of 6 (`extraction-e2.md`), 3 of 3
  (`extraction-e3.md`, the same made-up data as E1). The monthly dataset then counted patient-months
  as active that a build from nothing did not (five in E1, seven in E2). It lasts until something
  else touches the patient. That the made-up record strikes out as AMPATH's does was taken from the
  test backend's behaviour; how often a clerk does this is not known.
- **An observation on time:** one stored function, `normalize_arvs`
  (`functions/normalize_arvs.sql`), is about a quarter of the whole summary's time, and searching the
  packed text, that function included, more than half. Made-up visits are light and alike, with no
  laboratory rows in E1; the shares on real data are not known. Shown in
  `docs/reports/steps/extraction-e1.md` and `extraction-e2.md`.
- **An observation on laboratory rows:** `flat_obs.visit_id` on a row with no visit record depends on
  what else is packed with it (`flat_tables/flat_obs_v1.3.sql`; line not recorded): 9,604 rows
  differed between rounds and a build from nothing. No harm was seen. By reading, the numbers start
  again at every run, so one already used could be given out; that was not looked for. Whether
  anything at AMPATH reads this column on those rows is not known. Shown in
  `docs/reports/steps/extraction-e2.md`.
