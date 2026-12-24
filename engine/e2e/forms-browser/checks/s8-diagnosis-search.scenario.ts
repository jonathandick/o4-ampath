// Sprint 8 in O3's chart on the Docker backend: a diagnosis searched for in the nurse's own language
// first, then under a heading by a name in another, as a problem and a drug are (s8-search.scenario.ts;
// specs/o4-forms-s8-amendment.md, rows S8-La to Lh; the mockups S8 91 and 92). Set apart in sprint 8's
// checks and brought back with the project owner's yes (the decisions record, 23 Dec 2026). Written from
// the rows and sections 22, 22a and 22b of the design note. That the search is
// two requests is held by `s6-browser-slice-saved`. Every patient is made up, and removed.
import { expect, test, type Page } from '@playwright/test';
import { chosenIds, results, search, status } from '../../forms-screen/support/s6.js';
import { result } from '../../forms-screen/support/s7.js';
import { HALF_FAILED, HEADING } from '../../forms-screen/support/s8.js';
import { diagnosesOf, newest, openSix, withWoman, writesOf } from '../support/s6.js';
import { halves, isSecondHalf, listed, nothingChosen } from '../support/s8.js';
import {
  PIECE,
  action,
  axeProblems,
  expectState,
  login,
  picture,
  row,
  setAnswer,
  titled,
} from '../support/site.js';

test.beforeEach(async ({ context }) => {
  await login(context);
});

const ONE = 'primaryDiagnosis';
const heading = (page: Page) => row(page, ONE).getByText(HEADING, { exact: true });
const ids = (list: { uuid: string }[]): string[] => list.map((c) => c.uuid);
const top = async (page: Page, uuid: string): Promise<number> =>
  (await result(page, ONE, uuid).boundingBox())?.y ?? NaN;
const lists = (page: Page, wanted: string[], message?: string) =>
  expect
    .poll(() => listed(page, ONE), { ...(message ? { message } : {}), timeout: 20_000 })
    .toEqual(wanted);

test(
  titled(
    's8-browser-La-diagnosis',
    'S8-La, S8-Lb, S8-Lc, S8-Le in the diagnosis search, in an English session: "cou" lists Whooping cough above the heading and Neck sprain below it; "palu" finds malaria, below it; in each, exactly the diagnoses the server gives, in its order within each part, nothing twice and nothing today’s search finds left out; the count is of both; axe clean (S8 91; planted faults 33, 34 and 35)',
  ),
  PIECE,
  async ({ page }) => {
    await withWoman('four', async (made) => {
      await openSix(page, made.patient, 'slice');
      for (const words of ['cou', 'palu']) {
        const { first, also } = await halves(page, words, 'diagnosis');
        expect(also.length, words).toBeGreaterThan(0);
        await search(page, ONE, words);
        await lists(page, ids([...first, ...also]), words);
        const count = first.length + also.length;
        await expect(status(page, ONE)).toHaveText(
          count === 1 ? '1 diagnosis found' : `${String(count)} diagnoses found`,
        );
        await expect(heading(page)).toHaveCount(1);
        const at = (await heading(page).boundingBox())?.y ?? NaN;
        for (const c of first) expect(await top(page, c.uuid), c.display).toBeLessThan(at);
        for (const c of also) expect(await top(page, c.uuid), c.display).toBeGreaterThan(at);
        const [own, others] = [first, also].map((l) => l.map((c) => c.display));
        if (words === 'cou') {
          expect(own).toContain('Whooping cough');
          expect(own?.filter((n) => /neck|cervical/i.test(n))).toEqual([]);
          expect(others).toContain('Neck sprain');
          await picture(page, 'S8-91-cou-diagnosis');
        } else {
          expect(own?.filter((n) => /malaria/i.test(n))).toEqual([]);
          expect(others?.filter((n) => /malaria/i.test(n)).length).toBeGreaterThan(0);
        }
        expect(await axeProblems(page)).toEqual([]);
        await nothingChosen(page, ONE);
      }
    });
  },
);

test(
  titled(
    's8-browser-Lh-diagnosis',
    'S8-Lg, S8-Lh in the diagnosis search: "cou" with the second part held back: the first part is listed at once and a result is reached by Tab; the second part then arrives: the focus is on the same result, which has not moved, and nothing is chosen, nor by the arrows after it; Enter chooses that one alone (S8 91; planted fault 36)',
  ),
  PIECE,
  async ({ page }) => {
    await withWoman('four', async (made) => {
      await openSix(page, made.patient, 'slice');
      const { first, also } = await halves(page, 'cou', 'diagnosis');
      let release = (): void => undefined;
      const held = new Promise<void>((resolve) => {
        release = resolve;
      });
      await page.route(isSecondHalf, async (route) => {
        await held;
        await route.fallback();
      });
      await search(page, ONE, 'cou');
      await lists(page, ids(first));
      await expect(heading(page)).toHaveCount(0);
      const on = () =>
        page.evaluate(
          () =>
            document.activeElement?.closest('[data-o4-result]')?.getAttribute('data-o4-result') ??
            '',
        );
      await page.keyboard.press('Tab');
      const mine = await on();
      expect(ids(first)).toContain(mine);
      const before = await top(page, mine);
      release();
      await lists(page, ids([...first, ...also]));
      expect(await on()).toBe(mine);
      expect(await top(page, mine)).toBeCloseTo(before, 0);
      await nothingChosen(page, ONE);
      for (const arrow of ['ArrowDown', 'ArrowUp']) await page.keyboard.press(arrow);
      await nothingChosen(page, ONE);
      await result(page, ONE, mine).focus();
      await page.keyboard.press('Enter');
      expect(await chosenIds(page, ONE)).toEqual([mine]);
    });
  },
);

test(
  titled(
    's8-browser-Lg-diagnosis',
    'S8-Lg in the diagnosis search: "cou" and the second part’s request fails: the first part is listed, with "Names in other languages could not be searched" and "Try again", which brings the rest; the first part’s request fails: nothing is listed as if it were whole, and the search says that it failed (S8 92; planted fault 36)',
  ),
  PIECE,
  async ({ page }) => {
    await withWoman('four', async (made) => {
      await openSix(page, made.patient, 'slice');
      const { first, also } = await halves(page, 'cou', 'diagnosis');
      let failing: 'second' | 'first' | null = 'second';
      await page.route(isSecondHalf, (r) => (failing === 'second' ? r.abort() : r.fallback()));
      await page.route(/\/ws\/rest\/v1\/conceptsearch\?/, (r) =>
        failing === 'first' ? r.abort() : r.fallback(),
      );
      await search(page, ONE, 'cou');
      await expect(row(page, ONE)).toContainText(HALF_FAILED, { timeout: 20_000 });
      expect(await listed(page, ONE)).toEqual(ids(first));
      await picture(page, 'S8-92-half-diagnosis');
      failing = null;
      await row(page, ONE).locator('[data-o4-action="tryAgain"]').click();
      await lists(page, ids([...first, ...also]));
      failing = 'first';
      await search(page, ONE, 'neck');
      await expect(status(page, ONE)).toHaveAttribute('data-o4-search-status', 'failed', {
        timeout: 20_000,
      });
      await expect(results(page, ONE)).toHaveCount(0);
      await expect(row(page, ONE)).not.toContainText(HALF_FAILED);
    });
  },
);

test(
  titled(
    's8-browser-L-diagnosis-saved',
    'S8-Lb with S6-Df: Neck sprain chosen by keyboard from under the heading, saved with one write: the encounter holds it once, as any diagnosis: rank 2, confirmed, at its question’s path',
  ),
  PIECE,
  async ({ page }) => {
    await withWoman('four', async (made) => {
      await openSix(page, made.patient, 'slice');
      const neck = (await halves(page, 'cou', 'diagnosis')).also.find(
        (c) => c.display === 'Neck sprain',
      );
      if (!neck) throw new Error('the backend lacks "Neck sprain"');
      await setAnswer(page, 'pulse', 80);
      await search(page, ONE, 'cou');
      await expect(heading(page)).toHaveCount(1, { timeout: 20_000 });
      await result(page, ONE, neck.uuid).focus();
      await page.keyboard.press('Enter');
      expect(await chosenIds(page, ONE)).toEqual([neck.uuid]);
      const writes = writesOf(page);
      await action(page, 'save').click();
      await expectState(page, 'saved');
      expect(writes.map((w) => w.to)).toEqual(['encounter']);
      expect(await diagnosesOf(await newest(made.patient))).toEqual([
        expect.objectContaining({
          concept: neck.uuid,
          rank: 2,
          certainty: 'CONFIRMED',
          namespace: 'o4-forms',
          path: `o4-forms-${ONE}`,
        }),
      ]);
    });
  },
);
