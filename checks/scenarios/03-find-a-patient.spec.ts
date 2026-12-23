// Scenario 3. Searching "Sample" lists the five made-up patients of part 4. Choosing "Wanjiru
// Sample" opens her chart.
import { expect, test, type Page } from '@playwright/test';
import { patient, SPA } from '../lib/backend.ts';
import { PEOPLE } from '../lib/people.ts';
import { logIn, SLOW } from '../lib/site.ts';

const T = { tag: '@s3' };
const NAME = /^\S+ Sample$/;
async function search(page: Page): Promise<void> {
  await page.goto(`${SPA}/home`);
  await page
    .getByRole('button', { name: /^search patient$/i })
    .first()
    .click({ timeout: SLOW });
  await page.getByRole('searchbox').first().fill('Sample');
  await expect(page.getByText(/^\d+ search results?$/)).toBeVisible({ timeout: SLOW });
}
test.beforeEach(async ({ context }) => {
  await logIn(context);
});

test(
  '3a: searching "Sample" lists the five made-up patients, and nobody else',
  T,
  async ({ page }) => {
    await search(page);
    const names = async () =>
      (await page.getByText(NAME).allInnerTexts()).map((n) => n.trim()).sort();
    await expect.poll(names).toEqual(PEOPLE.map((p) => p.name).sort());
    await expect(page.getByText('5 search results')).toBeVisible();
  },
);

test('3b: choosing "Wanjiru Sample" opens her chart', T, async ({ page }) => {
  await search(page);
  await page.getByText('Wanjiru Sample', { exact: true }).first().click();
  const { uuid } = await patient('Wanjiru Sample');
  await expect(page).toHaveURL(new RegExp(`/patient/${uuid}/chart`), { timeout: SLOW });
  const main = page.getByRole('main').first();
  await expect(main).toContainText('Wanjiru Sample', { timeout: SLOW });
  await expect(main).toContainText('Female');
  await expect(main).toContainText('34 yrs');
  await expect(page.getByRole('button', { name: 'Clinical forms' }).first()).toBeVisible({
    timeout: SLOW,
  });
});
