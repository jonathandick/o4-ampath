// S2-22, the features count (specs/o4-forms-s2-amendment.md, part 7): `npm run --silent
// forms:features -- --results <file> [--json]` counts the features of e2e/forms/features.json
// against a run's results, as vitest's JSON reporter writes them. Written by the checks session 2D
// from part 7's words alone. The results files here are made up by the check: they name the
// features file's own checks, with made-up outcomes, and are not a real run.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import { marks, repoRoot } from '../support/forms.js';

interface Feature {
  id: string;
  checks: string[];
}
const features = (
  JSON.parse(readFileSync(path.join(repoRoot, 'e2e/forms/features.json'), 'utf8')) as {
    denominator: number;
    features: Feature[];
  }
).features;

type Status = 'passed' | 'failed' | 'skipped' | 'pending' | 'absent';
/** A results file in the shape of vitest's JSON reporter, one test per named check. */
function resultsFile(outcomes: Map<string, Status>): string {
  const assertionResults = [...outcomes.entries()]
    .filter(([, status]) => status !== 'absent')
    .map(([id, status]) => ({
      ancestorTitles: [],
      fullName: `${id}: a made-up result for the features check`,
      title: `${id}: a made-up result for the features check`,
      status,
      failureMessages: [],
    }));
  const dir = mkdtempSync(path.join(tmpdir(), 'o4-forms-features-'));
  const file = path.join(dir, 'results.json');
  writeFileSync(
    file,
    JSON.stringify({
      numTotalTests: assertionResults.length,
      success: false,
      testResults: [
        { name: 'e2e/forms/checks/made-up.check.ts', status: 'failed', assertionResults },
      ],
    }),
  );
  return file;
}
function run(args: string[]): { status: number | null; stdout: string; stderr: string } {
  const r = spawnSync('npm', ['run', '--silent', 'forms:features', '--', ...args], {
    cwd: repoRoot,
    encoding: 'utf8',
  });
  return { status: r.status, stdout: r.stdout, stderr: r.stderr };
}

/** Every check a feature names: the first feature's first check failed, the second's absent,
 * the third's skipped, the fourth's pending; all the others passed. */
function madeUpOutcomes(): {
  outcomes: Map<string, Status>;
  proven: string[];
  notYet: string[];
  checksNotRun: string[];
} {
  const named = features.filter((f) => f.checks.length > 0);
  const outcomes = new Map<string, Status>();
  for (const f of named) for (const c of f.checks) outcomes.set(c, 'passed');
  const spoilt: Status[] = ['failed', 'absent', 'skipped', 'pending'];
  spoilt.forEach((status, i) => {
    const check = named[i]?.checks[0];
    if (check !== undefined) outcomes.set(check, status);
  });
  const proven = features
    .filter((f) => f.checks.length > 0 && f.checks.every((c) => outcomes.get(c) === 'passed'))
    .map((f) => f.id);
  const notYet = features.filter((f) => !proven.includes(f.id)).map((f) => f.id);
  const checksNotRun: string[] = [];
  for (const f of features)
    for (const c of f.checks)
      if (['absent', 'skipped', 'pending'].includes(outcomes.get(c) ?? 'absent'))
        if (!checksNotRun.includes(c)) checksNotRun.push(c);
  return { outcomes, proven, notYet, checksNotRun };
}

describe('S2-22, the features count', () => {
  test(
    "s2-22-features-json: `--json` gives the denominator, the features proven, those not yet and the checks that did not run, in the file's order",
    marks('s2-22-features-json'),
    () => {
      const expected = madeUpOutcomes();
      expect(features.filter((f) => f.checks.length > 0).length).toBeGreaterThanOrEqual(5);
      const r = run(['--results', resultsFile(expected.outcomes), '--json']);
      expect(r.status, r.stderr).toBe(0);
      expect(JSON.parse(r.stdout)).toEqual({
        denominator: features.length,
        proven: expected.proven,
        notYet: expected.notYet,
        checksNotRun: expected.checksNotRun,
      });
    },
  );
  test(
    's2-22-features-text: the plain text names the file and the results, the count of 98, each feature proven, and the checks that did not run; the same files give the same text',
    marks('s2-22-features-text'),
    () => {
      const expected = madeUpOutcomes();
      const file = resultsFile(expected.outcomes);
      const r = run(['--results', file]);
      expect(r.status, r.stderr).toBe(0);
      const text = r.stdout;
      expect(text.endsWith('\n')).toBe(true);
      const lines = text.split('\n');
      expect(lines[0]).toBe('O4 forms engine: features proven');
      expect(text).toContain(
        `Counted from e2e/forms/features.json (${String(features.length)} listed) against ${file}`,
      );
      expect(text).toMatch(
        new RegExp(
          `^Proven +${String(expected.proven.length)} of ${String(features.length)}$`,
          'm',
        ),
      );
      expect(text).toMatch(new RegExp(`^Not yet +${String(expected.notYet.length)}$`, 'm'));
      for (const id of expected.proven) expect(text).toMatch(new RegExp(`^ +${id} `, 'm'));
      for (const id of expected.notYet) expect(text).not.toMatch(new RegExp(`^ +${id} `, 'm'));
      expect(text).toContain(
        `Checks named by a feature that did not run: ${String(expected.checksNotRun.length)}`,
      );
      expect(run(['--results', file]).stdout).toBe(text);
    },
  );
  test(
    's2-22-features-all-passed: with every named check passed, the features proven are exactly those that name a check',
    marks('s2-22-features-all-passed'),
    () => {
      const outcomes = new Map<string, Status>();
      for (const f of features) for (const c of f.checks) outcomes.set(c, 'passed');
      const r = run(['--results', resultsFile(outcomes), '--json']);
      expect(r.status, r.stderr).toBe(0);
      const out = JSON.parse(r.stdout) as { proven: string[]; checksNotRun: string[] };
      expect(out.proven).toEqual(features.filter((f) => f.checks.length > 0).map((f) => f.id));
      expect(out.checksNotRun).toEqual([]);
    },
  );
  test(
    's2-22-features-no-results: with no --results, or a file that cannot be read, exit 1 and one line on standard error',
    marks('s2-22-features-no-results'),
    () => {
      for (const args of [[], ['--results', path.join(tmpdir(), 'o4-no-such-results-file.json')]]) {
        const r = run(args);
        expect(r.status, args.join(' ')).toBe(1);
        expect(r.stderr.trim().split('\n').length, r.stderr).toBe(1);
        expect(r.stderr.trim().length).toBeGreaterThan(0);
      }
    },
  );
});
