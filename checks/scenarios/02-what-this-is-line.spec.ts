// Scenario 2. The home page carries a line, "Demonstration. Made-up data. Not run by AMPATH. Not for
// patient care. What this is", which opens the page of scenario 12. The login page carries the same
// line, and the same link is in the app menu on every page.
import { expect, test, type Page } from '@playwright/test';
import { patientsNamed, SPA } from '../lib/backend.ts';
import { expectThePage, line, logIn, openAppMenu, SLOW, toThePage } from '../lib/site.ts';

const T = { tag: '@s2' };
async function expectTheLine(page: Page): Promise<void> {
  await expect(line(page)).toBeVisible();
  await expect(line(page), 'seen without scrolling').toBeInViewport();
}

test(
  '2a: the home page carries the line, and its "What this is" opens the page',
  T,
  async ({ page, context }) => {
    await logIn(context);
    await page.goto(`${SPA}/home`);
    await expect(page.getByRole('button', { name: 'App Menu' })).toBeVisible({ timeout: SLOW });
    await expectTheLine(page);
    await toThePage(page).first().click();
    await expectThePage(page);
  },
);

test('2b: the login page carries the line', T, async ({ page }) => {
  await page.goto(`${SPA}/login`);
  await expect(page.getByLabel(/^username/i)).toBeVisible({ timeout: SLOW });
  await expectTheLine(page);
});

test(
  '2c: "What this is" in the login page’s line opens the page, before anyone logs in',
  T,
  async ({ page }) => {
    await page.goto(`${SPA}/login`);
    await expect(page.getByLabel(/^username/i)).toBeVisible({ timeout: SLOW });
    await toThePage(page).first().click();
    await expectThePage(page);
  },
);

test(
  '2d: the app menu carries the link on the home, chart, visits, appointments and patient lists pages',
  T,
  async ({ page, context }) => {
    await logIn(context);
    const patient = (await patientsNamed('Sample'))[0];
    expect(patient, 'a made-up patient to open the chart of').toBeDefined();
    const chart = `${SPA}/patient/${patient?.uuid ?? ''}/chart`;
    for (const at of [
      `${SPA}/home`,
      `${chart}/patient-summary`,
      `${chart}/visits`,
      `${SPA}/home/appointments`,
      `${SPA}/home/patient-lists`,
    ]) {
      await page.goto(at);
      await expect(page.getByRole('button', { name: 'App Menu' })).toBeVisible({ timeout: SLOW });
      const before = await toThePage(page).count(); // the home page's own line, where there is one
      await openAppMenu(page);
      await expect(toThePage(page), `in the app menu at ${at}`).toHaveCount(before + 1);
    }
    await toThePage(page).last().click();
    await expectThePage(page);
  },
);
