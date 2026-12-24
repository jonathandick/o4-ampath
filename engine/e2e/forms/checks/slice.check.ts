// Scenarios 1, 6 and 7 of specs/o4-forms-s1-amendment.md: triage is read whole; nothing reaches
// outside the vocabulary; the core has no screen and no clock.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, test, vi } from 'vitest';
import {
  heldCauses,
  questionKinds,
  reportedCauses,
  ruleKindCount,
  ruleSites,
} from '../support/amendment.js';
import {
  NUMERIC,
  TRIAGE,
  allNodes,
  allRules,
  causesOf,
  forms,
  formText,
  dictionary,
  madeUp,
  marks,
  numberQuestion,
  read,
  readFile,
  repoRoot,
} from '../support/forms.js';

describe('scenario 1: triage is read whole', () => {
  test('s1-state: nothing held, nothing not built', marks('s1-state'), () => {
    const { report } = readFile(TRIAGE);
    expect(report.held).toEqual([]);
    expect(report.notBuilt).toEqual([]);
    expect([
      'would open whole, with things reported',
      'would open whole, nothing reported',
    ]).toContain(report.state);
  });

  test(
    's1-rules: 44 rules, each parsed, lowered and typed; 0 waved through',
    marks('s1-rules'),
    () => {
      const { model, report } = readFile(TRIAGE);
      expect(report.counts.rules).toBe(44);
      expect(report.counts.rulesTyped).toBe(44);
      expect(report.counts.rulesWavedThrough).toBe(0);
      if (model === null) throw new Error('triage gave no model');
      const rules = allRules(model);
      expect(rules).toHaveLength(44);
      for (const rule of rules) {
        expect(rule.tree, rule.text).not.toBeNull();
        for (const node of allNodes(rule.tree)) {
          expect(forms.RULE_KINDS, `${rule.text}: ${node.kind}`).toContain(node.kind);
          expect(node.types.length, `${rule.text}: ${node.kind} has no type`).toBeGreaterThan(0);
        }
      }
    },
  );

  test('s1-p3: the TEWS category disable rule is reported (P3)', marks('s1-p3'), () => {
    const { report } = readFile(TRIAGE);
    const p3 = report.reported.filter((f) => f.cause === 'P3');
    expect(p3.map((f) => f.where.question)).toContain('tewsCategory');
    expect(p3.find((f) => f.where.question === 'tewsCategory')?.where.key).toMatch(
      /disable\.disableExpression$/,
    );
  });

  test(
    's1-p8: a calculation that may give a concept not among its answers (P8)',
    marks('s1-p8'),
    () => {
      const { report } = readFile(TRIAGE);
      const p8 = report.reported.filter((f) => f.cause === 'P8');
      expect(p8.length).toBeGreaterThan(0);
      for (const finding of p8) {
        expect(finding.where.question).toBeTruthy();
        expect(finding.ruleText).toBeTruthy();
      }
    },
  );

  test('s1-print: the report prints, ending in a newline', marks('s1-print'), () => {
    const { report } = readFile(TRIAGE);
    const printed = forms.printReport(report);
    expect(printed.endsWith('\n')).toBe(true);
    expect(printed).toContain(report.form.name);
  });
});

describe('scenario 6: nothing reaches outside the vocabulary', () => {
  for (const [id, rule] of [
    ['s6-constructor', 'constructor'],
    ['s6-window', 'window'],
    ['s6-now', 'now()'],
  ] as const) {
    test(`${id}: a hide rule naming ${rule} is held (H4)`, marks(id), () => {
      const { report } = read(
        madeUp(id, [
          numberQuestion('q1', { hide: { hideWhenExpression: rule } }),
          numberQuestion('q2'),
        ]),
      );
      expect(causesOf(report.held)).toEqual(['H4']);
      expect(report.held[0]?.where.question).toBe('q1');
      const parsed = forms.parseRule(rule);
      expect(parsed.ok).toBe(false);
      if (!parsed.ok) expect(parsed.cause).toBe('H4');
    });
  }

  test('s6-no-eval: packages/forms holds no eval and no new Function', marks('s6-no-eval'), () => {
    // A search for the two forbidden words, not a reading of the code.
    const root = path.join(repoRoot, 'packages/forms');
    const files: string[] = [];
    const walk = (dir: string): void => {
      for (const name of readdirSync(dir)) {
        if (name === 'node_modules' || name === 'dist') continue;
        const full = path.join(dir, name);
        if (statSync(full).isDirectory()) walk(full);
        else if (/\.(ts|mts|js|mjs|cjs)$/.test(name)) files.push(full);
      }
    };
    walk(root);
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      const text = readFileSync(file, 'utf8');
      expect(/\beval\s*\(/.test(text), `${file} calls eval`).toBe(false);
      expect(/\bnew\s+Function\b|\bFunction\s*\(/.test(text), `${file} makes a Function`).toBe(
        false,
      );
    }
  });

  test(
    "s6-closed-lists: the code's closed lists equal the amendment's",
    marks('s6-closed-lists'),
    () => {
      expect(forms.RULE_KINDS).toHaveLength(ruleKindCount);
      expect([...forms.RULE_KINDS]).toEqual([
        'value',
        'list',
        'questionValue',
        'patientFact',
        'comparison',
        'tickBoxHolds',
        'logic',
        'ifThenElse',
        'arithmetic',
        'helper',
        'dateOperation',
        'lastVisit',
        'lastVisitPart',
        'listTest',
        'patternTest',
      ]);
      expect([...forms.RULE_SITES]).toEqual(ruleSites);
      expect([...forms.HELD_CAUSES]).toEqual(heldCauses);
      expect([...forms.REPORTED_CAUSES]).toEqual(reportedCauses);
    },
  );

  test(
    "s6-question-kinds: every kind on the amendment's list is known; the four off it are held (H2)",
    marks('s6-question-kinds'),
    () => {
      // `numeric` is on the amendment's list as an accepted spelling of `number`; the interface says
      // the code reads it as `number`, so the code's own list need not name it. Checked by behaviour.
      expect(questionKinds).toHaveLength(22);
      for (const kind of [...questionKinds, 'Time', 'encounterLocation', 'fixed-value', 'coded']) {
        const { report } = read(
          madeUp(kind, [
            { ...numberQuestion('q1'), questionOptions: { rendering: kind, concept: NUMERIC } },
          ]),
        );
        const h2 = report.held.some((f) => f.cause === 'H2');
        expect([kind, h2]).toEqual([kind, !questionKinds.includes(kind)]);
      }
      for (const kind of forms.QUESTION_KINDS) expect(questionKinds).toContain(kind);
    },
  );
});

describe('scenario 7: the core has no screen and no clock', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  test(
    's7-same-report: the same file and dictionary give the same report, byte for byte',
    marks('s7-same-report'),
    () => {
      vi.stubGlobal('fetch', () => {
        throw new Error('the forms core called the network');
      });
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2001-02-03T04:05:06Z'));
      const first = forms.printReport(forms.readForm(formText(TRIAGE), dictionary).report);
      vi.setSystemTime(new Date('2039-11-12T13:14:15Z'));
      const second = forms.printReport(forms.readForm(formText(TRIAGE), dictionary).report);
      expect(second).toBe(first);
      expect(JSON.stringify(readFile(TRIAGE).report)).toBe(JSON.stringify(readFile(TRIAGE).report));
    },
  );

  // Review 1 (21 Dec 2026), item 4, fault 9: "the report object, not only its print, is the same
  // under two clocks".
  test(
    's7-same-report-object: the report object, not only its print, is the same under two clocks',
    marks('s7-same-report-object'),
    () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2001-02-03T04:05:06Z'));
      const first = JSON.stringify(forms.readForm(formText(TRIAGE), dictionary).report);
      vi.setSystemTime(new Date('2039-11-12T13:14:15Z'));
      const second = JSON.stringify(forms.readForm(formText(TRIAGE), dictionary).report);
      expect(second).toBe(first);
    },
  );

  test('s7-no-screen: packages/forms depends on no screen library', marks('s7-no-screen'), () => {
    const pkg = JSON.parse(
      readFileSync(path.join(repoRoot, 'packages/forms/package.json'), 'utf8'),
    ) as {
      dependencies?: Record<string, string>;
      peerDependencies?: Record<string, string>;
    };
    const names = Object.keys({ ...pkg.dependencies, ...pkg.peerDependencies });
    for (const name of names) {
      expect(name, `packages/forms depends on ${name}`).not.toMatch(
        /^(react|react-dom|@carbon\/|@openmrs\/|playwright|jsdom|happy-dom)/,
      );
    }
  });
});
