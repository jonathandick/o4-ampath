// Which table a form is read through (docs/design/one-engine-many-schemas.md, part 5: "The reader
// chooses a table by a mark the caller gives, never by guessing from the file").
import { beforeAll, describe, expect, test } from 'vitest';
import { keep, madeUpDictionary, readAmpath, readDemo, readJson } from '../support/dialects.mjs';
import { keysByPlace } from '../../forms/support/keys.js';
import { forms, marks, tables, type Dialect } from '../support/interface.js';
import { heldByCause, type Kept } from '../support/measure.js';

type Json = Record<string, unknown>;
const example = readJson('../worked-example.json') as {
  pages: { sections: { questions: Json[] }[] }[];
};
/** The worked example with its second question changed. */
function withWeeks(change: Json): string {
  const form = structuredClone(example);
  const questions = form.pages[0]?.sections[0]?.questions ?? [];
  questions[1] = { ...questions[1], ...change };
  return JSON.stringify(form);
}
const read = (text: string, dialect?: Dialect): ReturnType<typeof forms.readForm> =>
  dialect === undefined
    ? forms.readForm(text, madeUpDictionary)
    : forms.readForm(text, madeUpDictionary, { dialect });
const YES = '00000000-0000-4000-8000-00000000d002';
const SHORT_HIDE = withWeeks({ hide: { field: 'cough', value: [YES] } });
const TOGGLE = withWeeks({
  hide: undefined,
  questionOptions: {
    rendering: 'toggle',
    concept: '00000000-0000-4000-8000-00000000d001',
    toggleOptions: { labelTrue: 'Yes', labelFalse: 'No' },
  },
});
const NO_HIDE = withWeeks({ hide: undefined });

describe('a form is read through the table of the mark, and of no other', () => {
  // AMPATH's files read with no mark, before any form of the other dialect is read in this file.
  let before: Kept;
  beforeAll(() => {
    before = keep(readAmpath(forms));
  }, 60_000);

  test(
    'fd-mark-said: a report says which dialect the file was read as: "o3" with that mark, "ampath" with that mark or none',
    marks('fd-mark-said'),
    () => {
      const text = JSON.stringify(example);
      expect(read(text, 'o3').report.dialect).toBe('o3');
      expect(read(text, 'ampath').report.dialect).toBe('ampath');
      expect(read(text).report.dialect).toBe('ampath');
    },
  );

  test(
    'fd-mark-unknown: a mark that is neither is refused: the reader throws and names it, or gives no model and holds the form; it never falls back to a table',
    marks('fd-mark-unknown'),
    () => {
      for (const dialect of ['O3', 'o4', '']) {
        let problem: string | null = null;
        try {
          const { model, report } = forms.readForm(JSON.stringify(example), madeUpDictionary, {
            dialect,
          });
          if (model !== null || report.state !== 'held') problem = report.state;
        } catch (error) {
          if (!String(error).includes(`"${dialect}"`)) problem = String(error);
        }
        expect([dialect, problem]).toEqual([dialect, null]);
      }
    },
  );

  test(
    "fd-never-guessed: with no mark the five O3 forms are read through AMPATH's table: as with its mark, finding for finding; every key of theirs that its table lacks holds the form that has it; and none is held for a cause but its key, its kind or its rule",
    marks('fd-never-guessed'),
    () => {
      const unmarked = readDemo(forms);
      expect(unmarked).toEqual(readDemo(forms, 'ampath'));
      expect(unmarked.map((one) => one.dialect)).toEqual(Array(5).fill('ampath'));
      const known = new Set(
        tables()
          .ampath.filter((row) => row.class !== 'unknown')
          .map((row) => row.key),
      );
      let lacked = 0;
      for (const { file, held } of unmarked) {
        const keys = held.filter((f) => f.cause === 'H1').map((f) => f.where.key ?? '');
        for (const key of keysByPlace(readJson(`../forms/${file}`)).keys()) {
          if (known.has(key)) continue;
          lacked += 1;
          // Held at the key, or at the one it stands inside.
          expect(
            keys.some((one) => one === key || (one !== '' && key.startsWith(`${one}.`))),
            `${file}: ${key}`,
          ).toBe(true);
        }
      }
      expect(lacked).toBeGreaterThan(0);
      expect(
        Object.keys(heldByCause(unmarked)).filter((c) => !['H1', 'H2', 'H4'].includes(c)),
      ).toEqual([]);
    },
  );

  test(
    "fd-ampath-spelling: AMPATH's short `hide` reaches the model with no mark; with the O3 mark it does not, and a finding names it",
    marks('fd-ampath-spelling'),
    () => {
      // Compared with the same form without the `hide`, so that no word of the model is relied on.
      const ampath = read(SHORT_HIDE);
      expect(ampath.report.state).toBe('would open whole, nothing reported');
      expect(ampath.model).not.toEqual(read(NO_HIDE).model);
      const o3 = read(SHORT_HIDE, 'o3');
      const told = [...o3.report.held, ...o3.report.reported].map((f) => f.where.key ?? '');
      expect(told.filter((key) => key.startsWith('pages.sections.questions.hide'))).not.toEqual([]);
      if (o3.model !== null) expect(o3.model).toEqual(read(NO_HIDE, 'o3').model);
    },
  );

  test(
    'fd-o3-kind: a `toggle` is a kind of question with the O3 mark, and is held with none',
    marks('fd-o3-kind'),
    () => {
      expect(read(TOGGLE).report.held.map((f) => f.cause)).toContain('H2');
      expect(read(TOGGLE, 'o3').report.held).toEqual([]);
    },
  );

  test(
    'fd-same-text: the worked example, the same text in both dialects, opens whole under either mark and gives one model',
    marks('fd-same-text'),
    () => {
      const text = JSON.stringify(example);
      const [ampath, o3] = [read(text, 'ampath'), read(text, 'o3')];
      expect([ampath.report.held, o3.report.held]).toEqual([[], []]);
      expect(ampath.model).not.toBeNull();
      expect(o3.model).toEqual(ampath.model);
    },
  );

  test(
    'fd-no-leak: AMPATH\'s 125 files, read after forms of the other dialect, give the findings they gave before them: cause, place and words; and the same with the mark "ampath" as with none',
    marks('fd-no-leak'),
    () => {
      readDemo(forms, 'o3');
      expect(Object.keys(before)).toHaveLength(125);
      expect(keep(readAmpath(forms))).toEqual(before);
      expect(keep(readAmpath(forms, 'ampath'))).toEqual(before);
    },
  );
});
