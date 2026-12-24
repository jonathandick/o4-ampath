// The features file (e2e/forms/features.json): the list "features proven" is counted from
// (the design note, (c); Review 1, item 6; restated "of 98" by the architect,
// specs/o4-forms-s2-amendment.md, part 7). Written by session 2B; made stricter by session 2D on the
// architect's order: the denominator equals the number of rows, and a rule-kind row names a kind on
// RULE_KINDS. This checks the file's shape only: counting from it is `npm run forms:features`
// (s2-features.check.ts). The locked check files it looks in are the four forms suites' `checks/`
// folders (the architect's ruling, section 17, item 4; session 5A): a row may still name only an id
// written in one of them, and not pending in any.
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import { forms, marks, pendingList, repoRoot } from '../support/forms.js';

interface Feature {
  id: string;
  section: string;
  capability: string;
  formsUsing: string;
  surveyLine: number;
  checks: string[];
  kind?: string;
  /** The sprint whose checks these are, when they were named after it had ended (section 17, 4). */
  namedLate?: string;
}
const file = JSON.parse(
  readFileSync(path.join(import.meta.dirname, '..', 'features.json'), 'utf8'),
) as { denominator: number; features: Feature[] };
const survey = readFileSync(
  path.join(repoRoot, 'docs/proposals/ampath-forms-engine-needs.md'),
  'utf8',
).split('\n');
const SUITES = ['e2e/forms', 'e2e/forms-backend', 'e2e/forms-screen', 'e2e/forms-browser'];
const checkSource = SUITES.map((suite) => path.join(repoRoot, suite, 'checks'))
  .flatMap((dir) =>
    readdirSync(dir)
      .filter((name) => name.endsWith('.check.ts') || name.endsWith('.scenario.ts'))
      .map((name) => readFileSync(path.join(dir, name), 'utf8')),
  )
  .join('\n');
/** The pending ids of the screen's and the browser's suites; the other two share pendingList(). */
const pendingOnScreen = ['e2e/forms-screen', 'e2e/forms-browser'].flatMap((suite) =>
  (
    JSON.parse(readFileSync(path.join(repoRoot, suite, 'pending.json'), 'utf8')) as {
      pending: { id: string }[];
    }
  ).pending.map((entry) => entry.id),
);

describe('the features file', () => {
  test(
    'features-file-shape: each feature is named once, from a row of the survey, with checks that exist and are not pending',
    marks('features-file-shape'),
    () => {
      expect(file.denominator).toBe(file.features.length);
      expect(file.denominator, 'the amendment, part 7: 83 survey rows and 15 rule kinds').toBe(98);
      expect(file.features.length).toBeGreaterThan(0);
      expect(file.features.length).toBeLessThanOrEqual(file.denominator);
      const kindRows = file.features.filter((f) => f.section === 'Rule kinds');
      expect(kindRows.map((f) => f.kind)).toEqual([...forms.RULE_KINDS]);
      const ids = file.features.map((f) => f.id);
      expect(new Set(ids).size, 'an id is used twice').toBe(ids.length);
      const pending = new Set([...pendingList(), ...pendingOnScreen]);
      for (const feature of file.features) {
        expect(feature.id).toMatch(/^F\d{3}$/);
        expect(feature.capability.length, `${feature.id} has no name`).toBeGreaterThan(0);
        if (feature.section === 'Rule kinds') {
          expect(forms.RULE_KINDS, `${feature.id} names no rule kind`).toContain(feature.kind);
          expect(feature.capability).toBe(`Rule kind: ${feature.kind ?? ''}`);
        } else {
          expect(feature.kind, `${feature.id} is no rule-kind row`).toBeUndefined();
        }
        const row = survey[feature.surveyLine - 1] ?? '';
        if (feature.section === 'Rule kinds') {
          expect(row, `${feature.id}: line ${String(feature.surveyLine)}`).toMatch(/^## 4\. Rules/);
        } else {
          expect(
            row.startsWith('| '),
            `${feature.id}: line ${String(feature.surveyLine)} is no row`,
          ).toBe(true);
          expect(row, `${feature.id}: line ${String(feature.surveyLine)} is another row`).toContain(
            feature.capability,
          );
        }
        expect(Array.isArray(feature.checks)).toBe(true);
        for (const check of feature.checks) {
          const named =
            checkSource.includes(`'${check}'`) || /^s8-site-R(1[0-3]|[1-9])$/.test(check);
          expect(named, `${feature.id} names ${check}, which is no check`).toBe(true);
          expect(pending.has(check), `${feature.id} names ${check}, which is pending`).toBe(false);
        }
      }
    },
  );
});
