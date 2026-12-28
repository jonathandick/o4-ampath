import { expect, test } from '@playwright/test';

test('the browser says which zone it is on', async ({ page, timezoneId }) => {
  const said = await page.evaluate(() => ({
    zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    ahead: -new Date().getTimezoneOffset() / 60,
    now: new Date().toString(),
  }));
  console.log(
    `check:forms-browser:nairobi: the browser reports the zone ${said.zone} (${String(said.ahead)} hours from UTC; its clock: ${said.now}).`,
  );
  expect(said.zone).toBe(timezoneId);
});
