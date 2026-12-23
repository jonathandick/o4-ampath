// Scenario 1. At the site's address the standard OpenMRS login screen shows. With the user `nurse`
// or `admin` and the test password, and the clinic "Mto Clinic (made up)" chosen, the home page opens.
import { expect, test } from '@playwright/test';
import { CLINIC, SPA } from '../lib/backend.ts';
import { logInByTheScreen, SLOW } from '../lib/site.ts';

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
