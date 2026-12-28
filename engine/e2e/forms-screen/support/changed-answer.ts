// The ordinary correction the checks of a changed answer make on the screen (docs/forms/nested-groups-finding.md,
// at the top of the repository, section 19): a number changed, a diagnosis replaced and a test swapped.
import type { Page } from '@playwright/test';
import { HYPERTENSION } from '../../forms/support/s6.js';
import { CD4, DIAGNOSED, HELD, MALARIA, ORDERED, VIRAL_LOAD, openEdit, saved } from './refused.js';
import { action, addTest, pick, removeOf } from './s6.js';
import { typeInto } from './screen.js';
import type { KeepingServer } from './types.js';

export const DIAGNOSIS = 'finalDiagnosisId';
/** The saved form opened and the three changes made; nothing is pressed yet. */
export async function correct(page: Page, server: KeepingServer): Promise<void> {
  const held = saved(HELD.scores, { diagnoses: [DIAGNOSED], orders: [ORDERED] });
  await openEdit(page, held, server);
  await typeInto(page, 'pulse', '90');
  await removeOf(page, DIAGNOSIS, MALARIA).click();
  await pick(page, DIAGNOSIS, HYPERTENSION);
  await removeOf(page, 'order1', CD4).click();
  await addTest(page, VIRAL_LOAD);
}
/**
 * A number changed and a test added, with nothing struck out. Before a test is struck out the form is read
 * again whatever came before, which would hide a next save planned on what was read too early.
 */
export async function correctAndAdd(page: Page, server: KeepingServer): Promise<void> {
  await openEdit(page, saved(HELD.scores, { orders: [ORDERED] }), server);
  await typeInto(page, 'pulse', '90');
  await addTest(page, VIRAL_LOAD);
  await action(page, 'save').click();
}
/** The three changes, and "Save changes" pressed. */
export async function correctAndSave(page: Page, server: KeepingServer): Promise<void> {
  await correct(page, server);
  await action(page, 'save').click();
}
