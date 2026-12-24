// The forms engine's checks that use the Docker backend in harness/ (sprint 3, saving:
// specs/o4-forms-s3-amendment.md). Run by `npm run check:forms-backend`
// (harness/check-forms-backend.sh), never by check:quick or check:forms: every test is @piece, and
// `check:forms` still runs with no network. Never the public dev3 server.
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    root: import.meta.dirname,
    include: ['checks/**/*.check.ts'],
    testTimeout: 300_000,
    hookTimeout: 300_000,
    // One backend, one patient at a time: the files do not run side by side.
    fileParallelism: false,
    tags: [
      { name: 'quick', description: 'moment 1: every change' },
      { name: 'piece', description: 'moment 2: the piece in hand' },
      { name: 'candidate', description: 'moment 3: candidate' },
      { name: 'release', description: 'moment 4: release' },
      { name: 'forms-pending', description: 'on e2e/forms/pending.json: not built yet' },
    ],
  },
});
