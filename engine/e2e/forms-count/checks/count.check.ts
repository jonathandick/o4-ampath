// The new count: every form in use that opens is filled by one fixed rule, saved on the Docker
// backend and read back, one form at a time (the design note, section 22i,
// item 3; specs/o4-forms-s10-amendment.md, S10-Qa to Qf). A form passes only whole. The forms that
// fail are on failing.json, which only shrinks but for opened-since.json. Every person is made up.
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { repoRoot, type FormModel } from '../../forms/support/forms.js';
import {
  canBeDatedAsWritten,
  core,
  prepare,
  takeThrough,
  type Result,
  type Run,
} from '../support/one-form.js';
import { failingList, printPage, writeResults } from '../support/page.js';

const loader = (await import(path.join(repoRoot, 'harness/forms-count-concepts.mjs'))) as {
  formRecordOf(file: string): string;
  formsInUseThatOpen(core: unknown): {
    inUse: number;
    open: { file: string; text: string; model: FormModel }[];
  };
};
const { inUse, open } = loader.formsInUseThatOpen(core);
const nameOf = (text: string): string => text.trim().replace(/\.json$/, '');
const only = (process.env['FORMS_COUNT_ONLY'] ?? '').split(',').map(nameOf).filter(Boolean);
const asked = only.length > 0 ? open.filter((f) => only.includes(f.file)) : open;
const listed = failingList();
const LIMIT_MS = 60_000;

let run: Run;
const results: Result[] = [];
beforeAll(async () => {
  run = await prepare();
});
afterAll(() => {
  const whole = {
    inUse,
    open: open.length,
    part: only.length > 0,
    results,
    leftOut: run.leftOut,
    noResult: asked.map((f) => f.file).filter((file) => !results.some((r) => r.form === file)),
    seconds: results.reduce((sum, r) => sum + r.seconds, 0),
  };
  writeResults(whole, printPage(whole, listed));
});

const inTime = async <T>(work: Promise<T>): Promise<T | 'late'> => {
  let timer: NodeJS.Timeout | undefined;
  const late = new Promise<'late'>((resolve) => {
    timer = setTimeout(() => {
      resolve('late');
    }, LIMIT_MS);
  });
  try {
    return await Promise.race([work, late]);
  } finally {
    clearTimeout(timer);
  }
};

describe('filled, saved and read back', () => {
  test.for(asked.map((f) => [f.file, f] as const))(
    '%s',
    { tags: ['piece'] },
    async ([file, form]) => {
      const began = performance.now();
      const work = takeThrough(
        {
          file,
          text: form.text,
          record: loader.formRecordOf(file),
          dated: canBeDatedAsWritten(form.model),
        },
        run,
      );
      const got = await inTime(work);
      const seconds = (performance.now() - began) / 1000;
      const result: Result =
        got === 'late' || seconds * 1000 > LIMIT_MS
          ? {
              form: file,
              seconds,
              answered: got === 'late' ? 0 : got.answered,
              datedTodayOnly: got === 'late' ? false : got.datedTodayOnly,
              failure: {
                cause: 'tookTooLong',
                question: '',
                required: null,
                words: 'The form took over a minute.',
              },
            }
          : { form: file, seconds, ...got };
      results.push(result);
      // The woman is removed before the next form begins, late or not.
      if (got === 'late') await work.catch(() => undefined);
      const isListed = listed.some((l) => l.form === file);
      if (result.failure)
        expect(isListed, `fails, and is not on failing.json: ${result.failure.words}`).toBe(true);
      else expect(isListed, 'passes, and is still on failing.json: delete its entry').toBe(false);
    },
  );

  test(
    'the forms asked for are forms in use that open, and every form on the list is one',
    { tags: ['piece'] },
    () => {
      const files = open.map((f) => f.file);
      expect(only.filter((name) => !files.includes(name))).toEqual([]);
      expect(listed.map((l) => l.form).filter((name) => !files.includes(name))).toEqual([]);
    },
  );
});
