// The site's own corrections (forms/corrections.json, at the top of the repository) and the two of
// AMPATH's forms they are written for: defaulter tracing v1.2 and telecare v1.4. The mechanism is
// s5-corrections.check.ts's; these hold the entries themselves. `harness/forms/site-corrections.json`
// is a link to that one file, as `harness/forms/ampath` links to the form files. The list beside the
// 125 forms (`harness/forms/corrections.json`) stays empty, as `s5-23-list-of-3c` holds it.
// The forms are read from AMPATH's files, which are not edited; everyone and every answer is made up.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import {
  dictionary,
  formFiles,
  formText,
  forms,
  marks,
  readFile,
  repoRoot,
  type FormModel,
  type FormReport,
} from '../support/forms.js';
import { DAY, ENC, type Answers, type Json, type Plan6, type Work } from '../support/s6.js';
import {
  at7,
  differences7,
  edit7,
  fill7,
  fillWhatRefuses,
  flat7,
  held6,
  openedAgain,
  planned7,
  question,
} from '../support/s7.js';
import { DEFAULTER } from '../support/s9.js';
import { GROUP_HOLD } from '../support/holds.js';

const TELECARE = 'poc telecare form v1.4.json';
const FACILITY = 'defaulter-tracing-1.2-facilityDrugs';
const REASON = 'telecare-1.4-callReason';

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
const engine = forms as unknown as {
  readCorrected(fileText: string, dictionary: unknown, list: unknown): Corrected;
  checkCorrections(list: unknown, forms: unknown): { ok: boolean };
};
const list = JSON.parse(
  readFileSync(path.join(repoRoot, 'harness/forms/site-corrections.json'), 'utf8'),
) as Entry[];
const corrected = (file: string): Corrected =>
  engine.readCorrected(formText(file), dictionary, list);
const entryOf = (id: string): Entry => {
  const found = list.filter((each) => each.id === id);
  if (found.length !== 1 || !found[0]) throw new Error(`the site's list has not one entry ${id}`);
  return found[0];
};
const formOf = (file: string): Json => JSON.parse(formText(file)) as Json;
/** The entry's question as the file writes it, with nothing but its drawing changed to a text box. */
const typedInstead = (entry: Entry): Json => ({
  ...entry.old,
  questionOptions: { ...(entry.old['questionOptions'] as Json), rendering: 'text' },
});
const conceptOf = (entry: Entry): string =>
  (entry.old['questionOptions'] as { concept: string }).concept;
const holds = (entry: Entry): unknown =>
  (dictionary as { concepts: Record<string, { datatype?: string }> }).concepts[conceptOf(entry)]
    ?.datatype;
const heldFor = (report: FormReport): (string | undefined)[][] =>
  report.held.map((f) => [f.cause, f.where.question]);

describe('the site’s corrections, over the 125 forms', () => {
  test(
    'corrected-list: the list is taken whole; each form is corrected by the entries that name it, each once, and no other form by any',
    marks('corrected-list'),
    () => {
      const files = formFiles();
      expect(engine.checkCorrections(list, files.map(formText))).toEqual({ ok: true });
      for (const file of files) {
        const { corrections } = corrected(file);
        const name = formOf(file)['name'];
        expect(corrections, file).toEqual({
          applied: list
            .filter((each) => each.form === name)
            .map(({ id, kind, old, new: now, why }) => ({ id, kind, old, new: now, why })),
        });
      }
      expect(corrected(DEFAULTER).corrections.applied.map((a) => a['id'])).toEqual([FACILITY]);
      expect(corrected(TELECARE).corrections.applied.map((a) => a['id'])).toEqual([REASON]);
    },
  );
  test(
    'corrected-only-the-drawing: each of the two entries changes how one question is drawn, from a list with no answers to a text box, and nothing else; its concept holds text',
    marks('corrected-only-the-drawing'),
    () => {
      for (const id of [FACILITY, REASON]) {
        const entry = entryOf(id);
        const options = entry.old['questionOptions'] as Json;
        expect(options['rendering'], id).toBe('select');
        expect(options, id).not.toHaveProperty('answers');
        expect(entry.new, id).toEqual(typedInstead(entry));
        expect(holds(entry), id).toBe('Text');
      }
    },
  );
});

// ---- Defaulter tracing v1.2: opened, filled, saved, read back and edited, with no server.

const REFILL_ELSEWHERE = '116977f1-aeaa-4a4e-91db-d63a1be9d3f5';
const FORGOT = 'a89e27f2-1350-11df-a1f1-0026b9348838';
const PLACE_TYPED = 'Synthetic facility 0042';
const TRACING_ENC: Answers = {
  encDate: DAY,
  provider: ENC['encProvider'] ?? null,
  location: ENC['encLocation'] ?? null,
};
const tracing = (): FormModel => {
  const { model, report } = corrected(DEFAULTER);
  if (!model || report.held.length > 0) throw new Error('defaulter tracing v1.2 does not open');
  return model;
};
/** Everything the form insists on answered, for a made-up woman who gave this reason. */
const traced = (model: FormModel, issue: string, more: Answers = {}): Work =>
  fillWhatRefuses(model, [
    { ...TRACING_ENC, date_missed_appointment: '2026-12-01', patientIssues: [issue], ...more },
  ]);
const facilityIn = (plan: Plan6): unknown[] =>
  flat7(plan)
    .filter((o) => o.question === 'facilityDrugs')
    .map(({ concept, kind, value }) => ({ concept, kind, value }));

describe('defaulter tracing v1.2, corrected', () => {
  test(
    'corrected-tracing-opens: refused as written for its list with no answers alone; corrected, it opens, and nothing more is reported of it',
    marks('corrected-tracing-opens'),
    () => {
      const written = readFile(DEFAULTER);
      expect(heldFor(written.report)).toEqual([['H9', 'facilityDrugs']]);
      const got = corrected(DEFAULTER);
      expect(got.report.held).toEqual([]);
      expect(got.report.state).not.toBe('held');
      expect(got.report.reported).toEqual(written.report.reported);
      const asked = question(tracing(), 'facilityDrugs');
      expect([asked.kind, asked.save, asked.concept]).toEqual([
        'text',
        'obs',
        conceptOf(entryOf(FACILITY)),
      ]);
    },
  );
  test(
    'corrected-tracing-asked: the facility is asked, and required, only of a patient who got a refill in another facility, as AMPATH wrote',
    marks('corrected-tracing-asked'),
    () => {
      const model = tracing();
      const asked = fill7(model, [{ ...TRACING_ENC, patientIssues: [REFILL_ELSEWHERE] }]);
      expect(at7(asked, 'facilityDrugs').shown).toBe(true);
      expect(at7(asked, 'facilityDrugs').refused.map((r) => r.kind)).toEqual(['required']);
      const other = fill7(model, [{ ...TRACING_ENC, patientIssues: [FORGOT] }]);
      expect(at7(other, 'facilityDrugs').shown).toBe(false);
      expect(facilityIn(planned7(traced(model, FORGOT)))).toEqual([]);
    },
  );
  test(
    'corrected-tracing-saved: filled with made-up answers, every answer is in the plan, the facility’s name as text on AMPATH’s concept; what is held is the same, and is read back answer for answer',
    marks('corrected-tracing-saved'),
    () => {
      const model = tracing();
      const work = traced(model, REFILL_ELSEWHERE, { facilityDrugs: PLACE_TYPED, mfl: 12345 });
      const plan = planned7(work);
      expect(facilityIn(plan)).toEqual([
        { concept: conceptOf(entryOf(FACILITY)), kind: 'text', value: PLACE_TYPED },
      ]);
      const sent = new Set(flat7(plan).map((o) => o.question));
      const answered = Object.keys(work.answers).filter((id) => !(id in TRACING_ENC));
      expect(answered.length).toBeGreaterThan(5);
      expect(answered.filter((id) => !sent.has(id))).toEqual([]);
      const held = held6(plan);
      expect(differences7(plan, held)).toEqual([]);
      expect(openedAgain(model, held, TRACING_ENC)).toEqual(work.answers);
    },
  );
  test(
    'corrected-tracing-edited: opened again and left alone, nothing is changed; the facility’s name changed, that one answer is replaced',
    marks('corrected-tracing-edited'),
    () => {
      const model = tracing();
      const held = held6(planned7(traced(model, REFILL_ELSEWHERE, { facilityDrugs: PLACE_TYPED })));
      const edit = (sets: Answers[]): unknown =>
        edit7(model, held, sets, { enc: TRACING_ENC }).result;
      expect(edit([])).toEqual({ nothingChanged: true });
      const changed = edit([{ facilityDrugs: 'Synthetic facility 0043' }]) as {
        edit: { void: unknown[]; replace: unknown[]; add: unknown[] };
      };
      expect(changed.edit.void).toEqual([]);
      expect(changed.edit.add).toEqual([]);
      expect(changed.edit.replace).toHaveLength(1);
      expect(JSON.stringify(changed.edit.replace)).toContain('Synthetic facility 0043');
    },
  );
});

describe('telecare v1.4, corrected in one of its four questions', () => {
  test(
    'corrected-telecare: its list with no answers is mended, and nothing else that holds it is touched; it is held for no cause but groups inside a group and its holders with no id and no kind; each of its three holders is named by its label in the report',
    marks('corrected-telecare'),
    () => {
      const causes = (report: FormReport): string[] => report.held.map((f) => f.cause).sort();
      const written = readFile(TELECARE).report;
      const got = corrected(TELECARE);
      expect(heldFor(written).filter(([cause]) => cause === 'H9')).toHaveLength(1);
      expect(causes(got.report)).toEqual(causes(written).filter((cause) => cause !== 'H9'));
      // How many entries hold it, and whether any does, is a figure (npm run figures).
      expect(causes(got.report).filter((c) => ![GROUP_HOLD, 'H2', 'H8'].includes(c))).toEqual([]);
      // Held for having no id, or, once holders are read, reported as read: never passed over.
      const said = [...got.report.held.filter((f) => f.cause === 'H8'), ...got.report.reported];
      for (const label of [
        'Reproductive and Breastfeeding History',
        'Child Breastfeeding History',
        'Next appointment',
      ])
        expect(
          said.some((f) => f.what.includes(`"${label}"`)),
          label,
        ).toBe(true);
    },
  );
});
