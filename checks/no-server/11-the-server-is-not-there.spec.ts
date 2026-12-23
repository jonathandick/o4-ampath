// Scenario 11. With the backend stopped, the login page says the server cannot be reached and to run
// the start command; it does not show an empty page or spin for ever.
//
// The backend's container is really stopped, and started again afterwards; nothing is lost by it.
// Run by itself, after every other scenario.
import { expect, test, type Browser } from '@playwright/test';
import { SPA } from '../lib/backend.ts';
import { backendAnswers, compose } from '../lib/docker.ts';
import { once } from '../lib/once.ts';
import { squeeze } from '../lib/site.ts';

const T = { tag: '@s11' };
/** How long a person is asked to wait before the page must have said something. */
const PATIENCE = 30_000;
const SERVER =
  /server[^.]*(can(no|’|')t be reached|could not be reached|not reachable|(is|does) not answer)/i;

/** What the app says of a server that is still setting itself up. */
const STARTING = /server is starting/i;

interface Seen {
  /** What could be read on the login page when it had said its piece, or when patience was over. */
  words: string;
  /** Whether something still turned round then. */
  turning: boolean;
  /** Seconds from asking for the page until it had said so; patience, when it never did. */
  after: number;
  /** Whether the page ever said, before that, that the server was starting. */
  saidStarting: boolean;
}
/** The login page opened by somebody new while the server is stopped; the server is started after. */
async function look(browser: Browser): Promise<Seen> {
  compose('stop', 'backend');
  try {
    const context = await browser.newContext();
    const page = await context.newPage();
    const asked = Date.now();
    await page.goto(`${SPA}/login`, { timeout: PATIENCE });
    let saidStarting = false;
    while (Date.now() - asked < PATIENCE) {
      // Only what can be read: innerText leaves out what is hidden.
      const read = squeeze(await page.locator('body').innerText());
      if (SERVER.test(read)) break;
      saidStarting ||= STARTING.test(read);
      await page.waitForTimeout(250);
    }
    const after = (Date.now() - asked) / 1000;
    const words = squeeze(await page.locator('body').innerText());
    const turning = await page
      .locator('[role="progressbar"], [aria-busy="true"], .cds--loading, [class*="loading" i]')
      .filter({ visible: true })
      .count();
    await context.close();
    return { words, turning: turning > 0, after, saidStarting };
  } finally {
    compose('start', 'backend');
    expect(await backendAnswers(300), 'the backend answers again').toBe(true);
  }
}
let seen: Seen;
test.beforeAll(async ({ browser }) => {
  test.setTimeout(500_000);
  seen = await once('no-server', () => look(browser));
});

test('11a: the login page says the server cannot be reached, and to run ./start', T, () => {
  expect(seen.words).toMatch(SERVER);
  expect(seen.words).toContain('./start');
});

test('11b: it is not an empty page, and it does not spin for ever', T, () => {
  expect(seen.words.length, `what it says: "${seen.words}"`).toBeGreaterThanOrEqual(20);
  expect(seen.turning, 'something still turns round after half a minute').toBe(false);
});

// From the fresh run of 23 Dec 2026: for about 20 seconds the page said the server was starting,
// which is untrue of a server that is stopped.
test('11c: it says so soon, and never that the server is starting', T, () => {
  expect(seen.saidStarting, 'it said the server is starting').toBe(false);
  expect(seen.after, 'seconds until it said the server is not answering').toBeLessThan(12);
});
