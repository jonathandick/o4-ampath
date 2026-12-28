// A refused edit, piece 1, the stop: a provider changed and a diagnosis struck out in one save are not
// sent (docs/forms/nested-groups-finding.md, at the top of the repository, section 17, part (2) and
// check 15). Written from that page before the stop was built; the screen's code is not read. The
// words are in ../support/refused-words.ts. Each check names the fault it is there to catch.
import { expect, test, type Page } from '@playwright/test';
import {
  CLINICIAN,
  DIAGNOSED,
  MALARIA,
  ORDERED,
  VIRAL_LOAD,
  carries,
  heldNow,
  openEdit,
  saved,
  says,
  sentEdits,
  stateIs,
} from '../support/refused.js';
import { WORDS } from '../support/refused-words.js';
import { HYPERTENSION, action, addTest, chosen, pick, removeOf } from '../support/s6.js';
import { PIECE, input, titled, typeInto } from '../support/screen.js';

/** One check, by its id, declared here so that the runner names this file. */
function check(id: string, words: string, body: (args: { page: Page }) => Promise<void>): void {
  test(titled(id, words), PIECE, body);
}
const DX = 'finalDiagnosisId';
const HELD = saved([], { diagnoses: [DIAGNOSED], orders: [ORDERED] });
const toClinician = (page: Page) => input(page, 'encProvider').selectOption(CLINICIAN.uuid);
const strikeDiagnosis = async (page: Page): Promise<void> => {
  await removeOf(page, DX, MALARIA).click();
  await expect(chosen(page, DX, MALARIA)).toHaveCount(0);
};

check(
  'refused-15-stop',
  'check 15: the provider changed and a diagnosis removed: the stop’s words are on the screen, no request to change the encounter is made, and the answers stay; the diagnosis put back, the change of provider is sent, and then the diagnosis can be removed by a save of its own. The fault: the edit is sent, is answered 400, and the server keeps part of it',
  async ({ page }) => {
    await openEdit(page, HELD);
    await typeInto(page, 'pulse', '90');
    await toClinician(page);
    await strikeDiagnosis(page);
    await action(page, 'save').click();
    await says(page, WORDS.providerAndDiagnosis);
    expect(await sentEdits(page)).toEqual([]);
    await expect(input(page, 'pulse')).toHaveValue('90');
    await expect(input(page, 'encProvider')).toHaveValue(CLINICIAN.uuid);
    await expect(chosen(page, DX, MALARIA)).toHaveCount(0);
    await pick(page, DX, MALARIA);
    await action(page, 'save').click();
    await stateIs(page, 'editSaved');
    expect((await sentEdits(page)).map(carries)).toEqual([['answers', 'provider']]);
    expect(await heldNow(page)).toMatchObject({ providers: [{ provider: CLINICIAN.uuid }], diagnoses: [{ concept: MALARIA }] }); // prettier-ignore
  },
);
check(
  'refused-15-replaced',
  'check 15, and section 17, part (2), "what a short trial must show", 4: another diagnosis in place of the one removed, and an order beside it, are stopped as the removal alone is. The fault: the stop looks for a diagnosis removed and none added',
  async ({ page }) => {
    await openEdit(page, HELD);
    await toClinician(page);
    await strikeDiagnosis(page);
    await pick(page, DX, HYPERTENSION);
    await addTest(page, VIRAL_LOAD);
    await action(page, 'save').click();
    await says(page, WORDS.providerAndDiagnosis);
    expect(await sentEdits(page)).toEqual([]);
    await expect(chosen(page, DX, HYPERTENSION)).toHaveCount(1);
    await expect(chosen(page, 'order1', VIRAL_LOAD)).toHaveCount(1);
  },
);
// What the stop must leave alone, since the server takes each: the trial's rows W-prov and W-sdx.
const LEFT_ALONE: [string, string, (page: Page) => Promise<unknown>, string[]][] = [
  ['diagnosis', 'a diagnosis removed, the provider as it was', strikeDiagnosis, ['diagnoses']],
  [
    'added',
    'the provider changed and a diagnosis only added',
    async (page) => {
      await toClinician(page);
      await pick(page, DX, HYPERTENSION);
    },
    ['diagnoses', 'provider'],
  ],
];
for (const [id, what, change, sent] of LEFT_ALONE)
  check(
    `refused-15-not-${id}`,
    `check 15, the stop is no wider than what the server refuses: ${what}: sent, and saved. The fault: the stop looks at one of the two alone`,
    async ({ page }) => {
      await openEdit(page, HELD);
      await change(page);
      await action(page, 'save').click();
      await stateIs(page, 'editSaved');
      expect((await sentEdits(page)).map(carries)).toEqual([sent]);
    },
  );
