# Trial: AMPATH's public backend image as our test backend

Tried on 28 Dec 2026, on one cloud computer, with made-up data only. Nothing of AMPATH's was
contacted but its public downloads, and the server was cut off from the internet while it ran.
Everything started has been removed. No clinician has checked anything here.

## In five lines

1. **Does it start from public files alone? Yes.** No login was needed. It took 25 minutes the first time and 46 seconds after that. It holds no patients.
2. **What it brings:** AMPATH's own modules for the operating theatre, supply orders, eMAR and morgue, 52 of its 125 forms, its kinds of visit record and order, and 36,000 diagnosis names.
3. **What it lacks: the dictionary.** Only 651 of the 4,292 concepts AMPATH's forms name are in it. It also has one drug, no wards, and no clinic to log in at.
4. **What broke:** 84 of the forms engine's 159 backend checks failed (none fail on our present one), and 3 of 62 forms were saved and read back unchanged (42 on our present one). Much of this comes from the clock, missing concepts and one AMPATH module, not from the forms.
5. **Recommendation: keep it beside the present test backend, for the theatre and supply modules only.** Do not adopt it in the present one's place.

## The choices, and what each costs

| Choice                                                                  | What we gain                                                                                       | What it costs                                                                                                                                                              |
| ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Adopt it as the test backend                                            | One server, closer to AMPATH's                                                                     | The 84 failures to be settled one by one, a drug list and CIEL's concepts to be added, the eMAR fault to be got round, and a saved copy to be made to avoid the slow start |
| **Keep it beside the present one, for two or three modules** (our pick) | A real server behind the theatre and the two supply modules; a place to see AMPATH's own behaviour | 25 minutes for each fresh start, or a saved copy to keep up; about 2.5 GB of memory and a 1.7 GB image; made-up wards, supplies and staff to be written                    |
| Not worth it                                                            | Nothing to look after                                                                              | Those three modules stay out, and the two findings below would have been missed                                                                                            |

## Two findings that matter beyond this trial

**The engine expects the server's clock to be on UTC.** AMPATH's image and its public files set the
clock to Nairobi. For a form dated by day alone, the engine compares what the server holds with
midnight UTC (`engine/packages/forms/src/save/compare.ts`, line 184). On this server the right day
came back as midnight in Nairobi, and the engine called it "not what was sent". That is the only
complaint for 30 of the 62 forms. The form's screen uses the same comparison after a save, so a
clinician entering a form for an earlier day would probably be told, wrongly, that it was not saved
as sent. This was read in the code and not tried on the screen.

**Note, 28 December 2026.** This fault, and two related ones found after it, are since mended:
[the backend suite on Nairobi time](../forms/backend-on-nairobi-time.md). The finding and the figures
here are as the trial saw them.

**On this server, many saved forms could not be corrected.** 18 checks that change a saved form
ended in a server error. The server's log shows, each time, AMPATH's eMAR module (0.2.0) failing to
rebuild its list of locked records in the middle of the save, and the save being undone. The module
also says that it lacks one concept and is not fully set up. Whether this happens on AMPATH's
own servers cannot be told from here.

## Step by step

### 1. Starting it: done, at the second attempt

| Image                                   | Digest                                                                    |
| --------------------------------------- | ------------------------------------------------------------------------- |
| `ghcr.io/ampath/o3-amrs-backend:latest` | `sha256:1c92bf26113fa532e53711224f875e79b37aad46ed188ccb14cd74423b5d0967` |
| `mariadb:10.11.7`                       | `sha256:27292753bb759cd22be72e3c8192f1259ef47010c8634b5da0bc886845efe9fd` |

- **First attempt: failed, by our own omission.** The stock proxy module (`fhirproxy`) stops the
  whole server when its settings file is missing. AMPATH's public files supply one, which holds a
  login; it was not copied. Ours is switched off and holds no login.
- **Second attempt: ready after 1,498 seconds** (25 minutes). Most of that is loading the diagnosis
  names. Another test backend ran beside it for the first minutes, so it may be quicker alone.
- No search service was needed, and no Odoo.

### 2. First look: done. No patients

Counted before anything of ours was loaded, once AMPATH's own settings were in: patients 0, visits 0, encounters 0,
observations 0, orders 0. Users 2 and persons 2: OpenMRS's built-in administrator, and one care provider whose first name is a placeholder, with no login. The failed first attempt was counted too, with no patients either.

### 3. What is in it: done

|                        | AMPATH's image | Our present test backend |
| ---------------------- | -------------- | ------------------------ |
| OpenMRS core           | 2.8.9          | 2.8.10                   |
| Backend modules        | 35, 34 started | 31, all started          |
| Concepts               | 37,189         | 6,580 (ours included)    |
| Forms                  | 52             | 15 (ours included)       |
| Kinds of visit record  | 58             | 39 (ours included)       |
| Locations              | 7              | 61                       |
| Made-up patients in it | 0              | 222                      |

**Modules AMPATH's image has and ours lacks:** amrsextensions 1.0.0, emar 0.2.0, fhirproxy 1.0.0,
htmlformentry 6.1.0, morgue 1.0.0, openmrs-atomfeed 2.7.0, operationtheater 1.9.0,
orderexpansion 2.2.0.

**The one that did not start:** cohort 3.0.0, which patient lists use. Its set-up refers to a table
that it never makes, so it cannot be set up on an empty database.

**The rest, all started:** addresshierarchy 2.21.0, appointments 2.1.0, attachments 4.0.0,
authentication 2.3.0, bedmanagement 7.2.0, billing 2.5.0, calculation 2.0.0, emrapi 3.4.0,
event 4.0.0, fhir2 4.3.0, htmlwidgets 2.0.1, idgen 5.0.4, initializer 2.12.0, legacyui 2.2.0,
metadatamapping 2.0.0, o3forms 2.3.0, openconceptlab 3.2.0, ordertemplates 2.2.0,
patientflags 3.0.8, queue 3.1.1, reporting 2.1.0, reportingrest 2.0.0, serialization.xstream 0.3.0,
stockmanagement 3.0.0, teleconsultation 2.1.0, webservices.rest 3.5.0.

**The concepts AMPATH's 125 forms name:**

| Where our dictionary found the concept    | Named     | In AMPATH's image |
| ----------------------------------------- | --------- | ----------------- |
| AMPATH's settings package                 | 825       | 564               |
| AMPATH's 2020 dictionary                  | 2,622     | 0                 |
| CIEL, the shared international dictionary | 167       | 25                |
| Nowhere public (our stand-ins)            | 678       | 62                |
| **All**                                   | **4,292** | **651**           |

**AMPATH's own settings do not all load without its full dictionary.** Left out by the server: 440
of 1,255 concept lines, 247 of 405 lines of concept sets, 173 of 174 drugs, all 45 age ranges, all 8
wards, and 73 of the 125 forms (most because their kind of visit record is missing).

### 4. Loading our dictionary: done, harness unchanged

`add-concepts.mjs` added 2,076 concepts, found 133 already there, and none was refused. 131 were
given a marked name because AMPATH's image already uses theirs.

The next script, `forms-fixtures.mjs`, stopped: it needs a clinic to log in at, a patient number called "OpenMRS ID" and a nurse, and the image has none. `trials/ampath-backend/prepare.mjs`
adds made-up ones, and then it ran. The five made-up patients of the demonstration were not
loaded: their loader needs the private foundation, which was not on this computer. The engine's
checks make their own patients and remove them.

### 5. The engine's checks: done

**Backend suite** (`npm run check:forms-backend`): **75 passed, 84 failed**, 1 pending. On our present
backend, on the same computer and the same day: 159 passed, none failed, 1 pending. Sorted by message; a
check is counted once, and the causes are read from the messages, not proved one by one:

| Failed | What the messages say                                                     |
| -----: | ------------------------------------------------------------------------- |
|     35 | A CIEL concept is not there (pulse, temperature and others)               |
|     18 | The server undid the change to a saved form (the eMAR finding above)      |
|     11 | The date reads back as Nairobi's midnight (the clock finding above)       |
|      5 | "Not the same" on reading back, with no more said; probably the clock too |
|      5 | Too few drugs or diagnoses to search, or only one clinic to visit         |
|     10 | Others, not looked into                                                   |

The first ten failures:

| Check                          | Message                                                                               |
| ------------------------------ | ------------------------------------------------------------------------------------- |
| `changed-24-beside`            | 400: `Cannot invoke "org.openmrs.Concept.getDatatype()"`, the concept is null         |
| `changed-24-member`            | the same                                                                              |
| `changed-24-date`              | the same                                                                              |
| `changed-24-date-beside`       | the same                                                                              |
| `changed-24-date-member-range` | the same                                                                              |
| `changed-25-held-range`        | the same                                                                              |
| `range-read-back`              | "the encounter's date differs: planned 2026-12-24, held 2026-12-24T00:00:00.000+0300" |
| `range-judged-again`           | the same                                                                              |
| `refused-server-apart`         | the same                                                                              |
| `refused-server-member-date`   | one difference in the encounter's own fields where none was expected                  |

**The forms count** (`npm run check:forms-count`): **3 of 62** forms filled, saved and read back; on
our present backend 42, by the last count. Why the other 59 failed:

- 30: only the date, by the clock finding;
- 16: a drug question had no drug to choose;
- 5: the server refused the form. Four are concepts whose kind or answers differ from ours. The
  fifth, the clinical encounter form, was refused by the eMAR module, which apparently takes it for a record of a medicine given;
- 4: a concept the form names could not be loaded;
- 4: other reasons.

### 6. The eleven left-out modules: done

What each module calls was read in its public source, not guessed, but for critical care, whose
source was not found. "Answers" means only that the address is there. No screen was
built or opened.

| Module                | What it calls                                                       | Our present backend                   | AMPATH's image                                                                  |
| --------------------- | ------------------------------------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------- |
| Operating theatre     | REST `surgicalBlock`, `surgicalAppointment`                         | no                                    | **answers**                                                                     |
| Supply orders         | REST `order`, with AMPATH's supply and nutrition order types        | the order types are missing           | **answers, order types there**                                                  |
| Medical supply        | REST `commoditydispense`; Odoo stock through AMPATH's report server | no                                    | **`commoditydispense` answers**; Odoo stock does not                            |
| Procedures            | REST `procedure`, `proceduretype`, `order`                          | answers; AMPATH's order type missing  | answers, order type there                                                       |
| Radiology             | REST `order`; REST `radiology` to save a report                     | `order` answers; `radiology` does not | the same, and the order type is there. **`radiology` is not there either**      |
| Labour care           | REST `encounter`, with AMPATH's kind of record and concepts         | answers; kind of record missing       | answers, kind of record there; the two concepts asked for are missing           |
| Critical care         | From AMPATH's settings: `encounter`, with its own kinds of record   | kinds of record missing               | kinds of record there; the two concepts asked for are missing                   |
| Dispensing            | FHIR `Encounter`, `MedicationRequest`, `MedicationDispense`; stock  | **answers already**                   | the same; one drug in the list                                                  |
| Laboratory            | REST `order` and its `fulfillerdetails`                             | **answers already**                   | the same. The laboratory order type AMPATH's settings name is missing from both |
| Health registry (HIE) | `/hie/...`, AMPATH's own service                                    | no                                    | no                                                                              |
| Reports               | `/etl/...`, AMPATH's report server                                  | no                                    | no                                                                              |

So the image puts something new behind **three** modules, and fills in settings for four more.
**Dispensing, laboratory and procedures already have most of what they call on our present
backend**, so `site/LEFT-OUT.md` is too strict about them. Several modules also call AMPATH's report
server or registry for queues and billing, and that part would stay empty.

**Note, 28 December 2026.** A later trial of those three modules in a browser found that their screens
cannot finish their work. Its report is on the branch `three-ampath-modules` and is not on main.

### 7. Removing it: done

All containers, volumes and images were removed.

## To do it again

`trials/ampath-backend/` holds the compose file and the scripts. From the top of the repository:

```sh
docker compose -f trials/ampath-backend/docker-compose.yml up -d          # port 8090, this computer only
OPENMRS_URL=http://localhost:8090/openmrs engine/scripts/openmrs-wait.sh 3000
trials/ampath-backend/first-look.sh                                       # stop if it says STOP
trials/ampath-backend/inventory.sh
OPENMRS_URL=http://localhost:8090/openmrs node engine/harness/add-concepts.mjs
node trials/ampath-backend/prepare.mjs
node trials/ampath-backend/endpoints.mjs
(cd engine && OPENMRS_URL=http://localhost:8090/openmrs \
  OPENMRS_COMPOSE_FILE=../trials/ampath-backend/docker-compose.yml npm run check:forms-backend)
docker compose -f trials/ampath-backend/docker-compose.yml down --volumes
```

## Not tried

- The same checks with this server's clock on UTC, or without the eMAR module.
- Any screen, in a browser.
- Odoo, the search service, and AMPATH's frontend and gateway images.

One thing to look at: AMPATH's files switch off a part of Java because of a published security
hole (CVE-2026-114938). Our present test backend, on another version of Java, does not. Whether it
is affected was not checked. Its port answers on one's own computer only.
