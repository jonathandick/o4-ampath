// That the hint to save the changed answers first is given no more (docs/forms/nested-groups-finding.md, at
// the top of the repository, section 19, parts (1) and (4)). THESE WAIT FOR THE PROJECT OWNER'S YES, and are
// kept apart from the rest for that: taking the hint out ends refused-22-test, refused-22-diagnosis and
// refused-22-partly (refused-2-read.scenario.ts), which assert it, and only the owner allows that. All
// else of section 19 can be built, and its checks be green, with these two still on the pending list.
// Each has "no-hint" in its id, and "group": "no-hint" in ../pending.json. To run them alone:
//   npx playwright test -c e2e/forms-screen/playwright.config.ts --trace off --grep no-hint
import { expect, test } from '@playwright/test';
import { said, says, saysNot, stateIs } from '../support/refused.js';
import { correctAndSave } from '../support/changed-answer.js';
import { WORDS } from '../support/refused-words.js';
import { PIECE, input, titled } from '../support/screen.js';

test(
  titled(
    'changed-24-screen-no-hint',
    'the clause of changed-24-screen that speaks of the hint: a number changed, a diagnosis replaced and a test swapped in one press, on a server that refuses them in one request: saved, and no word of saving the answers first. The fault: the hint is given though the engine now does what it asks',
  ),
  PIECE,
  async ({ page }) => {
    await correctAndSave(page, { guards: true });
    await expect.poll(() => said(page)).not.toBe('');
    await saysNot(page, WORDS.answersFirst);
    await stateIs(page, 'editSaved');
    await saysNot(page, WORDS.answersFirst);
  },
);
test(
  titled(
    'changed-22-no-hint',
    'section 19, part (1): the hint goes: the same edit refused for another cause, and the form read and found as it was: "nothing was recorded", and no word of saving the answers first. The fault: the hint is left behind, and sends the user a longer way round for a refusal it has nothing to do with',
  ),
  PIECE,
  async ({ page }) => {
    await correctAndSave(page, { answers: [{ refused: 400 }] });
    await says(page, WORDS.nothingRecorded);
    await saysNot(page, WORDS.answersFirst);
    await expect(input(page, 'pulse')).toHaveValue('90');
  },
);
