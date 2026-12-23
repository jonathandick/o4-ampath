// Scenario 10. Choosing "POC Adult Initial Visit Form v1.8" (refused today) opens a panel that says
// the form cannot be opened yet and gives the reason in plain words. Nothing can be typed or saved.
//
// AMPATH's own file calls that form "POC Adult Initial Encounter Form v1.8"; the scenario's "Visit"
// is a slip, and the check goes by AMPATH's name. "Today" passes too: once the forms engine opens
// that form, 10a takes the next form of the chart's list that the engine still refuses, and says
// which. When none is left it is red: then the scenario has to be looked at again by the owner.
import { expect, test, type Page } from '@playwright/test';
import { haveVisit, patient } from '../lib/backend.ts';
import { census, offeredForms } from '../lib/repo.ts';
import { visitKind } from '../lib/saved.ts';
import {
  chooseForm,
  logIn,
  openChart,
  openFormsList,
  panel,
  SLOW,
  squeeze,
  writesFrom,
} from '../lib/site.ts';

const NAMED = 'POC Adult Initial Encounter Form v1.8';
const FILE = 'poc adult initial encounter form v1.8.json';
/** Said of the form; that it is for now ("yet") may be said there or in the reason beside it. */
const CANNOT = /cannot be opened/i;
const T = { tag: '@s10' };
const refused = (): Set<string> =>
  new Set(
    census()
      .filter((f) => f.refused)
      .map((f) => `${f.file}.json`),
  );

async function choose(page: Page, who: string, name: string): Promise<void> {
  await openChart(page, who);
  const listed = await openFormsList(page);
  expect(
    listed.some((l) => l.startsWith(name)),
    `"${name}" is in the list: ${listed.join('; ')}`,
  ).toBe(true);
  await chooseForm(page, name);
}
/** What is missing from a proper refusal of the open form; empty when it is one. */
async function wrongWithTheRefusal(page: Page, name: string): Promise<string[]> {
  const wrong: string[] = [];
  const sentence = page.getByText(CANNOT).first();
  // The panel: the engine's own, or whatever holds both the sentence and the reason.
  const engine = panel(page);
  const box =
    (await engine.count()) > 0
      ? engine.first()
      : sentence.locator('xpath=ancestor::*[self::section or self::aside or self::div][2]');
  const words = squeeze(await box.innerText());
  if (!/\byet\b/i.test(words)) wrong.push('it does not say that this is so for now ("yet")');
  // The reason: a sentence in plain words, so none that holds an identifier, the code of a cause or
  // a rule. Such a sentence may follow it; a person has to judge whether that is still plain.
  const reasons = words
    .replaceAll(name, '')
    .split(/(?<=\.)\s/)
    .filter(
      (one) => !/[0-9a-f]{8}-[0-9a-f]{4}|\bH\d{1,2}\b|===|!==|=>|undefined|\[object/.test(one),
    )
    .filter(
      (one) => !/^(nothing has been (saved|recorded)|tell your administrator|back to)/i.test(one),
    )
    .map((one) => squeeze(one.replace(/^.*cannot be opened( yet)?[:.,]?/i, '')));
  if (!reasons.some((one) => one.split(' ').length >= 6))
    wrong.push(`no reason in plain words: "${words.slice(0, 200)}"`);
  for (const role of ['textbox', 'spinbutton', 'checkbox', 'radio', 'combobox'] as const)
    if ((await box.getByRole(role).count()) > 0) wrong.push(`something to fill in (${role})`);
  if ((await box.getByRole('button', { name: /^save/i }).count()) > 0)
    wrong.push('a "Save" button');
  return wrong;
}
test.beforeEach(async ({ context }) => {
  await logIn(context);
});

test(
  '10a: the adult initial form, refused today, opens a panel that says it cannot be opened yet, and why; nothing can be typed or saved',
  T,
  async ({ page }) => {
    const name = refused().has(FILE)
      ? NAMED
      : offeredForms().find((f) => refused().has(f.file))?.name;
    if (!name)
      throw new Error(
        `"${NAMED}" opens now and no refused form is offered: scenario 10 has no example`,
      );
    test.info().annotations.push({ type: 'form', description: name });
    const { uuid } = await patient('Njeri Sample');
    await haveVisit(uuid, (await visitKind()).uuid);
    const writes = writesFrom(page);
    await choose(page, uuid, name);
    await expect(panel(page).or(page.getByText(CANNOT)).first()).toBeVisible({ timeout: SLOW });
    await expect(page.getByText(CANNOT).first(), 'the panel says so').toBeVisible();
    expect(await wrongWithTheRefusal(page, name)).toEqual([]);
    for (const role of ['textbox', 'spinbutton', 'checkbox', 'radio'] as const)
      await expect(page.getByRole(role), `nothing to type or tick (${role})`).toHaveCount(0);
    expect(
      writes.filter((w) => /\/(encounter|obs|person|patient)\b/.test(w.to)),
      'requests sent',
    ).toEqual([]);
  },
);

test(
  '10b: every form in the chart’s list either opens or says why it cannot; the ones the engine refuses never open',
  T,
  async ({ page }) => {
    test.setTimeout(300_000);
    const offered = offeredForms();
    expect(
      offered.some((f) => refused().has(f.file)),
      'a refused form is offered',
    ).toBe(true);
    const { uuid } = await patient('Achieng Sample');
    await haveVisit(uuid, (await visitKind()).uuid);
    const wrong: string[] = [];
    for (const form of offered) {
      await openChart(page, uuid);
      const listed = await openFormsList(page);
      if (!listed.some((l) => l.startsWith(form.name))) {
        wrong.push(`${form.name}: not in the list`);
        continue;
      }
      await chooseForm(page, form.name);
      const open = page.locator('[data-o4-form][data-o4-form-state="open"]');
      const cannot = page.getByText(CANNOT).first();
      // Any other end, such as "The form did not open", is wrong at once; so is no end in time.
      const other = panel(page)
        .getByText(/form did not open/i)
        .first();
      await open
        .or(cannot)
        .or(other)
        .first()
        .waitFor({ timeout: SLOW })
        .catch(() => undefined);
      if ((await open.count()) + (await cannot.count()) === 0) {
        const said = squeeze(
          (await panel(page).count()) ? await panel(page).first().innerText() : '',
        );
        wrong.push(
          `${form.name}: neither opens nor says it cannot be opened: "${said.slice(0, 120)}"`,
        );
      } else if ((await open.count()) > 0) {
        if (refused().has(form.file))
          wrong.push(`${form.name}: the engine refuses it, and it opens`);
      } else
        for (const w of await wrongWithTheRefusal(page, form.name))
          wrong.push(`${form.name}: ${w}`);
    }
    expect(wrong).toEqual([]);
  },
);
