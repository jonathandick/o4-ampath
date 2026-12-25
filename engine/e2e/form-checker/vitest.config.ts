// The form checker's checks (specs/form-checker.md, part 5; specs/form-checker-how.md). Run by
// `npm run check:form-checker` (harness/check-form-checker.sh). No Docker, no network, no browser.
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    root: import.meta.dirname,
    include: ['checks/**/*.check.ts'],
    testTimeout: 120_000,
    tags: [
      { name: 'piece', description: 'the piece in hand' },
      { name: 'form-checker-pending', description: 'on pending.json: not built yet' },
    ],
  },
});
