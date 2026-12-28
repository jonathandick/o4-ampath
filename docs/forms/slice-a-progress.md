# Slice A, a group inside a plain group: the builder's running note

Branch `slice-a`, made from `hold-build` (`f2bc0db`). The brief is section 5 of
`nested-groups-finding.md`.

## Built

A plain or repeating group inside a plain group that is itself in no group is saved as a group that
is a member of a group, read back, compared, and edited: changed, added to and voided. The data
layer reads members two levels down. The screen's few lists that looked one level into groups look
all the way. The hold H12 is lifted for that shape only. Still held: a group inside a repeating
group, and a group three deep. A holder is as before. The four pending entries of slice A's checks
are deleted.

**Opens again:** paediatric return v2.1, and no other form. ANC initial and return and PNC initial
and return have a repeating group inside a repeating group (slice B). Telecare v1.4 is no longer
held for H12, and stays shut for H2, H8 and H9. `forms/forms.json` is not changed.

## The runs

- tsc (`tsc -b` over the packages, and `e2e/tsconfig.json`): clean.
- `check:forms`: 878 passed, 5 failed, 21 pending.
- `check:form-checker`: 106 passed, 1 failed, 1 pending.
- `check:form-dialects`: 28 passed, 3 failed.
- `check:forms-screen`: 372 passed, 8 pending.
- `./check guard`: nothing refused.

## The red checks

No check was edited by this slice. _Since the project owner's decision of the same evening, the first
eight below are retired or trimmed (`docs/checks-retired-as-figures.md`); `fc18-none-lost` reads the note's places,
by his answer of 23:06, and is green._

| Check | Why it is red |
| --- | --- |
| `corrected-telecare` | Expects telecare held for H12 twice. Its two inner groups are plain in plain. No form reopened. |
| `s10-Ra-not-required`, `s10-Ra-again`, `s10-Ra-answer` | Their made-up plain group in a plain group now opens; they expect it held for H12. |
| `s8-Na-settings` | Paediatric return v2.1 reopened; expects it held for H12. |
| `fd-ampath-census` | Paediatric return reopened: 8 / 78 / 39, expects 8 / 77 / 40. |
| `fd-ampath-findings`, `fd-no-leak` | Four H12 findings are gone: two of paediatric return, two of telecare. |
| `fc18-none-lost` | Red before this slice, for a note's place. Now 18 places of H12, was 22. |

In a throwaway copy where a form that opens was let past the checks' "held for H12" assertion, and
the two H12 causes were taken out of `corrected-telecare`'s lists, those checks of the core suite
passed (`s10-Ra-*`, `s8-Na-settings`, `corrected-telecare`). `s10-Ra-again` needs no other change.
`s5-4f-date-rules-of-open-forms` stays green: ANC return v1.0 is still shut.

## Tried on the Docker backend (made-up data)

Paediatric return v2.1, with a mental health row and two medication rows: saved; then inner answers
added to a saved encounter that had none, one changed, a row added, an answer added to a held row,
one cleared, a row voided, the mental health group voided, and the date changed with inner answers
held. Each was taken, and what the backend holds compared the same: each inner group a member of
"Comorbid illness group", its answers its members. A made-up plain group in a plain group was saved
and edited the same way.

**One edit the server refuses** (500, "possible non-threadsafe access to session", nothing changed):
the date changed in the same edit that strikes out every member a group holds and adds another to
it. Met with an inner group as the only member; the same request on a group one level deep is
refused too, so it is not from nesting. It was found by hand-written requests and one made-up form.

## Not done, and for others

- Not put on `forms/forms.json`.
- `check:forms-count` for paediatric return fails at "TB Treatment plan:" (`noAnswerTaken`), with the
  words it had on `e2e/forms-count/failing.json` before the hold. It is not on that list now.
- Not run: the backend and browser suites, the whole count, the distribution's scenarios.
- The screen was not looked at in a browser with an inner group drawn.
- A member's own date and reference range are not read back, at any level, as before this slice.
