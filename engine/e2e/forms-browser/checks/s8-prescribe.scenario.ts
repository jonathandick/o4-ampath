// Sprint 8 in O3's chart on the Docker backend: "Prescribe drug" and "Add orders" on a form open O3's
// own panels, the form comes back with its answers, and an order signed there stands whatever becomes
// of the form (specs/o4-forms-s8-amendment.md, rows S8-Pa to Pg; the mockups S8 93 and 94). Written
// from those, section 22 of the design note, and the trials
// (harness/forms-trials/s8b-chart.scenario.mjs and s8e-chart.scenario.mjs). The screen's code is not
// read. The test backend has one drug, so the order signed is a test, by O3's order basket. Every
// patient is made up, and removed.
import { expect, test, type Page } from '@playwright/test';
import { answer, conceptOf, give } from '../../forms-screen/support/s7.js';
import { LAUNCHER, LINE, prescribe } from '../../forms-screen/support/s8.js';
import { restOk } from '../../forms/support/s6-backend.js';
import { answersHeld, fixtures7, openSeven, withPerson } from '../support/s7.js';
import { gone, openEight, openEightToEdit, save } from '../support/s8.js';
import {
  PIECE,
  action,
  axeProblems,
  banner,
  input,
  login,
  panel,
  picture,
  row,
  titled,
} from '../support/site.js';

test.beforeEach(async ({ context }) => {
  await login(context);
});

const MAN = { gender: 'M', birthdate: '1974-03-14' } as const;
const BASKET = 'ordersWorkspaceLauncher';

/** Whether a question's input is what she sees where it stands, or something lies over it. */
const inFront = (page: Page, id: string): Promise<boolean> =>
  input(page, id).evaluate((el) => {
    el.scrollIntoView({ block: 'center' });
    const b = el.getBoundingClientRect();
    const at = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
    return b.width > 0 && at !== null && (at === el || el.contains(at));
  });
const closeO3s = (page: Page): Promise<void> =>
  page
    .getByRole('button', { name: /^Close/ })
    .locator('visible=true')
    .last()
    .click();
/** The writes to the encounter resource whose encounter is the form's own. */
interface Body {
  form?: unknown;
  orders?: unknown[];
  obs?: unknown[];
}
function written(page: Page): Body[] {
  const all: Body[] = [];
  page.on('request', (r) => {
    if (r.method() === 'POST' && /\/ws\/rest\/v1\/encounter(\/|\?|$)/.test(r.url()))
      all.push((r.postDataJSON() ?? {}) as Body);
  });
  return all;
}

interface Encounter {
  uuid: string;
  form: { uuid: string } | null;
  orders: { uuid: string; action: string; voided: boolean; patient: { uuid: string } }[];
  visit: { uuid: string } | null;
}
const ORDER = 'uuid,action,voided,patient:(uuid)';
const encounters = async (patient: string): Promise<Encounter[]> =>
  (
    await restOk<{ results: Encounter[] }>(
      'GET',
      `/encounter?patient=${patient}&v=custom:(uuid,form:(uuid),visit:(uuid),orders:(${ORDER}))`,
    )
  ).results;
/** The one encounter that holds the order signed: O3's own, in the visit, of no form. */
async function signed(made: { patient: string; visit: string }): Promise<Encounter> {
  const holding = (await encounters(made.patient)).filter((e) => e.orders.length > 0);
  expect(holding).toHaveLength(1);
  const [one] = holding as [Encounter];
  expect(one.orders).toHaveLength(1);
  expect(one.orders[0]).toMatchObject({ voided: false, patient: { uuid: made.patient } });
  expect(one.visit?.uuid).toBe(made.visit);
  expect(one.form).toBeNull();
  return one;
}

/** From the form: O3's order basket opened by the form's button, a test ordered there and signed. */
async function orderATest(page: Page): Promise<void> {
  await prescribe(page, BASKET).click();
  await page.getByText('Lab orders (0)').locator('xpath=following::button[1]').click();
  await page.getByPlaceholder(/^Search (for a test|by test)/).fill('hemoglobin');
  await expect(page.getByText(/hemoglobin/i).first()).toBeVisible();
  await page
    .getByRole('button', { name: /Add to basket/ })
    .first()
    .click();
  // Which test it is does not matter. O3 calls it "Incomplete" until its own order form is saved once.
  await page.getByRole('listitem').filter({ hasText: 'Incomplete' }).click();
  await page.getByRole('button', { name: /Save order/ }).click();
  await page.getByRole('button', { name: 'Sign and close' }).click();
}

test(
  titled(
    's8-browser-Pa',
    'S8-Pa, S8-Pb, S8-Pg: v2.1 for a man of 52 with hypertension: the line is there before; "Prescribe Drug" pressed by Enter opens O3’s "Add drug order" in the form’s place; closed with nothing ordered, the form is back by itself with every answer, the focus on the button; the same by Space; nothing is written; axe clean (S8 93; planted faults 37 and 39)',
  ),
  PIECE,
  async ({ page }) => {
    const { unnamedKind } = await fixtures7();
    await withPerson({ ...MAN, kind: unnamedKind }, async (made) => {
      const writes = written(page);
      await openSeven(page, made.patient, 'return');
      await input(page, 'muac').fill('250');
      await give(page, 'comorbidIllness', [answer('comorbidIllness', 'Hypertension')]);
      await expect(row(page, LAUNCHER)).toContainText(LINE.opens);
      expect(await axeProblems(page)).toEqual([]);
      await picture(page, 'S8-93-before');
      const o3s = page.getByText('Add drug order', { exact: true }).locator('visible=true');
      await expect(o3s).toHaveCount(0);
      for (const key of ['Enter', 'Space']) {
        await prescribe(page).focus();
        await page.keyboard.press(key);
        await expect(o3s.first(), key).toBeVisible({ timeout: 30_000 });
        await expect(page.getByRole('searchbox').locator('visible=true').last()).toBeVisible();
        await expect.poll(() => inFront(page, 'muac'), key).toBe(false);
        await closeO3s(page);
        await expect.poll(() => inFront(page, 'muac'), `${key}, closed`).toBe(true);
        await expect(o3s).toHaveCount(0);
        await expect(panel(page)).toHaveAttribute('data-o4-form-state', 'open');
        await expect(input(page, 'muac')).toHaveValue('250');
        await expect(
          row(page, 'comorbidIllness').locator('[data-o4-input][data-o4-answer]:checked'),
        ).toHaveCount(1);
        await expect(prescribe(page), key).toBeFocused();
      }
      await picture(page, 'S8-93-back');
      expect(writes).toEqual([]);
      expect(await encounters(made.patient)).toEqual([]);
    });
  },
);

test(
  titled(
    's8-browser-Pc',
    'S8-Pc, S8-Pe: an arm measured, a test ordered and signed in O3’s order basket from the form, the form saved: the order is in O3’s own encounter in the same visit; the form’s request has no order, its banner counts one answer, and its encounter holds that answer alone; opened to edit, the button is off with its line (S8 94; planted faults 38 and 39)',
  ),
  PIECE,
  async ({ page }) => {
    await withPerson(MAN, async (made) => {
      const writes = written(page);
      await openEight(page, made.patient, 'Clinical forms', 'orders');
      await input(page, 'muac').fill('250');
      await expect(prescribe(page, 'appointmentWorkspaceLauncher')).toBeDisabled();
      await expect(row(page, 'appointmentWorkspaceLauncher')).toContainText(LINE.notHere);
      await orderATest(page);
      await expect.poll(() => inFront(page, 'muac'), { timeout: 30_000 }).toBe(true);
      await expect(input(page, 'muac')).toHaveValue('250');
      const order = await signed(made);
      const before = writes.length;
      await save(page, 'saved');
      await expect(banner(page)).toContainText(/\b1 answers? recorded/);
      const own = writes.slice(before);
      expect(own).toHaveLength(1);
      expect(own[0]?.orders ?? []).toEqual([]);
      await gone(page);
      expect(await signed(made)).toEqual(order);
      const forms = (await encounters(made.patient)).filter((e) => e.uuid !== order.uuid);
      expect(forms.map((e) => [e.orders, e.visit?.uuid])).toEqual([[[], made.visit]]);
      const held = await answersHeld(forms[0]?.uuid ?? '');
      expect(held.map((o) => [o.concept, o.value])).toEqual([[conceptOf('muac'), 250]]);
      await openEightToEdit(page, made.patient, 'orders');
      await expect(prescribe(page, BASKET)).toBeDisabled();
      await expect(row(page, BASKET)).toContainText(LINE.editing);
      await picture(page, 'S8-94-edit');
    });
  },
);

test(
  titled(
    's8-browser-Pd',
    'S8-Pd: a test ordered and signed in O3’s order basket from the form, and the form then discarded: the order stands as it was signed, and no encounter of the form is made (planted fault 38)',
  ),
  PIECE,
  async ({ page }) => {
    await withPerson(MAN, async (made) => {
      await openEight(page, made.patient, 'Clinical forms', 'orders');
      await input(page, 'muac').fill('250');
      await orderATest(page);
      await expect.poll(() => inFront(page, 'muac'), { timeout: 30_000 }).toBe(true);
      const order = await signed(made);
      await action(page, 'discard').click();
      // O3 asks before a typed answer goes.
      await page.getByRole('button', { name: /Discard changes/ }).click();
      await gone(page);
      expect(await signed(made)).toEqual(order);
      expect((await encounters(made.patient)).map((e) => e.uuid)).toEqual([order.uuid]);
    });
  },
);
