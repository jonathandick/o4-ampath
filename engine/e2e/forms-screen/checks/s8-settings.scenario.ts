// Sprint 8 on the screen: the settings AMPATH's engine never reads (specs/o4-forms-s8-amendment.md,
// rows S8-Sb to Se, S8-Ta and Tb; the mockups S8 80, 87 and 88). Written from those and section 22 of
// the design note alone; the screen's code is not read. Every person is made up.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { formOf, onePage, type Json } from '../support/made-up.js';
import { report, save, sentObs, seven, showReport, state } from '../support/s7.js';
import {
  PIECE,
  axeProblems,
  calls,
  input,
  open,
  row,
  sentPlan,
  tabTo,
  titled,
  typeInto,
} from '../support/screen.js';

/** One check, by its id, declared here so that the runner names this file. */
function check(id: string, words: string, body: (args: { page: Page }) => Promise<void>): void {
  test(titled(id, words), PIECE, body);
}
const file = (name: string): string =>
  readFileSync(path.join(import.meta.dirname, '../../../harness/forms/ampath', name), 'utf8');
/** A question of a form file, word for word, less its hide. */
function lifted(text: string, id: string): Json {
  const find = (value: unknown): Json | undefined => {
    if (Array.isArray(value)) return value.map(find).find((found) => found !== undefined);
    if (value === null || typeof value !== 'object') return undefined;
    const record = value as Json;
    if (record['id'] === id && 'questionOptions' in record) return record;
    return find(Object.values(record));
  };
  const found = find(JSON.parse(text));
  if (!found) throw new Error(`no question ${id}`);
  return Object.fromEntries(Object.entries(found).filter(([key]) => key !== 'hide'));
}
const HAEMODIALYSIS = file('poc haemodialysis encounter form v1.0.json');
/**
 * Its section "Patient outcome", word for word. Not the whole form: that names two concepts by ids that
 * are not ids of the server's shape, and the panel does not ask the server for those (README).
 */
const OUTCOME = (
  JSON.parse(file('poc mental health treatment form v1.0.json')) as {
    pages: { sections: Json[] }[];
  }
).pages
  .flatMap((p) => p.sections)
  .find((s) => s['label'] === 'Patient outcome');
if (OUTCOME?.['required'] !== 'true') throw new Error('no section "Patient outcome", required');
const AGE_FRIENDLY = file('poc age friendly encounter form v1.1.json');

check(
  's8-screen-Sb',
  'S8-Sb: the treatment supporter’s name of adult initial v1.8, marked isSimpleValue: the form opens, a name typed is saved to the patient’s record as typed, once (planted fault 22)',
  async ({ page }) => {
    const name = lifted(file('poc adult initial encounter form v1.8.json'), 'name');
    await open(page, seven(onePage('a detail with a mark', [name]), { details: {} }));
    await typeInto(page, 'name', "Synthetic O'Supporter 008");
    await save(page);
    await state(page, 'saved');
    const sent = (await calls(page, 'saveDetails')).map((c) => c.args[1]) as Json[][];
    expect(sent.map((details) => details.map((d) => d['value']))).toEqual([
      ["Synthetic O'Supporter 008"],
    ]);
  },
);

check(
  's8-screen-Sc-Sd',
  'S8-Sc, S8-Sd: post exposure prophylaxis v1.0 opens, and its report says that "Type of Exposure" is saved outside any group and asks whether a group was meant; a form with mental health treatment v1.0’s section "Patient outcome", marked as required, opens, nothing in it is marked as required, and its report names the section and asks whether its questions were meant; axe clean (S8 80; planted fault 23)',
  async ({ page }) => {
    await open(page, seven(file('poc post exposure prophylaxis encounter form v1.0.json')));
    await showReport(page);
    for (const words of [/Type of Exposure/, /outside any group/i, /a group was meant/i])
      await expect(report(page)).toContainText(words);
    expect(await axeProblems(page)).toEqual([]);
    const other = await page.context().newPage();
    const plan = { label: 'Plan', sections: [OUTCOME] };
    await open(other, seven(formOf('a section marked as required', [plan])));
    await expect(row(other, 'outcomePatient')).toHaveCount(1);
    await expect(row(other, 'outcomePatient')).not.toContainText(/required/i);
    await showReport(other);
    for (const words of [/Patient outcome/, /questions were meant/i])
      await expect(report(other)).toContainText(words);
  },
);

check(
  's8-screen-Se',
  'S8-Se: haemodialysis v1.0’s conductivity and potassium: the unit stands after the label, "Conductivity (mS/cm)", and is in the box’s own name, so it is read out with it; the number is sent and the unit is in no request; axe clean (S8 87; planted fault 24)',
  async ({ page }) => {
    const [conductivity, potassium] = ['conductivity', 'potassiumConcentrationBath'];
    const questions = [conductivity, potassium].map((id) => lifted(HAEMODIALYSIS, id));
    await open(page, seven(onePage('numbers with units', questions)));
    for (const [id, words] of [
      [conductivity, 'Conductivity (mS/cm)'],
      [potassium, 'Potassium concentration (K+ Bath) (mEq/L)'],
    ] as const) {
      await expect(row(page, id)).toContainText(words);
      const escaped = words.replace(/[()+/]/g, '\\$&');
      await expect(input(page, id)).toHaveAccessibleName(new RegExp(`^${escaped}`));
    }
    expect(await axeProblems(page)).toEqual([]);
    await typeInto(page, conductivity, '14');
    await save(page);
    await state(page, 'saved');
    expect((await sentObs(page)).map((o) => [o.kind, o.value])).toEqual([['number', 14]]);
    expect(JSON.stringify(await sentPlan(page))).not.toMatch(/mS\/cm|mEq\/L/);
  },
);

check(
  's8-screen-Ta',
  'S8-Ta, S8-Tb: age friendly v1.1, by keyboard: with nothing in "Are you taking any other medication…?" neither follow-up is drawn; 0 typed, both are, and Tab goes on to the first; 1 typed, or the box emptied, neither is; axe clean (S8 88; planted fault 26)',
  async ({ page }) => {
    await open(page, seven(AGE_FRIENDLY));
    const followUps = ['noTablets', 'otherMeds'];
    const drawn = async (count: number): Promise<void> => {
      for (const id of followUps) await expect(row(page, id), id).toHaveCount(count);
    };
    await expect(row(page, 'medication')).toHaveCount(1);
    await drawn(0);
    await typeInto(page, 'medication', '0');
    await drawn(1);
    await expect(row(page, 'noTablets')).toContainText('If yes, how many tablets per day?');
    await input(page, 'medication').focus();
    await tabTo(page, input(page, 'noTablets'), 5);
    expect(await axeProblems(page)).toEqual([]);
    await typeInto(page, 'medication', '1');
    await drawn(0);
    await typeInto(page, 'medication', '0');
    await drawn(1);
    await typeInto(page, 'medication', '');
    await drawn(0);
  },
);
