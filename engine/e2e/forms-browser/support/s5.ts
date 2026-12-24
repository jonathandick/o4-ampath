// What sprint 5's browser scenarios share (session 5E): the second form's record and its two
// made-up patients, the fill's and the corrections' made-up forms, an earlier visit made on the
// backend, and opening a form by its name. From specs/o4-forms-s5-amendment.md, part 5, and
// the design note, sections 18 and 18a; the screen's code is not read.
//
// Everything put on the backend is test data through its API: an encounter type and form records
// under fixed ids, as `formRecord` of states.scenario.ts does, and made-up patients named
// "Synthetic Formscase…", each removed by the check that made it (harness/forms-fixtures.mjs).
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, type Locator, type Page } from '@playwright/test';
import { fixture } from '../../forms/support/backend.js';
import { fixtures, input, panel, rest, row, type Made } from './site.js';

const root = path.resolve(import.meta.dirname, '../../..');
export const TRIAGE_TYPE = '8a43b09b-2d9f-487c-a1c3-d6bf220671a7';
const REVIEW_TYPE = 'ef31b666-1886-4ad5-b953-c2b4a41c3c31';
const record = (end: string): string => `b7a1f2e0-03a3-4c1e-9d0f-0f4a5e3c2a${end}`;
/** The form records, by the ids the checks' site carries files for (its forms/forms.json). */
export const FORMS = {
  exclusive: {
    uuid: record('14'),
    name: 'Synthetic form, an exclusive answer and hidden parts (5C)',
    type: TRIAGE_TYPE,
  },
  review: {
    uuid: record('16'),
    name: 'POC Newborn and Infant Review Form v1.0 (5E)',
    type: REVIEW_TYPE,
  },
  fill: {
    uuid: record('17'),
    name: 'Synthetic form, filled from the last visit (5E)',
    type: TRIAGE_TYPE,
  },
  fillList: {
    uuid: record('18'),
    name: 'Synthetic form, a tick list filled from the last visit (5E)',
    type: TRIAGE_TYPE,
  },
  corrected: { uuid: record('19'), name: 'Synthetic form, corrected (5E)', type: TRIAGE_TYPE },
  correctionFailed: {
    uuid: record('1a'),
    name: 'Synthetic form, changed since its correction (5E)',
    type: TRIAGE_TYPE,
  },
} as const;
export type FormName = keyof typeof FORMS;

/** The form's record, and its encounter type, on the test backend; made if not there. */
export async function haveForm(which: FormName): Promise<void> {
  await fixtures(); // triage's encounter type
  const form = FORMS[which];
  if ((await rest('GET', `/encountertype/${form.type}`)).status !== 200) {
    const made = await rest('POST', '/encountertype', {
      uuid: form.type,
      name: 'Newborn and infant review (AMPATH test data)',
      description: "Synthetic test data: AMPATH's newborn review encounter type identifier",
    });
    expect(made.status, made.text).toBeLessThan(300);
  }
  if ((await rest('GET', `/form/${form.uuid}`)).status === 200) return;
  const made = await rest('POST', '/form', {
    uuid: form.uuid,
    name: form.name,
    version: '1',
    published: true,
    encounterType: form.type,
  });
  expect(made.status, made.text).toBeLessThan(300);
}

/** Opens a form from the chart's "Clinical forms" by its name. */
export async function openForm(
  page: Page,
  patient: string,
  which: FormName,
  state: string | null = 'open',
): Promise<void> {
  await page.goto(`/openmrs/spa/patient/${patient}/chart/Patient%20Summary`);
  await page.getByRole('button', { name: 'Clinical forms' }).first().click({ timeout: 60_000 });
  await page.getByText(FORMS[which].name).first().click({ timeout: 60_000 });
  await expect(panel(page)).toBeVisible({ timeout: 60_000 });
  if (state)
    await expect(panel(page)).toHaveAttribute('data-o4-form-state', state, { timeout: 60_000 });
}
/** "Edit this encounter" on the newest encounter in the list, whatever its type. */
export async function openNewestEncounter(page: Page, patient: string): Promise<void> {
  await page.goto(`/openmrs/spa/patient/${patient}/chart/Visits`);
  await page.getByRole('tab', { name: 'All encounters' }).click({ timeout: 60_000 });
  await page
    .getByRole('button', { name: 'Encounter table actions menu' })
    .first()
    .click({ timeout: 60_000 });
  await page.getByText('Edit this encounter').click();
  await expect(panel(page)).toBeVisible({ timeout: 60_000 });
  await expect(panel(page)).toHaveAttribute('data-o4-form-state', 'editOpen', { timeout: 60_000 });
}

const more = fixture as unknown as {
  newVisit(patient: string, minutesAgo?: number): Promise<string>;
  removePatient(patient: string): Promise<void>;
};
/** A made-up girl born `daysOld` days before today, with an active visit; removed afterwards. */
export async function withGirl<T>(daysOld: number, run: (made: Made) => Promise<T>): Promise<T> {
  const f = (await fixtures()) as unknown as {
    source: string;
    idType: string;
    location: { uuid: string };
  };
  const id = await rest('POST', `/idgen/identifiersource/${f.source}/identifier`, {});
  const patient = await rest('POST', '/patient', {
    person: {
      names: [{ givenName: 'Synthetic', familyName: 'Formscasebaby', preferred: true }],
      gender: 'F',
      birthdate: dayFrom(new Date().toISOString().slice(0, 10), -daysOld),
      birthdateEstimated: false,
    },
    identifiers: [
      {
        identifier: (id.json as { identifier: string }).identifier,
        identifierType: f.idType,
        location: f.location.uuid,
        preferred: true,
      },
    ],
  });
  expect(patient.status, patient.text).toBeLessThan(300);
  const uuid = (patient.json as { uuid: string }).uuid;
  try {
    return await run({ patient: uuid, visit: await more.newVisit(uuid) });
  } finally {
    await more.removePatient(uuid);
  }
}

/** A day so many days from another, `YYYY-MM-DD`. */
export function dayFrom(day: string, days: number): string {
  return new Date(Date.parse(`${day}T12:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
}
/** The day as the screen writes it (section 18a, item 1): 21 Nov 2026. */
export function written(day: string): string {
  const [y, m, d] = day.split('-').map(Number);
  const month = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[(m ?? 1) - 1] ?? '';
  return `${String(d)} ${month} ${String(y)}`;
}

/** An encounter of a form made through the API, as an earlier save would have left it. */
export async function earlierEncounter(
  patient: string,
  form: FormName,
  day: string | null,
  answers: [question: string, concept: string, value: string | number][],
): Promise<string> {
  const f = await fixtures();
  const made = await rest('POST', '/encounter', {
    patient,
    encounterType: FORMS[form].type,
    form: FORMS[form].uuid,
    location: f.location.uuid,
    ...(day ? { encounterDatetime: `${day}T09:00:00.000+0000` } : {}),
    encounterProviders: [
      {
        provider: (f as unknown as { provider: { uuid: string } }).provider.uuid,
        encounterRole: f.role.uuid,
      },
    ],
    obs: answers.map(([question, concept, value]) => ({
      concept,
      value,
      formFieldNamespace: 'o4-forms',
      formFieldPath: `o4-forms-${question}`,
    })),
  });
  expect(made.status, made.text).toBeLessThan(300);
  return (made.json as { uuid: string }).uuid;
}

export const box = (page: Page, question: string, concept: string): Locator =>
  row(page, question).locator(`[data-o4-input][data-o4-answer="${concept}"]`);
/** Ticks or unticks a box by keyboard: the focus on it, then Space. */
export async function press(page: Page, question: string, concept: string): Promise<void> {
  await box(page, question, concept).focus();
  await page.keyboard.press('Space');
}
export async function ticked(page: Page, question: string): Promise<string[]> {
  return row(page, question)
    .locator('[data-o4-input][data-o4-answer]')
    .evaluateAll((els) =>
      els
        .filter((e) => (e as HTMLInputElement).checked)
        .map((e) => e.getAttribute('data-o4-answer') ?? ''),
    );
}
export async function greyed(page: Page, question: string): Promise<string[]> {
  return row(page, question)
    .locator('[data-o4-input][data-o4-greyed]')
    .evaluateAll((els) => els.map((e) => e.getAttribute('data-o4-answer') ?? ''));
}
/** Chooses with the focus on the question, and holds that it is still there afterwards. */
export async function choose(page: Page, question: string, concept: string): Promise<void> {
  const el = input(page, question);
  await el.focus();
  await el.selectOption(concept);
  await expect(el).toBeFocused();
}
/** Types a date and leaves the question. */
export async function typeDate(page: Page, question: string, day: string): Promise<void> {
  await input(page, question).fill(day);
  await input(page, question).blur();
}

/** What an encounter holds: each question's values, by its form field path, sorted. */
export function byQuestion(observations: { path: string; value: unknown }[]): string[] {
  return observations.map((o) => `${o.path.replace(/^o4-forms-/, '')} = ${String(o.value)}`).sort();
}
/** The corrections of the checks' site, as its file has them (section 18a, item 2). */
export const CORRECTIONS = JSON.parse(
  readFileSync(path.join(root, 'sites/forms-checks/o4-form/corrections.json'), 'utf8'),
) as { id: string; form: string; old: unknown; new: unknown; why: string }[];
