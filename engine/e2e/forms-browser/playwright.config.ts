// The forms engine's browser scenarios on the Docker backend (sprint 4, row 4E;
// e2e/forms-browser/README.md): O4's form in O3's chart, in the checks' site (sites/forms-checks,
// "formsEngine": "o4"), driven by Playwright and the pre-installed Chromium as a nurse would. Run
// by `npm run check:forms-browser` (harness/check-forms-browser.sh), which builds the site first and
// leaves out the tests on e2e/forms-browser/pending.json. The files end in .scenario.ts, so the
// repo's other runs leave them alone. Never the public dev3 server.
import path from 'node:path';
import { defineConfig, devices } from '@playwright/test';

const repoRoot = path.resolve(import.meta.dirname, '../..');
const port = Number(process.env['FORMS_BROWSER_PORT'] ?? 4300);

export default defineConfig({
  testDir: 'checks',
  testMatch: '**/*.scenario.ts',
  fullyParallel: false,
  workers: 1,
  retries: 0, // A flaky check is a failing check (AGENTS.md).
  forbidOnly: true,
  timeout: 180_000,
  // Stops the run when the built site is older than the engine (section 17, item 3(c)).
  globalSetup: './support/bundle-is-fresh.ts',
  // The second writes the results `npm run forms:features` counts from, when a file is named.
  reporter: [['list'], ['../forms/support/results-reporter.ts']],
  outputDir: path.join(repoRoot, 'test-results', 'forms-browser'),
  use: {
    ...devices['Desktop Chrome'],
    baseURL: `http://localhost:${String(port)}/`,
    viewport: { width: 1440, height: 1000 },
    locale: 'en-US',
    timezoneId: 'UTC',
    trace: 'off',
    actionTimeout: 15_000,
  },
  webServer: {
    command: `PORT=${String(port)} npm run forms-checks:serve`,
    cwd: repoRoot,
    url: `http://localhost:${String(port)}/openmrs/spa/`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
