// The chart as a person sees it: AMPATH's lines and pop-ups, the module's own error notice, and
// the place where the site says what the reminders rest on. AMPATH's module is found by the two
// names it gives itself in its package (src/routes.json at 4.0.0-next.7), which the framework
// writes on the page; its lines are read whole, so that a word more or less is seen.
import { expect, type Page } from '@playwright/test';
import { SITE, SPA } from '../lib/backend.ts';
import { SLOW, squeeze } from '../lib/site.ts';
import { readThePage } from '../lib/the-page.ts';
import type { Reminder } from './ampath.ts';
import { WHERE_IT_IS_SAID } from './choices.ts';
import { ETL } from './stand-in.ts';

export const LINES = '[data-extension-id^="patient-banner-reminders"]';
export const POP_UPS = '[data-extension-id^="patient-chart-reminders"]';
/** AMPATH's module's own words when it was given no answer (the reminders page). */
export const NOTICE = {
  title: 'Error Getting Reminders',
  words: 'An error occurred while fetching patient reminders',
};
/** A claim that there is nothing to say; "no reminder can be worked out" is not one. */
export const NONE = /\bno (clinical )?reminders?\b(?! can\b)/i;

export interface Asked {
  url: string;
  status: number;
}
/** Goes to the patient's chart and, from then on, keeps each question the page asks of the stand-in. */
export async function goToChart(page: Page, uuid: string): Promise<Asked[]> {
  const asked: Asked[] = [];
  page.on('response', (r) => {
    if (r.url().includes('/hiv-clinical-reminder/'))
      asked.push({ url: r.url(), status: r.status() });
  });
  await page.goto(`${SPA}/patient/${uuid}/chart/patient-summary`, { waitUntil: 'commit' });
  return asked;
}
/** The banner and the pop-up have each had their answer, and time to draw it. */
export async function answered(page: Page, asked: Asked[], status: RegExp): Promise<void> {
  await expect
    .poll(() => asked.length, {
      message: 'AMPATH’s module asks for the reminders, for the lines and for the pop-ups',
      timeout: SLOW,
    })
    .toBeGreaterThanOrEqual(2);
  for (const a of asked) expect(String(a.status), a.url).toMatch(status);
  await page.waitForTimeout(1_500);
}

/** Every letter AMPATH's module has put there, whole and in order. */
export const written = (page: Page, where: string): Promise<string> =>
  page.locator(where).evaluateAll((roots) => roots.map((r) => r.textContent ?? '').join(''));
/** A line is its title, a colon, its message and its "x"; a pop-up is its title and its message. */
export const asLines = (reminders: Reminder[]): string =>
  reminders.map((r) => `${r.title}:${r.message}x`).join('');
export const asPopUps = (reminders: Reminder[]): string =>
  reminders.map((r) => r.title + r.message).join('');
export async function expectLines(page: Page, reminders: Reminder[]): Promise<void> {
  await expect
    .poll(() => written(page, LINES), { message: 'the lines on the chart', timeout: SLOW })
    .toBe(asLines(reminders));
}
/** Pop-ups go after ten seconds, so they are looked for often and from the first moment. */
export async function expectPopUps(page: Page, reminders: Reminder[]): Promise<void> {
  await expect
    .poll(() => written(page, POP_UPS), {
      message: 'the pop-ups at the bottom right',
      timeout: SLOW * 2,
      intervals: [100],
    })
    .toBe(asPopUps(reminders));
}
export async function expectNothingDrawn(page: Page): Promise<void> {
  expect(await written(page, LINES), 'the lines on the chart').toBe('');
  expect(await written(page, POP_UPS), 'the pop-ups').toBe('');
}
export async function expectOneNotice(page: Page): Promise<void> {
  const title = page.getByText(NOTICE.title, { exact: true }).filter({ visible: true });
  await expect(title.first(), 'the module’s own error notice').toBeVisible({ timeout: SLOW });
  await page.waitForTimeout(1_500); // the second question's notice, were there one
  await expect(title).toHaveCount(1);
  await expect(page.getByText(NOTICE.words).filter({ visible: true })).toHaveCount(1);
}
export const expectNoNotice = (page: Page): Promise<void> =>
  expect(page.getByText(NOTICE.title)).toHaveCount(0);
export const readable = async (page: Page): Promise<string> =>
  squeeze(await page.locator('body').innerText());

export interface Look {
  background: string;
  title: string;
  message: string;
  box: { top: number; right: number; bottom: number };
}
/** The colours a reminder is seen in, and where it is, by its own words. */
export async function lookOf(page: Page, where: string, r: Reminder): Promise<Look | undefined> {
  return page.locator(where).evaluateAll((roots, { title, message }) => {
    const all = roots.flatMap((root) => [...root.querySelectorAll('*')]);
    const inner = (words: string[]) =>
      all.filter((e) => words.includes(e.textContent ?? '')).at(-1);
    const m = inner([message]);
    const t = inner([title, `${title}:`]);
    if (!m || !t) return undefined;
    let behind: Element | null = m;
    while (behind && /^(transparent|rgba\(.*, 0\))$/.test(getComputedStyle(behind).backgroundColor))
      behind = behind.parentElement;
    const { top, right, bottom } = (behind ?? m).getBoundingClientRect();
    return {
      background: behind ? getComputedStyle(behind).backgroundColor : 'none',
      title: getComputedStyle(t).color,
      message: getComputedStyle(m).color,
      box: { top, right, bottom },
    };
  }, r);
}
/** `#ffd7d9` as a browser writes it. */
export function seenAs(hex: string): string {
  const n = Number.parseInt(hex.slice(1), 16);
  return `rgb(${String(n >> 16)}, ${String((n >> 8) & 255)}, ${String(n & 255)})`;
}

// ---- The place the owner chose (choices.ts, choice 1).

const ON_THE_CHART: Partial<Record<typeof WHERE_IT_IS_SAID, string>> = {
  'a grey line on the chart': 'main',
  'the bar at the top of every page': 'header, [role="banner"]',
};
export interface Words {
  words: string;
  /** Colours, on the chart only. */
  background?: string;
  colour?: string;
  controls?: number;
  /** The words of it that are drawn bold. */
  bold?: string;
  /** How many times it is said there. */
  times?: number;
  bottom?: number;
}
/**
 * What the site itself says, in the place chosen, of what the reminders of the open chart rest on:
 * the smallest thing that can be read there, outside AMPATH's reminders, that speaks of made-up
 * data and of the copy.
 */
export async function saidInThePlace(page: Page): Promise<Words> {
  const within = ON_THE_CHART[WHERE_IT_IS_SAID];
  if (within === undefined) return { words: (await readThePage(page)).words };
  const read = (): Promise<Words | undefined> =>
    page.evaluate(
      ([place, lines, popUps]) => {
        const all = [...document.querySelectorAll(place)]
          .flatMap((p) => [...p.querySelectorAll('*')])
          .filter((e): e is HTMLElement => e instanceof HTMLElement)
          .filter((e) => !e.closest(lines) && !e.closest(popUps))
          .filter((e) => /made[- ]up/i.test(e.innerText) && /\bcopy\b/i.test(e.innerText))
          .filter((e) => !e.querySelector(lines) && !e.querySelector(popUps))
          .filter((e) => e.getClientRects().length > 0)
          .sort((a, b) => a.innerText.length - b.innerText.length || (a.contains(b) ? 1 : -1));
        const found = all[0];
        if (!found) return undefined;
        let behind: Element | null = found;
        while (
          behind &&
          /^(transparent|rgba\(.*, 0\))$/.test(getComputedStyle(behind).backgroundColor)
        )
          behind = behind.parentElement;
        return {
          words: found.innerText,
          background: behind ? getComputedStyle(behind).backgroundColor : 'rgb(255, 255, 255)',
          colour: getComputedStyle(found).color,
          controls: found.querySelectorAll('button, [role="button"]').length,
          bold: [found, ...found.querySelectorAll<HTMLElement>('*')]
            .filter((e) => Number(getComputedStyle(e).fontWeight) >= 600)
            .map((e) => e.innerText)
            .join(' '),
          times: all.filter((e) => !all.some((other) => other !== e && e.contains(other))).length,
          bottom: found.getBoundingClientRect().bottom,
        };
      },
      [within, LINES, POP_UPS] as const,
    );
  await expect
    .poll(async () => (await read()) !== undefined, {
      message: `${WHERE_IT_IS_SAID} says "made-up" and speaks of the copy, outside AMPATH’s reminders`,
      timeout: SLOW,
    })
    .toBe(true);
  const said = await read();
  if (!said) throw new Error(`${WHERE_IT_IS_SAID} said it and then no longer`);
  return { ...said, words: squeeze(said.words) };
}
/** Only the grey line can say what is so of this one patient; the scenarios ask that in one place. */
export function mustSpeakOfThisPatient(): void {
  if (WHERE_IT_IS_SAID !== 'a grey line on the chart')
    throw new Error(
      `scenario 7 wants the place chosen to speak of this one patient, and ${WHERE_IT_IS_SAID} cannot: the owner’s answer has to change the scenario too`,
    );
}
export const askedOfTheStandIn = (uuid: string, date: string): string =>
  `${SITE}${ETL}patient/${uuid}/hiv-clinical-reminder/${date}`;
