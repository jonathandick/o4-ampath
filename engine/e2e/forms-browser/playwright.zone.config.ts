// Says which zone the browser of playwright.nairobi.config.ts reports, asked in a page by the same
// runner with the same settings, before the scenarios. No site and no backend.
import { defineConfig } from '@playwright/test';
import nairobi from './playwright.nairobi.config.js';

export default defineConfig({
  testDir: 'zone',
  testMatch: '**/*.zone.ts',
  workers: 1,
  reporter: [['line']],
  outputDir: `${nairobi.outputDir ?? 'test-results'}-zone`,
  use: nairobi.use ?? {},
});
