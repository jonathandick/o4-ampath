# Slice B, a group inside a repeating group: the builder's running note

Branch `slice-b`, made from `slice-b-design` (`e8b58fd`). The brief is section 13 of
`nested-groups-finding.md`.

## Do not merge before the screen is built

The hold is lifted for this shape, and the screen (sitting 3) is not built. The screen keeps rows
by a group's bare id and writes `key#row`, so what is typed into an inner group on these branches
is not at an address the core reads, and would not be saved. No form of the four is on
`forms/forms.json`.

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

## Not done

- The screen and its store; the try on the Docker backend; the count, backend and browser suites.
- `forms-count/support/one-form.ts` has an `addressOf` of its own that writes one row, used to
  name a refused answer when its path is not among the filled ones.
- A rule's outcome (`FormState.rules`) says only the innermost `row`.
- Without `rows`, the state fills 0 to the highest row at both levels, as at one level before. A
  required question is then refused in an empty row between: allow for it in the check of rows that
  do not run on.
- Section 14's stop, and three deep.
