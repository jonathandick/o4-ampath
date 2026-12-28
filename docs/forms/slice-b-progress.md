# Slice B, a group inside a repeating group: the builder's running note

Branch `slice-b`, made from `slice-b-design` (`e8b58fd`). The brief is section 13 of
`nested-groups-finding.md`.

Branch `slice-b-ready`, made from `main` (`eaf1b94`), holds `slice-b` and `slice-b-checks` together.

## For an architect

Seen by the checks' sitting; no check was written for either, and neither is mended.

- **Rows that do not run on.** Where the caller gives no `rows`, the state fills 0 to the highest
  row. A required question can then be refused in an empty row between.
- **A number named from outside its group.** A rule outside a repeating group that names a number
  question inside it sees an empty list. A coded question named so is seen rightly.

## Done

- **State** (sitting 1): an address is the key and one `#row` for each repeating group above,
  outermost first; `row` is the innermost, `outerRows` the ones above; `rows` for a group inside a
  row is keyed `id#<outer row>`; the inner group is laid once for each outer row; a rule reads a
  name from the rows it shares with the asker; a required group is asked in each row.
- **Plan**: the inner group is a member of its outer row's group, at `o4-forms-<key>-<o>-<i>`.
- **Read back and edit**: a path is read with as many row numbers as the question is repeats deep;
  a held observation is matched only inside the group whose path it is planned in.
  `save/compare.ts` already held this and is not changed. `print-save.ts` takes the rows.
- **Reader**: H12 holds a group with two groups above it, and a group written inside something in a
  group that is no group. A rule in an inner row naming a question of its outer row is typed as one
  answer.
- The three `nested-rows-in-rows*` entries are off `pending.json`; the checks pass.
- `README.md` and `harness/check-engine.sh` expect `s5-4f-date-rules-of-open-forms` red.
- Own tests: `engine/packages/forms/src/state/nested-rows.test.ts` (read back, and the edit's
  table), `engine/e2e/forms/support/rows.test.ts` (the helpers).

## After the checks (branch `slice-b-ready`)

- **Mended:** an inner row held in the wrong outer row's group, or in none, was struck out and added
  again while its answers were kept under the struck group, so each was held twice.
  `save/edit.ts` now ties a held observation to the very group that was kept, not to any group of
  the same path. Own test in `nested-rows.test.ts`. Tried on the Docker backend with a throwaway
  script, for both cases: before the mend 11 observations were live where 9 are right; after it, 9.
- The three `rows-in-rows-screen-*` entries are off `e2e/forms-screen/pending.json`; the screen
  met them as built.
- The only red check is `s5-4f-date-rules-of-open-forms`. The count and browser suites were not run.

## Changes to check files, and why

- `nested-groups.check.ts`: `BEGUN` gained `'inner#0': [0]`, `'inner#1': [0]`.
- With the coordinating session's leave, helpers only, the same for no row or one row:
  `questionAt` and `oneRowEach` (`forms-count/support/answer.ts`); `parted`, `pathAt` and the
  walk's `addressOf` (`forms/support/nested.ts`). No assertion or expected value changed.

## Red checks of the core suite, after the hold was narrowed (17)

| Checks | Why |
| --- | --- |
| `s10-Ra-not-required`, `-again`, `-answer`, `s8-Na-settings`, `corrected-telecare` | Red before this branch. |
| `s5-4f-date-rules-of-open-forms` | Named by section 13. |
| `s10-Ra-pnc`, `s8-Ae`, `s8-Na-eight`, `s7-Rm-open`, `s7-Id-own-group` | Expect one of the reopened forms held for H12: the kept list. |
| `in-plan-` and `in-plan-outside-anc-{initial,return}-…` (4), `sweep-anc-{initial,return}-…` (2) | `not-shown.json` and `sweep.json` name `mhealth#0` and the two beside it; the address is now `mhealth#0#0`. No answer can show them: "Chronic illness" does not offer the concept the group asks for (section 4). Nothing else in them is out. |

A walk of the four forms and ANC encounter: nothing lost and nothing stopped. For a checks sitting:
those two lists, and the kept list.

## Sitting 3: the screen and the try on the backend

- The store holds an inner group's rows under `id#<outer row>`; each outer row draws its own inner
  rows and its own "Add"; a drawn question has its whole address; removing an outer row removes its
  inner rows and their answers; after "Remove" the focus goes to that group's own "Add". Own tests:
  `engine/packages/forms-ui/src/store.test.ts`. `check:forms-screen`: 372 passed, 8 pending.
- Looked at in a browser with a made-up form and two outer rows (by a throwaway scenario): axe
  found nothing; added, removed and saved. A saved encounter opened in the browser was not tried;
  the store's test covers its rows.
- **For the screen checks:** the test page's made-up server (`e2e/forms-screen/page/main.ts`,
  `heldFrom`) holds members one level deep, so a save of rows in rows reads back "not the same".
  With it made to hold two, in the throwaway run, the save compared the same. Not changed here.
- Docker backend, made-up data, PNC initial v1.0, two outer rows (hypertension with two drug rows,
  diabetes with one), by a throwaway run through the data layer. Each was taken:

| Step | Edit sent | What the backend then held |
| --- | --- | --- |
| Saved | | Each inner group a member of its outer row's group, its answers its members. |
| Inner answer changed | 1 replaced | `…-hyperdetailed-0-1` as before, with the new dose. |
| Inner row added | 1 added (the group with its members) | `…-diabetesdetailed-1-1` in `…-illnessGroup-1`. |
| Inner row removed | 3 voided | `…-hyperdetailed-0-0` gone with its two answers; the outer row kept. |
| Outer row removed | 8 voided | `…-illnessGroup-1`, both its inner groups and their members gone. |

Each compared the same as a new plan of the same answers. At the last step the comparison named one
difference, the encounter's time: the throwaway run planned it anew a second later.

## Not done

- The count and browser suites. Through the browser against the Docker backend.
- `forms-count/support/one-form.ts` has an `addressOf` of its own that writes one row, used to
  name a refused answer when its path is not among the filled ones.
- A rule's outcome (`FormState.rules`) says only the innermost `row`.
- Without `rows`, the state fills 0 to the highest row at both levels, as at one level before. A
  required question is then refused in an empty row between: allow for it in the check of rows that
  do not run on.
- Section 14's stop, and three deep.
