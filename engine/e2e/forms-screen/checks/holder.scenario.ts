// The answers' holder (decision 9; section 16, item 6: `createFormStore`) and a hidden question's
// answer dropped (rows S4-2a to S4-2c; planted faults 11 and 12). The store is run in the page,
// as the screen runs it; the screen's code is not read. Every patient is made up.
import { expect, test, type Page } from '@playwright/test';
import {
  BOY,
  calls,
  PIECE,
  titled,
  fillBoysRequired,
  input,
  observationsAt,
  open,
  row,
  sentPlan,
  typeInto,
} from '../support/screen.js';

/** One check, by its id, declared here so that the runner names this file. */
function check(id: string, words: string, body: (args: { page: Page }) => Promise<void>): void {
  test(titled(id, words), PIECE, body);
}

interface StoreRun {
  lastAfterWeight: string[];
  sameObject: boolean;
  temperatureCalls: number;
  weightCalls: number;
  answersAfterClear: Record<string, unknown>;
  tempModeAfter: unknown;
  hiddenStateHasNoAnswer: boolean;
}
/** A store for the boy, worked through the steps below, in the page. */
async function runStore(page: Page): Promise<StoreRun> {
  return page.evaluate(() => {
    const { forms, ui, triageText, dictionary } = window.__o4;
    const f = forms as { readForm(t: string, d: unknown): { model: unknown } };
    const u = ui as {
      createFormStore(start: unknown): {
        answers(): Record<string, unknown>;
        state(): { questions: Record<string, unknown>[] };
        question(a: string): Record<string, unknown>;
        set(a: string, v: unknown): void;
        subscribe(a: string, l: () => void): unknown;
        lastChanged(): string[];
      };
    };
    const store = u.createFormStore({
      model: f.readForm(triageText, dictionary).model,
      patient: { sex: 'M', birthDate: { year: 2021, month: 10, day: 21 } },
      today: '2026-12-21',
    });
    store.set('height', 110);
    const before = store.question('temperature');
    let temperatureCalls = 0;
    let weightCalls = 0;
    store.subscribe('temperature', () => {
      temperatureCalls += 1;
    });
    store.subscribe('weight', () => {
      weightCalls += 1;
    });
    store.set('weight', 17.5);
    const lastAfterWeight = store.lastChanged();
    const sameObject = store.question('temperature') === before;
    const counted = { temperatureCalls, weightCalls };
    store.set('temperature', 37.8);
    store.set('tempMode', 'made-up-method');
    store.set('temperature', null);
    const answersAfterClear = store.answers();
    const hidden = store.state().questions.find((q) => q['address'] === 'tempMode');
    const hiddenStateHasNoAnswer =
      hidden !== undefined && hidden['shown'] === false && hidden['value'] === null;
    store.set('temperature', 37.8);
    return {
      lastAfterWeight,
      sameObject,
      ...counted,
      answersAfterClear,
      tempModeAfter: store.question('tempMode')['value'],
      hiddenStateHasNoAnswer,
    };
  });
}

check(
  'screen-holder-only-what-changed',
  "the store: after the height, set weight 17.5: lastChanged holds weight and what follows from it, not temperature or the notes; temperature's state is the same object and its listener is not called; weight's is",
  async ({ page }) => {
    await open(page, { patient: BOY });
    const run = await runStore(page);
    expect(run.lastAfterWeight).toContain('weight');
    expect(run.lastAfterWeight).not.toContain('temperature');
    expect(run.lastAfterWeight).not.toContain('triageNotes');
    expect(run.lastAfterWeight.length).toBeGreaterThan(1);
    expect(run.sameObject).toBe(true);
    expect(run.temperatureCalls).toBe(0);
    expect(run.weightCalls).toBeGreaterThan(0);
  },
);
check(
  'screen-holder-drops-hidden',
  "the store: a method chosen, then the temperature cleared: answers() holds no method and the state's hidden method has none; temperature typed again: the method is empty",
  async ({ page }) => {
    await open(page, { patient: BOY });
    const run = await runStore(page);
    expect(run.answersAfterClear).not.toHaveProperty('tempMode');
    expect(run.answersAfterClear).not.toHaveProperty('temperature');
    expect(run.hiddenStateHasNoAnswer).toBe(true);
    expect(run.tempModeAfter).toBeNull();
  },
);
check(
  'screen-holder-drawn-once',
  "on screen, one answer redraws only the rows whose state changed: after the boy's vital signs, weight and height, rows the keyboard never entered and whose state did not change (the notes, injury, location) were drawn once; the TEWS score more than once",
  async ({ page }) => {
    await open(page, { patient: BOY });
    await fillBoysRequired(page);
    await typeInto(page, 'height', '110');
    await typeInto(page, 'weight', '17.5');
    // A row the focus entered and left may draw again for that (section 16, item 5: a refusal is
    // shown once the question was left), so only rows never entered are looked at.
    for (const id of ['triageNotes', 'traumaInjury', 'encLocation'])
      await expect(row(page, id), id).toHaveAttribute('data-o4-drawn', '1');
    const tews = Number(await row(page, 'tewsScore').getAttribute('data-o4-drawn'));
    expect(tews).toBeGreaterThan(1);
  },
);

check(
  'screen-2-hidden-dropped',
  'the boy on screen: temperature 37.8 draws the method, empty; a method chosen, the temperature cleared: the method row is gone; temperature typed again: the method drawn empty; saved, the plan holds no method',
  async ({ page }) => {
    await open(page, { patient: BOY });
    await expect(page.locator('[data-o4-question="tempMode"]')).toHaveCount(0);
    await typeInto(page, 'temperature', '37.8');
    await expect(row(page, 'tempMode')).toHaveCount(1);
    await expect(input(page, 'tempMode')).toHaveValue('');
    await input(page, 'tempMode').focus();
    await page.keyboard.press('ArrowDown');
    expect(await input(page, 'tempMode').inputValue()).not.toBe('');
    await typeInto(page, 'temperature', '');
    await expect(page.locator('[data-o4-question="tempMode"]')).toHaveCount(0);
    await typeInto(page, 'temperature', '37.8');
    await expect(input(page, 'tempMode')).toHaveValue('');
    await typeInto(page, 'pulseRate', '96');
    await typeInto(page, 'respRate', '24');
    await page.locator('[data-o4-action="save"]').click();
    await expect.poll(() => sentPlan(page)).not.toBeNull();
    const plan = await sentPlan(page);
    expect(observationsAt(plan, 'tempMode')).toEqual([]);
    expect(observationsAt(plan, 'temperature').map((o) => o.value)).toEqual([37.8]);
    expect((await calls(page, 'createEncounter')).length).toBe(1);
  },
);
check(
  'screen-2a-announced',
  "temperature typed: the method question's appearing is announced in the live region, and the focus is not moved by it",
  async ({ page }) => {
    await open(page, { patient: BOY });
    const el = input(page, 'temperature');
    await el.focus();
    await page.keyboard.type('37.8');
    await expect(row(page, 'tempMode')).toHaveCount(1);
    await expect(el).toBeFocused();
    await expect(page.locator('[data-o4-announce]')).toContainText(
      /Temperature measurement method/,
    );
  },
);
