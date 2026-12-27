// Which table a form is read through (docs/design/one-engine-many-schemas.md, part 5: "The reader
// chooses a table by a mark the caller gives, never by guessing from the file").
import { describe, expect, test } from 'vitest';
import { keep, madeUpDictionary, readAmpath, readDemo, readJson } from '../support/dialects.mjs';
import { forms, marks, type Dialect } from '../support/interface.js';
import { heldByCause, isOpen, type Finding, type Kept } from '../support/measure.js';
import { TIME_WORDS } from '../../forms/support/sweep.js';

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
const TIMED = withWeeks({
  hide: undefined,
  questionOptions: { rendering: 'datetime', concept: '00000000-0000-4000-8000-00000000d004' },
});

describe('a form is read through the table of the mark, and of no other', () => {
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
    "fd-never-guessed: with no mark the five O3 forms are read through AMPATH's table, as before the experiment: 64 entries for keys and 21 for kinds, and the same two open",
    marks('fd-never-guessed'),
    () => {
      const unmarked = readDemo(forms);
      const { H1, H2, H4 = 0, ...others } = heldByCause(unmarked);
      expect([H1, H2, others]).toEqual([64, 21, {}]);
      // `calcEDD` may join a vocabulary that both dialects use, and then one of the three goes.
      expect([2, 3]).toContain(H4);
      expect(unmarked.filter((one) => one.state !== 'held').map((one) => one.file)).toEqual([
        'ipd_admission_request-core_demo.json',
        'surgery-core_demo.json',
      ]);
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
    "fd-time-reported: a question of a date with a time: with the O3 mark the form is not held for it and its report says, once and at the question, that the time would not be saved; in AMPATH's dialect the same words hold the form",
    marks('fd-time-reported'),
    () => {
      // docs/forms/nested-groups-finding.md, at the top of the repository, section 10. No form read in
      // the O3 dialect goes on a site's list while this stands.
      const said = (list: Finding[]): Finding[] => list.filter((f) => f.what.includes(TIME_WORDS));
      const surgery = readDemo(forms, 'o3').filter((one) => one.file.startsWith('surgery-'));
      expect(surgery.map((one) => [isOpen(one), one.held])).toEqual([[true, []]]);
      const told = said(surgery[0]?.reported ?? []);
      expect(told.map((f) => f.where.question)).toEqual(['Time_of_Procedure']);
      expect(told[0]?.what).toContain('Time of Procedure');
      const [o3, ampath] = [read(TIMED, 'o3').report, read(TIMED, 'ampath').report];
      expect([isOpen({ ...o3, file: '', dialect: 'o3' }), o3.held]).toEqual([true, []]);
      expect([ampath.state, said(ampath.reported)]).toEqual(['held', []]);
      const [reported, held] = [said(o3.reported), said(ampath.held)];
      expect([reported.length, held.length]).toEqual([1, 1]);
      expect(reported[0]?.where.question).toBe('coughWeeks');
      expect(reported[0]?.what).toBe(held[0]?.what);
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
    'fd-no-leak: AMPATH\'s 125 files give the kept findings with the mark "ampath" too, and after forms of the other dialect were read',
    marks('fd-no-leak'),
    () => {
      readDemo(forms, 'o3');
      expect(keep(readAmpath(forms, 'ampath'))).toEqual(
        readJson('../ampath-findings.json') as Kept,
      );
    },
  );
});
