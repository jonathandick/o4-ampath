// The checks of the experiment in docs/design/one-engine-many-schemas.md, part 5. Run by
// `npm run check:form-dialects` (harness/check-form-dialects.sh). No Docker, no network, no browser.
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    root: import.meta.dirname,
    include: ['checks/**/*.check.ts'],
    testTimeout: 120_000,
    tags: [
      { name: 'piece', description: 'the piece in hand' },
      { name: 'form-dialects-pending', description: 'on pending.json: not built yet' },
    ],
  },
});
