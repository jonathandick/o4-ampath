# What AMPATH's distribution has that ours lacks

Read on 28 Dec 2026 from two public repositories, without running or downloading any image and
without contacting any AMPATH server: `AMPATH/O3-amrs` at commit `e31bdab` (18 Dec 2026) and
`AMPATH/openmrs-content-amrs` at commit `136a9ba` (18 Dec 2026). "Public files say" is all that
is meant below; what AMPATH's running servers hold was not looked at.

## In five lines

1. **The concept dictionary.** The public files define only 908 of the 4,282 concept identifiers that AMPATH's 125 forms name; a server built from them lacks the rest.
2. **Seven backend modules carried as files**, among them AMPATH's drug search, eMAR, operating theatre, supply orders and a newer billing, plus a morgue module.
3. **The systems behind the screens:** stock and billing in Odoo (in the public compose files), and AMPATH's report server and Kenya's national health exchange (not in them).
4. **23 of AMPATH's 57 frontend modules**, including its own login and patient registration.
5. **A ready-made AMPATH backend image would bring** its modules, forms and settings, but not the full dictionary or any patients; it starts on an empty database, and whether it can be downloaded without a login was not checked.

## 1. Frontend

AMPATH's build file is `frontend/spa-assemble-config.json`. **Nothing has changed since our copy**
(`site/ampath-spa-assemble-config.json`): the same 57 modules, none added, removed or re-versioned.

Because nearly every module is asked for by a moving tag ("latest", "next"), the same file can
build different versions on different days. AMPATH's frontend image recipe also takes the newest
OpenMRS app shell each time (`openmrs@latest` unless told otherwise).

Of the 57, our site has 34: 33 OpenMRS modules and `@ampath/esm-clinical-reminders-app`. It also
has OpenMRS's standard login, which is not on AMPATH's list. The other 23 are left out. The
reasons are from `site/LEFT-OUT.md`. (That page said 33 taken and 24 left out, which was so
before the reminders module was added, until it was mended on 28 December 2026.)

| Module                                          | AMPATH asks for | In our site       | Why not                                                                                                       |
| ----------------------------------------------- | --------------- | ----------------- | ------------------------------------------------------------------------------------------------------------- |
| `@openmrs/esm-active-visits-app`                | latest          | yes, 12.1.1       |                                                                                                               |
| `@openmrs/esm-appointments-app`                 | latest          | yes, 12.1.1       |                                                                                                               |
| `@openmrs/esm-bed-management-app`               | latest          | yes, 12.1.1       |                                                                                                               |
| `@openmrs/esm-billing-app`                      | next            | yes, 1.5.0        |                                                                                                               |
| `@openmrs/esm-cohort-builder-app`               | next            | no                | Does not build: published without files its own source needs                                                  |
| `@openmrs/esm-devtools-app`                     | latest          | yes, 11.0.0       |                                                                                                               |
| `@ampath/esm-dispensing-app`                    | next            | no                | Builds, but has nothing behind it here (see section 3)                                                        |
| `@openmrs/esm-fast-data-entry-app`              | next            | yes, 1.6.0        |                                                                                                               |
| `@openmrs/esm-form-builder-app`                 | next            | no                | Does not build: published without its build settings and translations                                         |
| `@openmrs/esm-form-entry-app`                   | next            | no                | AMPATH's Angular form app. O4's build does not compile Angular; O4's forms engine stands in its place         |
| `@openmrs/esm-generic-patient-widgets-app`      | next            | yes, 13.0.1       |                                                                                                               |
| `@openmrs/esm-help-menu-app`                    | latest          | yes, 11.0.0       |                                                                                                               |
| `@openmrs/esm-home-app`                         | latest          | yes, 12.1.1       |                                                                                                               |
| `@openmrs/esm-implementer-tools-app`            | latest          | yes, 11.0.0       |                                                                                                               |
| `@ampath/esm-laboratory-app`                    | latest          | no                | Builds, but has nothing behind it here (see section 3)                                                        |
| `@ampath/esm-login-app`                         | next            | no                | Asks AMPATH's own server for a one-time code, which is not here. OpenMRS's standard login stands in its place |
| `@ampath/esm-labour-care-app`                   | next            | no                | Builds, but has nothing behind it here (see section 3)                                                        |
| `@openmrs/esm-patient-allergies-app`            | next            | yes, 13.0.1       |                                                                                                               |
| `@openmrs/esm-patient-attachments-app`          | next            | yes, 13.0.1       |                                                                                                               |
| `@openmrs/esm-patient-banner-app`               | next            | yes, 13.0.1       |                                                                                                               |
| `@openmrs/esm-patient-conditions-app`           | next            | yes, 13.0.1       |                                                                                                               |
| `@openmrs/esm-patient-flags-app`                | next            | yes, 13.0.1       |                                                                                                               |
| `@openmrs/esm-patient-immunizations-app`        | next            | yes, 13.0.1       |                                                                                                               |
| `@openmrs/esm-patient-list-management-app`      | latest          | yes, 12.1.1       |                                                                                                               |
| `@openmrs/esm-patient-lists-app`                | next            | yes, 13.0.1       |                                                                                                               |
| `@openmrs/esm-patient-medications-app`          | next            | yes, 13.0.1       |                                                                                                               |
| `@openmrs/esm-patient-notes-app`                | next            | yes, 13.0.1       |                                                                                                               |
| `@openmrs/esm-patient-orders-app`               | next            | yes, 13.0.1       |                                                                                                               |
| `@openmrs/esm-patient-programs-app`             | next            | yes, 13.0.1       |                                                                                                               |
| `@openmrs/esm-patient-search-app`               | latest          | yes, 12.1.1       |                                                                                                               |
| `@openmrs/esm-patient-tests-app`                | next            | yes, 13.0.1       |                                                                                                               |
| `@openmrs/esm-patient-vitals-app`               | next            | yes, 13.0.1       |                                                                                                               |
| `@openmrs/esm-primary-navigation-app`           | latest          | yes, 11.0.0       |                                                                                                               |
| `@openmrs/esm-service-queues-app`               | latest          | yes, 12.1.1       |                                                                                                               |
| `@openmrs/esm-system-admin-app`                 | next            | yes, 4.6.1        |                                                                                                               |
| `@openmrs/esm-user-onboarding-app`              | latest          | yes, 4.1.1        |                                                                                                               |
| `@openmrs/esm-ward-app`                         | latest          | yes, 12.1.1       |                                                                                                               |
| `@openmrs/esm-patient-chart-app`                | next            | yes, 13.0.1       |                                                                                                               |
| `@openmrs/esm-patient-forms-app`                | next            | yes, 13.0.1       |                                                                                                               |
| `@ampath/esm-patient-registration-app`          | next            | no                | Does not build: written against an older framework                                                            |
| `@ampath/esm-hie-registry-manager-app`          | next            | no                | Builds, but has nothing behind it here (see section 3)                                                        |
| `@ampath/esm-dha-workflow-app`                  | 4.0.0-next.463  | no                | Does not build: written against an older framework                                                            |
| `@ampath/esm-morgue-app`                        | next            | no                | Does not build: written against an older framework                                                            |
| `@ampath/esm-patient-care-workflows-app`        | next            | no                | Does not build: published without its source                                                                  |
| `@ampath/esm-procedures-app`                    | latest          | no                | Builds, but has nothing behind it here (see section 3)                                                        |
| `@ampath/esm-clinical-reminders-app`            | next            | yes, 4.0.0-next.7 |                                                                                                               |
| `@ampath/esm-radiology-app`                     | next            | no                | Builds, but has nothing behind it here (see section 3)                                                        |
| `@ampath/esm-reports-app`                       | next            | no                | Builds, but has nothing behind it here (see section 3)                                                        |
| `@ampath/esm-poc-features-app`                  | next            | no                | Does not build: written against an older framework                                                            |
| `@ampath/mediviya-esm-operation-theater-module` | next            | no                | Builds, but has nothing behind it here (see section 3)                                                        |
| `@ampath/esm-patient-medical-supply-orders-app` | next            | no                | Builds, but has nothing behind it here (see section 3)                                                        |
| `@ampath/ampath-esm-billing-admin-app`          | next            | no                | Does not build: written against an older framework                                                            |
| `@ampath/ampath-esm-medical-supply-app`         | next            | no                | Builds, but has nothing behind it here (see section 3)                                                        |
| `@openmrs/esm-patient-procedures-app`           | next            | yes, 13.0.1       |                                                                                                               |
| `@ampath/esm-admin-app`                         | next            | no                | Does not build: published without its source                                                                  |
| `@ampath/ampath-esm-critical-care-app`          | next            | no                | Builds, but has nothing behind it here (see section 3)                                                        |
| `@ampath/openmrs-esm-emar-app`                  | next            | no                | Does not build: published without its translations folder                                                     |

## 2. Backend

### Core and database

|                 | AMPATH's public files                                                                                                       | The test backend here                                                                                                                                          |
| --------------- | --------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| OpenMRS core    | 2.8.9 (`distro/pom.xml`)                                                                                                    | Core version not recorded here. It is built from OpenMRS release 3.8.0 (`engine/openmrs/docker-compose.yml`), which is a distribution's number, not the core's |
| Java base image | `openmrs/openmrs-core:2.8.x-amazoncorretto-17`                                                                              | not recorded here                                                                                                                                              |
| Database        | `mariadb:10.11.7` (`docker-compose-db.yml`); `mariadb:10.8.2` in the test setups. What AMPATH runs in clinics is not stated | MariaDB 10.11.20 (`docs/reports/steps/1b.md`)                                                                                                                  |
| Search          | `elasticsearch:8.17.2`                                                                                                      | no Elasticsearch in our compose file                                                                                                                           |

### Backend modules

The list is `distro/distro.properties`, with versions from `distro/pom.xml`; the build then adds
the files in `modules/`, and removes the listed billing module (2.4.0) in favour of the file.
`pom.xml` also mentions `cohort` 3.7.3, `patientdocuments` and `referencedemodata`, which
`distro.properties` does not list.

The last column is limited. The test backend is a ready-made image, its module list is not written
in this repository, the `foundation/` folder was empty in the copy read, and no image was run.
"Not recorded here" does **not** mean absent. A running test backend answers the question at
`/openmrs/ws/rest/v1/module`.

| Backend module               | AMPATH version          | Where AMPATH takes it from   | On the test backend here                                                   |
| ---------------------------- | ----------------------- | ---------------------------- | -------------------------------------------------------------------------- |
| initializer                  | 2.12.0                  | named in `distro.properties` | not recorded here                                                          |
| fhir2                        | 4.3.0                   | named in `distro.properties` | not recorded here                                                          |
| webservices.rest             | 3.5.0                   | named in `distro.properties` | yes: the loading scripts use it (version not recorded)                     |
| idgen                        | 5.0.4                   | named in `distro.properties` | yes: the loading script asks it for patient numbers (version not recorded) |
| legacyui                     | 2.2.0                   | named in `distro.properties` | not recorded here                                                          |
| addresshierarchy             | 2.21.0                  | named in `distro.properties` | not recorded here                                                          |
| metadatamapping              | 2.0.0                   | named in `distro.properties` | not recorded here                                                          |
| attachments                  | 4.0.0                   | named in `distro.properties` | not recorded here                                                          |
| queue                        | 3.1.1                   | named in `distro.properties` | not recorded here                                                          |
| appointments (Bahmni)        | 2.1.0-20250318.070530-1 | named in `distro.properties` | not recorded here                                                          |
| teleconsultation (Bahmni)    | 2.1.0-20250318.154145-1 | named in `distro.properties` | not recorded here                                                          |
| reporting                    | 2.1.0                   | named in `distro.properties` | not recorded here                                                          |
| reportingrest                | 2.0.0                   | named in `distro.properties` | not recorded here                                                          |
| calculation                  | 2.0.0                   | named in `distro.properties` | not recorded here                                                          |
| htmlwidgets                  | 2.0.1                   | named in `distro.properties` | not recorded here                                                          |
| serialization.xstream        | 0.3.0                   | named in `distro.properties` | not recorded here                                                          |
| ordertemplates               | 2.2.0                   | named in `distro.properties` | not recorded here                                                          |
| patientflags                 | 3.0.8                   | named in `distro.properties` | not recorded here                                                          |
| o3forms                      | 2.3.0                   | named in `distro.properties` | not recorded here                                                          |
| authentication               | 2.3.0                   | named in `distro.properties` | not recorded here                                                          |
| emrapi                       | 3.4.0                   | named in `distro.properties` | not recorded here                                                          |
| morgue (published by AMPATH) | 1.0.0-SNAPSHOT          | named in `distro.properties` | not recorded here                                                          |
| event                        | 4.0.0                   | named in `distro.properties` | not recorded here                                                          |
| htmlformentry                | 6.1.0                   | named in `distro.properties` | not recorded here                                                          |
| bedmanagement                | 7.2.0                   | named in `distro.properties` | not recorded here                                                          |
| stockmanagement              | 3.0.0                   | named in `distro.properties` | not recorded here                                                          |
| fhirproxy                    | 1.0.0                   | named in `distro.properties` | not recorded here                                                          |
| openconceptlab               | 3.2.0                   | named in `distro.properties` | not recorded here                                                          |
| amrsextensions               | 1.0.0-SNAPSHOT          | file in `modules/`           | not recorded here                                                          |
| billing                      | 2.5.0-SNAPSHOT          | file in `modules/`           | not recorded here                                                          |
| cohort                       | 3.0.0                   | file in `modules/`           | not recorded here                                                          |
| emar                         | 0.2.0                   | file in `modules/`           | not recorded here                                                          |
| openmrs-atomfeed             | 2.7.0-SNAPSHOT          | file in `modules/`           | not recorded here                                                          |
| operationtheater             | 1.9.0-SNAPSHOT          | file in `modules/`           | not recorded here                                                          |
| orderexpansion               | 2.2.0-SNAPSHOT          | file in `modules/`           | not recorded here                                                          |

### Dictionary and settings

`openmrs-content-amrs` holds what the server loads at start: the 125 forms, concept lists, three
Open Concept Lab files (two diagnosis collections and a small one), locations, encounter and visit
types, roles and more. `O3-amrs` adds medical-supply concepts and a few settings.

Counted by identifier: the forms name 4,282 concepts; the files above define 908 of them, and only
one form of the 125 has all of its concepts defined. Of the 1,112 identifiers in AMPATH's older
style (ending `0026b9348838`), 7 are defined. So AMPATH's core dictionary is **not** in these two
repositories. No database dump is in them either.

This repository records that a public copy of AMPATH's dictionary as of 7 Oct 2020 sits in another
AMPATH repository (`engine/harness/forms-dictionary/README.md`). That repository was not opened
for this page, the copy is six years old, and by that record it did not cover every concept the
forms name.

## 3. The eleven modules with nothing behind them

Only the clinical reminders module of AMPATH's own is in our lockfile, so **none of these eleven
packages was read**. "Seen" means AMPATH's public files show the link; the rest is a guess from
the module's name.

| Module (`@ampath/...`)                  | What it probably calls                                                                                   | How sure                                                                                                                     |
| --------------------------------------- | -------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `esm-dispensing-app`                    | OpenMRS's FHIR module for prescriptions; a pharmacy queue; Odoo for stock and price, through `fhirproxy` | Seen: the compose files send stock and price to Odoo and pass dispensing on to it. That this module is the caller is a guess |
| `esm-laboratory-app`                    | OpenMRS orders and the queue module, filtered by AMPATH's lab order type                                 | Partly seen: AMPATH's settings give it an order type and a queue service. Guess that it needs nothing else                   |
| `esm-labour-care-app`                   | Ordinary OpenMRS observations, using AMPATH's labour-care concepts                                       | Guess; the concepts are seen (`labourguide.csv`)                                                                             |
| `esm-hie-registry-manager-app`          | Kenya's health information exchange, probably through AMPATH's own server                                | Guess. The exchange appears in the stock system's settings, not for this module                                              |
| `esm-procedures-app`                    | Procedure orders and a procedures queue                                                                  | Partly seen: AMPATH's settings give it a queue service, and the content lists procedure types                                |
| `esm-radiology-app`                     | Imaging orders, using AMPATH's imaging concepts; perhaps an image store                                  | Guess                                                                                                                        |
| `esm-reports-app`                       | AMPATH's report server                                                                                   | Guess. Other AMPATH modules are given its address (`etlBaseUrl`); it is not in the public compose files                      |
| `mediviya-esm-operation-theater-module` | The `operationtheater` backend module, which in turn needs `bedmanagement` and `openmrs-atomfeed`        | Guess that it is the caller; the backend module and its needs are seen                                                       |
| `esm-patient-medical-supply-orders-app` | `orderexpansion` (supply orders)                                                                         | Guess; its settings name order types                                                                                         |
| `ampath-esm-medical-supply-app`         | `orderexpansion` (it has a commodity-dispense address) and Odoo stock                                    | Guess; the address in the module file is seen                                                                                |
| `ampath-esm-critical-care-app`          | Bed management and `emar`, using AMPATH's critical-care concepts                                         | Guess                                                                                                                        |

## 4. Docker

### The images named

Tags are as written. `${TAG:-latest}` means "latest unless you say otherwise". Nothing here was
pulled, so none is known to exist or to be open to the public.

| Image, as written                                                                   | Registry                            | For                                                                     | Named in                        |
| ----------------------------------------------------------------------------------- | ----------------------------------- | ----------------------------------------------------------------------- | ------------------------------- |
| `ghcr.io/ampath/o3-amrs-backend:${TAG:-latest}`                                     | GitHub                              | backend                                                                 | `docker-compose.yml`            |
| `ghcr.io/ampath/o3-amrs-frontend:${TAG:-latest}`                                    | GitHub                              | frontend                                                                | `docker-compose.yml`            |
| `ghcr.io/ampath/o3-amrs-gateway:${TAG:-latest}`                                     | GitHub                              | gateway (web server in front)                                           | `docker-compose.yml`            |
| `elasticsearch:8.17.2`                                                              | Docker Hub                          | patient and concept search                                              | `docker-compose.yml`            |
| `mariadb:10.11.7`                                                                   | Docker Hub                          | database                                                                | `docker-compose-db.yml`         |
| `openmrs/openmrs-reference-application-3-certbot:${TAG:-qa}`                        | Docker Hub                          | web certificates                                                        | `docker-compose.ssl.yml`        |
| `${ODOO_IMAGE:-ghcr.io/ampath/o3-amrs-odoo:latest}`                                 | GitHub                              | stock and billing (Odoo)                                                | `docker-compose-odoo.yml`       |
| `${ODOO_POSTGRES_IMAGE:-ghcr.io/ampath/o3-amrs-odoo-postgres:latest}`               | GitHub                              | Odoo's database                                                         | `docker-compose-odoo.yml`       |
| `${FHIR_ODOO_IMAGE:-ghcr.io/ampath/o3-amrs-fhir-odoo:local}`                        | GitHub name, built on your computer | Odoo's stock, offered to OpenMRS                                        | `docker-compose-odoo.yml`       |
| `${EIP_ODOO_OPENMRS_IMAGE:-ghcr.io/ampath/o3-amrs-eip-odoo-openmrs-ampath:latest}`  | GitHub                              | copies orders and patients between OpenMRS and Odoo                     | `docker-compose-odoo.yml`       |
| `mariadb:10.8`                                                                      | Docker Hub                          | the copier's database                                                   | `docker-compose-odoo.yml`       |
| `mekomsolutions/env-substitution` (no tag)                                          | Docker Hub                          | fills in settings files                                                 | `docker-compose-odoo.yml`       |
| `openmrs/openmrs-reference-application-3-backend:${TAG:-nightly}`, `mariadb:10.8.2` | Docker Hub                          | a test backend without volumes; this is **stock OpenMRS, not AMPATH's** | `docker-compose-no-volumes.yml` |
| `mariadb:10.8.2`; `gateway`, `frontend`, `backend`, `db` (local names)              | Docker Hub; your computer           | AMPATH's automated tests                                                | `e2e_test_support_files/`       |

The publishing workflow (`.github/workflows/build-and-release.yml`) also pushes
`ghcr.io/ampath/o3-amrs-eip-odoo-openmrs`. It tags each image with the short commit, with
`latest` (from `main` or a release tag) or `claims-workflow`, and with the version in `pom.xml`
(`3.6.0-SNAPSHOT`), for Intel and Arm processors.

### The build recipes

| File                                           | Builds                   | Starts from                                                                                        |
| ---------------------------------------------- | ------------------------ | -------------------------------------------------------------------------------------------------- |
| `Dockerfile`                                   | backend                  | `openmrs/openmrs-core:2.8.x-dev-amazoncorretto-17`, `openmrs/openmrs-core:2.8.x-amazoncorretto-17` |
| `Dockerfile.test`                              | backend, for tests       | the same two with `-21`                                                                            |
| `frontend/Dockerfile`                          | frontend                 | `node:22-alpine`, `nginx:1.25-alpine`                                                              |
| `gateway/Dockerfile`                           | gateway                  | `nginx:1.25-alpine`                                                                                |
| `certbot/Dockerfile`                           | certificates             | `certbot/certbot:v4.0.0`                                                                           |
| `odoo-docker/odoo/`, `odoo-docker/postgresql/` | Odoo and its database    | `mekomsolutions/odoo`, `postgres:13`                                                               |
| `odoo-docker/eip-odoo-openmrs*/`               | the copier               | `mekomsolutions/eip-client`                                                                        |
| `fhir-odoo-docker/Dockerfile`                  | stock offered to OpenMRS | `mekomsolutions/fhir-odoo`                                                                         |

`openmrs-content-amrs` has no Docker file.

### What the README says to do

```sh
docker compose up
# or, with encryption:
docker compose -f docker-compose.yml -f docker-compose.ssl.yml up
```

Then open <http://localhost/openmrs/spa>.

The README is OpenMRS's reference application README, still under that name. It does not mention
AMPATH's images, the database file, Odoo or any login. Read from the files, not tried:

- `docker compose up` reads `docker-compose.yml` and `docker-compose.override.yml`. **Neither
  starts a database.** You would likely need
  `docker compose -f docker-compose.yml -f docker-compose-db.yml up`.
- Odoo is separate: `docker compose -f docker-compose-odoo.yml up -d`, with
  `.env.odoo.example` as the pattern for its settings.

### What needs something that is not public

- **Downloading the images:** the compose files mention no registry login. Whether the
  `ghcr.io/ampath` images can be downloaded without one was not checked.
- **Building the backend yourself:** it needs `~/.m2/settings.xml` with a GitHub login, because
  the content package and the morgue module come from GitHub's package store, which asks for a
  token. Whether any GitHub account's token is enough, or only AMPATH's, was not checked.
- **Database dump:** none is asked for. The database starts empty and OpenMRS makes its tables.
- **Dictionary:** no file is asked for, and the full one is not supplied (section 2).
- **Secrets:** none is needed to start OpenMRS. The compose files hold default passwords for the
  database and the administrator, and `configs/openmrs/fhirproxy/config.properties` holds a login
  (user name and password). The links to the report server, the claims and supply services
  and the national exchange are blank by default and would need AMPATH's or the government's
  credentials.

### Before anyone runs it

The compose files open ports 80 and 9200 (the search engine, with its security off) to the
network, not only to your own computer, with default passwords; the Odoo file opens 5432, 3307,
8069 and 8083 the same way. Run it only on a computer that
others cannot reach. The frontend image's built-in settings use addresses on the same site; the
files `prod-config.json` and `staging-config.json` name outside servers, so do not point
`SPA_CONFIG_URLS` at them.

### Could a developer outside AMPATH start it from public files alone?

**Partly, and not as AMPATH runs it.**

- **AMPATH's backend with AMPATH's modules:** only if the ready-made backend image can be
  downloaded without a login (not checked). Building it from source needs a GitHub token, and may
  need access that only AMPATH can give.
- **With AMPATH's dictionary:** **no.** The dictionary AMPATH's forms need is not in these files.
  A server started from them would have about a fifth of the concepts the forms name.
- **With the report server and national exchange:** no; neither is in these files.

## What a ready-made AMPATH backend image would change here

Our test backend is named on one line of `test-backend/docker-compose.yml`, with its database on
another. Putting AMPATH's image there would mean:

- a new, empty database instead of our pre-filled one, so a long first start, and the made-up
  data loaded again;
- AMPATH's modules, forms and settings loaded by the server itself;
- our made-up test concepts meeting AMPATH's real ones under the same identifiers or names, which
  `test-backend/load.mjs` and `site/forms-here.json` would have to be redone for;
- forms still not opening where their concepts are missing;
- Elasticsearch added (up to 2 GB of memory);
- pinning the image by its fingerprint, since `latest` moves.

Whether it starts at all with an empty database and no Odoo is not known until someone tries it.
