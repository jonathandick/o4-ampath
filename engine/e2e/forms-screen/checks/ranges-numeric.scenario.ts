// The patient's reference ranges on a number question written with the rendering "numeric",
// which AMPATH's forms use for the same kind of question as "number". The form, the patient and
// the range are made up.
import { expect, test } from '@playwright/test';
import { C, number, onePage } from '../support/made-up.js';
import { BOY, PIECE, calls, open, row, titled, typeInto } from '../support/screen.js';

const RANGE = {
  concept: C.pulse,
  lowNormal: 60,
  hiNormal: 100,
  lowCritical: 45,
  hiCritical: 110,
};

test(
  titled(
    'ranges-numeric-mark',
    'a "numeric" question on a concept with limits marks an out-of-range value as a "number" question does: outside the normal range, then critical; inside, no mark',
  ),
  PIECE,
  async ({ page }) => {
    for (const rendering of ['number', 'numeric']) {
      const formText = onePage(`pulse, ${rendering}`, [
        number('pulse', 'Pulse', {}, { rendering, concept: C.pulse }),
      ]);
      await open(page, { patient: BOY, formText, ranges: [RANGE] });
      const question = row(page, 'pulse');
      const words = question.locator('[data-o4-alert-text]');
      await typeInto(page, 'pulse', '105');
      await expect(question, rendering).toHaveAttribute('data-o4-alert', 'normal');
      await expect(words, rendering).toContainText('Outside the normal range');
      await typeInto(page, 'pulse', '120');
      await expect(question, rendering).toHaveAttribute('data-o4-alert', 'critical');
      await expect(words, rendering).toContainText('Critical');
      await typeInto(page, 'pulse', '80');
      await expect(words, rendering).toHaveCount(0);
      expect((await calls(page, 'ranges')).length, rendering).toBe(1);
    }
  },
);
