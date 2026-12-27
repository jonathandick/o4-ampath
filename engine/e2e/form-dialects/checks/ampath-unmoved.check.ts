// AMPATH's side of the experiment's measure (docs/design/one-engine-many-schemas.md, part 5): its
// files untouched, its census 8, 83 and 34, "with not one finding changed". If any of these turns
// red, the sitting stops (the design's own stop). ampath-findings.json is never written again to
// make it green.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import { ampathDir, filesIn, keep, readAmpath, readJson, statesOf } from '../support/dialects.mjs';
import { forms, marks } from '../support/interface.js';
import { judgeUnmoved, PREDICTED, type Kept } from '../support/measure.js';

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

  test(
    'fd-ampath-census: the census is 8 with nothing reported, 83 with things reported, 34 held',
    marks('fd-ampath-census'),
    () => {
      expect(statesOf(readAmpath(forms))).toEqual([...PREDICTED.ampath]);
    },
  );

  test(
    'fd-ampath-findings: every finding of every one of the 125 is the finding it was: cause, place and words; none gone, none new',
    marks('fd-ampath-findings'),
    () => {
      const kept = readJson('../ampath-findings.json') as Kept;
      expect(Object.keys(kept)).toHaveLength(125);
      expect(judgeUnmoved(kept, keep(readAmpath(forms)))).toEqual([]);
    },
  );
});
