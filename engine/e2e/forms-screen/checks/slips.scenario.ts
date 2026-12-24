// What sprint 4's planted faults found unprotected on the screen (sprint 5, session 5A;
// the design note, section 17, item 4; harness/planted-bugs.md, "Forms sprint
// 4", faults 21, 22 and 17): "saved" only after the read-back has answered, the slot told of
// unsaved answers, and the keyboard's place kept when the question it is in goes. From the
// amendment's rows (S4-13a, S4-13e, S4-2d) and section 16, items 2, 5, 8 and 9; the screen's code
// is not read. Every patient is made up.
import { expect, test, type Page } from '@playwright/test';
import {
  BOY,
  PIECE,
  calls,
  fillBoysRequired,
  input,
  open,
  panel,
  row,
  titled,
  typeInto,
} from '../support/screen.js';

/** One check, by its id, declared here so that the runner names this file. */
function check(id: string, words: string, body: (args: { page: Page }) => Promise<void>): void {
  test(titled(id, words), PIECE, body);
}

/** The arguments of each call of the slot's setHasUnsavedChanges, in order. */
const unsavedTold = async (page: Page): Promise<unknown[]> =>
  (await calls(page, 'setHasUnsavedChanges')).map((e) => e.args[0]);

check(
  'screen-13a-read-back-first',
  'S4-13a: the read-back held unanswered after the create: the state is "saving", never "saved"; the words "saved" are nowhere; the slot is not told to close; released: "saved", its words, and the slot told once (planted fault 21)',
  async ({ page }) => {
    await open(page, { patient: BOY, hold: ['readEncounter'] });
    await fillBoysRequired(page);
    await page.locator('[data-o4-action="save"]').click();
    await expect.poll(async () => (await calls(page, 'readEncounter')).length).toBe(1);
    // The create was answered and the read-back is waiting. Looked at for half a second, so that a
    // "saved" drawn a moment later, or passed through, is seen too.
    for (let i = 0; i < 10; i++) {
      expect(await panel(page).getAttribute('data-o4-form-state')).toBe('saving');
      await expect(page.locator('[data-o4-banner="saved"]')).toHaveCount(0);
      expect(await panel(page).innerText()).not.toMatch(/\bsaved\b|answers recorded/i);
      expect(await page.locator('[data-o4-announce]').textContent()).not.toMatch(/\bsaved\b/i);
      expect(await calls(page, 'closeWorkspaceWithSavedChanges')).toEqual([]);
      expect(await calls(page, 'handlePostResponse')).toEqual([]);
      expect(await unsavedTold(page)).not.toContain(false);
      await page.waitForTimeout(50);
    }
    await page.evaluate(() => {
      window.__o4Release('readEncounter');
    });
    await expect(panel(page)).toHaveAttribute('data-o4-form-state', 'saved');
    await expect(page.locator('[data-o4-banner="saved"]')).toContainText(/saved.*answers recorded/);
    await expect
      .poll(async () => (await calls(page, 'closeWorkspaceWithSavedChanges')).length)
      .toBe(1);
    expect((await calls(page, 'createEncounter')).length).toBe(1);
  },
);

check(
  'screen-13e-slot-told',
  'S4-13e: the slot is not told of unsaved answers while none is given; after the first answer setHasUnsavedChanges was called with true; after "saved" its last call is false (planted fault 22)',
  async ({ page }) => {
    await open(page, { patient: BOY });
    await input(page, 'temperature').focus();
    expect(await unsavedTold(page)).not.toContain(true);
    await typeInto(page, 'temperature', '36.8');
    await expect.poll(() => unsavedTold(page)).toContain(true);
    expect((await unsavedTold(page)).at(-1)).toBe(true);
    await typeInto(page, 'pulseRate', '96');
    await typeInto(page, 'respRate', '24');
    expect((await unsavedTold(page)).at(-1)).toBe(true);
    await page.locator('[data-o4-action="save"]').click();
    await expect(panel(page)).toHaveAttribute('data-o4-form-state', 'saved');
    await expect.poll(async () => (await unsavedTold(page)).at(-1)).toBe(false);
  },
);

check(
  'screen-2d-focus-kept',
  'S4-2d: the method question has the focus when the temperature is cleared without the keyboard leaving it: the method question goes, and the focus is on the question before it, the temperature, not lost to the page (planted fault 17)',
  async ({ page }) => {
    await open(page, { patient: BOY });
    await typeInto(page, 'temperature', '37.8');
    await expect(row(page, 'tempMode')).toHaveCount(1);
    await input(page, 'tempMode').focus();
    await expect(input(page, 'tempMode')).toBeFocused();
    // Triage has no rule that clears the temperature by itself, so the check clears it as a rule's
    // effect would, by the input's own event, with the focus left where it is.
    await input(page, 'temperature').evaluate((el) => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(el, '');
      el.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await expect(page.locator('[data-o4-question="tempMode"]')).toHaveCount(0);
    await expect(input(page, 'temperature')).toHaveValue('');
    await expect(input(page, 'temperature')).toBeFocused();
  },
);
