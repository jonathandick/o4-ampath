// The "What this is" page (scenario 12) as a reader has it: everything it says once every closed
// part is opened, and each line of its lists with the words that stand over it.
import { expect, type Page } from '@playwright/test';
import { SPA } from './backend.ts';
import { expectThePage, logIn, SLOW, squeeze, toThePage } from './site.ts';

export interface Line {
  words: string;
  /** The line's own words, and the headings, captions and summaries it stands under. */
  under: string;
}
export interface ThePage {
  words: string;
  lines: Line[];
}
export async function readThePage(page: Page): Promise<ThePage> {
  await logIn(page.context());
  await page.goto(`${SPA}/home`);
  await expect(page.getByRole('button', { name: 'App Menu' })).toBeVisible({ timeout: SLOW });
  await toThePage(page).first().click();
  await expectThePage(page);
  return readMain(page);
}
/** The page that is open, read. */
export async function readMain(page: Page): Promise<ThePage> {
  const main = page.getByRole('main').first();
  await expect(main).toContainText('AMPATH', { timeout: SLOW });
  // "why, one by one", "list": opened as a reader would, until nothing closed is left.
  for (let i = 0; i < 20; i++) {
    const closed = main
      .locator('details:not([open]) > summary, button[aria-expanded="false"]')
      .first();
    if ((await closed.count()) === 0) break;
    await closed.click();
  }
  const lines = await main.evaluate((root) => {
    const heads = [
      ...root.querySelectorAll('h1,h2,h3,h4,h5,h6,caption,summary,button[aria-expanded]'),
    ];
    return [...root.querySelectorAll('li, tr')].map((l) => {
      // The nearest heading before the line, the summary of each closed part it was in, and the
      // line of an outer list that holds it.
      const before = heads.filter(
        (h) => h.compareDocumentPosition(l) & Node.DOCUMENT_POSITION_FOLLOWING,
      );
      const over = [before.at(-1), ...before.filter((h) => h.closest('details')?.contains(l))];
      const outer = l.parentElement?.closest('li, tr');
      const own = outer ? (outer as HTMLElement).innerText.split('\n').slice(0, 4).join(' ') : '';
      const words = (l as HTMLElement).innerText;
      return {
        words,
        under:
          [...new Set(over)]
            .map((h) => (h as HTMLElement | undefined)?.innerText ?? '')
            .join(' · ') +
          ' · ' +
          own +
          ' · ' +
          words,
      };
    });
  });
  return {
    words: squeeze(await main.innerText()),
    lines: lines.map((l) => ({ words: squeeze(l.words), under: squeeze(l.under) })),
  };
}
const escape = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/**
 * The innermost line that names the thing, whole (v1.1 is not v1.10), by the first of its names
 * that any line has.
 */
export function lineOf(page: ThePage, ...names: string[]): Line | undefined {
  for (const name of names) {
    const whole = new RegExp(`(^|[^\\w./-])${escape(squeeze(name))}(?![\\w-]|\\.\\d)`, 'i');
    const found = page.lines
      .filter((l) => whole.test(l.words))
      .sort((a, b) => a.words.length - b.words.length)[0];
    if (found) return found;
  }
  return undefined;
}
