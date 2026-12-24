// What sprint 4's planted faults found unprotected in O3's chart (sprint 5, session 5A;
// the design note, section 17, item 4; harness/planted-bugs.md, "Forms sprint
// 4", faults 21, 22 and 15): "saved" only after the server's copy was read back, O3 asking before a
// half-filled form is closed, and a row of complaints removed in an edit. On the Docker backend, in
// the checks' site. From the amendment's rows (S4-13a, S4-13e, S4-12d) and section 16; the screen's
// code is not read. Every patient made up and removed.
import { expect, test, type Page } from '@playwright/test';
import {
  PIECE,
  action,
  banner,
  caseSteps,
  encountersOf,
  expectState,
  fillSteps,
  input,
  login,
  openEdit,
  openTriage,
  panel,
  rest,
  setAnswer,
  titled,
  withCase,
} from '../support/site.js';

test.beforeEach(async ({ context }) => {
  await login(context);
});

test(
  titled(
    'browser-13a-read-back-first',
    'S4-13a: the read-back of the saved encounter delayed on its way: the state is "saving", never "saved", and the panel stays, while the backend already holds the encounter; let through: "saved" (planted fault 21)',
  ),
  PIECE,
  async ({ page }) => {
    await withCase('1', async (made) => {
      await openTriage(page, made.patient);
      await fillSteps(page, caseSteps('1'));
      let release: () => void = () => undefined;
      const gate = new Promise<void>((r) => (release = r));
      let asked = 0;
      await page.route(/\/ws\/rest\/v1\/encounter\/[0-9a-f-]{36}\?/, async (route) => {
        if (route.request().method() !== 'GET') return route.continue();
        asked++;
        await gate;
        return route.continue();
      });
      await action(page, 'save').click();
      await expect.poll(() => asked, { timeout: 30_000 }).toBeGreaterThan(0);
      expect(await encountersOf(made.patient)).toHaveLength(1);
      // Longer than the two seconds "saved" stays before the panel closes (section 16, item 11).
      for (let i = 0; i < 12; i++) {
        await expect(panel(page)).toHaveCount(1);
        expect(await panel(page).getAttribute('data-o4-form-state')).toBe('saving');
        await expect(page.locator('[data-o4-banner="saved"]')).toHaveCount(0);
        expect(await page.locator('[data-o4-announce]').textContent()).not.toMatch(/\bsaved\b/i);
        await page.waitForTimeout(250);
      }
      release();
      await expectState(page, 'saved');
      await expect(banner(page)).toContainText(/saved.*18 answers recorded/);
    });
  },
);

/** O3's own Close button of the panel the form is in, and O3's question before unsaved answers go. */
const closePanel = (page: Page) =>
  page.getByRole('button', { name: 'Close', exact: true }).locator('visible=true').last().click();
const o3Asks = (page: Page) => page.getByText('Discard unsaved changes?');

test(
  titled(
    'browser-13e-unsaved-asks',
    'S4-13e: triage opened and closed with nothing typed: O3 closes it and asks nothing; opened again, one answer typed, closed: O3 asks before discarding, and "Keep editing" leaves the form with its answer (planted fault 22)',
  ),
  PIECE,
  async ({ page }) => {
    await withCase('1', async (made) => {
      await openTriage(page, made.patient);
      await closePanel(page);
      await expect(panel(page)).toHaveCount(0, { timeout: 15_000 });
      await expect(o3Asks(page)).toHaveCount(0);
      await openTriage(page, made.patient);
      await setAnswer(page, 'pulseRate', 96);
      await closePanel(page);
      await expect(o3Asks(page)).toBeVisible({ timeout: 15_000 });
      await expect(panel(page)).toHaveCount(1);
      await page.getByRole('button', { name: 'Keep editing' }).click();
      await expect(o3Asks(page)).toHaveCount(0);
      await expect(input(page, 'pulseRate')).toHaveValue('96');
      expect(await encountersOf(made.patient)).toEqual([]);
    });
  },
);

interface HeldObs {
  uuid: string;
  formFieldPath: string | null;
  value: unknown;
  groupMembers: { uuid: string; formFieldPath: string | null; value: unknown }[] | null;
}
async function heldObs(encounter: string): Promise<HeldObs[]> {
  const r = await rest(
    'GET',
    `/encounter/${encounter}?v=custom:(obs:(uuid,formFieldPath,value,groupMembers:(uuid,formFieldPath,value)))`,
  );
  expect(r.status, r.text).toBe(200);
  return (r.json as { obs: HeldObs[] }).obs;
}
const at = (path: string) => `o4-forms-${path}`;

test(
  titled(
    'browser-12d-row-removed',
    'S4-12d: the woman, case 2, saved with two complaints and opened to edit, the second removed and saved: read back, its group and both its members are gone and each is struck out by its id; "Back pain" is found nowhere among her observations; the first row and every other answer keep their identity and value (planted fault 15)',
  ),
  PIECE,
  async ({ page }) => {
    await withCase('2', async (made) => {
      await openTriage(page, made.patient);
      await fillSteps(page, caseSteps('2'));
      await action(page, 'save').click();
      await expectState(page, 'saved');
      await expect(panel(page)).toHaveCount(0, { timeout: 15_000 });
      const [enc] = await encountersOf(made.patient);
      const before = await heldObs(enc ?? '');
      const gone = before.filter((o) => o.formFieldPath === at('ComplaintLodgeByClient-1'));
      expect(gone, 'the second row was saved as one group').toHaveLength(1);
      const members = gone[0]?.groupMembers ?? [];
      expect(members.map((m) => m.formFieldPath).sort()).toEqual([
        at('OtherSpecificComplaints-1'),
        at('cOmplaIntField-1'),
      ]);

      await openEdit(page, made.patient);
      await expectState(page, 'editOpen');
      await expect(input(page, 'OtherSpecificComplaints#1')).toHaveValue('Back pain');
      await page
        .locator('[data-o4-address="cOmplaIntField#1"]')
        .locator('[data-o4-action="removeRow"]')
        .first()
        .click();
      await expect(page.locator('[data-o4-address="cOmplaIntField#1"]')).toHaveCount(0);
      await action(page, 'save').click();
      await expectState(page, 'editSaved');

      const after = await heldObs(enc ?? '');
      const struck = [...gone, ...members].map((o) => o.uuid);
      const wanted = before.filter((o) => !struck.includes(o.uuid));
      const plain = (list: HeldObs[]) =>
        list
          .map((o) => ({
            uuid: o.uuid,
            path: o.formFieldPath,
            value: JSON.stringify(o.value),
            members: (o.groupMembers ?? []).map((m) => m.uuid).sort(),
          }))
          .sort((a, b) => a.uuid.localeCompare(b.uuid));
      expect(plain(after)).toEqual(plain(wanted));
      for (const uuid of struck) {
        const r = await rest('GET', `/obs/${uuid}?v=custom:(uuid,voided)`);
        expect((r.json as { voided: boolean }).voided, `${uuid} is struck out`).toBe(true);
      }
      const all = await rest('GET', `/obs?patient=${made.patient}&v=custom:(uuid,value)&limit=100`);
      expect(all.status, all.text).toBe(200);
      const listed = (all.json as { results: { value: unknown }[] }).results;
      expect(listed.length).toBeGreaterThan(0);
      expect(listed.map((o) => o.value)).not.toContain('Back pain');
    });
  },
);
