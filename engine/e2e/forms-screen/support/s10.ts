// What sprint 10's screen checks share (specs/o4-forms-s10-amendment.md as approved by sitting 10C, the
// mockups S10 112 to 124; the design note, section 22i, item 4). Written from those
// and AMPATH's own form files alone; the engine's and the screen's code are not read. Every person is
// made up.
import { expect, type Locator, type Page } from '@playwright/test';
import { questionOf, ampath } from './s9.js';
import type { Json } from './made-up.js';
import { calls, describedBy, input, panel, row, type Setup } from './screen.js';

// ---- The login the page hands (`Setup.session`). By default it has a place and a provider.

const PROVIDER = { uuid: 'provider-made-up-1', display: 'nurse - Made Up Nurse' };
const PLACE = { uuid: 'location-made-up-1', display: 'Made-up Clinic' };
export const LOGIN = { PROVIDER, PLACE };
export const noPlace: Setup = {
  session: { authenticated: true, provider: PROVIDER, location: null },
};
export const noProvider: Setup = {
  session: { authenticated: true, provider: null, location: PLACE },
};
/** A login with neither. */
export const neither: Setup = {
  session: { authenticated: true, provider: null, location: null },
};

// ---- AMPATH's forms, whole, and cut to what a save needs.

/** The eight forms that draw the visit's date as a list and open (the amendment, "The words"). */
export const EIGHT = [
  'poc mental health review form v1.1.json',
  'poc newborn admission form v1.0.json',
  'poc otz activity form v1.1.json',
  'poc pre anaesthesia checklist v1.0.json',
  'poc consent form v1.2.json',
  'poc otz discontinuation form v1.1.json',
  'poc otz enrollment form v1.1.json',
  'poc maternal and perinatal death notification form v1.0.json',
];
export const REVIEW = ampath('poc mental health review form v1.1.json');
export const DISCHARGE = ampath('poc inpatient discharge form v1.0.json');
export const POST_MORTEM = ampath('poc post moterm form v1.0.json');
export const MATERNITY = ampath('poc maternity admission form v1.0.json');
export const PRE_AUTHORIZATION = ampath('poc pre authorization form v1.0.json');
export const EYES = ampath('poc ophthamology clinical form v1.0.json');

interface Written {
  pages: { sections: { questions: (Json & { type?: string })[] }[] }[];
}
/**
 * The form with its own questions of the encounter (its date, provider and place, word for word, as
 * many as it has) and the questions given, each once, and no other: what it asks beside them would have to be
 * answered before it could be saved.
 */
export function cutTo(text: string, questions: Json[]): string {
  const form = JSON.parse(text) as Written & Json;
  const own = form.pages
    .flatMap((p) => p.sections)
    .flatMap((s) => s.questions)
    .filter((q) => /^encounter(Datetime|Provider|Location)$/.test(q.type ?? ''))
    .filter((q) => !questions.some((given) => given['id'] === q['id']));
  return JSON.stringify({
    ...form,
    pages: [
      {
        label: 'Encounter',
        sections: [{ label: 'Encounter', isExpanded: 'true', questions: own }],
      },
      { label: 'Rest', sections: [{ label: 'Rest', isExpanded: 'true', questions }] },
    ],
  });
}
/** A question of a form word for word, less its own hide: what it hangs on is not in the cut form. */
export function shownAlways(text: string, id: string): Json {
  const q = questionOf(text, id) as Json;
  delete q['hide'];
  return q;
}

// ---- The hooks of section 22i, item 4.

export const filled = (page: Page): Locator => page.locator('[data-o4-filled]');
/** What is said at the top, all of it, each line once and in the page's order. */
export async function filledWords(page: Page): Promise<string> {
  const each = await filled(page).evaluateAll((els) =>
    els
      .filter((e) => !els.some((o) => o !== e && o.contains(e)))
      .map((e) => (e as HTMLElement).innerText),
  );
  return each.join('\n').replace(/\s+/g, ' ').trim();
}
export const dateLine = (page: Page): Locator => page.locator('[data-o4-date-line]');
export const notKept = (page: Page, id?: string): Locator =>
  (id === undefined ? page.locator('body') : row(page, id)).locator('[data-o4-not-kept]');

/** A line is read out with its question's box: the box is described by it. */
export async function saidWithBox(page: Page, id: string, words: string | RegExp): Promise<void> {
  const said = (await describedBy(input(page, id))).replace(/\s+/g, ' ');
  if (typeof words === 'string') expect(said).toContain(words);
  else expect(said).toMatch(words);
}

/** Stands before the first question, and is seen. */
export async function atTheTop(page: Page): Promise<void> {
  await expect(filled(page).first()).toBeVisible();
  const order = await panel(page).evaluate((el) =>
    [...el.querySelectorAll('[data-o4-filled], [data-o4-question]')].map((e) =>
      e.hasAttribute('data-o4-filled') ? 'filled' : 'question',
    ),
  );
  expect(order.lastIndexOf('filled'), 'above every question').toBeLessThan(
    order.indexOf('question'),
  );
}

// ---- An answer that stops the form being saved (specs/o4-forms-issues-8-9-amendment.md).

/** At an answer the server refused (S9-Ma, S10-Ga), and nothing else. */
export const REFUSED_HERE = 'The server does not take an answer here. Tell your administrator.';
/** At an answer to a second question of the encounter's place or provider (S10-Ca, Cb), and nothing else. */
export const cannotKeep = (what: 'place' | 'provider'): string =>
  `This form can keep one ${what} only, so this answer cannot be kept. Tell your administrator.`;

/** The message above the buttons and nothing more; the label may keep the form's own last colon. */
const whole = (before: string, label: string, after: string): RegExp =>
  new RegExp(
    `^\\s*${[`Not saved. Nothing was recorded. ${before} “${label}`, `”. ${after}`]
      .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
      .join(':?')}\\s*$`,
  );
export const serverRefused = (label: string): RegExp =>
  whole('The server refused', label, 'Your answers are still here.');
export const formCannotKeep = (label: string): RegExp =>
  whole(
    'This form cannot keep an answer to',
    label,
    'Your answers are still here. Tell your administrator.',
  );

/** Ways of telling her how to get past a fault of the form. None of AMPATH's labels reads so. */
const WAYS_ROUND = [
  /in the notes|on paper|another form/i,
  /(clear|empty|remove|delete|skip|undo) (it|this|that|the|your)/i,
  /leave (it|this|that|the question|the answer) (empty|blank|out|open|unanswered)/i,
  /(save|keep|send) the (rest|others?)|(rest|others?) (is|are|will be|can be) (saved|kept|sent)/i,
  /(save|saved) without/i,
  /what you (choose|type|enter|answer) here/i,
  /(use|try|choose|pick|give) (another|a different|the other)/i,
];
/**
 * Nothing on the panel, seen or folded, tells her a way round the fault: not to clear or leave out the
 * answer, not to save the rest, not to write it elsewhere (the owner's rule, 24 Dec 2026).
 */
export async function noWayRound(page: Page): Promise<void> {
  const all = ((await panel(page).textContent()) ?? '').replace(/\s+/g, ' ');
  for (const way of WAYS_ROUND)
    expect(all, 'no advice on getting round the fault').not.toMatch(way);
  await expect(notKept(page), 'no line that an answer is not saved').toHaveCount(0);
}

// ---- The server's words, folded inside the message.

export const fold = (page: Page): Locator =>
  page.locator('[data-o4-outcome] [data-o4-action="authorWords"]');
/** What is seen of the message, or of the whole panel, without opening anything. */
export const seen = async (target: Locator): Promise<string> =>
  (await target.innerText()).replace(/\s+/g, ' ');

/**
 * The words stand inside the message under "For the form's author", closed: not seen until the
 * button is pressed by a real press and release, seen then, and gone when it is pressed again. By
 * keyboard the same. They are nowhere else on the panel.
 */
export async function foldedInside(page: Page, words: string): Promise<void> {
  const message = page.locator('[data-o4-outcome]');
  const button = fold(page);
  await expect(button).toHaveCount(1);
  await expect(button).toHaveText(/^\s*For the form['’]s author\s*$/);
  const closed = async (): Promise<void> => {
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(await seen(panel(page)), 'closed').not.toContain(words);
  };
  const opened = async (): Promise<void> => {
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(await seen(message), 'opened').toContain(words);
    const outside = await panel(page).evaluate(
      (el, w) =>
        [...el.querySelectorAll('*')].filter(
          (e) =>
            e.textContent.includes(w) &&
            !e.querySelector('[data-o4-outcome]') &&
            !e.closest('[data-o4-outcome]'),
        ).length,
      words,
    );
    expect(outside, 'nowhere but in the message').toBe(0);
  };
  await closed();
  await realPress(page, button);
  await opened();
  await realPress(page, button);
  await closed();
  await button.focus();
  await page.keyboard.press('Enter');
  await opened();
  await page.keyboard.press('Space');
  await closed();
}

/** A real press and release at the middle of a thing, held as long as a hand holds it. */
export async function realPress(page: Page, target: Locator): Promise<void> {
  await target.scrollIntoViewIfNeeded();
  const b = await target.boundingBox();
  if (!b) throw new Error('there is nothing to press');
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(120);
  await page.mouse.up();
}

/** The date of the plan sent last: its kind, and what is sent. */
export async function lastPlan(page: Page): Promise<Json> {
  const sent = await calls(page, 'createEncounter');
  const plan = sent.at(-1)?.args[0];
  if (!plan) throw new Error('nothing was sent');
  return plan as Json;
}
