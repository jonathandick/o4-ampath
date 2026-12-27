# Form building, step F2, the build half: one form rebuilt from its owner's document

27 Dec 2026. One sitting. Step F2 of the plan in
[the form-building design](../../design/form-building.md): a sitting that has not seen the form
AMPATH published rebuilds it from [the document of F1](../f1/enhanced-adherence-owner-document/README.md)
and the dictionary. This is an experiment. Nothing here goes into the site's forms; AMPATH's
files were not touched; there is no patient data. The comparison with AMPATH's file is another
sitting's work and is not on this page.

| File                                                                               | What                                                                |
| ---------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| [reading-back.md](reading-back.md)                                                 | What was understood, what was decided, the five questions asked     |
| [rebuilt/enhanced-adherence-rebuilt.json](rebuilt/enhanced-adherence-rebuilt.json) | The schema, in AMPATH's shape                                       |
| [rebuilt/build-record.yaml](rebuilt/build-record.yaml)                             | For each question and each choice: the concept, its source, why     |
| [rebuilt/concept-drafts.md](rebuilt/concept-drafts.md)                             | Four drafts of new concepts, for a dictionary keeper                |
| `tools/form-building/f2/build.mjs`                                                 | Writes the schema and the record from one table, so that they agree |

## In short

- **All 24 questions were built** from the document alone. 20 have a concept or need none; **4
  (the session dates) have none**, because neither the 2020 export nor CIEL has one, and none was
  invented.
- **5 questions were asked back** (the prediction allowed 6). None could be answered here.
- **The checker finds nothing:** 0 certain, 0 against the 2020 export, 0 warnings. That is
  **not** a clean bill: four questions have no concept and the checker does not say so (below).
- **My guess, before any comparison: 19 or 20 of 24 the same in concept, 24 of 24 the same in
  kind of answer.**
- **Blindness held for AMPATH's file, and was weakened by the dictionary**, in a way the design
  did not foresee. Read the next part before trusting any count.

## Blindness: what was read, and what leaked

**Not opened, listed or searched:** any form file whose name has "adherence" in it; the
held-back folder of F1; the F3 folder; AMPATH's form repositories; any commit, diff or log of
those. No search was run across `forms/`.

**Read:** the design page; F1's page down to its marked line; F1's template and filled document;
the dictionary kept at `engine/harness/forms-dictionary/` and its page; `specs/form-checker.md`
and `specs/form-checker-how.md` in part; parts of the engine's rule reader
(`engine/packages/forms/src/rules/parse.ts`, `reader/key-table.ts`) and one engine amendment's
key table; `forms/forms.json` (names only). **Three other forms, by name, for the schema's
shape:** the psychosocial counselling form v1.1 (whole), the multidisciplinary team form v1.3
and the adult return form v2.1 (their top lines, a count of the keys they use, the first few
questions that fill from the last visit or carry guidance, and the free-words questions of
their assessment pages).

**Seen by accident, exactly:**

1. One line of F1's page below its marked line, printed by a search for where the line was:
   "The reasons are in the held-back page and are kept off this one." It says nothing of the
   form.
2. **The kept dictionary is not the 2020 export. It is the list of concepts that the 125 forms
   name,** each with a count of the forms that name it and the roles it has there. So:
   - it holds four entries with **no public source** whose names are the labels "Session one
     date:" to "Session four date:", each named by one form, as a question and in a last-visit
     rule. That told me AMPATH's form has concepts for the four dates and that they are in no
     public dictionary. Their identifiers were on my screen. **Rows 10, 15, 21 and 23 are not
     blind.** I did not use the identifiers: a stand-in is not a dictionary entry, and to use
     them would be to copy the form;
   - a search of it for "adherence" returns thirteen concepts of the 2020 export named
     "ENHANCED ADHERENCE SESSION …", most named by exactly one form, as a question and in a
     last-visit rule. A real dictionary has some 10,000 concepts and no such marks. Here the
     right concept was always among about 4,300 that are known to be used, and the form count
     hinted which. I judged on names and mappings and did not choose by the count, but I saw
     it. **Rows 4 to 9, 11 to 14, 16 to 20 and 22 are blind as to AMPATH's file and helped by
     the dictionary's make-up;** the semantics step was easier here than it will be on a site.

## What an agent could do from the document alone

- **The whole layout:** pages, sections, order, labels, guidance, which are required, the date
  check and its message. The document's sheet 1 line "true of many questions" carried most of
  the rules in one paragraph and read without doubt.
- **Every free-words question's concept,** from the question's words and its section, because
  the site's dictionary names its concepts by session ("SESSION 2, ADHERENCE PLAN REVIEW"). The
  document's remark "kept separately for session 2 and for session 3" was what sent me to look
  for one concept for each session and not one for all. Without that remark I would have asked.
- **The fill from the previous visit,** in two of its three conditions.

## Where the document was not enough

| What                                            | Why                                                                                                                                                                                           |
| ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The kind of visit (the encounter type)          | The schema needs an identifier that is not a concept. Plain words cannot give it and no dictionary holds it. It is IT's to supply; the template has no place for "IT fills this"              |
| What three of row 8's choices mean              | "Support group", "Psychological counseling", "Medical clinics" each fit two or three answers of the site's list. The document gave the words on the form, not what a counsellor means by them |
| "Written less than 180 days ago"                | Said plainly, and I could not write it: no rule I read takes the date of a previous answer. A rule can be plain to a reader and still have no known spelling in the schema                    |
| Row 22, "offered beside the box"                | I took it to be the schema's last-visit expression without the fill. A guess at a drawing; it changes nothing recorded                                                                        |
| Whether row 24 is the same note as other forms' | "Same as on another form?" said "I don't know" on every row. For 23 rows it did not matter. For row 24 it was the whole question                                                              |

## Where the dictionary step was hard, and why

- **The kept dictionary has no descriptions.** The design says a match is judged on the meaning
  "from the concept's description, not only its name". Every match here was judged on a name and
  a mapping. For "NEW BARRIERS" against "EMERGING ISSUES" and "Repeat viral load?" against
  "VIRAL LOAD TEST", the name was all there was.
- **A name and its mapping disagreed.** Row 24's concept is named "THERAPEUTIC PLAN NOTES" and is
  mapped to CIEL's "clinical impression comment" and to its "treatment plan" both. What settled
  it was how two other forms use it, not the dictionary.
- **A list's answers are found by guessing names.** The site's referrals question has 151
  answers, 66 of which are not in the kept file at all. "Nutrition" is "NUTRITIONAL SUPPORT",
  "LACE" is "LEGAL OFFICE"; nothing links the ward's word to the dictionary's but a reader's
  guess. One answer ("MENTAL HEALTH SERVICES") is typed as a number in the 2020 export.
- **"None found" could not be trusted,** as the design warns, and here the warning was right:
  the four dates are missing from the 2020 export and plainly exist on AMPATH's server.
- **Other dictionaries on Open Concept Lab had near matches** for the dates (two implementers
  have first, second and third session dates). The design's order would bring one in; neither is
  national, neither has a fourth, and the design does not say how an agent weighs an unknown
  implementer's concept against a new one. I asked.
- **Open Concept Lab answered without my sending a token.** Requests from this sitting go
  through a proxy that may add one, so I cannot say the public interface allows it unsigned.

Concepts by source: **site (2020 export) 17 questions and 7 choices; CIEL alone 0; another
dictionary 0; none found 4** (drafted); 3 questions need none. Of the 24 site concepts, 6 carry
a CIEL mapping in the export.

## The checker's findings, whole

Command, from `engine/` after `npm ci --ignore-scripts`:
`npm run forms:check -- ../docs/form-building/f2/rebuilt/enhanced-adherence-rebuilt.json --dictionary harness/forms-dictionary/ampath-dictionary.json`

```
Form check: POC Enhanced Adherence Encounter Form v1.1 (rebuilt at F2 from the owner's document) (version 1.1)
File: enhanced-adherence-rebuilt.json
Checked against: the 2020 export. Not the form owner's own dictionary.
Result: no faults found: 0 certain faults, 0 faults against the 2020 export, 0 warnings. Not changed: this tool never edits a form.
```

Nothing to mend, on the first run. **Two things it did not say and should have:**

1. **Four questions that save an observation have no concept.** Their answers could not be
   saved. The design counts "a concept the dictionary does not have" as a stop; a concept that
   is not there at all passes in silence. This is the honest remainder of the build, and I left
   it rather than quiet it with a made-up identifier.
2. **The form names no kind of visit** (`encounterType` is empty). Nothing is said.

Both are for the checker's keepers; neither was mended here.

## My own count, to set beside the comparison

A guess, made without seeing AMPATH's file.

| Measure               | Predicted by the design | My guess        | Why                                                                                                                                               |
| --------------------- | ----------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Same concept          | at least 19 of 24       | **19 or 20**    | Rows 1 to 3 need none. 16 free-words rows and row 8's question: I expect all 17. Row 24: likely. The four dates: none, so they cannot be the same |
| Same kind of answer   | at least 22             | **24**          | The document states each kind and I changed none                                                                                                  |
| Row 8's seven choices | not predicted           | **4 or 5 of 7** | The three asked about are coin tosses                                                                                                             |
| Questions asked back  | at most 6               | **5**           |                                                                                                                                                   |
| Certain findings      | none                    | **none**        | With the caveat above                                                                                                                             |

Where I expect to differ besides the dates: the fill from the previous visit (I left out the 180
days and may have spelt the rest otherwise); the number of lines of a box; whether guidance is
written once or twice; the form's top lines.

## How long each step took

By this container's clock, which read 18:22 at the start and 18:28 at the end. That is six
minutes for work that cannot have taken so little, so **the clock is not to be trusted** and I
have no better one. In order, and by my own sense of the share of the work: reading the design,
template and document, a fifth; the dictionary and Open Concept Lab, two fifths; the schema's
shape from three forms, a tenth; the schema and record, a tenth; these pages, a fifth. I have no
figure for reported cost. The sitting ended finished, not at a limit.

## What I would change

**In the template**

1. **A line on sheet 1 for IT:** the kind of visit, and anything else that is an identifier and
   not a meaning. The owner writes "a kind of its own"; someone must still supply it.
2. **For a list, a column "what each choice means, if the word is local".** "LACE" was spelt out
   and was matched at once. "Medical clinics" was not and was not.
3. **"Same as on another form?" should be asked form-wide for the common ends of a form** (the
   visit's details, the assessment note, the return date), where the owner is likeliest to know
   and the answer matters most.
4. **Keep "true of many questions".** It was the most useful line of the document.

**In the process**

1. **The dictionary given to a blind build must be a whole dictionary.** The kept file is a
   list of what the forms use, with counts; it leaks the answer and makes the step look easier
   than it is. For the next experiment, build the search copy from the whole 2020 export, with
   descriptions, and without the stand-ins.
2. **Descriptions.** The design's four tests of a match need them. Without them the record
   should say "judged on the name", as this one does.
3. **Say what an agent does with another implementer's near match** on Open Concept Lab: ask, as
   I did, or a rule.
4. **Say what goes in the schema when a concept is wanted and not yet made.** I left the concept
   out, which is honest and which the checker does not see. A checker kind for "an observation
   with no concept" would make the honest choice the visible one.
5. **The schema's rule language needs a page an agent can build from:** what a last-visit rule
   may read. I learnt it from three forms and the engine's reader, and still could not write
   "less than 180 days ago".
6. **The reading back was worth its step.** Four of the five questions were found while writing
   it or in the dictionary, before any schema existed; none came from the checker.
