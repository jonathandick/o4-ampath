// Writes a Playwright run's results where `npm run forms:features` reads them, in the shape vitest's
// JSON reporter gives check:forms and check:forms-backend (the design note,
// section 17, item 4; sprint 5, session 5A). Used by check:forms-screen and check:forms-browser,
// which name the file in FORMS_RESULTS_FILE; with none named, nothing is written, so a run of one
// scenario by hand, or with a fault planted, leaves the last whole run's results as they were.
// It reports what the run said and changes nothing about how the run passes or fails.
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type {
  FullConfig,
  FullResult,
  Reporter,
  TestCase,
  TestResult,
} from '@playwright/test/reporter';

interface Assertion {
  title: string;
  fullName: string;
  status: 'passed' | 'failed' | 'skipped';
}

export default class ResultsReporter implements Reporter {
  private readonly byFile = new Map<string, Assertion[]>();
  private root = '';

  onBegin(config: FullConfig): void {
    this.root = config.rootDir;
  }

  onTestEnd(test: TestCase, result: TestResult): void {
    const file = path.relative(this.root, test.location.file);
    // Anything but a pass or a skip (timed out, interrupted) is a failure.
    const status =
      result.status === 'passed' || result.status === 'skipped' ? result.status : 'failed';
    this.byFile.set(file, [
      ...(this.byFile.get(file) ?? []),
      { title: test.title, fullName: test.title, status },
    ]);
  }

  onEnd(result: FullResult): void {
    const out = process.env['FORMS_RESULTS_FILE'];
    if (!out) return;
    mkdirSync(path.dirname(out), { recursive: true });
    const testResults = [...this.byFile].map(([name, assertionResults]) => ({
      name,
      status: assertionResults.some((a) => a.status === 'failed') ? 'failed' : 'passed',
      assertionResults,
    }));
    const numTotalTests = testResults.reduce((n, f) => n + f.assertionResults.length, 0);
    writeFileSync(
      out,
      `${JSON.stringify({ numTotalTests, success: result.status === 'passed', testResults }, null, 1)}\n`,
    );
  }

  printsToStdio(): boolean {
    return false;
  }
}
