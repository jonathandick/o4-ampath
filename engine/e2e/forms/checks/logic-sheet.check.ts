// Scenario 15 of specs/o4-forms-s1-amendment.md: the logic sheet is the form (mockup A).
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import {
  TRIAGE,
  allQuestions,
  allRules,
  formText,
  formsDir,
  marks,
  readFile,
  repoRoot,
} from '../support/forms.js';

function sheet(file: string): string {
  return execFileSync('npm', ['run', '--silent', 'forms:logic-sheet', '--', file], {
    cwd: repoRoot,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
}
const escaped = (text: string): string =>
  text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
const holds = (sheetText: string, text: string): boolean =>
  sheetText.includes(text) ||
  sheetText.includes(escaped(text)) ||
  sheetText.includes(escaped(text).replaceAll("'", '&#39;'));

describe('scenario 15: the logic sheet is the form', () => {
  test(
    "s15-rows: one row for each question, in the form's order, each rule's original text beside it",
    marks('s15-rows'),
    () => {
      const text = sheet(path.join(formsDir, TRIAGE));
      const { model, report } = readFile(TRIAGE);
      if (model === null) throw new Error('no model');
      let at = -1;
      for (const question of allQuestions(model)) {
        const found = text.indexOf(question.id, at + 1);
        expect(found, `question ${question.id} not after the one before it`).toBeGreaterThan(at);
        at = found;
      }
      for (const rule of allRules(model)) expect(holds(text, rule.text), rule.text).toBe(true);
      for (const page of model.pages) expect(holds(text, page.label), page.label).toBe(true);
      for (const section of model.pages.flatMap((p) => p.sections))
        expect(holds(text, section.label), section.label).toBe(true);
      // Under the table, everything reported or held, by its question.
      for (const finding of [...report.reported, ...report.held]) {
        if (finding.where.question !== undefined) {
          expect(
            text.lastIndexOf(finding.where.question),
            `${finding.cause} for ${finding.where.question}`,
          ).toBeGreaterThan(at);
        }
      }
    },
  );

  test(
    's15-one-rule-changed: in a copy with one rule changed, only that row changes',
    marks('s15-one-rule-changed'),
    () => {
      const original = formText(TRIAGE);
      const { model } = readFile(TRIAGE);
      if (model === null) throw new Error('no model');
      const rule = allRules(model).find(
        (one) => one.site === 'R1' && original.split(JSON.stringify(one.text)).length === 2,
      );
      if (rule === undefined) throw new Error('no hide rule written once in triage');
      const changedText = `${rule.text} && age > 120`;
      const dir = mkdtempSync(path.join(tmpdir(), 'forms-sheet-'));
      const copy = path.join(dir, 'triage with one rule changed.json');
      writeFileSync(copy, original.replace(JSON.stringify(rule.text), JSON.stringify(changedText)));
      const before = sheet(path.join(formsDir, TRIAGE)).split('\n');
      const after = sheet(copy).split('\n');
      const gone = before.filter((line) => !after.includes(line));
      const added = after.filter((line) => !before.includes(line));
      expect(added.length).toBeGreaterThan(0);
      const question = rule.where.question ?? '';
      for (const line of [...gone, ...added]) {
        expect(
          line.includes(question) || holds(line, rule.text) || holds(line, changedText),
          line,
        ).toBe(true);
      }
      expect(added.some((line) => holds(line, changedText))).toBe(true);
    },
  );
});
