// A changed answer beside a diagnosis and a test, on the screen, once the engine sends it as the held one
// struck out and a new one added (docs/forms/nested-groups-finding.md, at the top of the repository,
// section 18, part (1), part (2) a and part (4), checks 22 to 24). Written from that page before the mend
// was built; the screen's code decides nothing here. What the server refuses is the request the data
// layer makes of the panel's edit (../page/guard.ts). Each check names the fault it is there to catch.
import { expect, test, type Page } from '@playwright/test';
import {
  CD4,
  DIAGNOSED,
  HELD,
  LABEL,
  MALARIA,
  ORDERED,
  TEST,
  VIRAL_LOAD,
  heldFor,
  heldNow,
  openEdit,
  said,
  saved,
  says,
  saysNot,
  sentEdits,
  stateIs,
} from '../support/refused.js';
import { FRAGMENT, WORDS } from '../support/refused-words.js';
import { HYPERTENSION } from '../../forms/support/s6.js';
import { action, addTest, pick, removeOf } from '../support/s6.js';
import { PIECE, input, titled, typeInto } from '../support/screen.js';
import type { KeepingServer } from '../support/types.js';

const DIAGNOSIS = 'finalDiagnosisId';
/** The ordinary correction: a number changed, a diagnosis replaced and a test swapped, in one save. */
async function correct(page: Page, server: KeepingServer): Promise<void> {
  const held = saved(HELD.scores, { diagnoses: [DIAGNOSED], orders: [ORDERED] });
  await openEdit(page, held, server);
  await typeInto(page, 'pulse', '90');
  await removeOf(page, DIAGNOSIS, MALARIA).click();
  await pick(page, DIAGNOSIS, HYPERTENSION);
  await removeOf(page, 'order1', CD4).click();
  await addTest(page, VIRAL_LOAD);
  await action(page, 'save').click();
}

test(
  titled(
    'changed-24-screen',
    'check 24, on the screen: a number changed, a diagnosis replaced and a test swapped in one save, on a server that refuses a held answer changed in place beside them: told as saved, the number as "label, old to new", though the server holds it under another identity; no hint to save the answers first, and nothing sent twice. The faults: the edit is refused as it is today; or the compare after the save looks for the old identity and says "Not confirmed as saved"',
  ),
  PIECE,
  async ({ page }) => {
    await correct(page, { guards: true });
    await expect.poll(async () => (await sentEdits(page)).length).toBe(1);
    await expect.poll(() => said(page)).not.toBe('');
    await saysNot(page, WORDS.nothingRecorded);
    await stateIs(page, 'editSaved');
    const words = await said(page);
    expect(words).toContain(`${LABEL.pulse}, 80 to 90`);
    expect(words).toContain(TEST.viralLoad);
    for (const never of [WORDS.answersFirst, FRAGMENT.notConfirmed])
      expect(words).not.toContain(never);
    const held = await heldNow(page);
    expect(await heldFor(page, 'pulse')).toEqual([90]);
    expect(held.observations.map((o) => o['uuid'])).not.toContain('held pulse');
    expect(held).toMatchObject({
      diagnoses: [{ concept: HYPERTENSION }],
      orders: [{ concept: VIRAL_LOAD }],
    });
    expect(await sentEdits(page)).toHaveLength(1);
  },
);
test(
  titled(
    'changed-22-no-hint',
    'section 18, part (4), piece 5: the hint goes with the mend: the same edit refused for another cause, and the form read and found as it was: "nothing was recorded", and no word of saving the answers first. The fault: the hint is left behind, and sends the user a longer way round for a refusal it has nothing to do with',
  ),
  PIECE,
  async ({ page }) => {
    await correct(page, { answers: [{ refused: 400 }] });
    await says(page, WORDS.nothingRecorded);
    await saysNot(page, WORDS.answersFirst);
    await expect(input(page, 'pulse')).toHaveValue('90');
  },
);
