# Fresh second run of ceb5d63, 23 Dec 2026

A session that wrote none of this ran commit `ceb5d633b5ba90412d31acf9159742913227ac64`
(foundation at `0edecd5`) from a new clone, on a Linux computer in the cloud, and used it in a
browser (Chromium, 1366 by 850) as a nurse. Made-up data only. Nothing was mended. Times are UTC.

## In short

- `./start` from no images and no volumes was Ready. `./check` had no red.
- The foundation's `check:quick` was red: the `forms` step, one test, `s5-4f`.
- By hand, things no check catches: the "saved" message is out of view; an open chart reloaded
  with the server stopped still says "The server is starting" after 60 seconds; after the server
  restarted, "Look and save" could not look and did not say to log in again.
- **A Mac was not tried.**

## The runs

| What | When | Exit | Result |
| --- | --- | --- | --- |
| New clone with submodules | 20:26, 3 s | 0 | At ceb5d63, foundation checked out |
| `./start` from nothing | 20:26:58 to 20:33:41, 403 s | 0 | "Ready. It took 403 seconds." |
| `./start status`, `/o4-version` | 20:33 | 0 | The same commit and foundation, no uncommitted changes |
| `./check` | 20:33:47 to 20:39:23, 336 s | 0 | 53 of 53 scenario checks green; no red |
| `./check guard` | 20:39 | 0 | Nothing refused (204 files, 125 form files, 17 commits) |
| `./check clean-start` | 20:39:26 to 20:40:15, 49 s | 0 | 1 of 1 green. The images were there already |
| `./check quick` | 20:40 | 0 | Everything it ran passed |
| Foundation `npm run check:quick` | 20:40:26 to 21:00:35, 1209 s | **1** | **Red** |

In `check:quick`, the steps backend, fast, rules, install, build, one-build and smoke passed and
`forms` failed: 602 tests passed and 1 failed, `s5-4f-date-rules-of-open-forms` (two date rules
of "POC ANC Return Visit Form v1.0" with an empty date). The forms screen suite passed 277. It
took 20 min 8 s against its own budget of 10 minutes. The `rules` step also printed one failing
test (`pipeline.planPiece is not a function`) and was still marked passed; why was not looked into.

## The README's steps, followed here

- **Steps 1 to 3 (Apple's tools, `gh`, sign-in) could not be followed here.** `gh auth status`
  exit 1 (the token is reported invalid), `gh repo view` exit 1 (this network refuses it). The
  private foundation was fetched through the session's own read access instead.
- Step 4, the clone: as written, exit 0.
- Step 5, `lsof`: printed nothing (exit 1), as the README says it should.
- Step 6, `./start`: needed something the README does not say, for this network only:
  `O4_AMPATH_BUILD_OPTIONS="--network=host --build-arg HTTPS_PROXY --build-arg https_proxy
  --build-arg NO_PROXY --secret id=extra_ca,src=<the network's certificate>"`, and the Docker
  daemon started by hand. A start without these options was not tried.
- Step 7: as written.
- **One sentence of the README is wrong in its words:** the triage "MUAC (cm)" box does not
  refuse a number under 60. The box takes it; the server then refuses the whole form at Save.

## By hand, as a nurse

| Step | What happened | What a clinician would notice |
| --- | --- | --- |
| Log in | Line and login shown | After the nurse changed to French, this browser's login page was still French on a later visit (seen once) |
| Choose a clinic | Only "Mto Clinic (made up)" and "Kilima Health Centre (made up)" ([picture](second-run-ceb5d63/01-clinics.png)) | Inside the forms the facility list still offers "Site 1" to "Site 50" and wards, and the provider list "UNKNOWN - Unknown Provider" and "admin - Super User" |
| Find a patient | "Sample" lists the five | Wanjiru's summary says no vital signs, conditions or medicines, although her visits record weight, blood pressure and antiretrovirals |
| Adult return form, by keyboard | Saved: "87 answers recorded, 2 of them calculated. 2 diagnoses." Answers were chosen by keyboard; the period date was typed after a click into its box, and the return date set with "+90 days" | The form held the save for missing answers, naming the count. Dates read month/day/year in this browser |
| After Save | The form greys, then closes within a few seconds ([picture](second-run-ceb5d63/05-after-save.png)) | **The "saved" message is above the visible part of the form. It was read from the page, never seen on screen.** The same was true of triage |
| Edit it | Opened with its answers; weight 63 to 64; "1 answer changed: Weight (Kg), 63 to 64. Every other answer is as it was." | A good message, placed as above |
| Words in the form | | "ast_test is empty" on the return form; "heightForBMI is empty", "respRate is empty", "tewsScore is empty" on triage. "Last triage:" heads answers that came from the last return visit |
| Triage | Opened. With "27" in "MUAC (cm)": "Not saved. Nothing was recorded", "27 is outside the dictionary's limits, 60 to 450" ([picture](second-run-ceb5d63/08-arm-refused.png)). With the box empty it saved, 12 answers | The limits are millimetres under a "cm" label. The message has "::" in it and its second part overlaps the red box |
| Diagnosis, English | "mal": **Malaria** first. "dia": **Diabetes mellitus** first. "tub": **"Malignant Neoplasm of Auditory Tube, Middle Ear and Mastoid Air Cells"** first ([picture](second-run-ceb5d63/02-search-english.png)) | Three letters of "tuberculosis" do not put tuberculosis first |
| Diagnosis, nurse changed to French | "pal": **Paludisme** first; "dia": **Diabète mellitus** first. Results came in French ([picture](second-run-ceb5d63/03-search-french.png)) | The nurse's language does come first; the form's questions stay English |
| Two diagnoses | Malaria, then Diabetes mellitus ([picture](second-run-ceb5d63/04-two-diagnoses.png)). Reopened three times: **Malaria, Diabetes mellitus** each time | Nothing |
| "Prescribe drug" | Appears after a comorbid illness is chosen. A greyed button "Prescribe Drug" and "Not available from this form. Use the patient's chart; nothing is saved here." A click did nothing and sent nothing ([picture](second-run-ceb5d63/06-prescribe.png)) | Clear |
| A refused form | "POC Telecare Form v1.4": "This form cannot be opened yet", the forms engine's three reasons and "14 of the concepts" ([picture](second-run-ceb5d63/09-refused-form.png)). "Cancer Screening": 59 concepts missing. Both match "What this is" | Readable. "Concepts" and "forms engine" are builders' words |
| The old form view | No "(AMPATH test data)" or "stand-in" on any line of the visit opened (28 Mar) ([picture](second-run-ceb5d63/07-old-view.png)) | Many names and answers end in a small raised "·" ("NO ·", "TEMPERATURE (C) ·"). It reads as a stray dot or a list mark; nothing on the screen or on "What this is" says what it means, only the README. Capitals, no clinical order, and a date as "March 23, 2026, 12:00:00 AM UTC" |
| Server stopped, login page | "The OpenMRS server is not answering." and how to type `./start`, in 0.1 s after loading ([picture](second-run-ceb5d63/11-login-no-server.png)) | Good |
| Server stopped, open chart reloaded | Boxes say "Error 502: Bad Gateway", and over them **"The server is starting … OpenMRS will open automatically"**, still so at 60 s ([picture](second-run-ceb5d63/12-chart-no-server-60s.png)) | **Untrue, and it never says the server is not answering.** Check 11c looks at the login page only |
| Server stopped, Save pressed | "Saving…", after 5.1 s "No answer came from the server. It is not known whether the form was recorded. Your answers are still here." and a "Look and save" button ([picture](second-run-ceb5d63/10-save-no-server.png)) | Honest, but the words are above the visible part; only the new button shows |
| Server back, "Look and save" | "The look could not be made, so nothing has been sent again. Do not save again yet." Nothing was sent | **The restart had ended the login and nothing says so.** "Save" still sits beside it |

Not a clinical step, but seen: the adult initial form **opens**, as the README says. The title of
check 10a still calls it "refused today"; the check moves on to another refused form, so its
green line reads as if the adult initial form were refused.

## What a person with a Mac would trip on, in order

From the README and the scripts. **None of this was run on a Mac.**

1. Docker Desktop: the right download for the chip, and left running. The test server's two
   images are published for both Intel and Apple chips; whether their saved data starts cleanly
   on an Apple chip was not seen.
2. Signing Terminal in to GitHub with access to the private foundation. Still the likeliest stop,
   and it could not be tried here.
3. Disk. Here `docker system df` showed 7.8 GB of images, 4.9 GB of build cache and 1.7 GB of
   volumes (they may share some), so "about 10 GB" may be short.
4. Port 8050 taken: the README covers it.
5. A first start longer than the 7 minutes measured here.
6. Coming back another day: a new Terminal window starts outside the folder, and the README says
   `cd o4-ampath` only once. `./start` and `./stop` then answer "No such file or directory".
7. `./check` needs Node, which "Run it" does not say. `./start` does not.
8. After Docker or the server restarts, an open page must be logged in again.

## Not seen

- A Mac; the README's GitHub sign-in steps; a start without the proxy options.
- Screen readers. Another browser. A phone or tablet width.
- The pictures are of the visible window; whether a nurse who scrolls finds each message was not
  judged. Whether the refusal after the arm circumference was in view before scrolling: not seen.
- Otieno's, Achieng's, Kiprop's and Njeri's charts by hand.
- The clinical content.

## A note on the record itself

`./start` says "This commit HAS had its fresh second run" for any commit that has a line in
`checks/second-runs.txt`, whatever the line says, red included. And a copy that differs from
ceb5d63 in anything but that file, this page included, will still say it has not.
