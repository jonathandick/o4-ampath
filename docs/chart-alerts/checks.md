# The checks for the chart's alerts, first slice

27 Dec 2026. **48 checks. All 48 are off the pending list, which is empty.** 7 more need no site and pass.

- **On a started site,** the builder's runs: 45 green first; then the last three seen green twice and taken off (`ca5-the-rest` and `ca10-may-only-read`, which had been wrong and were corrected, [below](#two-checks-corrected-after-the-build), and `ca3-above`). What is said further down of what was not run on the real site is of the checks' own sittings, before that.

The checks were written from [the design](../design/chart-from-the-replica.md) (part 8's ten scenarios as corrected, part 2's interface, part 3's list and guard, the mockups) and from [the reminders page](../reports/ampath-predefined-reminders.md), before anything was built. No code of ours was there to read, and AMPATH's report server repository was not opened. Every patient is made up.

**The corrected scenarios are approved** (27 December 2026, the decisions page). They were not when these checks were written, and two choices of the project owner were open. Both answers are the values the checks already had, so no check was changed; one, `ca3-above`, was added for the grey line. **The project owner's answers of 27 December 2026:** the corrected wording is approved; both reminders are shown; the notice is one plain grey line on the chart, above AMPATH's reminders. Each is still one constant in `checks/chart-alerts/choices.ts`, and nothing else there says either answer.

## Running them

| Command                        | What it does                                                                                                                                | Ends with                                                                         |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `./check chart-alerts`         | The guard, the types, the 7 checks that need no site, and every check no longer pending. Names the pending ones at the end, with the reason | 0 all passed and none pending; 1 something red; **2 all passed and some pending** |
| `./check chart-alerts pending` | Exactly the pending ones, on the site that `./start` and `reports/chart.sh` brought up                                                      | 1 while any is red                                                                |

- **The list is `checks/chart-alerts/pending.json`.** The builder deletes an entry when its work is in, and changes nothing else in `checks/chart-alerts/`. A check that seems wrong is reported.
- **Plain `./check` does not run these.** It says so in its last line. When the list is empty, somebody who is not the builder should add them to it.
- **Some checks disturb the running demonstration for a moment, and put it back.** They stop, restart or hold still the stand-in or the replica. They also set the summary table or the copy's time aside under another name while a changed copy stands in its place. A run that is cut off is mended by the next check that touches the table; `reports/chart.sh` also mends it. Do not run two at once.

## The two choices

| Choice                                                             | Set now to                         | Checks that depend on it                                                                                                                                                                                                                                                                    |
| ------------------------------------------------------------------ | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Where the screen says "made up" and how old the copy is         | `a grey line on the chart` (way A) | Six: `ca3-said`, `ca3-not-a-reminder`, `ca3-above`, `ca6-said`, `ca7-no-table-said`, `ca7-no-visit-said`                                                                                                                                                                                    |
| 2. Which reminders are worked out here: two, or the blue one alone | both                               | Every check that names what a patient is given, through one function: all of `ca1-`, `ca2-` and `ca6-` but `ca2-T`, `ca2-lines-T`, `ca2-own-evidence` and `ca2-no-cervical`; and `ca3-not-a-reminder`, `ca3-above`, `ca4-nothing-of-ours`, `ca4-marked`, `ca4-withheld`, `ca4-what-this-is` |

**What the other answers do, tried on a throwaway site** (below):

- **One reminder:** one line of `choices.ts` taken out; the 22 checks tried, of scenarios 1 to 4, were green with a stand-in that shows one.
- **The site's bar (way B):** the word on one line changed; `ca3-said`, `ca3-not-a-reminder`, `ca3-basis` and `ca6-said` were green with the words in the bar. `ca7-no-visit-said` was red, and would have to be: the bar cannot speak of one patient, so that sentence of scenario 7 would go.
- **The "What this is" page only (way C):** `ca3-said` and `ca7-no-visit-said` red. That page is made when the site is built and the copy is taken later, so as it is made today it cannot say "copy taken at 09:10".

## Each scenario and its checks

"Chart" means looked at in a browser. The others ask the stand-in's address directly, with the login cookie.

### 1. AMPATH's own reminders, in AMPATH's words and colours (5)

| Check         | What it holds                                                                                                                                                                   |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ca1-answer`  | Patient A is given the two titles, messages and types, letter for letter, in AMPATH's order, and nothing else                                                                   |
| `ca1-lines`   | Chart: everything AMPATH's module writes there, read whole, is those two lines. They are in the upper half. The chart asked the site's own address, with the browser's own date |
| `ca1-pop-ups` | Chart: the same two, bottom right, gone by themselves within 20 seconds; the lines stay                                                                                         |
| `ca1-colours` | Chart: background and words of each line and pop-up, the dark red pop-up with white words among them                                                                            |
| `ca1-close`   | Chart: the "x" closes its own line only                                                                                                                                         |

### 2. The neighbours differ as AMPATH's rules say (13)

| Check               | What it holds                                                                                                                                               |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ca2-neighbours`    | C (a man of 45) and H (a woman of 31, pregnant) have the red one and not the blue one                                                                       |
| `ca2-T`             | T (a man of 30 on TPT) has none, although the copy has a visit of his                                                                                       |
| `ca2-the-rest`      | B, D, E, F, I to N as the design's table has them                                                                                                           |
| `ca2-lines-C-H`     | Chart: C and H                                                                                                                                              |
| `ca2-lines-T`       | Chart: T has no line, no pop-up, no error, and nothing says "no reminder"                                                                                   |
| `ca2-any-day`       | The same today, tomorrow, and 31 and 200 days on; nothing for a day in 2001                                                                                 |
| `ca2-by-the-rule`   | A's blue reminder goes when her own row says pregnant, means to be, or has a method; not for "none" (1107)                                                  |
| `ca2-guard`         | On TPT with the start date lost: the red one is left out and nothing else changes                                                                           |
| `ca2-hidden-status` | The seven care statuses give an empty list; another status hides nothing                                                                                    |
| `ca2-others-rows`   | **Another patient's row.** Everybody else's rows are changed and A's answer stays; A's rows are changed and nobody else's answer moves                      |
| `ca2-all-at-once`   | **Another patient's row.** 42 questions at the same moment, each answered with that patient's own                                                           |
| `ca2-own-evidence`  | **Another patient's row.** The newest visit named, and the visit of each fact, are that patient's in the record; a laboratory row is not taken for a visit  |
| `ca2-no-cervical`   | **Another patient's row.** The cervical screening reminder, whose query AMPATH does not hold to the patient, is given to nobody and its program is not kept |

### 3. Every chart says what its reminders rest on (4)

| Check                | What it holds                                                                                               |
| -------------------- | ----------------------------------------------------------------------------------------------------------- |
| `ca3-basis`          | The answer names its table, when the copy was taken and built, the day asked and the state                  |
| `ca3-said`           | Chart, choice 1: "made up", "stand-in" and the hour of the copy, for A, C, T and a patient with no visit    |
| `ca3-not-a-reminder` | Chart, choice 1: it is outside AMPATH's lines and pop-ups; the grey line is grey and has no button          |
| `ca3-above`          | Chart, choice 1: it stands once, above AMPATH's lines, and nothing in it is bold but the age of an old copy |

### 4. Nobody could take it for AMPATH's server (5)

| Check                 | What it holds                                                                                                                                                 |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ca4-nothing-of-ours` | For all nineteen patients, every reminder is one of the two, word for word, with its source; **no wording of ours among them**, none twice, in AMPATH's order |
| `ca4-marked`          | Every answer has the header, refusals too; a success says stand-in, made up, not AMPATH                                                                       |
| `ca4-withheld`        | What is held back is one of AMPATH's 25, has a reason, and is not among the reminders; no query text is sent                                                  |
| `ca4-what-this-is`    | The page names all 25: two worked out, 23 not and why; and what a chart without a line means                                                                  |
| `ca4-copied-files`    | The three copied files match the fingerprints in `SOURCE.md`, which names repository and commit                                                               |

### 5. The stand-in is not answering (2)

| Check          | What it holds                                                                                        |
| -------------- | ---------------------------------------------------------------------------------------------------- |
| `ca5-notice`   | Chart, stand-in stopped: AMPATH's module's own notice, once; no reminder; nothing says "no reminder" |
| `ca5-the-rest` | Chart, stand-in stopped, a visit under way for A: vitals, the list of forms and the visits are there |

### 6. An old copy (3)

| Check                | What it holds                                                                                                     |
| -------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `ca6-same-reminders` | From a copy three days old A, C and T are given the same; the answer's state is "older than a day"                |
| `ca6-a-day`          | 23 hours is fresh, 25 hours is older than a day                                                                   |
| `ca6-said`           | Chart, choice 1: "3 days", and that what was saved since is not counted; AMPATH's lines and pop-ups are as before |

### 7. No table is not "no reminder" (9)

| Check                 | What it holds                                                                                                    |
| --------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `ca7-no-table`        | No table: status 500 for every patient, no list, no query text; and it answers again once there is a table       |
| `ca7-starts-without`  | The stand-in, restarted with no table, starts and answers 500                                                    |
| `ca7-replica-stopped` | The replica stopped: 500                                                                                         |
| `ca7-never-hangs`     | The replica held still, so that it takes the question and never answers: **500 within 20 seconds, never a hang** |
| `ca7-no-table-notice` | Chart, no table: the module's own notice once, no reminder                                                       |
| `ca7-no-table-said`   | Chart, choice 1: "No copy of the record has been taken"                                                          |
| `ca7-no-visit`        | The site's patient with no HIV visit: an empty list, status 200, and the answer's state says why                 |
| `ca7-no-visit-chart`  | Chart: no line, no pop-up, no error                                                                              |
| `ca7-no-visit-said`   | Chart, choice 1: the place says that the copy has no HIV visit for them, and does not say it of A                |

### 8, 9 and 10. Who is answered, what is answered, and only reading (3, 2, 2)

| Check                 | What it holds                                                                                                                                                    |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ca8-not-logged-in`   | No cookie, or a made-up one: 401, and A is answered exactly as a patient who does not exist                                                                      |
| `ca8-may-not`         | A user with no role: 403, and nothing of A                                                                                                                       |
| `ca8-nobody`          | A patient who does not exist: 404 and not an empty list                                                                                                          |
| `ca9-other-addresses` | Clinical notes and four more: 404 with the sentence, never an empty list; something sent is refused                                                              |
| `ca9-not-a-date`      | No identifier, no day, or a piece of a query in their place: 400                                                                                                 |
| `ca10-writes-nothing` | A sum over every table of the replica, and over nine tables of the record, is the same after every kind of question                                              |
| `ca10-may-only-read`  | The stand-in's login may read the tables AMPATH's query names, in three named databases, and the copy's time; of the person table five columns; and nothing more |

### The mockups' states

| State | Held by                                                            | State | Held by                                                   |
| ----- | ------------------------------------------------------------------ | ----- | --------------------------------------------------------- |
| 1     | `ca1-` all five                                                    | 5     | `ca6-said`                                                |
| 2     | `ca4-withheld`, `ca4-nothing-of-ours`: the green line is not there | 5b    | `ca7-no-table-notice`, `ca7-no-table-said`                |
| 3     | `ca2-lines-C-H`, `ca2-lines-T`                                     | 5c    | `ca7-no-visit-chart`, `ca7-no-visit-said`                 |
| 4     | `ca5-notice`, `ca5-the-rest`                                       | Q     | `choices.ts`; state 6 is the second slice and is not held |

### The seven that run today

W1 to W3 hold the 25 titles, their types and order, three messages and the colours to the reminders page. W4 holds scenario 1's words and the ten scenarios' openings to the design. W5 holds every reminder drawn in the mockups. W6 holds choice 2 to AMPATH's titles. W7 holds the pending list to checks that exist. **If the owner's approval changes a word, W4 or W5 turns red first.**

## What was seen red, and what was not

**All 48 were seen red and green.** What follows is of the 47 written first; `ca3-above` came after the owner's answers and is spoken of below the table. The site could not be built here: its foundation is a private repository outside this sitting's reach. So they were run from a copy of this repository, outside it, against an imitation of the site, its login and its chart, with a real MySQL 8.0.46 as the replica. All of it is deleted. **No check has been run on the real site, on the real chart, or with AMPATH's real module.**

| Tried against                                                                              | Result                                                                                                                                                                 |
| ------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The site as it stands today: no made-up patient A to T, no stand-in, no replica, no module | 47 red. 40 of them say only that `reports/chart.sh` has not made the patients                                                                                          |
| The same with the patients there                                                           | 47 red, each for the reason beside it on the pending list: no list of reminders, no service to ask or stop, no line on the chart, a refusal that is not the stand-in's |
| A crude but right stand-in and chart                                                       | 47 green                                                                                                                                                               |
| The same with one fault at a time                                                          | Every check red for at least one fault that its words name (the table below)                                                                                           |

`ca3-above` was tried on a second, smaller imitation of the chart. It was green with a right line, over a new copy and an old one. It was red with nothing answering, and for each of five faults: no line, the line below AMPATH's, the line twice, a bold word over a new copy, and the age of an old copy not bold.

The seven that run today are green. W7 was seen red, for an entry with no check. W1 to W6 were each seen red for one word or colour changed in the page, the design, the mockups or `choices.ts`.

## Faults to plant in the real thing, for a later sitting

The stand-in and the chart they were tried on here were crude and are gone. The planting is still to be done on what is built.

55 were tried in this sitting, one at a time, and every one was seen by at least one check. Two checks missed a fault they were tried on, and another saw it: `ca2-neighbours` missed 14, and `ca3-said` missed 19.

| #   | The fault                                                                | Seen by                                                      |
| --- | ------------------------------------------------------------------------ | ------------------------------------------------------------ |
| 1   | "(demonstration rule)" added to each message                             | `ca1-answer`, `ca1-lines`, `ca4-nothing-of-ours`             |
| 2   | "client" mended to "patient"                                             | `ca1-answer`, `ca4-nothing-of-ours`                          |
| 3   | The blue reminder first                                                  | `ca1-answer`, `ca1-lines`                                    |
| 4   | The blue reminder sent as `warning`                                      | `ca1-answer`, `ca1-colours`                                  |
| 5   | A line of ours, "What these reminders rest on", among the reminders      | `ca1-lines`, `ca2-T`, `ca4-nothing-of-ours`                  |
| 6   | "No reminder for this patient" where there is none                       | `ca2-T`, `ca2-lines-T`, `ca7-no-visit`, `ca7-no-visit-chart` |
| 7   | The list of what is worked out here not applied                          | `ca2-the-rest`, `ca4-nothing-of-ours`                        |
| 8   | The red pop-up in the colours of its line                                | `ca1-colours`                                                |
| 9   | Pop-ups that do not go                                                   | `ca1-pop-ups`                                                |
| 10  | The "x" closes every line                                                | `ca1-close`                                                  |
| 11  | Pregnancy not read                                                       | `ca2-neighbours`, `ca2-lines-C-H`, `ca2-by-the-rule`         |
| 12  | No guard on the TPT reminder                                             | `ca2-guard`                                                  |
| 13  | The hidden care statuses not applied                                     | `ca2-hidden-status`                                          |
| 14  | **The newest row of any patient answers** (the cervical screening fault) | `ca2-others-rows`, `ca2-own-evidence`                        |
| 15  | **One patient's row kept in a place all questions share**                | `ca2-all-at-once`                                            |
| 16  | A laboratory row taken for the newest visit                              | `ca2-own-evidence`                                           |
| 17  | Nothing shown for a day more than a month on                             | `ca2-any-day`                                                |
| 18  | The copy's time without its time zone                                    | `ca3-basis`                                                  |
| 19  | The copy dated by the build                                              | `ca3-basis`                                                  |
| 20  | Nothing said in the place chosen                                         | `ca3-said`, `ca7-no-visit-said`                              |
| 21  | The grey line put among AMPATH's lines                                   | `ca3-said`, `ca3-not-a-reminder`, `ca1-lines`                |
| 22  | The grey line in light blue                                              | `ca3-not-a-reminder`                                         |
| 23  | A reminder without its file and commit                                   | `ca4-nothing-of-ours`                                        |
| 24  | Refusals not marked                                                      | `ca4-marked`                                                 |
| 25  | A reminder held back and not named                                       | `ca4-withheld`                                               |
| 26  | The query's text in the answer                                           | `ca4-withheld`                                               |
| 27  | "What this is" says nothing of the reminders                             | `ca4-what-this-is`                                           |
| 28  | "What this is" does not say what a chart without a line means            | `ca4-what-this-is`                                           |
| 29  | Two notices                                                              | `ca5-notice`, `ca7-no-table-notice`                          |
| 30  | A failure that says nothing                                              | `ca5-notice`                                                 |
| 31  | A failure shown as "No reminders"                                        | `ca5-notice`, `ca7-no-table-notice`                          |
| 32  | The chart breaks with the stand-in stopped                               | `ca5-the-rest`                                               |
| 33  | A yellow line of ours over an old copy                                   | `ca6-same-reminders`, `ca6-said`                             |
| 34  | Reminders hidden when the copy is old                                    | `ca6-same-reminders`                                         |
| 35  | An old copy called fresh                                                 | `ca6-same-reminders`, `ca6-a-day`                            |
| 36  | The age not said in the place chosen                                     | `ca6-said`                                                   |
| 37  | **No table answered with an empty list**                                 | `ca7-no-table`, `ca7-replica-stopped`                        |
| 38  | The query's text in a failure                                            | `ca7-no-table`                                               |
| 39  | **No table never answered**                                              | `ca7-no-table`                                               |
| 40  | The stand-in stops when there is no table at its start                   | `ca7-starts-without`                                         |
| 41  | **No limit on how long the replica is waited for**                       | `ca7-never-hangs`                                            |
| 42  | Nothing said when no copy was taken                                      | `ca7-no-table-said`                                          |
| 43  | Nothing said when the copy has no visit                                  | `ca7-no-visit-said`                                          |
| 44  | No question to the record: anybody is answered                           | `ca8-not-logged-in`, `ca8-may-not`, `ca8-nobody`             |
| 45  | "Not logged in" names the patient if there is one                        | `ca8-not-logged-in`                                          |
| 46  | "May not" answered as "not logged in"                                    | `ca8-may-not`                                                |
| 47  | A patient who does not exist given an empty list                         | `ca8-nobody`                                                 |
| 48  | An unknown address given an empty success                                | `ca9-other-addresses`                                        |
| 49  | Identifier and date not checked                                          | `ca9-not-a-date`                                             |
| 50  | A note of each question written to the replica                           | `ca10-writes-nothing`                                        |
| 51  | The login may add rows                                                   | `ca10-may-only-read`                                         |
| 52  | The login may read all of `etl`                                          | `ca10-may-only-read`                                         |
| 53  | The login may read the whole person table                                | `ca10-may-only-read`                                         |
| 54  | One line added to a copied file                                          | `ca4-copied-files`                                           |
| 55  | The cervical screening program copied too                                | `ca2-no-cervical`                                            |

Not tried here and worth trying:

- The list `worked-out-here.json` with a title misspelt, so that a reminder silently never shows.
- The stand-in counting care status from the newest row of any kind and not from the visit.
- A new version of AMPATH's module, with another word for its colour or its notice.
- `reports/chart.sh` cut off half way.

## Two checks corrected after the build

The builder reported both as wrong in the check, and left them alone. Judged from the design and from AMPATH's unedited query, both reports are right.

| Check                | What was wrong                                                                                                                                                                                 | What it does now                                                                                                                                                                                                                                                                                         |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ca10-may-only-read` | It allowed two databases, `etl` and `amrs`. That was read into the design; the design says "the tables that stand empty for AMPATH's query", and the query names one in a third, `predictions` | It allows three databases by name, and in them only the tables that AMPATH's kept query names, and `etl.o4_copy`. It is stricter than before in three ways: a table the query does not name is refused, a column of the person table beyond the five is refused, and so is a right that may be handed on |
| `ca5-the-rest`       | It opened "Clinical forms" for patient A, who has no visit under way. The chart then asks for a visit and lists nothing, with the stand-in or without it                                       | It starts a visit for A by request, as the site's scenarios 6 to 10 do, and takes it away again. What it asserts is unchanged: vitals, more than five forms, her visit's form                                                                                                                            |

**Tried on a throwaway, since deleted.** The rights were tried on a real MySQL 8.0.46 made by the slice's own `reports/chart/beside-the-summary.sql`, and the chart on a small imitation that asks for a visit as the real one does. Each check was green with a right answer. The old `ca5-the-rest` was red on that same right chart. **Not run: the real site,** which cannot be built here.

| Planted                                                    | Seen by              |
| ---------------------------------------------------------- | -------------------- |
| The login may add rows to the summary                      | `ca10-may-only-read` |
| It may delete rows of `predictions`                        | `ca10-may-only-read` |
| It may read all of `predictions`, not the one table        | `ca10-may-only-read` |
| It may read a fourth database (the server's list of users) | `ca10-may-only-read` |
| It may read the table of names                             | `ca10-may-only-read` |
| It may read one more column of a person                    | `ca10-may-only-read` |
| It may read the whole person table                         | `ca10-may-only-read` |
| It may hand on a right it has                              | `ca10-may-only-read` |
| With the stand-in stopped, the vitals are gone             | `ca5-the-rest`       |
| With the stand-in stopped, the list of forms is gone       | `ca5-the-rest`       |
| With the stand-in stopped, the visits are gone             | `ca5-the-rest`       |

A twelfth trial was of the check itself: where the backend refuses to erase the visit, it is marked as deleted instead, and does not stay behind.

## What is not checked, and why

- **That the copied files are AMPATH's.** `ca4-copied-files` compares them with the fingerprints in `SOURCE.md`, and the builder writes both. Somebody else should compare them once with AMPATH's at `e2db4e4`.
- **A computer where `reports/chart.sh` was truly never run.** The checks set the two tables aside. On such a computer the stand-in's login does not exist either, since that command makes it. The fresh second run should open a chart before running the command.
- **The command `reports/chart.sh` itself:** the dates counted back, a second run on a later day, the comparison with "Patients I to N".
- **Patient G, who has died:** the design says "not known", and the ordinary search does not find him. The site's own five are held only to AMPATH's words, not to which of the two each should have.
- **Whether any of the site's own five has TPT on record in a form that AMPATH's programs cannot read** (the design's line 17). It must be settled by hand before the owner is shown the red reminder.
- **What the grey line says while the stand-in is stopped,** because nothing states it (question 4).
- **The edge of ten years, and of one year:** no made-up patient stands on it.
- The keyboard, a screen reader, a narrow screen, and how the colours read. They are AMPATH's and cannot change.
- Whether the backend's log ever holds the cookie, and whether the stand-in's own does.

## What was read into the design

| What the design leaves open                         | How the checks read it                                                                                                                                    |
| --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| How long "does not leave the chart waiting" is      | 20 seconds (`PATIENCE` in `stand-in.ts`)                                                                                                                  |
| How the made-up patients are found                  | By name: "Synthetic … A", as the record-maker names the fourteen. T is looked for in the same way, as "Synthetic … T"                                     |
| The columns of `etl.o4_copy`                        | Not named in the design. The checks move every date-and-time column of it. A time kept as text would stop `ca6-` with a sentence that says so             |
| The form of `copyTakenAt`                           | An instant with its time zone, so that it means the same in every browser                                                                                 |
| The replica's administrator password                | Taken from the container's own setting, `MYSQL_ROOT_PASSWORD`                                                                                             |
| Where AMPATH's lines are on the page                | Inside what the framework marks with the module's two own names, `patient-banner-reminders` and `patient-chart-reminders` (read in the published package) |
| "Is a date"                                         | 30 February is not one                                                                                                                                    |
| "Every answer" carries the mark                     | The header on refusals and failures too; the `o4` block on successes only                                                                                 |
| "Lists which are withheld and why" ("What this is") | All 23 others are named, each with a reason in its line or its heading, and `CD4 Reminder` with one of its own                                            |
| A fact's `visitDate`                                | A fact of the person, such as the birth date, has none. Each reminder has at least one fact of a visit                                                    |
| `ca4-withheld` for whom                             | At least one made-up patient; not which (question 2)                                                                                                      |

## Questions

_Questions 2 to 5 were settled by the builder of the slice: [the design](../design/chart-from-the-replica.md), after part 8. Question 1 stands as it was asked unless the decisions page says otherwise._

### For the owner

1. **Must the grey line say "stand-in"?** Scenarios 3 and 4 say that it says so. The mockups' line says only "Demonstration, made-up data. Reminders from a copy of the record taken today at 09:10 …". The checks follow the scenarios, so a line built word for word from the mockup is red. Either the mockup gains a word, such as "Demonstration on a stand-in server, made-up data", or the scenarios lose one.

### For the architect

2. **For whom is `CD4 Reminder` withheld at the site?** The design and mockup state 2 say patient A. That was seen on the reports' replica. The reminder turns on by `arv_start_date`, and [the tried assumptions](../design/chart-from-the-replica/assumptions-tried.md) found that at the site it is B who has that date and A who has none. So at the site A may have no third reminder and B may. Is the sentence about A to be corrected?
3. **How does the grey line learn what it says when there is no table?** The reminders' answer is then a 500. The design says that the line needs "one more question to the stand-in", and also that the stand-in answers one path in this slice and refuses every other. For example, on a computer with no copy the line should say "No copy of the record has been taken". From which address does it learn that? The checks look only at the screen.
4. **What does the grey line say when the stand-in is stopped?** Mockup state 4 has no grey line at all. Is that meant, or was the picture simply not drawn again?
5. **Which reminders carry an action?** The reminders page says "three messages carry one (6, 9 and 14)", and its own sections put them on 7, 10 and 15. Number 6 is the TPT reminder of this slice. The checks do not hold either way.

## Time

By this computer's clock (UTC, 27 Dec 2026): begun 18:35:47; the last full run ended at about 18:58:30; first pushed at 19:00:22; then main was merged, this page brought to the owner's answers, and `ca3-above` added by about 19:06. The limit was 75 minutes. At 18:59:47 an outside server's clock agreed to the second. The two corrections: 19:32:49 to about 19:38. No figure of cost is shown to this sitting.
