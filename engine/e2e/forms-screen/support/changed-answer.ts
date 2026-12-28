// The ordinary correction the checks of a changed answer make on the screen (docs/forms/nested-groups-finding.md,
// at the top of the repository, sections 19 and 20): a number changed, a diagnosis replaced and a test swapped.
import { expect, type Page } from '@playwright/test';
import { HYPERTENSION } from '../../forms/support/s6.js';
import { CD4, DIAGNOSED, HELD, MALARIA, ORDERED, TEST, VIRAL_LOAD, carries, openEdit, said, saved, sentEdits, sinceFirstEdit } from './refused.js'; // prettier-ignore
import { FRAGMENT, PARTLY } from './refused-words.js';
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
export async function correctAndAdd(
  page: Page,
  server: KeepingServer,
  ordered = [ORDERED],
): Promise<void> {
  await openEdit(page, saved(HELD.scores, { orders: ordered }), server);
  await typeInto(page, 'pulse', '90');
  await addTest(page, VIRAL_LOAD);
  await action(page, 'save').click();
}
/** The three changes, and "Save changes" pressed. */
export async function correctAndSave(page: Page, server: KeepingServer): Promise<void> {
  await correct(page, server);
  await action(page, 'save').click();
}

// ---- What came of a press that is two requests.

/** The number as the lists of what was saved, and of what was not, give it. */
export const PULSE_90 = /Pulse \(made up\)[^;.]*\b90\b/;
/** Two requests and no more: the answers, the form read, then the diagnoses or tests, and it read again. */
export async function answersThen(page: Page, rest: string[]): Promise<void> {
  expect((await sentEdits(page)).map(carries)).toEqual([['answers'], rest]);
  const calls = ['editEncounter', 'readEncounter', 'editEncounter', 'readEncounter'];
  expect(await sinceFirstEdit(page)).toEqual(calls);
}
/**
 * After a second request that got no answer (section 20, part (3)): the answers are told as saved first,
 * then of the tests that it is not known whether they were recorded; never "Not saved:", for no answer
 * proves nothing, and never "Nothing was recorded". Gives what is said from "It is not known" on.
 */
export async function answersSavedRestNotKnown(page: Page): Promise<string> {
  await expect.poll(() => said(page), { timeout: 10_000 }).toContain(FRAGMENT.notKnown);
  const words = await said(page);
  const from = words.indexOf(FRAGMENT.notKnown);
  expect(words.slice(0, from)).toMatch(new RegExp(`${FRAGMENT.answersSaved}|${PULSE_90.source}`));
  expect(words).not.toContain(PARTLY.notSaved);
  expect(words).not.toContain(FRAGMENT.nothingRecorded);
  const rest = words.slice(from);
  expect(rest).toMatch(new RegExp(`\\btests?\\b|${TEST.viralLoad}`, 'i'));
  return rest;
}
