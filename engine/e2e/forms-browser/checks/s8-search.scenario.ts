// Sprint 8 in O3's chart on the Docker backend: a problem and a drug searched for in the nurse's own
// language first; the second half of the search while it is on its way and when it fails; and the
// search after she has changed her language in O3 (specs/o4-forms-s8-amendment.md, rows S8-La to Lh;
// the mockups S8 91 and 92). Written from those, sections 22 and 22a of
// the design note, and a trial (harness/forms-trials/s8e-chart.scenario.mjs: O3
// sets the server session's language when a nurse changes hers). The screen's code is not read. The
// diagnosis search is in s8-diagnosis-search. Every patient is made up, and removed.
import { expect, test, type Page } from '@playwright/test';
import { chosenIds, results, search, status } from '../../forms-screen/support/s6.js';
import { result } from '../../forms-screen/support/s7.js';
import { HALF_FAILED, HEADING } from '../../forms-screen/support/s8.js';
import { withPerson } from '../support/s7.js';
import { halves, isSecondHalf, listed, nothingChosen, openEight } from '../support/s8.js';
import { PIECE, axeProblems, login, picture, row, titled } from '../support/site.js';

test.beforeEach(async ({ context }) => {
  await login(context);
});

const MAN = { gender: 'M', birthdate: '1974-03-14' } as const;
const PROBLEM = 'hospReason';
const DRUG = '__pDyGDsLwx';
const heading = (page: Page, id: string) => row(page, id).getByText(HEADING, { exact: true });
const ids = (list: { uuid: string }[]): string[] => list.map((c) => c.uuid);
const top = async (page: Page, id: string, uuid: string): Promise<number> =>
  (await result(page, id, uuid).boundingBox())?.y ?? NaN;

// ---- The nurse's language first (S8 91).

test(
  titled(
    's8-browser-La',
    'S8-La, S8-Lb, S8-Lc, S8-Le, in an English session: "cou" lists Whooping cough and Cough above the heading and the neck injuries below it; "palu" finds malaria, below it; "asp" in the drug search the same way; in each, exactly what the server gives, in its order within each part, nothing twice and nothing today’s search finds left out; the count is of both; axe clean (S8 91; planted faults 33, 34 and 35)',
  ),
  PIECE,
  async ({ page }) => {
    await withPerson(MAN, async (made) => {
      await openEight(page, made.patient);
      for (const [id, words, kind] of [
        [PROBLEM, 'cou', 'problem'],
        [PROBLEM, 'palu', 'problem'],
        [DRUG, 'asp', 'drug'],
      ] as const) {
        const { first, also } = await halves(page, words, kind);
        await search(page, id, words);
        await expect
          .poll(() => listed(page, id), { message: words, timeout: 20_000 })
          .toEqual(ids([...first, ...also]));
        await expect(status(page, id)).toContainText(
          new RegExp(`^${String(first.length + also.length)}\\b`),
        );
        await expect(heading(page, id)).toHaveCount(also.length > 0 ? 1 : 0);
        const at = (await heading(page, id).boundingBox())?.y ?? NaN;
        for (const c of first) expect(await top(page, id, c.uuid), c.display).toBeLessThan(at);
        for (const c of also) expect(await top(page, id, c.uuid), c.display).toBeGreaterThan(at);
        const [own, others] = [first, also].map((l) => l.map((c) => c.display));
        if (words === 'cou') {
          expect(own).toEqual(expect.arrayContaining(['Whooping cough', 'Cough']));
          expect(own?.filter((n) => /neck|cervical/i.test(n))).toEqual([]);
          expect(others).toContain('Neck sprain');
          await picture(page, 'S8-91-cou');
        }
        if (words === 'palu') {
          expect(own?.filter((n) => /malaria/i.test(n))).toEqual([]);
          expect(others?.filter((n) => /malaria/i.test(n)).length).toBeGreaterThan(0);
        }
        expect(await axeProblems(page)).toEqual([]);
        await nothingChosen(page, id);
      }
    });
  },
);

test(
  titled(
    's8-browser-Lh',
    'S8-Lg, S8-Lh: "cou" with the second half held back: the first part is listed and a result is reached by Tab; the second half then arrives: the focus is on the same result, which has not moved, and nothing is chosen, nor by the arrows after it; Enter chooses that one alone (S8 91; planted fault 36)',
  ),
  PIECE,
  async ({ page }) => {
    await withPerson(MAN, async (made) => {
      await openEight(page, made.patient);
      const { first, also } = await halves(page, 'cou', 'problem');
      let release = (): void => undefined;
      const held = new Promise<void>((resolve) => {
        release = resolve;
      });
      await page.route(isSecondHalf, async (route) => {
        await held;
        await route.fallback();
      });
      await search(page, PROBLEM, 'cou');
      await expect.poll(() => listed(page, PROBLEM), { timeout: 20_000 }).toEqual(ids(first));
      await expect(heading(page, PROBLEM)).toHaveCount(0);
      await page.keyboard.press('Tab');
      await page.keyboard.press('Tab');
      const on = () =>
        page.evaluate(
          () =>
            document.activeElement?.closest('[data-o4-result]')?.getAttribute('data-o4-result') ??
            '',
        );
      const mine = await on();
      expect(ids(first)).toContain(mine);
      const before = await top(page, PROBLEM, mine);
      release();
      await expect
        .poll(() => listed(page, PROBLEM), { timeout: 20_000 })
        .toEqual(ids([...first, ...also]));
      expect(await on()).toBe(mine);
      expect(await top(page, PROBLEM, mine)).toBeCloseTo(before, 0);
      await nothingChosen(page, PROBLEM);
      for (const arrow of ['ArrowDown', 'ArrowUp']) await page.keyboard.press(arrow);
      await nothingChosen(page, PROBLEM);
      await result(page, PROBLEM, mine).focus();
      await page.keyboard.press('Enter');
      expect(await chosenIds(page, PROBLEM)).toEqual([mine]);
    });
  },
);

test(
  titled(
    's8-browser-Lg',
    'S8-Lg: "cou" and the second half’s request fails: the first part is listed, with "Names in other languages could not be searched" and "Try again", which brings the rest; the first half’s request fails: nothing is listed as if it were whole, and the search says that it failed (S8 92; planted fault 36)',
  ),
  PIECE,
  async ({ page }) => {
    await withPerson(MAN, async (made) => {
      await openEight(page, made.patient);
      const { first, also } = await halves(page, 'cou', 'problem');
      let failing: 'second' | 'first' | null = 'second';
      await page.route(isSecondHalf, (r) => (failing === 'second' ? r.abort() : r.fallback()));
      await page.route(/\/ws\/rest\/v1\/conceptsearch\?/, (r) =>
        failing === 'first' ? r.abort() : r.fallback(),
      );
      await search(page, PROBLEM, 'cou');
      await expect(row(page, PROBLEM)).toContainText(HALF_FAILED, { timeout: 20_000 });
      expect(await listed(page, PROBLEM)).toEqual(ids(first));
      await picture(page, 'S8-92-half');
      failing = null;
      await row(page, PROBLEM).locator('[data-o4-action="tryAgain"]').click();
      await expect
        .poll(() => listed(page, PROBLEM), { timeout: 20_000 })
        .toEqual(ids([...first, ...also]));
      failing = 'first';
      await search(page, PROBLEM, 'neck');
      await expect(row(page, PROBLEM).locator('[data-o4-list]')).toHaveAttribute(
        'data-o4-list',
        'failed',
        { timeout: 20_000 },
      );
      await expect(results(page, PROBLEM)).toHaveCount(0);
      await expect(row(page, PROBLEM)).not.toContainText(HALF_FAILED);
    });
  },
);

test(
  titled(
    's8-browser-Ld',
    'S8-Ld: a nurse changes her language to French in O3’s own menu, which sets the server’s session: "cou" then lists the neck injuries first, by their French names, and Cough is not among them; in the server’s order, exactly what it gives a French session (planted fault 33)',
  ),
  PIECE,
  async ({ page }) => {
    const session = async () =>
      (await (await page.context().request.get('/openmrs/ws/rest/v1/session')).json()) as {
        locale: string;
        user: { uuid: string; userProperties: Record<string, string> };
      };
    await withPerson(MAN, async (made) => {
      await openEight(page, made.patient);
      const english = await halves(page, 'cou', 'problem');
      const neck = english.also.find((c) => c.display === 'Neck sprain');
      const cough = english.first.find((c) => c.display === 'Cough');
      if (!neck || !cough) throw new Error('the backend lacks the two problems');
      const { user } = await session();
      try {
        await page.goto('/openmrs/spa/home');
        await page
          .getByRole('button', { name: /^(My Account|User)/i })
          .first()
          .click({ timeout: 60_000 });
        await page
          .getByRole('button', { name: /^Change( language)?$/i })
          .first()
          .click();
        await page
          .getByText(/français/i)
          .first()
          .click();
        await page
          .locator('.omrs-modals-container')
          .getByRole('button', { name: /change|apply|save/i })
          .last()
          .click();
        await expect.poll(async () => (await session()).locale, { timeout: 20_000 }).toBe('fr');
        await openEight(page, made.patient, /Clinical forms|Formulaires cliniques/i);
        const { first, also } = await halves(page, 'cou', 'problem');
        expect(ids(first)).toContain(neck.uuid);
        expect(ids(first)).not.toContain(cough.uuid);
        await search(page, PROBLEM, 'cou');
        await expect
          .poll(() => listed(page, PROBLEM), { timeout: 20_000 })
          .toEqual(ids([...first, ...also]));
        const name = first.find((c) => c.uuid === neck.uuid)?.display ?? '';
        expect(name).not.toBe(neck.display);
        await expect(result(page, PROBLEM, neck.uuid)).toContainText(name);
      } finally {
        // The test user's own language, as it was.
        await page.context().request.post(`/openmrs/ws/rest/v1/user/${user.uuid}`, {
          data: { userProperties: { ...user.userProperties, defaultLocale: 'en' } },
        });
      }
    });
  },
);
