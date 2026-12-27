# The recount: the sorting's pending checks brought to `main`'s figures

Status: **done on 27 Dec 2026 to brief 4 of `specs/form-checker-rulings.md` (fifth sitting, E6), read with F2, F4 and F5 of the sixth sitting.** Only checks on the pending list were edited. No green check, no code of the tool, no shared made-up form and no lint rule was touched, and no figure comes from the sorting's branch.

Counted on `main` at 8d03990: 87 passed, 23 pending, exit 2. It is the same after this change.

## Every figure changed

| Check              | What                                                         |              Old |               New | Moved by                                                                                                                                     |
| ------------------ | ------------------------------------------------------------ | ---------------: | ----------------: | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `fc31-totals`      | Warnings (the reader's by place, the others by fault)        |            1,686 |             2,044 | C2 (30 fewer of kind 9), then D1 (388 shared concepts)                                                                                       |
| `fc31-totals`      | Shared concepts                                              |         left out |           counted | D1: the kind is built                                                                                                                        |
| `fc31-totals`      | Forms: certain; against the export; warnings only; no faults | 100, 2, 8 and 15 | 100, 2, 11 and 12 | D1: three forms have a shared concept and nothing else. With shared concepts left out it is still 100, 2, 8 and 15, so nothing else moved it |
| `fc31-totals`      | Places of the certain faults                                 |              960 |             1,043 | D1's part 3, as F1 and F2 have it: kind 8 has 95 places in its 12 faults, where it had 12                                                    |
| `fc24-same-faults` | Places of the certain faults                                 |              960 |             1,043 | The same                                                                                                                                     |

Counted again and **not** moved: 737 certain; 50 against the 2020 export, with 50 places; the reader's 1,626 warnings, 314 when folded (`fc31-every-form`); every count of `fc32-table`, its 8 of no line, and its places by shelf (366, 75, 42 and 1,143); the certain faults and those against the export in the table's last line (`fc32-counts-every-form`).

## How places are counted (F2, F4)

By the run: each place in `where` is one, so two that differ only in `answer` are two. 63 places are for an answer, all of them kind 8's and all with a label. SGBV v1.0's `concept needed` has 84 places, 59 of them for an answer.

Two checks tell places apart by page, section and id (`fc24-same-faults`, its first part) or those and the rule (`fc31-every-form`). Both look at the reader's own warnings only, and none of those 1,626 places has an `answer`. Both compare whole lists, repeats kept, so nothing is folded by them. **They keep their own measure;** `answer.pointer` was not added.

## The line for an answer's place (F5)

- `fc24-same-faults` asks for today's `Where:` line and then `, answer "<label>" at <pointer>`, or `, answer at <pointer>` where the answer has no label. It has helpers of its own for this, `placeSaidSorted` and `expectedSorted`. `placeSaid`, `expected` and `fc24-same-faults-before-sorting` are as they were.
- `pointersOf` in `support/shelves.ts`, which only pending checks read, gives a place's pointer and then its answer's. So `fc32-default-every-form` and `fc32-all-every-form` ask for both too.

## Seven made-up forms corrected, and no assertion

The made-up forms of `checks/sorting.check.ts` were written before kind 5 was built. Many of their questions share one concept, which is now a true `shared-concept` warning on shelf A. **Seven checks could therefore never have turned green under a right sorting:** `fc32-shelves`, `fc32-unknown`, `fc32-default`, `fc32-all`, `fc32-shared-whole`, `fc32-result-line` and `fc32-result-kept`.

This is E1's case, and E1's cure is used: the form is corrected and not a line of what a check expects is changed. A few lines at the head of that file (`apart`) give each question a concept of its own, held as the first one was. The helpers in `support/made-up.ts` and `support/warned.ts` are not touched, and the other seven checks there keep their forms. **This is more than the brief's words, which speak of totals,** so it is set down here for the architect.

## Tried on a stand-in

In a throwaway copy outside the repository, the sorting's branch was merged with this one, and F5's line was added to its words. It was used to try the checks, never to take a figure.

- Without F5's line, `fc24-same-faults`, `fc32-default-every-form` and `fc32-all-every-form` were red, and the other 19 green.
- With it, **all 22 were green.** The two `-before-sorting` checks were red, as they should be.
- Six faults were then planted there, one at a time, and each was caught: a question's places for its answers dropped but the first (`fc24-same-faults`, `fc31-totals`); an answer's label not printed (`fc24-same-faults`); four places shown, not three (five checks); shelf D's mark not set (eight); shared concepts cut to three places (four); the table's new column counting all warnings (`fc24-counts`, `fc32-counts-every-form`).

## For the sorting's builder

By the script, if the fold is right: 732 warnings over all the files with 2,702 places, 515 of the 732 on shelf A (126 of the reader's, 381 shared concepts, 6 `answer-kind`, 2 `code-as-number`) and 7 under "Probably meant". No check holds these five figures; they are here to compare with.

## The script

It reads only the tool's own data and words, and uses none of the checks' helpers. In `engine/`:

```sh
node packages/forms/bin/check-form.mjs ../forms/files --dictionary harness/forms-dictionary/ampath-dictionary.json --json > main.json
node packages/forms/bin/check-form.mjs ../forms/files --dictionary harness/forms-dictionary/ampath-dictionary.json > main.txt
node recount.mjs main.json main.txt
```

```js
// Counts, from the tool's own data over AMPATH's 125 files, every figure the pending sorting checks
// hold. Usage, in engine/: node recount.mjs <data.json> [<words.txt>]
import { readFileSync } from 'node:fs';
const checks = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const tally = (list, of) => {
  const n = {};
  for (const one of list) n[of(one)] = (n[of(one)] ?? 0) + 1;
  return n;
};
const places = (faults) => faults.reduce((sum, fault) => sum + fault.where.length, 0);
const faults = checks.flatMap((check) =>
  check.faults.map((f) => ({ ...f, file: check.form.file })),
);
const graded = (grade) => faults.filter((fault) => fault.certainty === grade);
const grades = ['certain', 'against the dictionary', 'warning'];

console.log(
  'forms',
  checks.length,
  tally(checks, (check) => check.result),
);
for (const grade of grades)
  console.log(grade, graded(grade).length, 'faults,', places(graded(grade)), 'places');
for (const grade of grades) {
  const kinds = [...new Set(graded(grade).map((fault) => fault.kind))];
  for (const kind of kinds) {
    const those = graded(grade).filter((fault) => fault.kind === kind);
    const answers = those.flatMap((fault) => fault.where).filter((place) => place.answer);
    console.log(
      ' ',
      grade,
      '|',
      kind,
      those.length,
      'faults,',
      places(those),
      'places,',
      answers.length,
      'for an answer,',
      answers.filter((p) => p.answer.label === undefined).length,
      'of them with no label,',
      new Set(those.map((fault) => fault.file)).size,
      'forms',
    );
  }
}
const shared = faults.filter((fault) => fault.kind === 'shared-concept');
console.log('shared, probably meant', shared.filter((fault) => fault.probablyMeant).length);
const sgbv = faults.filter(
  (f) => f.kind === 'concept-id-malformed' && f.facts?.concept === 'concept needed',
);
for (const fault of sgbv)
  console.log(
    fault.file,
    '| concept needed',
    fault.where.length,
    'places,',
    fault.where.filter((place) => place.answer).length,
    'with answer',
  );

// The fold of rule 1: a form, a cause, and the sentence with names and figures set aside.
const reader = faults.filter((f) => f.kind === 'reader' && f.certainty === 'warning');
const sentence = (what) =>
  what
    .split(' The rule:')[0]
    .replaceAll(/"[^"]*"/g, '""')
    .replaceAll(/`[^`]*`/g, '``')
    .replaceAll(/\d+/g, '#');
const lines = new Map();
for (const fault of reader) {
  const key = JSON.stringify([fault.file, fault.readerCause, sentence(fault.what)]);
  lines.set(key, (lines.get(key) ?? 0) + fault.where.length);
}
console.log(
  'folded:',
  lines.size,
  'reader warnings of',
  [...lines.values()].reduce((a, b) => a + b, 0),
  'places',
);
console.log('warnings after the fold:', lines.size + graded('warning').length - reader.length);
console.log(
  'forms by the gravest grade',
  tally(checks, (check) =>
    Math.min(3, ...check.faults.map((fault) => grades.indexOf(fault.certainty))),
  ),
);
console.log(
  'forms by the gravest grade, shared concepts left out',
  tally(checks, (check) =>
    Math.min(
      3,
      ...check.faults
        .filter((f) => f.kind !== 'shared-concept')
        .map((f) => grades.indexOf(f.certainty)),
    ),
  ),
);

// The shelves of rule 3: each row's opening of the reader's sentence, tried in this order.
const rows = [
  ['D', 'P10', /^The rule compares a tick-box list/],
  ['A', 'P10', /./],
  ['A', 'P5', /one answer's id on a drop-down/],
  ['A', 'P7', /never shown/],
  ['C', 'P7', /it is never yes/],
  ['B', 'P7', /./],
  ['B', 'P8', /./],
  ['A', 'P9', /./],
  ['A', 'P4', /as one text|can never match/],
  ['D', 'P4', /a number with the text/],
  ['B', 'P4', /listed twice/],
  ['A', 'P4', /not an id of/],
  ['A', 'P3', /not kept on this server/],
  ['D', 'P3', /./],
  ['C', 'P2', /./],
];
const byRow = rows.map(() => [0, 0]);
for (const [key, n] of lines) {
  const [, cause, said] = JSON.parse(key);
  const row = byRow[rows.findIndex((each) => each[1] === cause && each[2].test(said))];
  row[0] += 1;
  row[1] += n;
}
const shelves = { A: [0, 0], B: [0, 0], C: [0, 0], D: [0, 0] };
rows.forEach(([shelf, cause, opening], i) => {
  console.log(shelf, cause, String(opening), byRow[i][1], 'places');
  shelves[shelf] = shelves[shelf].map((n, j) => n + byRow[i][j]);
});
console.log('reader warnings by shelf, [folded, places]', JSON.stringify(shelves));
if (process.argv[3])
  console.log(readFileSync(process.argv[3], 'utf8').trimEnd().split('\n').at(-1));
```

What it printed:

```text
forms 125 {
  'certain faults': 100,
  'no faults found': 12,
  'warnings only': 11,
  'faults against the dictionary': 2
}
certain 737 faults, 1043 places
against the dictionary 50 faults, 50 places
warning 2044 faults, 2702 places
  certain | answer-twice 63 faults, 63 places, 0 for an answer, 0 of them with no label, 35 forms
  certain | rule-names-missing 230 faults, 344 places, 0 for an answer, 0 of them with no label, 57 forms
  certain | repeated-id 69 faults, 165 places, 0 for an answer, 0 of them with no label, 30 forms
  certain | setting-misplaced 186 faults, 199 places, 0 for an answer, 0 of them with no label, 58 forms
  certain | reader 132 faults, 132 places, 0 for an answer, 0 of them with no label, 28 forms
  certain | no-id 28 faults, 28 places, 0 for an answer, 0 of them with no label, 7 forms
  certain | concept-id-malformed 12 faults, 95 places, 63 for an answer, 0 of them with no label, 10 forms
  certain | visit-field-kind 9 faults, 9 places, 0 for an answer, 0 of them with no label, 9 forms
  certain | list-without-source 3 faults, 3 places, 0 for an answer, 0 of them with no label, 3 forms
  certain | second-visit-field 5 faults, 5 places, 0 for an answer, 0 of them with no label, 5 forms
  against the dictionary | answer-kind 48 faults, 48 places, 0 for an answer, 0 of them with no label, 28 forms
  against the dictionary | reader 2 faults, 2 places, 0 for an answer, 0 of them with no label, 2 forms
  warning | reader 1626 faults, 1626 places, 0 for an answer, 0 of them with no label, 85 forms
  warning | shared-concept 388 faults, 1046 places, 0 for an answer, 0 of them with no label, 75 forms
  warning | label-is-identifier 16 faults, 16 places, 0 for an answer, 0 of them with no label, 16 forms
  warning | answer-kind 6 faults, 6 places, 0 for an answer, 0 of them with no label, 6 forms
  warning | code-as-number 2 faults, 2 places, 0 for an answer, 0 of them with no label, 2 forms
  warning | visit-field-not-asked 6 faults, 6 places, 0 for an answer, 0 of them with no label, 5 forms
shared, probably meant 7
poc sgbv encounter form v1.0.json | concept needed 84 places, 59 with answer
folded: 314 reader warnings of 1626 places
warnings after the fold: 732
forms by the gravest grade { '0': 100, '1': 2, '2': 11, '3': 12 }
forms by the gravest grade, shared concepts left out { '0': 100, '1': 2, '2': 8, '3': 15 }
D P10 /^The rule compares a tick-box list/ 1017 places
A P10 /./ 15 places
A P5 /one answer's id on a drop-down/ 168 places
A P7 /never shown/ 95 places
C P7 /it is never yes/ 22 places
B P7 /./ 36 places
B P8 /./ 38 places
A P9 /./ 37 places
A P4 /as one text|can never match/ 31 places
D P4 /a number with the text/ 3 places
B P4 /listed twice/ 1 places
A P4 /not an id of/ 8 places
A P3 /not kept on this server/ 12 places
D P3 /./ 123 places
C P2 /./ 20 places
reader warnings by shelf, [folded, places] {"A":[126,366],"B":[65,75],"C":[13,42],"D":[110,1143]}
Total: 125 forms: 737 certain faults, 50 faults against the 2020 export, 2044 warnings.
```
