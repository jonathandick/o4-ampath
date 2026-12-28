// The browser scenarios of playwright.config.ts, unchanged, with the browser's own zone set from
// outside: FORMS_BROWSER_TIMEZONE, or Africa/Nairobi. Only `npm run check:forms-browser:nairobi`
// uses this (harness/check-forms-browser-nairobi.sh), against a server on Africa/Nairobi. A check
// that names its own zone (test.use in the file) keeps it. The computer the checks run on keeps its
// own zone: only the browser's is changed.
import { defineConfig } from '@playwright/test';
import base from './playwright.config.js';

export default defineConfig(base, {
  use: { timezoneId: process.env['FORMS_BROWSER_TIMEZONE'] ?? 'Africa/Nairobi' },
});
