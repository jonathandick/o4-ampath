# The twelve untried assumptions, tried

**9 true, 2 false, 1 untried.** False: line 4 (the fourteen cannot be made on the site's backend by the script as it stands) and line 9 (viral load and CD4 results do not reach the table). Untried: line 12 (the MySQL image on an Apple-chip computer). Both false ones have a small way through, tried here. **Four more things the design says turned out not to be so,** though no line asked about them: they are under "Beyond the twelve", and two of them touch the acceptance scenarios.

25 Dec 2026. Step A of [the design](../chart-from-the-replica.md), part 6. Everything below was run in this sitting unless it says "read". Made-up data only; no real patient's data was seen. No AMPATH server was contacted, AMPATH's report server repository was not opened, and AMPATH's programs ran unedited, fetched at `f2c02d9`. Nothing was built for the product. The design is not edited here.

**Where it ran.** The site and its test backend as `./start` brings them up, from main at `f5f3993`, on Linux with an Intel-type processor. Changes to scripts were made in a scratch copy of the repository and are named below as findings; none is kept. Lines 1 to 5 and 7 to 11 were run first, with the fourteen on their old dates. Then `./start-over`; then line 6, with one build of line 7 and the tables of lines 8 and 9 looked at again on the shifted dates. Then `./start-over` once more.

## The table

`A` stands for `http://localhost:8050/openmrs/ws/rest/v1`, and `P` for `5a3b1e00-0000-4000-8000-000000000001`, the first of the site's five patients.

| #   | Assumption                                                                        | What was asked                                                                                                                                                          | What came back                                                                                                                                                                                                                                                                               | Verdict                                                 |
| --- | --------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| 1   | The login cookie reaches the stand-in's path                                      | `curl -D - -u nurse:Nurse123 $A/session`. Then, in a browser, a chart on a scratch site whose web server passed `/openmrs/etl/` to a listener that says what reaches it | `Set-Cookie: JSESSIONID=…; Path=/openmrs; HttpOnly`. In the browser each question arrived with the cookie, and the backend, asked with that cookie, answered 200                                                                                                                             | **True**                                                |
| 2   | The backend tells "not logged in", "no such patient" and "may not see" apart      | `curl $A/patient/$P?v=custom:(uuid)` with the nurse's cookie; with none; with a made-up one; for an identifier that does not exist; as a user made with no role         | 200; 401; 401; 404; 403 ("logged in but doesn't have the relevant privilege: Get Patients"). With no cookie or no role, a patient that does not exist gives the same 401 or 403 as one that does                                                                                             | **True.** See the note on what 403 means                |
| 3   | The nurse may read every made-up patient                                          | The first request of line 2 for each of the five; later for each of the fourteen                                                                                        | 200 for all nineteen                                                                                                                                                                                                                                                                         | **True**                                                |
| 4   | The fourteen can be made on the site's backend without resetting it               | `OPENMRS_URL=http://localhost:8050/openmrs node reports/step-1a/make-records.mjs`, then `read-back.mjs`                                                                 | As the script stands: `STOPPED: the backend has no kind of visit called "Facility Visit"`, exit 1, no patient made. With the kind of visit changed: fourteen made in 7 seconds, 9 through the forms, `every fact read back is as the patients file says`, exit 0                             | **False as it stands;** true with one statement changed |
| 5   | Making them twice does no harm                                                    | Line 4 again, counting the backend's rows before and after                                                                                                              | `STOPPED: patient A is there already`, exit 1. Patients, visits, visit records, observations, concepts, forms and given-out identifiers: the same seven counts before and after                                                                                                              | **True.** But see "Run again on a later day"            |
| 6   | The fourteen can be made with every date shifted by the same number of days       | Line 4 on a fresh backend with a shift of 269 days, so that 31 March 2026 falls on 25 December 2026                                                                     | All fourteen, 9 through the forms, the read-back agreeing with every date moved by 269 days. No visit in the future. As of 25 December, A's return date is 30 days past and B's 31                                                                                                           | **True,** with the shift in days added to three files   |
| 7   | The site's tables copy to MySQL 5.7.44, and AMPATH's programs run there unchanged | `reports/2b.sh`, told to copy from the site's database                                                                                                                  | Exit 0. Both summaries and the monthly program to their end, both readings, and the second run over its own output. The newer summary has 25 rows: 16 for the fourteen and **9 for the site's five** (4, 2, 1, 2 and none). The page's answers: 14 of 14. The guard passes on all six builds | **True,** once the commands can be told the backend     |
| 8   | The table on MySQL has the columns the design names                               | `show columns from flat_hiv_summary_v15b`, and the named columns for all patients                                                                                       | 153 columns, the same names in the same order as the file. Absent, as the design says: `encounter_type_name`, `hpv`, `hpv_test_date`. I's two rows show 1 Jan 1900; H's 2 Jun 2025; L's the day of L's visit. `arv_start_date` differs between A and B                                       | **True**                                                |
| 9   | Viral load and CD4 results reach the table                                        | `vl_1` and `cd4_1` for the site's five                                                                                                                                  | Empty in all 9 rows. The record holds four results of each kind, for two patients                                                                                                                                                                                                            | **False.** With a change to our layer, a value in each  |
| 10  | A login can be limited to reading one table                                       | A login `chart_reader` with `select` on the summary table and on a one-row `etl.o4_copy`, then ten other things tried as that login                                     | Reads both. All ten refused: a table each of `etl`, `amrs`, `openmrs` and the server's own list of users; `update`, `delete`, `insert`, `create`, `drop`, and calling AMPATH's program                                                                                                       | **True**                                                |
| 11  | The reminders module builds on this site's list, unchanged                        | In a scratch copy: the module in `modules.json` and `package.json`, installed and built by `site/Dockerfile`                                                            | **It builds,** at the second try; the first was stopped by the lock step and not by the module. In a browser it asked `/openmrs/etl/patient/…/hiv-clinical-reminder/2026-12-25`, twice for one chart opened, and drew the answer as a banner and as pop-ups                                  | **True.** Not by the lock step the design names         |
| 12  | The replica's image runs on the owner's computer                                  | `docker buildx imagetools inspect mysql:5.7.44`; the same for 8.0.46                                                                                                    | 5.7.44 is published for **`linux/amd64` only**. 8.0.46 and 8.4 are published for `linux/amd64` and `linux/arm64`, and so are the site's backend and its database                                                                                                                             | **Untried:** no such computer here                      |

## The two false ones, and what the design must change

### Line 4: the kind of visit

The record-maker wants the backend's own kind of visit "Facility Visit". The site's loader (`test-backend/load.mjs`) retires every kind but the nineteen on its own list, so on this backend it is retired, and the script passes over retired kinds. Nothing else stopped it: the forms open, and the script adds by itself the three concepts of the antenatal form that were not there.

Two ways were tried, and both gave a read-back that agrees for all fourteen:

- **a kind the site offers, "Adult HIV Return Visit":** all nine forms take it, the paediatric and the antenatal among them;
- the retired "Facility Visit", asked for with `includeAll=true`: the backend takes it as well.

**The design must change:** step 2 must say that the record-maker is changed to be told its kind of visit. The first is recommended, since a chart that shows a kind the site has retired looks wrong. Option B of part 2 stands; the fallback, option A, is not needed.

### Line 9: the results are on other concepts

The site's loader writes its results on the backend's own concepts, `856AAAA…` and `5497AAAA…`. AMPATH's numbers 856 and 5497 belong in our pairs of numbers to AMPATH's own concepts, `a8982474-…` and `a8a8bb18-…`. So the layer shows the site's results under made-up numbers (9,000,202 and 9,000,229), and AMPATH's programs, which look for 856 and 5497, never meet them. The results themselves copy correctly.

**Tried:** in the scratch copy of `reports/step-1b/layer.mjs` the two backend concepts were given 856 and 5497, and AMPATH's two were given made-up numbers in their place (a number may stand for one concept only). Then every value arrives:

| Patient       | Newest `vl_1` | On          | Newest `cd4_1` | The one before (`vl_2`, `cd4_2`) |
| ------------- | ------------- | ----------- | -------------- | -------------------------------- |
| Site's first  | 40            | 26 Sep 2026 | 612            | 120, 488                         |
| Site's second | 18,400        | 26 Oct 2026 | 271            | 760, 352                         |

**The design must change:**

- Part 2 or step 2 must say how a result gets AMPATH's number at the site: either the layer pairs the two concepts, as tried, or the loader writes results on AMPATH's concepts, which was not tried. It is not needed for the first slice.
- **Rule 5 needs no new patients.** The site's first and second are already the pair that O and P were to be made for: 40 and 18,400. They are not twins, so the pair is weaker than O and P would be.
- Rule 5's block, "waits for the first look at how results reach the table", can go once the pairing is chosen. Whether the two columns depend on the patient before was still not looked at.

## Beyond the twelve: what else the design must change

**1. Run again on a later day, A turns on (part 4; scenario 2).** Part 4 says the pair stays right "until it is run again", and lets `reports/chart.sh` be run again at will. But the fourteen can be made once only (line 5), so a second run on a later day would take a new copy of the old records and count as of the new day: A would then be 31 or more days past and get the alert too. By reading and counting, not by waiting a day. The design must choose: `reports/chart.sh` begins from `./start-over` when the fourteen are there and were loaded on another day, and says that what was entered is lost; or it makes a new set each time under new identifiers. Within one day it can simply copy again. Scenario 2 holds as it is worded, since it speaks of the days after and not of a second run.

**2. Rule 3 would be wrong about every one of the site's own patients who has a visit.** `cur_arv_meds` is empty in all their rows, though each has a regimen on record: DTG/3TC/TDF, which has no number in the public 2020 export, so AMPATH's programs cannot read it. The chart would say "No ART regimen on record" of four patients who have one. Rule 3 is not in the first slice. Before it is shown, the design must either withhold it or say how a regimen with no public number is told from none. Rule 2 and rule 4 say nothing false of the five.

**3. A failure is shown once, not twice (part 1, "Faults that come with it"; mockup state 4).** With the listener stopped, the web server answered 502 to both questions at once (2 thousandths of a second, asked directly), and one notice stood on the screen: "Error Getting Reminders. An error occurred while fetching patient reminders". Seen about a second and a half after the second answer; whether another follows when it closes was not watched. Mockup state 4 should be looked at again. Scenario 5 is right as worded.

**4. A row of the table is not always a visit.** AMPATH's program gives a laboratory result a row of its own: kind 99999, `is_clinical_encounter` 0, the time 00:00, and as its visit record a number above 100,000,000 that no visit record has. With results reaching the table the site's first and second patients have one each; the first has one even without. So `newestVisitInTable`, `rows`, and any "visit record" given as evidence must be taken from rows with `is_clinical_encounter` 1, or from rows whose visit record exists. Rule 1 already reads only clinical rows.

## What the builder of the first slice must know

**About the site's replica (step 2).**

- **The commands must be told two things, not one:** which backend to copy from, and which replica to fill. The first is written into `reports/step-1b/db.mjs` (one place) and `reports/replica/server.sh` (one place for MySQL, one for MariaDB); reading it from a setting was enough for line 7. The second is written in the same two files and was not changed here: this sitting filled the reports' own replica, under its own name, and removed it.
- **That replica cannot serve the stand-in as it is.** It has no network and keeps its data in memory. The site's needs a service of its own, as part 2 says.
- **`reports/2b.sh` runs six builds; the chart needs one.** Copying and then one chain, the newer summary with the antenatal kind as 265 and no monthly program, took **7 seconds**. The script has no way to ask for one; in the scratch copy its last loop was replaced. Making the fourteen takes 7 seconds more. So the design's four minutes is far too much, unless `./start-over` is part of it.
- The newer summary is refused at its first call and runs at the second, as step 2b records. That is part of the recipe on the site's data too.
- **The build drops the database `etl` each time.** Whatever is in `etl.o4_copy` goes with it, so its row must be written after the build, with the time of the copy remembered from before. The login and its right to read the summary table live through it: it read the new table without being given anything again. For a moment in each run there is no table, and the stand-in must answer "no table" then and not fail.
- **The record-maker overwrites `reports/step-1a/records.json`,** a kept file that the reports' guard and comparison read. The site's run needs a list of its own.
- **It leaves two more forms on the chart's list,** "POC ANC Encounter Form v1.1 (AMPATH test data)" and "POC Pediatric Return Encounter Form v2.1 (AMPATH test data)": 31 forms offered where the site means 29. H's, J's and K's visits name them. By reading, the loader takes them off again at the next `./start`.
- It puts the fourteen at the first clinic it finds, which was Kilima Health Centre and not Mto Clinic.
- When it finds a patient there already it advises running `reports/1a.sh`, which resets the engine's backend and not the site's.
- **The shift in days** went into `patients.mjs`, `make-records.mjs` and `read-back.mjs`, birthdays included, so that ages stay as the page has them. Counted for every loading day to the end of 2029: true for all but K, who is a year too young on loading days from 29 February 2028 to 28 February 2029.
- G, who has died, is not found by the backend's ordinary patient search. The other thirteen are.

**About the stand-in (step 3).**

- Go by the backend's status and not by its words: a cookie it does not know gets 401 with a web page as its body, not JSON.
- **403 means "may not read patients at all".** This backend was not seen to hold any rule about one patient and one user, so the check proves that the user may read patients and that this one exists. Part 2's "would the record show this patient to this user" is true, and says less than it seems to.
- Today `/openmrs/etl/…` falls through to the backend and gets its 404, as the design read. One block in `site/nginx.conf`, before the backend's, was enough.
- **Count "whole days" to the start of the day,** as AMPATH's monthly program does. C, D and N have no return date and a visit at 10:00. As of 00:00 on the 25th, N's visit is 60 whole days back (off) and D's 61 (on). Counted to that evening, N's is 61 and N turns on.
- **The site's second patient stands at the edge too:** 30 days past on the day `./start` first loaded the data. If the copy is taken a day later, the alert shows for that patient, and rightly.
- The site's fifth patient has no HIV visit and no row: a ready example for state 5c and scenario 7.
- **A column can change without the patient's record changing.** On the reports' backend A has an `arv_start_date` and B none [read, the replica's page]; on the site's it is the other way round, because five other patients come first. When the results were given their numbers, the site's second patient's `arv_start_date` moved from 26 October to 28 July. Fault 2, seen on this data: keep it off the screen, as the design says.

**About the module (step 4). Every entry it took:**

- in `site/modules.json`, under `modules`: `"@ampath/esm-clinical-reminders-app": "4.0.0-next.7"`;
- in the same file, under `ownLibraries`: `"@ampath/esm-clinical-reminders-app": { "reason": "…", "libraries": {} }`;
- in `site/package.json`, the same name and version.

The build asked for nothing else, and gave one warning, as it does without the module.

- **The lock step refuses this site's list:** `needs a "release" file`. The site was never set up for it. What worked: `npm install --package-lock-only --ignore-scripts` in `site/`, which adds exactly one package to the lock, the module itself.
- **`site/not-locked-by-o3.json` must then be made again,** because it holds the lock file's fingerprint and, by reading, the build stops on another. This sitting called the lock step's last part by itself. The kept list also still names modules the site has left out, so the new one is shorter: that is not the reminders module's doing.
- The build itself took 25.5 seconds against 19.6 without the module, but other things were running at the time; the design's "under five seconds" is neither shown nor refuted.
- **The module's yellow is hard to read:** brown on gold (`#8a6d3b` on `#FFD700`), a contrast of about 3.5 to 1 by calculation, where 4.5 is the usual least for text of this size. It is AMPATH's own style and cannot be changed while the module is unchanged.

**About the computer (line 12).** `reports/replica/docker-compose.yml` already asks for `linux/amd64` by name. An Apple-chip computer would have to run it by imitating the other kind of processor. Docker Desktop offers that [from general knowledge, not tried], more slowly. Whether MySQL 5.7.44 starts and stays up that way is not known. If it does not, 8.0.46 has an image for that chip, and the crossing page found it free of fault 1; the programs were not run on it here.

## Put back, and not sure of

- **The test backend was put back with its own reset,** `./start-over`, which finished "Ready". Afterwards none of the fourteen and not the user with no role was on it, and its list of forms was the site's 29. The scratch replica, the scratch site and the listener are removed.
- **One try each,** except lines 4, 9 and 11, which had two.
- The browser was looked at with one patient, one width of screen and invented words from the listener, not with a stand-in.
- Making the fourteen was tried on a backend that nobody had worked on since `./start`.
- **Time.** By this computer's clock the sitting ran from 04:41 to 05:00 UTC, about twenty minutes. Unlike what other sittings found, no sign was seen of the clock standing still: the date in a public server's answer agreed with it to the second near the start (04:43:47) and at the push (04:58:53). No figure of cost is shown to this sitting.
