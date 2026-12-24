// The forms engine's checks for sprint 1 (specs/o4-forms-s1-amendment.md). Run by
// `npm run check:forms` (harness/check-forms.sh), never by check:quick: every test is @piece.
// No Docker, no network, no browser.
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    root: import.meta.dirname,
    include: ['checks/**/*.check.ts'],
    testTimeout: 120_000,
    tags: [
      { name: 'quick', description: 'moment 1: every change' },
      { name: 'piece', description: 'moment 2: the piece in hand' },
      { name: 'candidate', description: 'moment 3: candidate' },
      { name: 'release', description: 'moment 4: release' },
      { name: 'forms-pending', description: 'on e2e/forms/pending.json: not built yet' },
    ],
  },
});
