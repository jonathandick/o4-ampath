// A refused edit, piece 4, list answers compared whatever their order: ticks are a set, and the server
// lists them, and the rows of a group, as it likes (docs/forms/nested-groups-finding.md, at the top of
// the repository: section 16, part (c) and checks 11 and 12; section 17, part (4) and check 13).
// Written from that page before the piece was built; the screen's code is not read. Each check names
// the fault it is there to catch.
import { expect, test, type Page } from '@playwright/test';
import {
  AGGRESSION,
  HELD,
  LABEL,
  NEW_DAY,
  PAIN,
  at,
  heldFor,
  heldNow,
  openEdit,
  said,
  saveConfirmed,
  saved,
  says,
  setDate,
  stateIs,
} from '../support/refused.js';
import { FRAGMENT } from '../support/refused-words.js';
import { action } from '../support/s6.js';
import { PIECE, titled, typeInto } from '../support/screen.js';
import type { EditAnswer } from '../support/types.js';

/** One check, by its id, declared here so that the runner names this file. */
function check(id: string, words: string, body: (args: { page: Page }) => Promise<void>): void {
  test(titled(id, words), PIECE, body);
}

check(
  'refused-11-order',
  'check 11: an edit taken, and the server lists a question’s two ticks the other way about: told as saved, and the ticks are not among the changes. The fault: a list is compared in the order it is given',
  async ({ page }) => {
    await openEdit(page, saved(HELD.scores), { reorders: true });
    await typeInto(page, 'pulse', '90');
    await action(page, 'save').click();
    await stateIs(page, 'editSaved');
    const words = await said(page);
    expect(words).toContain(LABEL.pulse);
    expect(words).not.toContain(LABEL.ticks);
  },
);
check(
  'refused-13-rows',
  'check 13: an edit taken with the date changed, and the server lists the rows of a repeating group, their members and the ticks the other way about: told as saved, each row’s answers still in their row, and no re-ordering among the changes. The fault: a list, or the rows, are compared in the order given',
  async ({ page }) => {
    await openEdit(page, saved(HELD.rows), { reorders: true });
    await typeInto(page, 'days#1', '35');
    await setDate(page);
    await saveConfirmed(page);
    await stateIs(page, 'editSaved');
    const words = await said(page);
    expect(words).toContain('Days');
    for (const unsaid of [LABEL.ticks, 'Tablets', LABEL.pulse]) expect(words).not.toContain(unsaid);
    expect(words).not.toContain(FRAGMENT.notConfirmed);
    expect((await heldNow(page))['instant']).toBe(at(NEW_DAY));
    for (const [row, tablets, days] of [
      [0, 10, 30],
      [1, 11, 35],
      [2, 12, 32],
    ] as const) {
      // prettier-ignore
      expect(await heldFor(page, `tablets-${String(row)}`)).toEqual([tablets]);
      expect(await heldFor(page, `days-${String(row)}`)).toEqual([days]);
    }
  },
);
for (const [id, what, holds, ticks] of [
  ['fewer', 'one tick fewer', { without: 'ticks' }, [AGGRESSION]],
  ['twice', 'one tick twice', { twice: 'ticks' }, [PAIN, AGGRESSION, PAIN]],
] as [string, string, NonNullable<EditAnswer['holds']>, string[]][])
  check(
    `refused-12-${id}`,
    `check 12: an edit taken, and the server holds ${what}: "Not confirmed as saved". The fault: the lists are compared as sets, or not at all`,
    async ({ page }) => {
      await openEdit(page, saved(HELD.scores), { reorders: true, answers: [{ holds }] });
      await typeInto(page, 'pulse', '90');
      await action(page, 'save').click();
      await says(page, FRAGMENT.notConfirmed);
      await stateIs(page, 'notTheSame');
      expect(await said(page)).toContain(LABEL.ticks);
      expect(await heldFor(page, 'ticks')).toEqual(ticks);
    },
  );
