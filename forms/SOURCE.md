# Where these files came from

## The form files (`forms/files/`)

- **Source:** the public repository `AMPATH/openmrs-content-amrs` on GitHub, commit
  `136a9baebbf94391aa967f291618f8384c79c806`, folder
  `configuration/backend_configuration/ampathforms/`.
- **What is here:** all 125 `.json` files of that folder at that commit, each byte for byte as
  it is there. They are form definitions, not patient data. Nothing in them has been edited.
- **Licence:** no licence file was found in that repository at that commit. The files are
  included unchanged, with this note of their source.
- **How they are held equal:** `forms/files.sha256.json` records the SHA-256 of each file,
  computed from a fresh copy of the source at that commit. `./check guard` refuses a file that
  differs, is added or is missing.

To compare a file with its source yourself:

```sh
git clone https://github.com/AMPATH/openmrs-content-amrs.git amrs
git -C amrs checkout 136a9baebbf94391aa967f291618f8384c79c806
cmp "amrs/configuration/backend_configuration/ampathforms/poc triage encounter form v1.2.json" \
  "forms/files/poc triage encounter form v1.2.json"
```

## The map (`forms/forms.json`) and the corrections (`forms/corrections.json`)

Written for this distribution. The map names, for each form record on the test backend, the
file O4's forms engine draws for it, and is the list of forms the chart offers: 22 of the 27 HIV forms.
An HIV form here is a published form that AMPATH's public files show in use, whose encounter type
AMPATH's public programme settings allow at a visit of one of its HIV programmes. Where two files
carry one name and version (mental health screening), the later file is taken.

**Taken off the list: cancer screening v1.1, mental health screening v1.5, PrEP initial v1.4 and
PrEP follow-up v1.4.** The project owner decided it on 28 Dec 2026. Each file has a question whose
answer the server refuses (listed below). They return when AMPATH's file, or the dictionary it is
read against, no longer has the fault. AMPATH's files are not changed.

**Taken off the list too: telecare v1.4,** by the project owner's decision of 28 Dec 2026. Its hide
rules name a question that the file does not have (listed below).

The corrections list holds two corrections, each to one question. A correction is put into the form
as it is read, never into the file: it gives the question as AMPATH's file writes it and what stands
in its place, and is not applied if the file's text is no longer that.

### The corrections, listed for AMPATH

The project owner decided on 27 Dec 2026 that defaulter tracing v1.2 and telecare v1.4 are mended
this way. Each line is for AMPATH to confirm, or to mend in its own file; the correction then goes.

| Form and version       | Question                                                           | What AMPATH wrote                                              | What the correction supplies                     | Why this reading is the cautious one                                                                                                                                                                                                  |
| ---------------------- | ------------------------------------------------------------------ | -------------------------------------------------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Defaulter tracing v1.2 | `facilityDrugs`, "Which facility did the patient pick drugs from:" | A list (`"rendering": "select"`) with no answers and no source | A text box (`"rendering": "text"`); nothing else | The concept holds text in the 2020 export ("REFERRING FACILITY NAME"), and most of AMPATH's other forms that use it ask for a facility's name as typed text. The answer is kept on the concept AMPATH chose, and no answer is made up |
| Telecare v1.4          | `callReason`, "Reason for calling patient:"                        | A list (`"rendering": "select"`) with no answers and no source | A text box (`"rendering": "text"`); nothing else | The concept holds text in the 2020 export ("REASON FOR VISIT FREE TEXT"), and AMPATH's other forms ask for it as typed text (home visit v1.2, physical wellness check v1.0). No answer is made up                                     |

**To ask AMPATH about defaulter tracing.** Medication refill v1.6 asks the same question, with the
same id, as a list of two answers, AMRS and NON AMRS, on another concept
(`2de21f17-b9ec-4934-8b79-a6e7baa3a5a0`). In both forms a rule asks for the facility's MFL code when
the answer is NON AMRS. If that list was meant here too, the concept has to change with it, which
is AMPATH's to say. Until then the MFL code is asked for beside the facility's name, and is not
insisted on.

### Three corrections that were not made

**Telecare v1.4 still does not open.** Three of its questions only hold other questions, and have
neither an id nor a `type`: "Reproductive and Breastfeeding History", "Child Breastfeeding History"
and "Next appointment". Given an id, `"type": "control"` and the drawing of a group, the form opens,
but the screen draws an empty text box in place of each holder, and what the holder holds is neither
asked nor saved: whether the patient is pregnant or breastfeeding, family planning, the next phone
call's date. Nothing says so. A form that stays shut is safer. The other way of writing a group
needs a concept, which AMPATH's file does not give. Either the engine learns a holder that is not
saved, or AMPATH's file gives up the three holders and keeps the questions inside them.

The engine in `engine/` now reads such an entry as a holder: a heading over its questions, with
nothing saved for it (`docs/forms/holder-build-progress.md`). The groups inside a group are saved
there too. So in `engine/`, with the correction above, the form opens. The site's forms are made
from `engine/` since 28 December 2026, but the chart does not offer this form (above), and the count of
what opens reads each file without the corrections (`site/forms-here.json`).

The second gap named here before is closed in `engine/`: "Chronic illness, detailed" and "Problem
taking medication detailed:", groups inside a group, are saved (`docs/forms/holder-build-progress.md`).

### Other faults in AMPATH's files, listed for AMPATH

Nothing below is corrected, and nobody has been sent this list. The concepts were read against the
test dictionary (`engine/harness/forms-dictionary/ampath-dictionary.json`), not against AMPATH's
server of today.

| Form and version             | Question                                                                                                                                                                                               | What is wrong                                                                                                                                                                                                                                                                                                                                                                                 | How it was found                                                                                                |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Maternity admission v1.2     | `romDateTime`, "Date and time membranes ruptured:"                                                                                                                                                     | Asks for a date and time on a concept that holds a date only (`e2ddba74-73b0-4840-a3cf-7d61a9d8853a`, from a content package). It is shown and required when the membranes are ruptured, and the form then cannot be saved                                                                                                                                                                    | When a date with a time was built in the engine, tried at the core (`docs/forms/datetime-build-progress.md`)    |
| Telecare v1.4                | `patientConsent`, `conComments`, `callReason`, `onChronicMed`, `pregnant`, `motherBreastFeeding`, `childBreastFeeding`, `freeText`, `assNote`, `plannedFollowUp` and "Please tick current complaints:" | Their hide rules name `hasCallConsent`, and no question has that id (eleven questions, five wordings of the rule)                                                                                                                                                                                                                                                                             | The form checker (`rule-names-missing`)                                                                         |
| ANC initial v1.0             | `urineMiscroscopy`, "Urine microscopy:"                                                                                                                                                                | Drawn as text on a concept that is Coded (`a890a7e4-1350-11df-a1f1-0026b9348838`). The server refuses the whole save once it is answered                                                                                                                                                                                                                                                      | The count of forms filled, saved and read back, and a look in the browser (`docs/forms/reopened-forms-look.md`) |
| ANC initial v1.0             | `hpvProphy`, "Hepatitis B prophylaxis:"                                                                                                                                                                | A list of two drugs saved to a concept of class Misc and datatype N/A, which takes no answer and is named "FOURTH POLYMERASE CHAIN REACTION" (`0a91f50f-b4a8-49db-9707-9dc9f29aa421`, from a content package). Shown when Hepatitis B is positive; the server refuses the whole save once it is answered                                                                                      | The same                                                                                                        |
| ANC return v1.0              | `urineMiscroscopy` and `hpvProphy`                                                                                                                                                                     | The same two faults                                                                                                                                                                                                                                                                                                                                                                           | The same                                                                                                        |
| PNC initial v1.0             | `urineMiscroscopy` and `hpvProphy`                                                                                                                                                                     | The same two faults                                                                                                                                                                                                                                                                                                                                                                           | The same                                                                                                        |
| PNC return v1.1              | `urineMiscroscopy` and `hpvProphy`                                                                                                                                                                     | The same two faults                                                                                                                                                                                                                                                                                                                                                                           | The same                                                                                                        |
| Cancer screening v1.1        | `currentVia`, "Cervical cancer screening test/examination result:"                                                                                                                                     | The result (Negative, Positive, Suspicious for cancer) is saved to a concept of class Procedure and datatype N/A, which takes no answer and is named "VISUAL INSPECTION WITH ACETIC ACID" (`b6d3b6cf-030e-4e35-8a91-7e3efe7ecd65`); the form also uses it as a choice of screening method. Choosing VIA requires a result, so a VIA screen cannot be saved: the server refuses the whole save | The count of forms filled, saved and read back (`docs/forms/in-use-forms-triage.md`)                            |
| Mental health screening v1.5 | `cutDown`, "Have you ever felt you should cut down on drinking?"                                                                                                                                       | Yes and No saved to a concept of class Misc and datatype N/A, which takes no answer and is named "REDUCE ALCOHOL USE" (`8d5ca135-1b7f-4853-99b2-9146d00b2171`). Shown and required when the patient drinks; the server refuses the whole save                                                                                                                                                 | The count of forms filled, saved and read back (`docs/forms/in-use-forms-triage.md`)                            |
| Mental health screening v1.4 | `cutDown`, "Have you ever felt you should cut down on drinking?"                                                                                                                                       | Yes and No saved to a concept of class Misc and datatype N/A, which takes no answer and is named "REDUCE ALCOHOL USE" (`8d5ca135-1b7f-4853-99b2-9146d00b2171`). Shown and required when the patient drinks; the server refuses the whole save                                                                                                                                                 | The count of forms filled, saved and read back (`docs/forms/in-use-forms-triage.md`)                            |
| PrEP initial v1.4            | `kidney`, "Kidney disease:"                                                                                                                                                                            | Yes and No saved to a concept of class Finding and datatype N/A, which takes no answer and is named "RENAL DISEASE" (`a8ad5254-1350-11df-a1f1-0026b9348838`). The server refuses the whole save once it is answered                                                                                                                                                                           | The count of forms filled, saved and read back (`docs/forms/in-use-forms-triage.md`)                            |
| PrEP follow-up v1.4          | `kidney`, "Kidney disease:"                                                                                                                                                                            | Yes and No saved to a concept of class Finding and datatype N/A, which takes no answer and is named "RENAL DISEASE" (`a8ad5254-1350-11df-a1f1-0026b9348838`). The server refuses the whole save once it is answered                                                                                                                                                                           | The count of forms filled, saved and read back (`docs/forms/in-use-forms-triage.md`)                            |
| Newborn admission v1.0       | `durationOfFever`, "Duration of fever?"                                                                                                                                                                | A number box on a concept that is Coded, "FEVER DURATION, CODED" (`a8a0c408-1350-11df-a1f1-0026b9348838`). Required when the baby has fever; the server refuses the whole save, so no febrile newborn's admission can be saved                                                                                                                                                                | The count of forms filled, saved and read back (`docs/forms/in-use-forms-triage.md`)                            |
| Labour and delivery v1.0     | `durLabour`, "Duration of labour (Total hours):"                                                                                                                                                       | Worked out as all the hours and minutes divided by 60, so it can have a fraction, on a concept that takes whole numbers only, "LENGTH OF LABOR IN HOURS" (`a8aff9b4-1350-11df-a1f1-0026b9348838`). Required; a labour with odd minutes cannot be saved                                                                                                                                        | The count of forms filled, saved and read back (`docs/forms/in-use-forms-triage.md`)                            |
| Post mortem v1.0             | `signedBy`, "Signed by:"                                                                                                                                                                               | A second question for the provider of the visit, with no role to tell it from "Provider:". The form can keep one provider only, so the answer cannot be kept                                                                                                                                                                                                                                  | The count of forms filled, saved and read back (`docs/forms/in-use-forms-triage.md`)                            |
| Post mortem v1.0             | `policeStation`, "Police station:"                                                                                                                                                                     | A text box on a concept that holds a list of answers (`079ac46d-b5f7-49aa-ab29-a303a62723a4`), the one the MNCH clinical forms use for "MNCH Program:". The test dictionary has only a stand-in for it. The server refuses the whole save once it is answered                                                                                                                                 | The count of forms filled, saved and read back (`docs/forms/in-use-forms-triage.md`)                            |
| WHO labour care guide v1.0   | `encProvider `, "Provider:" (two questions)                                                                                                                                                            | Two identical required "Provider:" questions, in "Visit Details" and in the group "Labour Progress"; both ids end in a space. The form can keep one provider only, so it cannot be saved. To mend: delete the second, or, if another person is meant, make it an observation with its own concept. The corrections list cannot: the two are written alike                                     | The count of forms filled, saved and read back                                                                  |

## The names of the kinds of visit and the encounter types (`test-backend/names.json`)

- **Source:** the public repository `AMPATH/etl-rest-server` on GitHub, commit
  `0321a07876a5978afeef4e42d95e174595140e2d`, file `programs/patient-program-config.json`. Only
  names and identifiers were taken. Where it gives one identifier two names, the first is used.
- The content package named above has a file of kinds of visit too; none of its four is one that
  the adult return form names.
- Seven kinds of visit are named nowhere public that was read. Their names are made up and end in
  "(made up)".

## The logo (`site/assets/ampath-logo.svg`)

- **Source:** the public repository `AMPATH/o3-amrs` on GitHub, commit
  `e31bdab2a24fd761570aa74d3905a1580dd4951f`, file `frontend/assets/ampath-logo.svg`,
  unchanged (SHA-256 `8fc25766a128b7ce6ce201743eda4bdc9612674c75ac4baa72d989215836b17a`).
- **Licence:** no licence file was found in that repository at that commit.
- It is AMPATH's mark. It is kept here and is not yet shown by the site.

## The module list (`site/ampath-spa-assemble-config.json`)

- **Source:** the same repository and commit, file `frontend/spa-assemble-config.json`,
  unchanged. `site/modules.json` is this distribution's own list, made from it.

No AMPATH server was contacted for any of this; every source is a public repository on GitHub.
