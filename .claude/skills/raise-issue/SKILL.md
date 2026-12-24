---
name: raise-issue
description: Use when a bug, an open question or a feature request for this repository should be reported, written up or filed as a GitHub issue, including findings met while working on something else.
---

# Raise an issue

The repository and its issues are public. No person's name, no email address, no link to a
session, no name of a model, nothing quoted from anybody, and nothing about a real patient.
Made-up data only.

## Steps

1. Read `docs/issues.md`. Its rules hold here.
2. Search open and closed issues first, with a few different words for the same cause:

   ```sh
   gh api -X GET search/issues -f q='repo:jonathandick/o4-ampath is:issue <terms>'
   ```

3. If an issue for the same cause exists, add a short comment only if you bring a new fact.
   Otherwise do nothing, and say in your report which issue it is.

   ```sh
   gh api -X POST repos/jonathandick/o4-ampath/issues/<number>/comments -f body='<the new fact>'
   ```

4. Otherwise draft one issue for each cause, in plain words a clinician can follow, using the
   fields of the matching form in `.github/ISSUE_TEMPLATE/`. Each field's label is a `###`
   heading in the body:

   - Bug (`bug.yml`, label `bug`): What was done; What was expected; What happened; Where.
   - Open question (`question.yml`, label `question`): The question (one sentence); The
     options, and what each gives up; Who can answer it (a role, not a name).
   - Feature request (`feature.yml`, label `enhancement`): Who needs it, and why; What they
     would see.

   End the body with `Nothing here is about a real patient.` Write it only after reading the
   draft, and anything attached to it, to see that it is true.

5. **Do not file unless you are the coordinating session, or the user asked for this issue to be
   filed.** A working session returns the draft (title, body, labels) in its report and stops
   here. The coordinating session files at most once in a sprint or a release, after taking out
   the repeats.
6. To file, write the body to a file outside the repository and check it with the guard, then
   send it:

   ```sh
   node checks/guard.mjs --text <body-file>
   gh api -X POST repos/jonathandick/o4-ampath/issues \
     -f title='<title>' -F body=@<body-file> -f 'labels[]=bug'
   ```

   Repeat `-f 'labels[]=...'` for each label. Use only labels that exist
   (`gh api repos/jonathandick/o4-ampath/labels --jq '.[].name'`); name a missing one in the
   body instead. Check the title for the same things as the body.

Never file more than five issues in one sitting without the user's word.
