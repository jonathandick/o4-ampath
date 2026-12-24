// The new count, "filled, saved and read back" (the design note, section 22i,
// item 3). Run by `npm run check:forms-count` (harness/check-forms-count.sh) alone, never by
// check:quick or check:forms-backend. The files end in .check.ts, as the other forms suites' do, so
// that the root project that collects e2e/**/*.test.ts leaves them alone.
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    root: import.meta.dirname,
    include: ['checks/**/*.check.ts'],
    testTimeout: 120_000,
    hookTimeout: 120_000,
    // One backend, one form at a time, in the survey's order.
    fileParallelism: false,
    tags: [
      { name: 'quick', description: 'moment 1: every change' },
      { name: 'piece', description: 'moment 2: the piece in hand' },
      { name: 'candidate', description: 'moment 3: candidate' },
      { name: 'release', description: 'moment 4: release' },
    ],
  },
});
