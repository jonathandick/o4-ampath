import path from 'node:path';
import { defineConfig } from '@playwright/test';
import { SITE } from './lib/backend.ts';

const run = path.join(import.meta.dirname, '.run');
export default defineConfig({
  testDir: '.',
  outputDir: path.join(run, 'results'),
  // One file after another inside itself; files that touch different patients beside each other.
  fullyParallel: false,
  workers: 3,
  retries: 0, // a check that passes only the second time is a failing check
  timeout: 90_000,
  expect: { timeout: 10_000 },
  forbidOnly: true,
  reporter: [
    ['list'],
    ['json', { outputFile: path.join(run, `${process.env['O4_CHECK_STAGE'] ?? 'run'}.json`) }],
  ],
  use: {
    baseURL: SITE,
    actionTimeout: 10_000,
    viewport: { width: 1440, height: 1000 },
    timezoneId: 'UTC',
    locale: 'en-GB',
    trace: 'off',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'start-over', testMatch: 'start-over/*.spec.ts' },
    { name: 'scenarios', testMatch: 'scenarios/*.spec.ts' },
    { name: 'no-server', testMatch: 'no-server/*.spec.ts' },
    // Some of these stop a service or set a table aside, so never two at a time.
    { name: 'chart-alerts', testMatch: 'chart-alerts/*.spec.ts', workers: 1 },
  ],
});
