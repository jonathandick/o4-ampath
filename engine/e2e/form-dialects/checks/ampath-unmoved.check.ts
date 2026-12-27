// AMPATH's side of the experiment's measure (docs/design/one-engine-many-schemas.md, part 5): its
// files untouched. How many of them open, and which findings moved, are figures and no check
// (`npm run figures`; docs/checks-retired-as-figures.md, at the top of the repository). That reading
// the other dialect moves none of them is held by `fd-no-leak`.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import { ampathDir, filesIn, readJson } from '../support/dialects.mjs';
import { marks } from '../support/interface.js';

describe("AMPATH's forms are read as they were", () => {
  test(
    "fd-ampath-files: AMPATH's 125 files are byte for byte what they were",
    marks('fd-ampath-files'),
    () => {
      const kept = readJson('../../forms/forms-sha256.json') as { files: Record<string, string> };
      const now = filesIn(ampathDir).map((file) => [
        file,
        createHash('sha256')
          .update(readFileSync(path.join(ampathDir, file)))
          .digest('hex'),
      ]);
      expect(now).toHaveLength(125);
      expect(Object.fromEntries(now)).toEqual(kept.files);
    },
  );
});
