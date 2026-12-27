// The sweep over the forms that are not in use: see sweep-in-use.check.ts.
import { describe } from 'vitest';
import { formFiles } from '../support/forms.js';
import { formsInUse } from '../support/s9.js';
import { sweepOver } from '../support/sweep.js';

describe('the sweep, over the forms not in use', () => {
  const inUse = formsInUse();
  sweepOver(
    'not in use',
    formFiles().filter((file) => !inUse.includes(file)),
  );
});
