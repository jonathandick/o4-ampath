// The screen's checks with no backend (sprint 4, row 4D; e2e/forms-screen/README.md): O4's form
// drawn in a page with made-up calls, by Playwright and the pre-installed Chromium. Run by
// `npm run check:forms-screen` (harness/check-forms-screen.sh), which leaves out the tests on
// e2e/forms-screen/pending.json. The files end in .scenario.ts, so the repo's other runs leave
// them alone.
import path from 'node:path';
import { defineConfig, devices } from '@playwright/test';

const repoRoot = path.resolve(import.meta.dirname, '../..');
const port = Number(process.env['FORMS_SCREEN_PORT'] ?? 4310);

export default defineConfig({
  testDir: 'checks',
  testMatch: '**/*.scenario.ts',
  fullyParallel: false,
  workers: 4,
  retries: 0, // A flaky check is a failing check (AGENTS.md).
  forbidOnly: true,
  timeout: 60_000,
  // The second writes the results `npm run forms:features` counts from, when a file is named.
  reporter: [['list'], ['../forms/support/results-reporter.ts']],
  outputDir: path.join(repoRoot, 'test-results', 'forms-screen'),
  use: {
    ...devices['Desktop Chrome'],
    baseURL: `http://localhost:${String(port)}/`,
    viewport: { width: 1280, height: 900 },
    locale: 'en-US',
    timezoneId: 'UTC',
    trace: 'off',
    actionTimeout: 10_000,
  },
  webServer: {
    command: `npx vite --config e2e/forms-screen/vite.config.ts --port ${String(port)} --strictPort`,
    cwd: repoRoot,
    url: `http://localhost:${String(port)}/`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
