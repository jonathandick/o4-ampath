# What is left out of the site, and why

AMPATH's public module list (`ampath-spa-assemble-config.json`, 57 modules) asks for most
modules by a moving tag ("latest", "next"). This site takes 37 of them, at exact versions
(`modules.json`): the 33 OpenMRS modules of that list that O4 builds, at the versions the pinned
foundation has checked, and four of AMPATH's own (clinical reminders, dispensing, laboratory,
procedures). It adds OpenMRS's standard login, which is not on the list. The other 20 are left
out:

| Module | AMPATH asks for | Why it is left out |
| --- | --- | --- |
| `@openmrs/esm-cohort-builder-app` | next | Does not build: published without files its own source needs |
| `@openmrs/esm-form-builder-app` | next | Does not build: published without its build settings and translations |
| `@openmrs/esm-form-entry-app` | next | AMPATH's Angular form app. O4's build does not compile Angular; O4's forms engine stands in its place |
| `@ampath/esm-login-app` | next | Asks AMPATH's own server for a one-time code, which is not here. OpenMRS's standard login stands in its place |
| `@ampath/esm-labour-care-app` | next | Builds, but has nothing behind it on the test backend (it needs a server or a backend module that is not here). Left out of the first cut |
| `@ampath/esm-patient-registration-app` | next | Does not build: written against an older framework |
| `@ampath/esm-hie-registry-manager-app` | next | Builds, but has nothing behind it on the test backend (it needs a server or a backend module that is not here). Left out of the first cut |
| `@ampath/esm-dha-workflow-app` | 4.0.0-next.463 | Does not build: written against an older framework |
| `@ampath/esm-morgue-app` | next | Does not build: written against an older framework |
| `@ampath/esm-patient-care-workflows-app` | next | Does not build: published without its source |
| `@ampath/esm-radiology-app` | next | Builds, but has nothing behind it on the test backend (it needs a server or a backend module that is not here). Left out of the first cut |
| `@ampath/esm-reports-app` | next | Builds, but has nothing behind it on the test backend (it needs a server or a backend module that is not here). Left out of the first cut |
| `@ampath/esm-poc-features-app` | next | Does not build: written against an older framework |
| `@ampath/mediviya-esm-operation-theater-module` | next | Builds, but has nothing behind it on the test backend (it needs a server or a backend module that is not here). Left out of the first cut |
| `@ampath/esm-patient-medical-supply-orders-app` | next | Builds, but has nothing behind it on the test backend (it needs a server or a backend module that is not here). Left out of the first cut |
| `@ampath/ampath-esm-billing-admin-app` | next | Does not build: written against an older framework |
| `@ampath/ampath-esm-medical-supply-app` | next | Builds, but has nothing behind it on the test backend (it needs a server or a backend module that is not here). Left out of the first cut |
| `@ampath/esm-admin-app` | next | Does not build: published without its source |
| `@ampath/ampath-esm-critical-care-app` | next | Builds, but has nothing behind it on the test backend (it needs a server or a backend module that is not here). Left out of the first cut |
| `@ampath/openmrs-esm-emar-app` | next | Does not build: published without its translations folder |

## In the site, and only partly working

Three of AMPATH's own modules are in since 28 Dec 2026. Each builds and draws its first page, and
none can finish its work here ([what was seen](../docs/site/three-modules.md)):

- `@ampath/esm-dispensing-app`: a prescription written in the chart is listed, and cannot be
  opened or dispensed.
- `@ampath/esm-laboratory-app`: the worklist shows "Error loading lab requests" (the test backend
  lacks the order type it asks for).
- `@ampath/esm-procedures-app`: the list is empty (the same, for procedure orders).

In all three, opening a row asks for the settings of AMPATH's `@ampath/esm-dha-workflow-app`,
which is left out above because it does not build. The screen waits for them for ever and the
list disappears. A module that "has nothing behind it" may therefore need another module as well
as a server.

Also left out: `@openmrs/esm-form-engine-app` (not on AMPATH's list; O4's own form fills its
place in the chart).
