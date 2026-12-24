// Scenario 23 of sprint 5, the corrections list: S5-23a to S5-23d (specs/o4-forms-s5-amendment.md)
// at the core, `checkCorrections` and `readCorrected`. Written by sitting 5H-C from section 18a,
// item 2 of the design note alone; the engine's code was not read. Planted
// fault 27 (a correction applied by position when its old text differs) belongs here. The made-up
// forms are plainly synthetic; the worked example is AMPATH's file, changed in memory only.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import {
  causesOf,
  dictionary,
  formFiles,
  formText,
  forms,
  madeUp,
  marks,
  numberQuestion,
  read,
  repoRoot,
  type FormModel,
  type FormReport,
} from '../support/forms.js';
import type { Json } from '../support/s5.js';

interface Entry {
  id: string;
  form: string;
  kind: 'section' | 'question';
  old: Json;
  new: Json;
  why: string;
}
interface Corrected {
  model: FormModel | null;
  report: FormReport;
  corrections: { applied: Json[]; failed?: { id: string; why: string } };
}
type Checked = { ok: true } | { ok: false; refused: { id: string; why: string }[] };
/** The two functions as section 18a, item 2 names them. */
const engine = forms as unknown as {
  readCorrected(fileText: string, dictionary: unknown, list: unknown): Corrected;
  checkCorrections(list: unknown, forms: unknown): Checked;
};

const text = (form: unknown): string => JSON.stringify(form, null, 2);
const corrected = (form: unknown, list: unknown): Corrected =>
  engine.readCorrected(typeof form === 'string' ? form : text(form), dictionary, list);
const nameOf = (form: Json): string => String(form['name']);
const sectionsOf = (form: Json): Json[] =>
  (form['pages'] as { sections: Json[] }[]).flatMap((p) => p.sections);
const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
/** The two questions of a made-up form, each wearing a label a correction can change. */
const q1 = (): Json => numberQuestion('q1', { required: 'true' });
const q2 = (): Json => numberQuestion('q2');
const FORM = madeUp('corrected', [q1(), q2()], {}, { isExpanded: 'true', required: 'true' });
const SECTION_OLD: Json = { label: 'Section 1', isExpanded: 'true', required: 'true' };
const SECTION_NEW: Json = { label: 'Section 1', isExpanded: 'true' };
const onSection = (extra: Partial<Entry> = {}): Entry => ({
  id: 'C1',
  form: nameOf(FORM),
  kind: 'section',
  old: SECTION_OLD,
  new: SECTION_NEW,
  why: 'Made-up reason: a section cannot be required',
  ...extra,
});
const onQuestion = (extra: Partial<Entry> = {}): Entry => ({
  id: 'C2',
  form: nameOf(FORM),
  kind: 'question',
  old: q2(),
  new: { ...q2(), label: 'Made-up number, corrected' },
  why: 'Made-up reason: the label was wrong',
  ...extra,
});
/** The form with its section and its second question written as the corrections would have them. */
const RIGHT = madeUp(
  'corrected',
  [q1(), { ...q2(), label: 'Made-up number, corrected' }],
  {},
  { isExpanded: 'true' },
);
const labels = (model: FormModel | null): string[] =>
  (model?.pages ?? []).flatMap((p) => p.sections.flatMap((s) => s.questions.map((q) => q.label)));

describe('S5-23a and S5-23b: a form with no correction, and one whose old text matches', () => {
  test(
    's5-23a-no-correction: with an empty list, and with a list that names only another form, a form reads exactly as readForm reads it, with corrections: { applied: [] }',
    marks('s5-23a-no-correction'),
    () => {
      const other = onSection({ form: 'Made-up form for the forms checks: another' });
      for (const form of [FORM, RIGHT])
        for (const list of [[], [other]]) {
          const { model, report } = read(form);
          expect(corrected(form, list)).toEqual({ model, report, corrections: { applied: [] } });
        }
    },
  );
  test(
    's5-23b-applied: two entries whose old text each matches one place: the form reads exactly as one written rightly; applied names each with its id, kind, old, new and why; no failed',
    marks('s5-23b-applied'),
    () => {
      // Changed for sprint 8 with the project owner's yes (the decisions record, 23 Dec 2026): `required`
      // on a section no longer holds a form, so the section here has a key that is on no list.
      const old: Json = { label: 'Section 1', isExpanded: 'true', madeUpKeyOnNoRow: 'x' };
      const held = madeUp(
        'corrected',
        [q1(), q2()],
        {},
        { isExpanded: 'true', madeUpKeyOnNoRow: 'x' },
      );
      const list = [onSection({ old }), onQuestion()];
      const before = read(held);
      expect(before.report.held.map((f) => f.where.key)).toContain(
        'pages.sections.madeUpKeyOnNoRow',
      );
      const got = corrected(held, list);
      const right = read(RIGHT);
      expect(right.report.held).toEqual([]);
      expect(got.model).toEqual(right.model);
      expect(got.report).toEqual(right.report);
      expect(labels(got.model)).toEqual(['Made-up number q1', 'Made-up number, corrected']);
      expect(got.corrections.failed).toBeUndefined();
      const said = [...got.corrections.applied].sort((a, b) =>
        String(a['id']).localeCompare(String(b['id'])),
      );
      expect(said).toEqual(
        list.map(({ id, kind, old, new: now, why }) => ({ id, kind, old, new: now, why })),
      );
    },
  );
  test(
    's5-23b-key-order: equal means equal as read JSON: an old text with its keys in another order matches',
    marks('s5-23b-key-order'),
    () => {
      const turned = Object.fromEntries(Object.entries(SECTION_OLD).reverse());
      const got = corrected(FORM, [onSection({ old: turned })]);
      expect(got.corrections.failed).toBeUndefined();
      expect(got.corrections.applied.map((a) => a['id'])).toEqual(['C1']);
      expect(got.report.held).toEqual([]);
    },
  );
  test(
    's5-23b-inside-kept: a section corrected keeps the questions inside it, word for word, and the list and the form handed in are not changed',
    marks('s5-23b-inside-kept'),
    () => {
      const list = [onSection()];
      const [form, entries] = [text(FORM), clone(list)];
      const got = corrected(form, list);
      expect(got.model?.pages[0]?.sections[0]?.questions).toEqual(
        read(FORM).model?.pages[0]?.sections[0]?.questions,
      );
      expect(form).toBe(text(FORM));
      expect(list).toEqual(entries);
    },
  );
  test(
    's5-23b-worked-example: counselling v1.0 with its entry for "Return to clinic date:", which has no id: refused as written, not held with it, one correction applied, and the file on disk as it was',
    marks('s5-23b-worked-example'),
    () => {
      // Changed for sprint 8 with the project owner's yes (the decisions record, 23 Dec 2026): mental
      // health treatment v1.0 opens as written, so the example is a form that is still refused.
      const { text: before, entry } = counselling();
      const got = corrected(before, [entry]);
      expect(causesOf(read(before).report.held)).toEqual(['H8']);
      expect(got.report.held).toEqual([]);
      expect(got.corrections.applied.map((a) => a['id'])).toEqual(['A1']);
      expect(got.corrections.failed).toBeUndefined();
      expect(formText(COUNSELLING)).toBe(before);
    },
  );
});

const COUNSELLING = 'poc counselling form v1.0.json';
const NO_ID = 'Return to clinic date:';
/** The question of the worked example, in a form read from its file. */
function withNoId(form: Json): Json {
  const found = sectionsOf(form)
    .flatMap((s) => s['questions'] as Json[])
    .find((x) => x['label'] === NO_ID);
  if (!found || 'id' in found) throw new Error(`the file has no question "${NO_ID}" with no id`);
  return found;
}
/** The worked example: the file, and an entry made from its own question, given an id. */
function counselling(): { text: string; entry: Entry } {
  const written = formText(COUNSELLING);
  const form = JSON.parse(written) as Json;
  const old = clone(withNoId(form));
  return {
    text: written,
    entry: {
      id: 'A1',
      form: nameOf(form),
      kind: 'question',
      old,
      new: { ...old, id: 'returnDate' },
      why: 'A question that takes an answer needs an id',
    },
  };
}

describe('S5-23c: the text no longer matches', () => {
  const failsAsWritten = (form: Json, list: Entry[], id: string): void => {
    const got = corrected(form, list);
    const { model, report } = read(form);
    expect(got.model, 'read as written').toEqual(model);
    expect(got.report, 'read as written').toEqual(report);
    expect(got.corrections.applied).toEqual([]);
    expect(got.corrections.failed?.id).toBe(id);
    // In plain words: the entry's name, and that the text no longer matches.
    expect(got.corrections.failed?.why).toContain(id);
    expect(got.corrections.failed?.why).toMatch(/no longer/i);
  };
  test(
    's5-23c-one-character: one character of the section changed since the correction was written: not applied, the form read as written, failed names the entry and says why (planted fault 27)',
    marks('s5-23c-one-character'),
    () => {
      const form = clone(FORM);
      (sectionsOf(form)[0] as Json)['label'] = 'Section l';
      failsAsWritten(form, [onSection()], 'C1');
    },
  );
  test(
    's5-23c-question: the same for a question, in the first place a question stands and in the last (planted fault 27)',
    marks('s5-23c-question'),
    () => {
      for (const [at, old] of [
        [0, q1()],
        [1, q2()],
      ] as const) {
        const form = clone(FORM);
        const asked = (sectionsOf(form)[0] as Json)['questions'] as Json[];
        (asked[at] as Json)['label'] = `${String(old['label'])}.`;
        failsAsWritten(form, [onQuestion({ old, new: { ...old, label: 'Corrected' } })], 'C2');
      }
    },
  );
  test(
    's5-23c-whole: a key added, a key taken away and a value of another kind ("true", true) each make the text another: old is the thing whole, never a few of its keys',
    marks('s5-23c-whole'),
    () => {
      const changes: Json[] = [
        { ...SECTION_OLD, made: 'up' },
        { label: 'Section 1', required: 'true' },
        { ...SECTION_OLD, required: true },
      ];
      for (const change of changes) {
        const questions = (sectionsOf(FORM)[0] as Json)['questions'];
        const pages = [{ label: 'Page 1', sections: [{ ...change, questions }] }];
        const form = { ...clone(FORM), pages };
        failsAsWritten(form, [onSection()], 'C1');
      }
    },
  );
  test(
    's5-23c-none-applied: of two entries for a form, one matching and one not, in either order, neither is applied',
    marks('s5-23c-none-applied'),
    () => {
      const stale = onQuestion({ old: { ...q2(), label: 'An older label' } });
      failsAsWritten(FORM, [onSection(), stale], 'C2');
      failsAsWritten(FORM, [stale, onSection()], 'C2');
    },
  );
  test(
    "s5-23c-worked-example: counselling v1.0 with one letter of the question's label changed: A1 not applied, and the form's own held finding still there",
    marks('s5-23c-worked-example'),
    () => {
      // Changed for sprint 8 with the project owner's yes (the decisions record, 23 Dec 2026), as
      // s5-23b-worked-example is: the same holds of a form that is still refused.
      const { text: written, entry } = counselling();
      const form = JSON.parse(written) as Json;
      withNoId(form)['label'] = 'Return to clinic dates:';
      failsAsWritten(form, [entry], 'A1');
      expect(causesOf(corrected(form, [entry]).report.held)).toEqual(['H8']);
    },
  );
});

/**
 * `forms`, "the site's form files": handed as the files' texts. Section 18a does not say in what
 * shape; README, "What 5H-C's checks assume".
 */
const check = (list: unknown, ...files: unknown[]): Checked =>
  engine.checkCorrections(
    list,
    files.map((f) => (typeof f === 'string' ? f : text(f))),
  );
const refusedIds = (checked: Checked): string[] =>
  checked.ok ? [] : checked.refused.map((r) => r.id);

describe('S5-23d: a list is checked whole when it is loaded', () => {
  const OTHER = madeUp('another', [q1()]);
  test(
    's5-23d-good-list: a list whose entries each match one place of a form that is there is taken; so is an empty one',
    marks('s5-23d-good-list'),
    () => {
      expect(check([onSection(), onQuestion()], FORM, OTHER).ok).toBe(true);
      expect(check([], FORM, OTHER).ok).toBe(true);
    },
  );
  test(
    's5-23d-no-such-form: an entry for a form that is not there: the whole list is refused, naming the entry and why',
    marks('s5-23d-no-such-form'),
    () => {
      const stray = onSection({ id: 'C9', form: 'Made-up form for the forms checks: not there' });
      const checked = check([onSection(), stray], FORM, OTHER);
      expect(checked.ok).toBe(false);
      expect(refusedIds(checked)).toEqual(['C9']);
      expect(checked.ok ? '' : checked.refused[0]?.why).toMatch(/\S/);
    },
  );
  test(
    's5-23d-twice: an old text that equals two places, sections or questions, wherever they stand: the whole list is refused',
    marks('s5-23d-twice'),
    () => {
      const sections = clone(FORM);
      (sections['pages'] as Json[]).push({
        label: 'Page 2',
        sections: [{ ...SECTION_OLD, questions: [numberQuestion('q3')] }],
      });
      expect(refusedIds(check([onSection()], sections))).toEqual(['C1']);
      const questions = clone(FORM);
      (questions['pages'] as Json[]).push({
        label: 'Page 2',
        sections: [{ label: 'Section 2', questions: [q2()] }],
      });
      expect(refusedIds(check([onQuestion()], questions))).toEqual(['C2']);
    },
  );
  test(
    's5-23d-twice-opens-nothing: a form a refused list names is opened by nothing: with an old text that equals two of its sections, in a form that reads well as written, nothing is applied to either and the form has failed',
    marks('s5-23d-twice-opens-nothing'),
    () => {
      const alike = (id: string): Json => ({ ...SECTION_NEW, questions: [numberQuestion(id)] });
      const form = { ...FORM, pages: [{ label: 'Page 1', sections: [alike('q1'), alike('q2')] }] };
      const entry = onSection({ old: SECTION_NEW, new: { ...SECTION_NEW, label: 'Corrected' } });
      expect(read(form).report.held).toEqual([]);
      expect(refusedIds(check([entry], form))).toEqual(['C1']);
      const got = corrected(form, [entry]);
      expect(got.corrections.applied).toEqual([]);
      expect(got.corrections.failed?.id).toBe('C1');
    },
  );
  test(
    's5-23d-one-id: two entries with one id, each good alone: the whole list is refused',
    marks('s5-23d-one-id'),
    () => {
      const checked = check([onSection({ id: 'C1' }), onQuestion({ id: 'C1' })], FORM);
      expect(checked.ok).toBe(false);
      expect(refusedIds(checked)).toContain('C1');
    },
  );
  test(
    's5-23d-shape: an entry with a key missing, a kind that is neither a section nor a question, or an old text that is no object: the whole list is refused',
    marks('s5-23d-shape'),
    () => {
      for (const key of ['form', 'kind', 'old', 'new', 'why'] as const) {
        const entry = Object.fromEntries(Object.entries(onSection()).filter(([k]) => k !== key));
        expect(check([onQuestion(), entry], FORM).ok, `without ${key}`).toBe(false);
      }
      for (const wrong of [{ kind: 'page' }, { old: 'Section 1' }, { old: null }])
        expect(check([{ ...onSection(), ...wrong }], FORM).ok, JSON.stringify(wrong)).toBe(false);
    },
  );
  test(
    's5-23d-stale-not-refused: an old text that equals no place does not refuse the list: that form alone is held, when it is read (S5-23c)',
    marks('s5-23d-stale-not-refused'),
    () => {
      const stale = onSection({ old: { ...SECTION_OLD, label: 'An older label' } });
      expect(check([stale], FORM).ok).toBe(true);
      expect(corrected(FORM, [stale]).corrections.failed?.id).toBe('C1');
    },
  );
});

// Until 22 Dec 2026 the list of part 3c had seven entries, on three of AMPATH's forms. The owner's
// answer that day ("Agree with all four", the corrections list, A; design note, section 20b, item L):
// the list stays as a site's own tool and ships empty, and those three are refused and listed.
// Changed for sprint 8 with the project owner's yes (the decisions record, 23 Dec 2026): the first two,
// held only for `required` on a section, open and are reported for it; the third is still refused.
describe('the list beside the 125 forms ships empty', () => {
  const list = JSON.parse(
    readFileSync(path.join(repoRoot, 'harness/forms/corrections.json'), 'utf8'),
  ) as Entry[];
  const sectionRequired = (label: string): object => ({
    where: expect.objectContaining({ section: label, key: 'pages.sections.required' }) as object,
  });
  /** The two forms whose section the old entries mended, and the line each report now has for it. */
  const OPENED: [file: string, finding: object][] = [
    ['poc mental health treatment form v1.0.json', sectionRequired('Patient outcome')],
    [
      'poc age friendly encounter form v1.1.json',
      sectionRequired(
        'Hearing loss (Conduct a hand rub test from a distance of a meter away from both sides of the ears, each one at a time)',
      ),
    ],
  ];
  /** The form still refused, and the finding its entries used to mend. */
  const MENDED: [file: string, finding: object, says: string[]][] = [
    [
      'poc post anaesthesia care unit notes v1.0.json',
      { cause: 'H8' },
      ['Received from:', 'Received by:', 'Airway:', 'Breathing:', 'Airway:'],
    ],
  ];
  test(
    's5-23-list-of-3c: the list beside the 125 forms is empty and is taken by checkCorrections; it corrects no form; mental health treatment v1.0 and age friendly prioritization tool v1.1 open, each with the fault its entry used to mend reported once; post anaesthesia care unit notes v1.0 is refused, with the report of the fault its entries used to mend',
    marks('s5-23-list-of-3c'),
    () => {
      const files = formFiles().map((file) => formText(file));
      expect(list).toEqual([]);
      expect(check(list, ...files)).toMatchObject({ ok: true });
      for (const file of files)
        expect(corrected(file, list).corrections, nameOf(JSON.parse(file) as Json)).toEqual({
          applied: [],
        });
      for (const [file, finding] of OPENED) {
        const { held, reported } = corrected(formText(file), list).report;
        expect(held, file).toEqual([]);
        const lines = reported.filter((f) => f.where.key === 'pages.sections.required');
        expect(lines, file).toEqual([expect.objectContaining(finding)]);
      }
      for (const [file, finding, says] of MENDED) {
        const { held } = corrected(formText(file), list).report;
        const found = held.filter((f) => f.cause === (finding as { cause: string }).cause);
        expect(found, file).toEqual([expect.objectContaining(finding)]);
        // Every question with no id is named, "Airway:" twice: two sections' questions have it.
        for (const label of new Set(says))
          expect(found[0]?.what.split(`"${label}"`).length, `${file}: ${label}`).toBe(
            says.filter((s) => s === label).length + 1,
          );
      }
    },
  );
});
