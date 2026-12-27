// The second key table (docs/design/one-engine-many-schemas.md, part 5): every key of the five demo
// forms classed, each with its reason, and what the dialects share written once.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import { keysByPlace } from '../../forms/support/keys.js';
import { demoDir, filesIn, readDemo } from '../support/dialects.mjs';
import { forms, marks, tables } from '../support/interface.js';
import { judgeClassed, judgeShared, saysNotCarried } from '../support/measure.js';

const keysOf = (file: string): string[] => [
  ...keysByPlace(JSON.parse(readFileSync(path.join(demoDir, file), 'utf8'))).keys(),
];

describe('the table of the O3 dialect', () => {
  test(
    'fd-every-key-classed: every key of the five forms is acted on, read and not acted on, or not carried, with its reason',
    marks('fd-every-key-classed'),
    () => {
      const keys = [...new Set(filesIn(demoDir).flatMap(keysOf))].sort();
      expect(judgeClassed(keys, tables().o3)).toEqual([]);
    },
  );

  test(
    'fd-shared-rows: a key in both tables has one class and one reason, unless the O3 row says why it differs',
    marks('fd-shared-rows'),
    () => {
      expect(judgeShared(tables().ampath, tables().o3)).toEqual([]);
    },
  );

  test(
    "fd-ampath-table-kept: KEY_TABLE is still AMPATH's table, and is the one KEY_TABLES gives for AMPATH",
    marks('fd-ampath-table-kept'),
    () => {
      expect(tables().ampath).toEqual(forms.KEY_TABLE);
    },
  );

  test(
    'fd-table-and-reader: a key classed not carried is told, as "not carried", in every form that has it',
    marks('fd-table-and-reader'),
    () => {
      const notCarried = tables()
        .o3.filter((row) => row.class === 'notCarried')
        .map((row) => row.key);
      expect(notCarried.length).toBeGreaterThan(0);
      const wrong: string[] = [];
      for (const { file, held, reported } of readDemo(forms, 'o3')) {
        const told = [...held, ...reported].filter(saysNotCarried).map((f) => f.where.key);
        for (const key of keysOf(file).filter((one) => notCarried.includes(one)))
          if (!told.some((one) => one !== undefined && (key === one || key.startsWith(`${one}.`))))
            wrong.push(`${file}: ${key}`);
      }
      expect(wrong).toEqual([]);
    },
  );
});
