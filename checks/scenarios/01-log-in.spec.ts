// Scenario 1. At the site's address the standard OpenMRS login screen shows. With the user `nurse`
// or `admin` and the test password, and the clinic "Mto Clinic (made up)" chosen, the home page opens.
import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { CLINIC, SPA } from '../lib/backend.ts';
import { root } from '../lib/repo.ts';
import { logIn, logInByTheScreen, SLOW, squeeze } from '../lib/site.ts';

test(
  '1a: the site’s address shows the login screen, to someone not logged in',
  { tag: '@s1' },
  async ({ page }) => {
    await page.goto(SPA);
    await expect(page.getByLabel(/^username/i)).toBeVisible({ timeout: SLOW });
    await expect(page).toHaveURL(/\/openmrs\/spa\/login/);
    await expect(page).toHaveTitle('AMPATH demonstration on O4');
  },
);

for (const user of ['nurse', 'admin'] as const)
  test(
    `1b: ${user} logs in by the screen, chooses the clinic, and the home page opens`,
    { tag: '@s1' },
    async ({ page }) => {
      await logInByTheScreen(page, user);
      await expect(page).toHaveURL(/\/openmrs\/spa\/home/, { timeout: SLOW });
      await expect(page.getByText(CLINIC).first()).toBeVisible({ timeout: SLOW });
      // The home page itself, and not an empty frame: its own menu, and something in its main part.
      await expect(page.getByRole('link', { name: 'Patient lists' })).toBeVisible({
        timeout: SLOW,
      });
      await expect(page.getByRole('main').first()).toContainText(/\w+/, { timeout: SLOW });
    },
  );

// From the fresh run of 23 Dec 2026. The test server has some sixty places of its own ("Site 1" to
// "Site 50", wards and so on), and the two made-up clinics were not among those a nurse was shown.
// The clinics offered at login are the made-up ones, in view without a search, and no other.
const { clinics } = JSON.parse(
  readFileSync(path.join(root, 'test-backend/patients.json'), 'utf8'),
) as { clinics: Record<string, string> };

test(
  '1c: at login the made-up clinics are offered without a search, and no other place',
  { tag: '@s1' },
  async ({ context, page }) => {
    await logIn(context);
    await page.goto(`${SPA}/login/location`);
    const offered = page.getByRole('radio');
    await expect(offered.first()).toBeAttached({ timeout: SLOW });
    await page.waitForTimeout(2_000); // the list grows as its pages arrive
    const names = await offered.evaluateAll((all) =>
      all.map((r) => (r as unknown as { labels: { innerText: string }[] }).labels[0]?.innerText ?? ''),
    );
    expect(names.map(squeeze).sort()).toEqual(Object.values(clinics).sort());
  },
);
