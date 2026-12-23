// One adult return form filled and saved by hand for Wanjiru Sample, and what was seen while it was
// done. Scenarios 8 and 9 both speak of that one save, so it is done once in a run.
import { expect, type Browser } from '@playwright/test';
import { kindsNamedByTheForm, RETURN_FORM, STABLE_WOMAN, type Given } from './answers.ts';
import { encountersOf, haveVisit, patient, visitKinds } from './backend.ts';
import { once } from './once.ts';
import { HIV_RETURN } from './people.ts';
import {
  encounterRows,
  formHolds,
  giveAll,
  logIn,
  openEncounters,
  openForm,
  panel,
  save,
  SLOW,
  squeeze,
  writesFrom,
  type Held,
} from './site.ts';

export interface Saved {
  patient: string;
  visit: string;
  visitKind: string;
  encounter: string;
  given: [string, Given][];
  /** Every answer the form showed at the moment "Save" was pressed. */
  held: Held[];
  /** What the page said of the save, and the requests it sent. */
  said: string;
  writes: { method: string; to: string; status?: number }[];
  /** The new line of the Visits page, reached without a reload; empty when it did not come. */
  line: string;
}
/** The HIV return kind of visit if the backend has one by that name; otherwise one the form names. */
export async function visitKind(): Promise<{ uuid: string; display: string }> {
  const kinds = await visitKinds();
  const named = kinds.filter((k) => kindsNamedByTheForm().includes(k.uuid));
  const kind = named.find((k) => HIV_RETURN.test(k.display)) ?? named[0];
  if (!kind) throw new Error('the test backend has none of the kinds of visit the form names');
  return kind;
}

export const savedForm = (browser: Browser): Promise<Saved> =>
  once('saved-form', () => fillAndSave(browser));
async function fillAndSave(browser: Browser): Promise<Saved> {
  const woman = (await patient('Wanjiru Sample')).uuid;
  const kind = await visitKind();
  const visit = await haveVisit(woman, kind.uuid);
  const before = new Set((await encountersOf(woman)).map((e) => e.uuid));
  const context = await browser.newContext();
  await logIn(context);
  const page = await context.newPage();
  await openForm(page, woman, RETURN_FORM);
  const given = await giveAll(page, STABLE_WOMAN);
  const held = await formHolds(page);
  const writes = writesFrom(page);
  await save(page).click();
  // "saves the form and says so": the words come and go with the panel, so they are waited for here.
  const word = page.getByText(/^(?!not )(?!.*not saved).*\bsaved\b/i).first();
  const said = await word
    .waitFor({ timeout: SLOW })
    .then(async () => squeeze(await word.innerText()))
    .catch(async () => {
      const state = (await panel(page).count())
        ? squeeze(await panel(page).innerText()).slice(0, 400)
        : '';
      throw new Error(`the page never said the form was saved. The form says: ${state}`);
    });
  await expect(panel(page)).toHaveCount(0, { timeout: SLOW });
  await openEncounters(page);
  const row = encounterRows(page, RETURN_FORM).first();
  const line = await row
    .waitFor({ timeout: SLOW })
    .then(async () => squeeze(await row.innerText()))
    .catch(() => '');
  const made = (await encountersOf(woman)).filter((e) => !before.has(e.uuid));
  await context.close();
  if (made.length !== 1)
    throw new Error(`pressing "Save" once made ${String(made.length)} encounters, not one`);
  return {
    patient: woman,
    visit: visit.uuid,
    visitKind: kind.display,
    encounter: made[0]?.uuid ?? '',
    given,
    held,
    said,
    writes,
    line,
  };
}
