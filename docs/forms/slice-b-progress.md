# Slice B, a group inside a repeating group: the builder's running note

Branch `slice-b`, made from `slice-b-design` (`e8b58fd`). The brief is section 13 of
`nested-groups-finding.md`.

## Stopped after sitting 1: one green check turns red

`nested-plan-never-silent` was green and is now red: "a repeating group in a repeating group,
deep#0#0: no question stands at deep#0#0". Two helpers of the checks read one `#row` only:

- `questionAt` (`engine/e2e/forms-count/support/answer.ts`) takes `/#\d+$/` off an address.
- `pathAt` (`engine/e2e/forms/support/nested.ts`), through `parted`, splits off one row.

Any address of the designed shape (`deep#0#0`) fails them, whether the plan is made or stopped.
Section 13 asks for that address and asks this check to stay green; both cannot hold until the
helpers read any number of rows. The builder may not edit them. Needed from a checks sitting:

- `questionAt`: take off `/(#\d+)+$/`.
- `pathAt`: the key is what stands before the first `#`, the rows are all that follow; `pathOf`
  takes the list.
- Look too at `oneRowEach` (same file as `questionAt`), which gives `rows` by bare id: a group
  inside a row now needs `id#0`. So does the walk's `addressOf` (`nested.ts`), which writes `#0` once.

Tried in a throwaway copy, then put back: with the first two changed and H12 let past for this run,
all 16 checks of `nested-groups.check.ts` passed, the three pending ones included.

## Done (sitting 1: state and plan)

- State: an address is the key and one `#row` for each repeating group above, outermost first.
  `row` is the innermost, `outerRows` the ones above. `rows` for a group inside a row is keyed
  `id#<outer row>`; a bare id is not read for it. The inner group is laid once for each outer row.
  A rule reads a name from the rows it shares with the asker. A required group is asked in each row.
- Plan: the inner group is a member of its outer row's group, at `o4-forms-<key>-<o>-<i>`.
  `pathOf(key, rows)` also takes a list. Only a group with two groups above it is stopped.
- Reader: a rule in an inner row that names a question of its outer row is typed as one answer, not
  a list. The hold H12 is as it was: this shape does not open yet.
- One change to a check: `BEGUN` in `nested-groups.check.ts` gained `'inner#0': [0]` and
  `'inner#1': [0]`. The bare `inner: [0]` stays, because the same value begins the made-up repeating
  group in a plain group. No assertion changed.
- Builder's own tests: `engine/packages/forms/src/state/nested-rows.test.ts`.

The reader's findings, the addresses walked, the answers given and the answers lost were compared
for all 125 files, before and after: the same.

## In hand

Nothing. Sitting 2 is not begun.

## Next (sitting 2)

1. The helpers above, by a checks sitting. Then run `check:forms`.
2. `save/edit.ts`: reading back (`inRepeat` becomes a depth; `questionAt` takes off as many numbers
   as that), every place that writes `key#row`, matching by path, concept and the group's path.
3. `save/compare.ts`, `save/print-save.ts` (`pathOf(question, row)`), `state/print-state.ts`.
4. Only then narrow the hold in `reader/read.ts`. Until then the plan makes rows in rows, and a
   plain group in rows, that the edit cannot yet read back; no such form opens.
5. For the checks of rows that do not run on: without `rows`, the state fills 0 to the highest row
   at both levels, as it did at one level before. A required question is then refused in the empty
   row between.
