// Scenarios 13 and 14 of specs/o4-forms-s1-amendment.md: the census counts what sprint 0 counted,
// and puts every form in one state. Also: the 125 forms are the files at the pinned commit.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import {
  allRules,
  causesOf,
  formFiles,
  formText,
  formsDir,
  marks,
  readFile,
  repoRoot,
  type FormReport,
  type Rule,
} from '../support/forms.js';

const KEY = {
  questionHide: 'pages.sections.questions.hide.hideWhenExpression',
  answerDisable: 'pages.sections.questions.questionOptions.answers.disableWhenExpression',
  answerHide: 'pages.sections.questions.questionOptions.answers.hide.hideWhenExpression',
  sectionHide: 'pages.sections.hide.hideWhenExpression',
  pageHide: 'pages.hide.hideWhenExpression',
};

/** [rules, forms] over the 125 forms' models, for the rules at a site on a key. */
function ruleCount(site: string, key: string): [number, number] {
  let rules = 0;
  let inForms = 0;
  for (const file of formFiles()) {
    const { model } = readFile(file);
    if (model === null) continue;
    const here = allRules(model).filter(
      (rule: Rule) => rule.site === site && rule.where.key === key,
    );
    rules += here.length;
    if (here.length > 0) inForms += 1;
  }
  return [rules, inForms];
}
function findingCount(pick: (report: FormReport) => number): [number, number] {
  let total = 0;
  let inForms = 0;
  for (const file of formFiles()) {
    const n = pick(readFile(file).report);
    total += n;
    if (n > 0) inForms += 1;
  }
  return [total, inForms];
}

describe("the forms are AMPATH's at commit 136a9ba", () => {
  test(
    's13-files-pinned: the 125 files are byte for byte the files at the pinned commit',
    marks('s13-files-pinned'),
    () => {
      const manifest = JSON.parse(
        readFileSync(path.join(import.meta.dirname, '..', 'forms-sha256.json'), 'utf8'),
      ) as {
        files: Record<string, string>;
      };
      expect(formFiles()).toEqual(Object.keys(manifest.files).sort());
      for (const file of formFiles()) {
        const sha = createHash('sha256')
          .update(readFileSync(path.join(formsDir, file)))
          .digest('hex');
        expect([file, sha]).toEqual([file, manifest.files[file]]);
      }
    },
  );
});

describe('scenario 13: the census counts what sprint 0 counted', () => {
  // The rule for question hides (the amendment's "Where the documents disagree", item 9): a rule at
  // R1 on `hide.hideWhenExpression` of a question (inside groups too) whose text is not empty. The
  // checks' count from the files: 7,215 such keys in 103 forms, 20 of them the empty text '' (in 10
  // forms), so 7,195 rules in 103 forms. The short form `hide: {field, value}` (128 in 19) is
  // not counted here.
  const cases: [string, string, () => [number, number], [number, number]][] = [
    [
      's13-answer-disable',
      '1,153 answer disable rules in 40 forms',
      () => ruleCount('R9', KEY.answerDisable),
      [1153, 40],
    ],
    [
      's13-answer-hide',
      '4 answer hides in 2 forms',
      () => ruleCount('R10', KEY.answerHide),
      [4, 2],
    ],
    [
      's13-section-hide',
      '190 section hides in 16 forms',
      () => ruleCount('R11', KEY.sectionHide),
      [190, 16],
    ],
    ['s13-page-hide', '14 page hides in 6 forms', () => ruleCount('R12', KEY.pageHide), [14, 6]],
    [
      's13-comma-required',
      '21 comma-joined "required when" in 17 forms (P4)',
      () =>
        findingCount(
          (r) =>
            r.reported.filter((f) => f.cause === 'P4' && /\.required(\.|$)/.test(f.where.key ?? ''))
              .length,
        ),
      [21, 17],
    ],
    [
      's13-validators-required',
      '10 conditionalRequired inside validators in 5 forms (P4)',
      () =>
        findingCount(
          (r) =>
            r.reported.filter(
              (f) =>
                f.cause === 'P4' &&
                /\.validators(\.|$)/.test(f.where.key ?? '') &&
                f.what.includes('conditionalRequired'),
            ).length,
        ),
      [10, 5],
    ],
    [
      's13-question-hide',
      '7,195 question hide rules in 103 forms',
      () => ruleCount('R1', KEY.questionHide),
      [7195, 103],
    ],
    [
      's13-question-hide-empty',
      '20 empty question hide texts in 10 forms, each reported "no rule" (P2)',
      () =>
        findingCount(
          (r) =>
            r.reported.filter((f) => f.cause === 'P2' && f.where.key === KEY.questionHide).length,
        ),
      [20, 10],
    ],
  ];
  for (const [id, what, count, expected] of cases) {
    test(`${id}: ${what}`, marks(id), () => {
      expect(count()).toEqual(expected);
    });
  }
});

const STATES = [
  'would open whole, nothing reported',
  'would open whole, with things reported',
  'held',
];

describe('scenario 14: the census puts every form in one state', () => {
  test(
    's14-states: each of the 125 forms is in exactly one of the three states',
    marks('s14-states'),
    () => {
      const states = formFiles().map((file) => readFile(file).report.state);
      expect(states).toHaveLength(125);
      expect(states.filter((state) => !STATES.includes(state))).toEqual([]);
    },
  );

  test(
    's14-command: the census command prints the three states summing to 125, by cause, with the 1b share, the same twice',
    marks('s14-command'),
    () => {
      const run = (): string =>
        execFileSync('npm', ['run', '--silent', 'forms:census'], {
          cwd: repoRoot,
          encoding: 'utf8',
          maxBuffer: 64 * 1024 * 1024,
        });
      const first = run();
      expect(run()).toBe(first);
      const lines = first.split('\n');
      let sum = 0;
      for (const state of STATES) {
        const line = lines.find((one) => one.toLowerCase().includes(state) && /\d/.test(one));
        expect(line, `no count for "${state}"`).toBeDefined();
        sum += Number(/(\d[\d,]*)/.exec(line ?? '')?.[1]?.replaceAll(',', '') ?? 'NaN');
      }
      expect(sum).toBe(125);
      // Every cause the reader holds a form for, whichever they are.
      const causes = new Set(formFiles().flatMap((f) => causesOf(readFile(f).report.held)));
      expect(causes.size).toBeGreaterThan(0);
      for (const cause of causes)
        expect(first, `held by cause: ${cause}`).toMatch(new RegExp(`\\b${cause}\\b`));
      expect(first, 'the share of distinct rules held for type').toMatch(/\d+(\.\d+)?\s*%/);
      for (const file of formFiles()) {
        const name = (JSON.parse(formText(file)) as { name?: string }).name ?? '';
        expect(
          first.includes(file.replace(/\.json$/, '')) || first.includes(name),
          `form ${file}`,
        ).toBe(true);
      }
    },
  );
});
