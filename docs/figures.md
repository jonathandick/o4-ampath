# The figures

`npm run figures`, in `engine/`, writes this page and `engine/figures.json`. Not to be edited by hand.
No figure here passes or fails anything: a changed one is told and explained in a line
(`docs/checks-retired-as-figures.md`). `npm run figures -- --diff` tells what has changed since
they were kept.

What each cause is (H1 to H12, P1 to P11) is in the census: `npm run forms:census`.

## AMPATH's forms

| What                                                                      | Figure |
| ------------------------------------------------------------------------- | ------ |
| forms                                                                     | 125    |
| forms that open                                                           | 93     |
| forms that open with nothing reported                                     | 8      |
| forms that open with things reported                                      | 85     |
| forms held                                                                | 32     |
| forms in use                                                              | 72     |
| forms in use that open                                                    | 62     |
| forms in use that the screen would open, with every concept on the server | 62     |
| distinct rules                                                            | 3049   |
| distinct rules held for type                                              | 12     |

## Held, by cause

| What                     | Figure |
| ------------------------ | ------ |
| forms held for H1        | 8      |
| entries held for H1      | 22     |
| forms held for H1 alone  | 2      |
| forms held for H2        | 7      |
| entries held for H2      | 7      |
| forms held for H2 alone  | 2      |
| forms held for H3        | 1      |
| entries held for H3      | 1      |
| forms held for H3 alone  | 0      |
| forms held for H4        | 12     |
| entries held for H4      | 61     |
| forms held for H4 alone  | 5      |
| forms held for H5        | 12     |
| entries held for H5      | 21     |
| forms held for H5 alone  | 3      |
| forms held for H7        | 9      |
| entries held for H7      | 15     |
| forms held for H7 alone  | 0      |
| forms held for H8        | 5      |
| entries held for H8      | 5      |
| forms held for H8 alone  | 4      |
| forms held for H9        | 3      |
| entries held for H9      | 3      |
| forms held for H9 alone  | 2      |
| forms held for H11       | 1      |
| entries held for H11     | 1      |
| forms held for H11 alone | 0      |

## Reported, by cause

| What                    | Figure |
| ----------------------- | ------ |
| forms with P1 reported  | 57     |
| entries of P1 reported  | 370    |
| forms with P2 reported  | 10     |
| entries of P2 reported  | 20     |
| forms with P3 reported  | 78     |
| entries of P3 reported  | 327    |
| forms with P4 reported  | 35     |
| entries of P4 reported  | 57     |
| forms with P5 reported  | 12     |
| entries of P5 reported  | 168    |
| forms with P7 reported  | 30     |
| entries of P7 reported  | 153    |
| forms with P8 reported  | 28     |
| entries of P8 reported  | 38     |
| forms with P9 reported  | 54     |
| entries of P9 reported  | 106    |
| forms with P10 reported | 50     |
| entries of P10 reported | 1032   |
| forms with P11 reported | 107    |
| entries of P11 reported | 107    |

## The form checker

| What                                                  | Figure |
| ----------------------------------------------------- | ------ |
| certain faults                                        | 726    |
| places of the certain faults                          | 1032   |
| faults against the 2020 export                        | 50     |
| places of the faults against the 2020 export          | 50     |
| warnings                                              | 735    |
| places of the warnings                                | 2708   |
| warnings that are the reader's, folded                | 317    |
| places of the reader's warnings                       | 1632   |
| notes                                                 | 157    |
| forms with the result "certain faults"                | 100    |
| forms with the result "faults against the dictionary" | 2      |
| forms with the result "no faults found"               | 12     |
| forms with the result "warnings only"                 | 11     |

## The form checker, by kind of fault

| What                                                   | Figure |
| ------------------------------------------------------ | ------ |
| certain faults of the kind answer-twice                | 63     |
| certain faults of the kind concept-id-malformed        | 12     |
| certain faults of the kind list-without-source         | 3      |
| certain faults of the kind no-id                       | 23     |
| certain faults of the kind reader                      | 126    |
| certain faults of the kind repeated-id                 | 69     |
| certain faults of the kind rule-names-missing          | 230    |
| certain faults of the kind second-visit-field          | 5      |
| certain faults of the kind setting-misplaced           | 186    |
| certain faults of the kind visit-field-kind            | 9      |
| faults against the 2020 export of the kind answer-kind | 48     |
| faults against the 2020 export of the kind reader      | 2      |
| warnings of the kind answer-kind                       | 6      |
| warnings of the kind code-as-number                    | 2      |
| warnings of the kind label-is-identifier               | 16     |
| warnings of the kind reader                            | 317    |
| warnings of the kind shared-concept                    | 388    |
| warnings of the kind visit-field-not-asked             | 6      |

## The form checker, the reader's warnings

| What                                                                                                                 | Figure |
| -------------------------------------------------------------------------------------------------------------------- | ------ |
| places on shelf A                                                                                                    | 366    |
| places on shelf B                                                                                                    | 75     |
| places on shelf C                                                                                                    | 42     |
| places on shelf D                                                                                                    | 1149   |
| P2: The rule's text is empty: no rule.                                                                               | 20     |
| P3: "…": `…` does nothing; a detail of the person is sent as typed.                                                  | 4      |
| P3: "…": its list is not kept on this server, so it takes no answer and the place is not recorded.                   | 8      |
| P3: "…": its list is not kept on this server, so it takes no answer and the place is not recorded. Also: "…": its …  | 4      |
| P3: "…": the button is read and not acted on; it is done from the patient's chart.                                   | 16     |
| P3: "…": the button is read and not acted on; it is done from the patient's chart. Also: "…": the button is read a…  | 2      |
| P3: "…": the form's unit "…" is shown after the label and is not sent. Also: "…": the form's unit "…" is shown aft…  | 8      |
| P3: "…": this entry has no id and no kind. It is read as a holder: a heading over its questions, which are asked i…  | 6      |
| P3: `…` is not read: a section is known by its label. It does nothing today.                                         | 5      |
| P3: `…` is not read: read as meant it would accept a date in the future. It does nothing today.                      | 7      |
| P3: `…` is not read: the question has its own `…`, and a second one is not used. It does nothing today.              | 32     |
| P3: `…` is not read: this is a section, which it says already. It does nothing today.                                | 9      |
| P3: `…` on the section "…" makes no question required, as today.                                                     | 2      |
| P3: `…`: the most recent earlier value is shown beside the question with its date, and a button takes it; nothing …  | 6      |
| P3: The limit is written as an empty text: it is no limit.                                                           | 27     |
| P3: The section "…" is written as a group. Its questions are saved outside any group, as today.                      | 5      |
| P4: `…` inside `…` can never match; it does nothing, as today.                                                       | 10     |
| P4: The answers that make the question required are joined by commas as one text, so none can match; it never fire…  | 21     |
| P4: The form writes the concept `…`, which is not an id of # characters: it is asked of the server as written. Als…  | 8      |
| P4: The rule compares a number with the text "…": read as that number.                                               | 3      |
| P4: The test "…" is listed twice; it is offered once.                                                                | 1      |
| P5: The rule compares `…` with one answer's id on a drop-down: it is not acted on, as today.                         | 168    |
| P7: The hide works out the same whatever is entered: it is always yes, so the thing is never shown.                  | 26     |
| P7: The question is shown only for an answer that the question it asks about does not offer, so it is never shown.   | 69     |
| P7: The rule asks for the last visit's value of concept … with a second value, so the lookup can never find a valu…  | 22     |
| P7: The rule asks the server for a note of this same visit (encounter type `…`, concept `…`). It is read as a look…  | 1      |
| P7: The rule gives number from the last visit for an answer's own date, which can hold a date only; nothing is off…  | 13     |
| P7: The rule works out the same whatever is entered: it is never yes.                                                | 22     |
| P8: The rule may give a concept that is not one of the question's answers: ….                                        | 5      |
| P8: The rule may give a yes or no from the last visit, which a question whose answers are concepts cannot hold; a …  | 33     |
| P9: The id "…" has a space at its end or start; it is kept exactly.                                                  | 35     |
| P9: The id "…" has a space at its end or start; it is kept exactly. Also: The id "…" has a space at its end or sta…  | 2      |
| P10: "…": a return date is required even for a patient transferred out: as AMPATH wrote it; looks wrong; waiting on… | 1      |
| P10: "…": the fluconazole warning is given on a negative result and not on a positive one: as AMPATH wrote it; look… | 1      |
| P10: "…": the message on the expected date of delivery: as AMPATH wrote it; looks wrong; waiting on the project own… | 1      |
| P10: The return-date numbers are taken as weeks, by the project owner's recollection.                                | 12     |
| P10: The rule compares a tick-box list with one answer by `…`: read as "…". Differs from today, where it is never t… | 1017   |

## The O3 dialect's five demo forms

| What                                                | Figure |
| --------------------------------------------------- | ------ |
| demo forms that open, with the mark                 | 3      |
| entries held in the demo forms, with the mark       | 11     |
| demo forms that open, with no mark                  | 2      |
| entries held in the demo forms, with no mark        | 87     |
| entries held in the demo forms for H1, with no mark | 64     |
| entries held in the demo forms for H2, with no mark | 21     |
| entries held in the demo forms for H4, with no mark | 2      |

## Each of AMPATH's forms

| Form                                                  | In use | State | Held for                | Reported                                                  |
| ----------------------------------------------------- | ------ | ----- | ----------------------- | --------------------------------------------------------- |
| pre exposure prophylaxis follow up form v1.4          | yes    | opens |                         | P8 1, P10 3, P11 1                                        |
| adult initial encounter form v1.8                     | yes    | opens |                         | P1 9, P3 8, P4 1, P5 14, P7 4, P8 1, P9 2, P10 29, P11 1  |
| adult return TB screening review form                 | no     | held  | H1 4                    | P1 2, P3 5, P4 1, P5 14, P7 4, P8 1, P10 25, P11 1        |
| adult return encounter form v2.1                      | yes    | opens |                         | P1 2, P3 4, P4 1, P5 14, P7 4, P8 1, P9 2, P10 32, P11 1  |
| age friendly encounter form v1.1                      | yes    | opens |                         | P1 1, P2 8, P3 2, P4 3, P11 1                             |
| anc clinical encounter form v1.0                      | no     | held  | H4 2, H5 1, H7 1        | P1 23, P2 1, P3 6, P4 2, P7 5, P8 1, P9 2, P10 41, P11 1  |
| anc encounter form v1.1                               | no     | opens |                         | P1 10, P3 6, P4 1, P7 2, P8 1, P9 5, P10 19, P11 1        |
| anc initial visit form v1.0                           | yes    | opens |                         | P1 4, P3 5, P4 1, P7 4, P8 1, P9 3, P10 17, P11 1         |
| anc return visit form v1.0                            | yes    | opens |                         | P1 7, P3 4, P4 1, P7 4, P8 1, P10 17, P11 1               |
| breast and cervical cancer screening form v1.0        | no     | opens |                         | P1 2, P11 1                                               |
| cancer screening and early diagnosis form v1.0        | no     | held  | H8 1                    | P3 7, P7 34, P9 2, P10 37, P11 1                          |
| cancer screening form v1.1                            | yes    | opens |                         | P1 2, P11 1                                               |
| cardex form v1.0                                      | yes    | opens |                         |                                                           |
| children nutrition form v1.0                          | yes    | held  | H4 1                    | P1 2, P3 3, P11 1                                         |
| clinical addendum encounter form v1.0                 | yes    | opens |                         |                                                           |
| clinical encounter form v1.0                          | no     | held  | H4 1                    | P1 2, P3 2, P4 2, P9 1, P10 27, P11 1                     |
| clinical encounter form v1.1                          | no     | held  | H4 1                    | P1 5, P3 2, P4 1, P9 1, P10 18, P11 1                     |
| clinical encounter form v1.2                          | yes    | opens |                         | P1 5, P3 3, P4 1, P9 1, P10 18, P11 1                     |
| clinical encounter form v1.3                          | no     | held  | H1 4, H4 2, H5 1, H7 3  | P1 17, P3 6, P4 2, P7 5, P8 2, P9 1, P10 62, P11 1        |
| clinical encounter form v1.4                          | no     | held  | H1 4, H4 21, H5 9, H7 2 | P1 18, P3 12, P4 2, P7 13, P9 2, P10 34, P11 1            |
| clinical encounter test form v10.0                    | no     | held  | H4 2, H5 1, H7 3        | P1 16, P3 6, P4 2, P7 3, P8 2, P9 1, P10 63, P11 1        |
| clinical review notes v1.0                            | yes    | opens |                         | P9 1, P11 1                                               |
| clinical summary form v1.0                            | no     | held  | H8 1                    | P9 2, P11 1                                               |
| consent form v1.2                                     | no     | opens |                         | P11 1                                                     |
| continuation form v1.0                                | no     | opens |                         |                                                           |
| counselling form v1.0                                 | yes    | held  | H8 1                    | P11 1                                                     |
| critical assessment form v1.0                         | no     | opens |                         | P3 3, P4 1, P11 1                                         |
| cwc follow up form v1.1                               | no     | held  | H4 2                    | P3 13, P4 1, P7 3, P11 1                                  |
| death reporting form v1.0                             | yes    | opens |                         | P11 1                                                     |
| death reporting form v1.1                             | yes    | opens |                         | P1 1, P11 1                                               |
| defaulter tracing form v1.2                           | yes    | held  | H9 1                    | P4 1, P7 1, P10 2, P11 1                                  |
| dental clinical form v1.0                             | yes    | opens |                         | P1 1, P2 1, P3 2, P9 2, P10 12, P11 1                     |
| ebola screening form v1.0                             | yes    | opens |                         | P3 2, P9 1, P10 10, P11 1                                 |
| enhanced adherence encounter form v1.1                | yes    | opens |                         | P11 1                                                     |
| facility internal movement form v1.1                  | no     | held  | H1 1                    | P11 1                                                     |
| family planning encounter form v1.1                   | yes    | opens |                         | P1 2, P3 1, P7 1, P9 1, P10 1, P11 1                      |
| filter clinic attendance card                         | no     | opens |                         | P1 3, P9 1                                                |
| haemodialysis encounter form v1.0                     | yes    | opens |                         | P3 8                                                      |
| hiv exposed infant follow up card v1.4                | yes    | opens |                         | P11 1                                                     |
| home visit form v1.2                                  | yes    | opens |                         | P11 1                                                     |
| immunization encounter form v1.0                      | yes    | opens |                         | P1 1, P3 12, P9 3, P11 1                                  |
| inpatient discharge form v1.0                         | yes    | opens |                         | P3 2, P7 1, P11 1                                         |
| interfacility referral form v1.1                      | yes    | opens |                         |                                                           |
| intra-dialytic monitoring tool v1.0                   | yes    | held  | H2 1, H5 1              |                                                           |
| lab order encounter form v1.3                         | yes    | opens |                         | P3 1, P4 1, P11 1                                         |
| maternal and perinatal death notification form v1.0   | no     | opens |                         | P3 1, P4 1, P11 1                                         |
| maternity admission form 1.1                          | no     | opens |                         | P3 3, P11 1                                               |
| maternity admission form v1.0                         | yes    | opens |                         | P3 3, P11 1                                               |
| maternity admission form v1.2                         | no     | opens |                         | P1 7, P3 3, P11 1                                         |
| maternity delivery form v1.0                          | yes    | opens |                         | P11 1                                                     |
| maternity discharge form v1.0                         | yes    | opens |                         | P3 1, P11 1                                               |
| maternity labour and delivery form v1.0               | yes    | opens |                         | P11 1                                                     |
| maternity labour and delivery form v1.1               | no     | opens |                         | P1 6, P9 1, P11 1                                         |
| mdt form v1.3                                         | yes    | held  | H1 1, H2 1, H11 1       | P1 1, P7 1                                                |
| medication refill encounter form v1.6                 | yes    | opens |                         | P4 1, P8 1, P11 1                                         |
| mental health review form v1.1                        | yes    | opens |                         | P11 1                                                     |
| mental health screening form v1.4                     | yes    | opens |                         | P1 2, P3 4, P11 1                                         |
| mental health screening form v1.5                     | yes    | opens |                         | P1 2, P3 4, P11 1                                         |
| mental health treatment form v1.0                     | yes    | opens |                         | P3 3, P4 2, P9 1, P10 2, P11 1                            |
| mnch clinical encounter form v1.1                     | no     | held  | H1 3, H7 1              | P1 36, P2 1, P3 9, P4 2, P7 5, P8 1, P9 5, P10 53, P11 1  |
| mnch clinical encounter form v1.2                     | no     | held  | H4 2, H7 1              | P1 26, P2 1, P3 8, P4 2, P7 5, P8 1, P9 2, P10 41, P11 1  |
| mnch immnunization form v1.1                          | no     | held  | H5 1                    | P1 1, P3 9, P9 2, P11 1                                   |
| moh 733 nutrition encounter form v1.0                 | no     | opens |                         |                                                           |
| mortality admission form v1.1                         | no     | opens |                         | P1 1, P3 3, P9 1, P11 1                                   |
| mortuary discharge form v1.1                          | no     | opens |                         | P3 3, P9 1, P11 1                                         |
| ncd encounter form v1.1                               | yes    | opens |                         | P3 2, P10 1, P11 1                                        |
| ncd enrollment form v1.0                              | yes    | opens |                         | P1 2, P3 1, P5 14, P9 1, P10 22, P11 1                    |
| ncd follow up form v1.0                               | no     | opens |                         | P1 2, P3 1, P5 14, P9 1, P10 22, P11 1                    |
| neonate 0-48hrs clinical form v1.0                    | no     | opens |                         | P3 8, P4 4, P10 6, P11 1                                  |
| newborn admission form v1.0                           | yes    | opens |                         | P3 1, P4 1, P9 1, P10 5, P11 1                            |
| newborn and infant review form v1.0                   | no     | opens |                         | P3 6, P4 3, P11 1                                         |
| nutrition assessment form v1.0                        | no     | opens |                         | P2 1, P3 1, P9 1, P10 32, P11 1                           |
| nutrition assessment form v1.1                        | yes    | held  | H4 3                    | P1 4, P2 1, P3 1, P8 1, P9 1, P10 32, P11 1               |
| occupational therapy form v1.0                        | no     | opens |                         | P3 2, P4 4, P9 1, P10 6, P11 1                            |
| oncology cervical cancer ccreening form v1.0          | no     | held  | H2 1, H3 1, H8 1        | P1 1, P11 1                                               |
| opd death reporting form v1.0                         | no     | opens |                         | P11 1                                                     |
| ophthamology clinical form v1.0                       | yes    | opens |                         | P1 4, P3 3, P11 1                                         |
| orthopedic clnic form v1.0                            | no     | opens |                         | P1 3, P2 2, P3 3, P4 4, P9 1, P11 1                       |
| otz activity form v1.1                                | yes    | opens |                         | P11 1                                                     |
| otz discontinuation form v1.1                         | no     | opens |                         |                                                           |
| otz enrollment form v1.1                              | no     | opens |                         | P11 1                                                     |
| outreach pre follow up form v1.1                      | yes    | opens |                         | P3 5, P11 1                                               |
| pediatric ahd visit form v1.3                         | yes    | opens |                         | P1 1, P3 3, P5 14, P7 5, P8 2, P9 6, P10 32, P11 1        |
| pediatric initial encounter form v2.0                 | yes    | opens |                         | P1 13, P3 9, P5 14, P7 1, P8 4, P9 6, P10 29, P11 1       |
| pediatric return encounter form v2.1                  | yes    | opens |                         | P1 2, P3 5, P5 14, P7 4, P8 2, P9 3, P10 33, P11 1        |
| periodontics clinical form v1.0                       | no     | opens |                         | P1 3, P9 1, P11 1                                         |
| physical wellness check form v1.0                     | yes    | opens |                         | P3 2, P11 1                                               |
| physiotherapy clinic form v1.0                        | yes    | opens |                         | P1 10, P3 2, P9 1, P11 1                                  |
| pnc clinical encounter form v1.0                      | no     | held  | H5 1, H7 1              | P1 23, P2 1, P3 13, P4 1, P7 5, P8 1, P9 2, P10 31, P11 1 |
| pnc initial visit form v1.0                           | yes    | opens |                         | P1 6, P3 6, P4 1, P7 4, P8 1, P9 3, P10 17, P11 1         |
| pnc return visit form v1.1                            | yes    | opens |                         | P1 3, P3 6, P4 1, P7 4, P8 1, P9 3, P10 16, P11 1         |
| post anaesthesia care unit notes v1.0                 | no     | held  | H8 1                    | P1 1, P11 1                                               |
| post exposure prophylaxis encounter form v1.0         | yes    | opens |                         | P3 1, P10 1, P11 1                                        |
| post exposure prophylaxis follow up form v1.0         | no     | opens |                         | P3 2, P9 1, P10 2, P11 1                                  |
| post exposure prophylaxis initial encounter form v1.0 | no     | opens |                         | P1 1, P3 1, P9 1, P10 2, P11 1                            |
| post moterm form v1.0                                 | yes    | opens |                         | P3 1, P9 1, P11 1                                         |
| postnatal mother review 0-48hrs form v1.2             | no     | held  | H5 1, H9 1              | P1 17, P3 4, P7 2, P9 1, P11 1                            |
| pre anaesthesia checklist v1.0                        | yes    | opens |                         | P10 3, P11 1                                              |
| pre authorization form v1.0                           | yes    | opens |                         | P3 1, P11 1                                               |
| pre exposure encounter form v1.0                      | no     | held  | H2 1, H4 3, H5 1, H7 1  | P1 3, P3 2, P11 1                                         |
| pre exposure prophylaxis initial encounter form v1.4  | yes    | opens |                         | P1 1, P3 1, P4 1, P11 1                                   |
| pre operation checklist clinical form v1.0            | yes    | opens |                         | P10 17, P11 1                                             |
| psychosocial counselling form v1.1                    | yes    | opens |                         | P10 1, P11 1                                              |
| sgbv encounter form v1.0                              | no     | opens |                         | P4 1, P11 1                                               |
| social work form v1.0                                 | no     | held  | H2 1                    | P11 1                                                     |
| surgical safety checklist (sign in) form v1.0         | yes    | opens |                         | P11 1                                                     |
| surgical safety checklist (sign out) form v1.0        | yes    | opens |                         |                                                           |
| tb screening form v1.0                                | yes    | opens |                         |                                                           |
| tb treatment form v1.0                                | no     | held  | H5 1                    | P3 2, P8 1, P9 2, P11 1                                   |
| tb treatment form v1.1                                | yes    | held  | H5 1                    | P3 9, P8 1, P11 1                                         |
| telecare form v1.4                                    | yes    | held  | H9 1                    | P1 14, P3 3, P10 1                                        |
| theatre notes form v1.0                               | yes    | opens |                         | P1 1, P2 3, P9 2                                          |
| theatre nursing notes v1.0                            | yes    | held  | H1 1, H2 1              |                                                           |
| treatment sheet v1.0                                  | no     | opens |                         | P9 1, P11 1                                               |
| triage encounter form v1.0                            | yes    | opens |                         | P9 1, P11 1                                               |
| triage encounter form v1.1                            | yes    | opens |                         | P3 1, P8 2, P10 1, P11 1                                  |
| triage encounter form v1.2                            | no     | opens |                         | P3 1, P8 2, P10 1, P11 1                                  |
| ward admission form v1.0                              | no     | opens |                         | P3 2                                                      |
| ward admission test form v10.0                        | no     | opens |                         | P3 1                                                      |
| who labour care guide v1.0                            | yes    | held  | H2 1                    | P9 3                                                      |
| youth ahd visit form v1.3                             | yes    | opens |                         | P1 5, P3 5, P5 14, P7 5, P8 1, P9 4, P10 34, P11 1        |
| youth initial encounter form v2.1                     | yes    | opens |                         | P1 7, P3 9, P5 14, P7 3, P8 2, P9 4, P10 26, P11 1        |
| youth return encounter form v2.2                      | yes    | opens |                         | P1 6, P3 5, P5 14, P7 4, P8 1, P9 4, P10 37, P11 1        |
| test tb                                               | no     | opens |                         | P1 2, P3 5, P4 1, P5 14, P7 4, P8 1, P10 25, P11 1        |
| test                                                  | no     | held  | H1 4, H4 21, H5 2, H7 2 | P1 18, P3 12, P4 2, P7 13, P9 2, P10 34, P11 1            |

## The forms the site corrects, read with its corrections

| Form                        | State | Held for | Reported                 |
| --------------------------- | ----- | -------- | ------------------------ |
| defaulter tracing form v1.2 | opens |          | P4 1, P7 1, P10 2, P11 1 |
| telecare form v1.4          | opens |          | P1 14, P3 3, P10 1       |

## The O3 dialect's five demo forms, read with the mark

| Form                                    | State | Held for   | Reported |
| --------------------------------------- | ----- | ---------- | -------- |
| form-engine-cookbook-core_demo          | held  | H1 7, H2 2 | P3 17    |
| form-engine-cookbook-library-core_demo  | opens |            | P3 3     |
| ipd_admission_request-core_demo         | opens |            | P4 4     |
| mental_health_assessment_form-core_demo | held  | H4 2       | P3 11    |
| surgery-core_demo                       | opens |            |          |
