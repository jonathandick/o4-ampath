// Scenario 19 of sprint 5 with no backend: filled from the last visit (specs/o4-forms-s5-
// amendment.md, S5-19a to 19g; the design note, section 18a, item 1). First
// the store, run in the page as the screen runs it; then the screen. Written by session 5E from
// those alone; no engine code is read. The form is sites/forms-checks/o4-form/forms/s5-fill.json.
// Planted faults 23, 24 and 25 belong here. Every patient is made up.
import { expect, test, type Page } from '@playwright/test';
import {
  C,
  FILL,
  GRADUAL,
  SUDDEN,
  WALKING,
  choose,
  heldEncounter,
  number,
  onePage,
  save,
  site,
} from '../support/made-up.js';
import {
  BOY,
  PIECE,
  WOMAN,
  axeProblems,
  calls,
  describedBy,
  input,
  observationsAt,
  open,
  panel,
  row,
  sentPlan,
  titled,
  typeInto,
} from '../support/screen.js';

/** One check, by its id, declared here so that the runner names this file. */
function check(id: string, words: string, body: (args: { page: Page }) => Promise<void>): void {
  test(titled(id, words), PIECE, body);
}

const LAST = '2026-11-21T09:00:00.000+0000';
const LAST_DAY = '2026-11-21';
const MARK = 'From last visit, 21 Nov 2026';
/** "Use this value", under a question whose form asks for an earlier value. */
const USE_VALUE = '[data-o4-action="useLastValue"]';
/** 200 days before 21 Dec 2026 (S5-19d). */
const OLD = '2026-06-04T09:00:00.000+0000';
const PAIN = 'a8932f00-1350-11df-a1f1-0026b9348838';

type Held = Parameters<typeof heldEncounter>[1];
const last = (instant: string, answers: Held) => heldEncounter(instant, answers, 'the-last-visit');
const WEIGHT: Held[number] = ['weight', C.weight, 62];
/** Triage's own height question. */
const HEIGHT: Held[number] = ['height', 'a8a6619c-1350-11df-a1f1-0026b9348838', 108];
const ONSET: Held[number] = ['onset', C.onset, SUDDEN];
const MOBILITY: Held[number] = ['mobility', C.mobility, WALKING];

interface Step {
  set?: [string, unknown];
}
interface Seen {
  answers: Record<string, unknown>;
  filled: unknown;
  fill: Record<string, unknown>;
  lastValue: Record<string, unknown>;
  refused: Record<string, string[]>;
  canSave: unknown;
}
/**
 * A store opened on the form, and what it holds at the start and after each step. The interface
 * says the last visit and a saved encounter come in as `lastVisit` and `saved`, and names no place
 * for them in the store's start; each is handed both beside `patient` and inside `fetched`, as the
 * core's checks hand them (e2e/forms/README.md, "What 5D's checks assume").
 */
async function runStore(
  page: Page,
  given: { lastVisit: unknown; saved?: unknown; answers?: Record<string, unknown>; form?: string },
  steps: Step[] = [],
): Promise<Seen[]> {
  return page.evaluate(
    ({ form, given, steps }) => {
      const { forms, ui, dictionary } = window.__o4;
      const f = forms as {
        readForm(t: string, d: unknown): { model: unknown; report: { held: unknown[] } };
      };
      interface Q {
        address: string;
        fill?: unknown;
        lastValue?: unknown;
        refused?: { kind: string }[];
      }
      const u = ui as {
        createFormStore(start: unknown): {
          answers(): Record<string, unknown>;
          state(): { questions: Q[]; canSave: unknown };
          set(a: string, v: unknown): void;
          filled?: () => unknown;
        };
      };
      const read = f.readForm(form, dictionary);
      if (read.report.held.length > 0)
        throw new Error(`the form is held: ${JSON.stringify(read.report.held)}`);
      const facts = {
        lastVisit: given.lastVisit,
        ...(given.saved === undefined ? {} : { saved: given.saved }),
      };
      const store = u.createFormStore({
        model: read.model,
        patient: { sex: 'F', birthDate: { year: 1999, month: 6, day: 15 } },
        today: '2026-12-21',
        ...(given.answers ? { answers: given.answers } : {}),
        ...facts,
        fetched: facts,
      });
      const look = () => {
        const state = store.state();
        const by = (pick: (q: Q) => unknown) =>
          Object.fromEntries(
            state.questions
              .filter((q) => pick(q) !== undefined && pick(q) !== null)
              .map((q) => [q.address, pick(q)]),
          );
        const answers = Object.fromEntries(
          Object.entries(store.answers()).filter(([, v]) => v !== null && v !== undefined),
        );
        return JSON.parse(
          JSON.stringify({
            answers,
            filled: store.filled ? store.filled() : 'no filled()',
            fill: by((q) => q.fill),
            lastValue: by((q) => q.lastValue),
            refused: by((q) => (q.refused?.length ? q.refused.map((r) => r.kind) : undefined)),
            canSave: state.canSave,
          }),
        ) as Seen;
      };
      const seen = [look()];
      for (const step of steps) {
        if (step.set) store.set(step.set[0], step.set[1]);
        seen.push(look());
      }
      return seen;
    },
    { form: given.form ?? FILL, given, steps },
  );
}

// ---- The store.

check(
  's5-store-19a-filled',
  "S5-19a, 19b, section 18a's worked example: the last visit's weight 62 and onset: both offered with its day, filled at the start, listed by filled() in the form's order; the weight changed and the onset cleared: each leaves the list, the cleared one stays empty, and neither comes back",
  async ({ page }) => {
    await open(page, { patient: WOMAN });
    const seen = await runStore(page, { lastVisit: last(LAST, [WEIGHT, ONSET]) }, [
      { set: ['weight', 63] },
      { set: ['onset', null] },
      { set: ['weight', null] },
      { set: ['weight', 62] },
    ]);
    const [start, changed, cleared, both, retyped] = seen;
    expect(start?.answers).toEqual({ weight: 62, onset: SUDDEN });
    expect(start?.fill).toEqual({
      weight: { value: 62, date: LAST_DAY },
      onset: { value: SUDDEN, date: LAST_DAY },
    });
    expect(start?.lastValue['weight']).toEqual({ value: 62, date: LAST_DAY });
    expect(start?.filled).toEqual([
      { address: 'weight', date: LAST_DAY },
      { address: 'onset', date: LAST_DAY },
    ]);
    expect(changed?.answers).toEqual({ weight: 63, onset: SUDDEN });
    expect(changed?.filled).toEqual([{ address: 'onset', date: LAST_DAY }]);
    expect(cleared?.answers).toEqual({ weight: 63 });
    expect(cleared?.filled).toEqual([]);
    expect(both?.answers).toEqual({});
    expect(both?.filled).toEqual([]);
    // Typed by the nurse, though the same number: it is hers.
    expect(retyped?.answers).toEqual({ weight: 62 });
    expect(retyped?.filled).toEqual([]);
  },
);

check(
  's5-store-19a-list',
  "S5-19a, a tick list: one coded answer of the last visit is filled as a list of one, beside the weight (table 3b); the form is not held for the rule's type",
  async ({ page }) => {
    await open(page, { patient: WOMAN });
    const [start] = await runStore(page, {
      form: site('s5-fill-list.json'),
      lastVisit: last(LAST, [WEIGHT, ['complaints', C.complaints, PAIN]]),
    });
    expect(start?.answers).toEqual({ weight: 62, complaints: [PAIN] });
    expect(start?.fill['complaints']).toEqual({ value: [PAIN], date: LAST_DAY });
    expect(start?.filled).toEqual([
      { address: 'weight', date: LAST_DAY },
      { address: 'complaints', date: LAST_DAY },
    ]);
  },
);

check(
  's5-store-19a-answer-given',
  'Section 18a: a question that already has an answer at the start is not filled over it, and is not listed',
  async ({ page }) => {
    await open(page, { patient: WOMAN });
    const [start] = await runStore(page, {
      lastVisit: last(LAST, [WEIGHT, ONSET]),
      answers: { weight: 70 },
    });
    expect(start?.answers).toEqual({ weight: 70, onset: SUDDEN });
    expect(start?.fill['weight']).toEqual({ value: 62, date: LAST_DAY });
    expect(start?.filled).toEqual([{ address: 'onset', date: LAST_DAY }]);
  },
);

check(
  's5-store-19d-condition',
  'S5-19d: a condition of under 180 days: a temperature of 21 Nov 2026 is filled; one of 4 Jun 2026, 200 days old, is not, though the weight with no condition is; its last value is still there (planted fault 24)',
  async ({ page }) => {
    await open(page, { patient: WOMAN });
    const temperature: Held[number] = ['temperature', C.temperature, 36.6];
    const [recent] = await runStore(page, { lastVisit: last(LAST, [WEIGHT, temperature]) });
    expect(recent?.answers).toEqual({ weight: 62, temperature: 36.6 });
    const [old] = await runStore(page, { lastVisit: last(OLD, [WEIGHT, temperature]) });
    expect(old?.answers).toEqual({ weight: 62 });
    expect(old?.fill).toEqual({ weight: { value: 62, date: '2026-06-04' } });
    expect(old?.filled).toEqual([{ address: 'weight', date: '2026-06-04' }]);
    expect(old?.lastValue['temperature']).toEqual({ value: 36.6, date: '2026-06-04' });
  },
);

check(
  's5-store-19e-nothing-to-fill',
  'S5-19e: no last visit, and a last visit that did not ask: nothing offered, nothing filled, filled() an empty list',
  async ({ page }) => {
    await open(page, { patient: WOMAN });
    for (const lastVisit of [null, last(LAST, [])]) {
      const [start] = await runStore(page, { lastVisit });
      expect(start?.answers).toEqual({});
      expect(start?.fill).toEqual({});
      expect(start?.filled).toEqual([]);
    }
  },
);

check(
  's5-store-19f-saved',
  'S5-19f: a saved encounter opened, its weight left empty, with a last visit that has one: no question is offered a fill and nothing is filled; the same start without the saved encounter fills (planted fault 25)',
  async ({ page }) => {
    await open(page, { patient: WOMAN });
    const lastVisit = last(LAST, [WEIGHT, ONSET]);
    const saved = heldEncounter('2026-12-20T09:00:00.000+0000', [['onset', C.onset, GRADUAL]]);
    const [edit] = await runStore(page, { lastVisit, saved, answers: { onset: GRADUAL } });
    expect(edit?.answers).toEqual({ onset: GRADUAL });
    expect(edit?.fill).toEqual({});
    expect(edit?.filled).toEqual([]);
    const [fresh] = await runStore(page, { lastVisit, answers: { onset: GRADUAL } });
    expect(fresh?.answers).toEqual({ weight: 62, onset: GRADUAL });
  },
);

check(
  's5-store-19g-as-if-typed',
  'S5-19g: a filled pulse of 120 over its limit of 100 is refused, as the same number typed is, and holds the save; a filled answer whose question is then hidden leaves the answers and the list, and does not come back when it shows again',
  async ({ page }) => {
    await open(page, { patient: WOMAN });
    const [over] = await runStore(page, {
      lastVisit: last(LAST, [['pulse', C.pulse, 120]]),
    });
    expect(over?.answers).toEqual({ pulse: 120 });
    expect(over?.canSave).toBe(false);
    const [, typed] = await runStore(page, { lastVisit: null }, [{ set: ['pulse', 120] }]);
    expect(typed?.refused['pulse']?.length).toBeGreaterThan(0);
    expect(over?.refused['pulse']).toEqual(typed?.refused['pulse']);
    const [start, hidden, back] = await runStore(page, { lastVisit: last(LAST, [MOBILITY]) }, [
      { set: ['onset', GRADUAL] },
      { set: ['onset', SUDDEN] },
    ]);
    expect(start?.answers).toEqual({ mobility: WALKING });
    expect(start?.filled).toEqual([{ address: 'mobility', date: LAST_DAY }]);
    expect(hidden?.answers).toEqual({ onset: GRADUAL });
    expect(hidden?.filled).toEqual([]);
    expect(back?.answers).toEqual({ onset: SUDDEN });
    expect(back?.filled).toEqual([]);
  },
);

// ---- The screen.

const markOf = (page: Page, id: string) => row(page, id).locator('[data-o4-fill-mark]');
async function marked(page: Page, id: string): Promise<void> {
  await expect(row(page, id)).toHaveAttribute('data-o4-filled', LAST_DAY);
  await expect(markOf(page, id)).toHaveText(MARK);
}
async function notMarked(page: Page, id: string): Promise<void> {
  await expect(row(page, id)).toHaveCount(1);
  await expect(row(page, id)).not.toHaveAttribute('data-o4-filled', /.*/);
  await expect(markOf(page, id)).toHaveCount(0);
}

check(
  's5-screen-19a-marked',
  'S5-19a: the form opened after a visit of 21 Nov 2026: the weight, the onset and the mobility are filled, each marked "From last visit, 21 Nov 2026" and the mark read with the input; the last value is still beside the weight; a question the last visit did not ask has no mark; axe clean (S5 36)',
  async ({ page }) => {
    await open(page, {
      patient: WOMAN,
      formText: FILL,
      lastTriage: last(LAST, [WEIGHT, ONSET, MOBILITY]),
    });
    await expect(input(page, 'weight')).toHaveValue('62');
    await expect(input(page, 'onset')).toHaveValue(SUDDEN);
    await expect(input(page, 'mobility')).toHaveValue(WALKING);
    for (const id of ['weight', 'onset', 'mobility']) {
      await marked(page, id);
      expect(await describedBy(input(page, id)), id).toContain(MARK);
      expect(
        await input(page, id).evaluate((el) => {
          const mark = el.closest('[data-o4-question]')?.querySelector('[data-o4-fill-mark]');
          return (el.getAttribute('aria-describedby') ?? '').split(/\s+/).includes(mark?.id ?? '-');
        }),
        `${id}: aria-describedby names the mark`,
      ).toBe(true);
    }
    await expect(row(page, 'weight').locator('[data-o4-last-value]')).toContainText('62');
    await notMarked(page, 'pulse');
    await notMarked(page, 'temperature');
    expect(await axeProblems(page)).toEqual([]);
  },
);

check(
  's5-screen-19a-list',
  'S5-19a, a tick list: filled with the one complaint of the last visit, ticked and marked, the mark read with the tick-boxes; axe clean (S5 36)',
  async ({ page }) => {
    await open(page, {
      patient: WOMAN,
      formText: site('s5-fill-list.json'),
      lastTriage: last(LAST, [WEIGHT, ['complaints', C.complaints, PAIN]]),
    });
    await marked(page, 'weight');
    await marked(page, 'complaints');
    await expect(row(page, 'complaints').locator(`[data-o4-answer="${PAIN}"]`)).toBeChecked();
    expect(await describedBy(input(page, 'complaints'))).toContain(MARK);
    expect(await axeProblems(page)).toEqual([]);
  },
);

check(
  's5-screen-19b-mark-goes',
  'S5-19b: the weight changed by keyboard and the onset cleared: their marks go, from the row and from what is read with the input; the cleared one stays empty; the mobility keeps its mark; the last value is still beside the weight (S5 36; planted fault 23)',
  async ({ page }) => {
    await open(page, {
      patient: WOMAN,
      formText: FILL,
      lastTriage: last(LAST, [WEIGHT, ONSET, MOBILITY]),
    });
    await marked(page, 'weight');
    await marked(page, 'onset');
    await typeInto(page, 'weight', '80');
    await notMarked(page, 'weight');
    expect(await describedBy(input(page, 'weight'))).not.toContain('From last visit');
    await expect(row(page, 'weight').locator('[data-o4-last-value]')).toContainText('62');
    await choose(page, 'onset', null);
    await notMarked(page, 'onset');
    await expect(input(page, 'onset')).toHaveValue('');
    await marked(page, 'mobility');
    await typeInto(page, 'weight', '');
    await notMarked(page, 'weight');
    await expect(input(page, 'weight')).toHaveValue('');
    await expect(input(page, 'onset')).toHaveValue('');
  },
);

check(
  's5-screen-19c-plan',
  'S5-19c, S5-19g: saved with the weight and onset as filled and the mobility hidden by a change: what is sent holds the filled answers as new observations, nothing of the hidden one, and no identity of the old visit',
  async ({ page }) => {
    await open(page, {
      patient: WOMAN,
      formText: FILL,
      lastTriage: last(LAST, [WEIGHT, MOBILITY]),
    });
    await marked(page, 'weight');
    await marked(page, 'mobility');
    await choose(page, 'onset', GRADUAL);
    await expect(row(page, 'mobility')).toHaveCount(0);
    await save(page);
    await expect(panel(page)).toHaveAttribute('data-o4-form-state', 'saved');
    const plan = await sentPlan(page);
    expect(observationsAt(plan, 'weight').map((o) => o.value)).toEqual([62]);
    expect(observationsAt(plan, 'onset').map((o) => o.value)).toEqual([GRADUAL]);
    expect(observationsAt(plan, 'mobility')).toEqual([]);
    expect(JSON.stringify(plan)).not.toContain('the-last-visit');
  },
);

check(
  's5-screen-19d-too-old',
  'S5-19d: a temperature 200 days old against a condition of under 180: empty and not marked, the last value still beside it; the weight, with no condition, is filled and marked with that day, 4 Jun 2026 (S5 36; planted fault 24)',
  async ({ page }) => {
    await open(page, {
      patient: WOMAN,
      formText: FILL,
      lastTriage: last(OLD, [WEIGHT, ['temperature', C.temperature, 36.6]]),
    });
    await expect(input(page, 'weight')).toHaveValue('62');
    await expect(markOf(page, 'weight')).toHaveText('From last visit, 4 Jun 2026');
    await expect(input(page, 'temperature')).toHaveValue('');
    await notMarked(page, 'temperature');
    await expect(row(page, 'temperature').locator('[data-o4-last-value]')).toContainText('36.6');
  },
);

check(
  's5-screen-19e-none',
  'S5-19e: no last visit, and a last visit that did not ask: the form opens, every question empty, no mark anywhere and no error',
  async ({ page }) => {
    for (const lastTriage of [null, last(LAST, [])]) {
      await open(page, { patient: WOMAN, formText: FILL, lastTriage });
      for (const id of ['weight', 'temperature', 'pulse', 'onset', 'mobility'])
        await expect(input(page, id), id).toHaveValue('');
      await expect(page.locator('[data-o4-fill-mark], [data-o4-filled]')).toHaveCount(0);
      await expect(page.locator('[data-o4-refusal]')).toHaveCount(0);
    }
  },
);

check(
  's5-screen-19f-edit',
  'S5-19f: a saved encounter opened to edit, its weight left empty, with an earlier visit that has one: the weight stays empty and nothing is marked; the earlier visit was there to be asked for (planted fault 25)',
  async ({ page }) => {
    const saved = heldEncounter('2026-12-20T09:00:00.000+0000', [['onset', C.onset, GRADUAL]]);
    await open(
      page,
      {
        patient: WOMAN,
        formText: FILL,
        saved,
        encounterUuid: saved.uuid,
        lastTriage: last(LAST, [WEIGHT, ONSET]),
      },
      'editOpen',
    );
    expect((await calls(page, 'lastTriage')).length).toBeGreaterThan(0);
    await expect(input(page, 'onset')).toHaveValue(GRADUAL);
    await expect(input(page, 'weight')).toHaveValue('');
    await expect(page.locator('[data-o4-fill-mark], [data-o4-filled]')).toHaveCount(0);
  },
);

// ---- The "most recent value" (section 18a, item 4; the project owner, 21 Dec 2026, A): shown
// with its date, taken by a button, never filled by itself. Written by sitting 5H-C.

check(
  's5-screen-most-recent-taken',
  'Section 18a, item 4, (A): useMostRecentValue on the weight and autoPopulateWithMostRecentValue on the temperature, after a visit of 21 Nov 2026: each value is beside its question with its date, and neither is filled or marked; the button beside the weight, pressed by keyboard, puts 62 in the weight and nothing in the temperature; saved, the weight alone is sent',
  async ({ page }) => {
    const form = onePage('the most recent value', [
      number('weight', 'Weight', {}, { useMostRecentValue: 'true' }),
      number(
        'temperature',
        'Temperature',
        {},
        { concept: C.temperature, autoPopulateWithMostRecentValue: 'true' },
      ),
    ]);
    await open(page, {
      patient: WOMAN,
      formText: form,
      lastTriage: last(LAST, [WEIGHT, ['temperature', C.temperature, 36.6]]),
    });
    for (const [id, value] of [
      ['weight', '62'],
      ['temperature', '36.6'],
    ] as const) {
      const shown = row(page, id).locator('[data-o4-last-value]');
      await expect(shown).toContainText(value);
      await expect(shown).toContainText('21 Nov 2026');
      await expect(input(page, id)).toHaveValue('');
      await notMarked(page, id);
    }
    const take = (id: string) => row(page, id).locator('[data-o4-action="useLastValue"]');
    await expect(take('weight')).toHaveCount(1);
    await expect(take('temperature')).toHaveCount(1);
    await take('weight').focus();
    await page.keyboard.press('Enter');
    await expect(input(page, 'weight')).toHaveValue('62');
    await expect(input(page, 'temperature')).toHaveValue('');
    expect(await axeProblems(page)).toEqual([]);
    await save(page);
    await expect.poll(() => sentPlan(page)).not.toBeNull();
    const plan = await sentPlan(page);
    expect(observationsAt(plan, 'weight').map((o) => o.value)).toEqual([62]);
    expect(observationsAt(plan, 'temperature')).toEqual([]);
  },
);

// ---- Section 19 (Review 5), item 4, point 1: the button only where the form asks for an earlier
// value, and never while the box holds an answer. Written by session 6A from that text alone.

check(
  's6-screen-use-value-only-asked',
  'Section 19, item 4, point 1: after a last visit with a weight and a temperature, a form that asks for the most recent weight and does not ask for the temperature: "Use this value" is under the weight and not under the temperature, though the earlier temperature is shown; and triage, which shows the earlier height, has no such button anywhere',
  async ({ page }) => {
    const lastTriage = last(LAST, [WEIGHT, ['temperature', C.temperature, 36.6]]);
    const form = onePage('one asks, one does not', [
      number('weight', 'Weight', {}, { useMostRecentValue: 'true' }),
      number('temperature', 'Temperature', {}, { concept: C.temperature }),
    ]);
    await open(page, { patient: WOMAN, formText: form, lastTriage });
    await expect(row(page, 'weight').locator(USE_VALUE)).toHaveCount(1);
    // The earlier temperature is there to be offered, so its button is left out and not missing.
    await expect(row(page, 'temperature').locator('[data-o4-last-value]')).toContainText('36.6');
    await expect(row(page, 'temperature').locator(USE_VALUE)).toHaveCount(0);

    // Triage shows the earlier height, and that alone (amendment for sprint 4, R13; S4 23).
    await open(page, { patient: BOY, lastTriage: last(LAST, [HEIGHT]) });
    await expect(row(page, 'height').locator('[data-o4-last-value]')).toContainText('108');
    await expect(page.locator(USE_VALUE)).toHaveCount(0);
  },
);

check(
  's6-screen-use-value-not-over-typed',
  'Section 19, item 4, point 1: a form that asks for the most recent weight: the button is there while the box is empty, gone once 58 is typed, so that no press can write over it, and there again when the box is emptied; the 58 was never changed',
  async ({ page }) => {
    const form = onePage('the most recent weight', [
      number('weight', 'Weight', {}, { useMostRecentValue: 'true' }),
    ]);
    await open(page, { patient: WOMAN, formText: form, lastTriage: last(LAST, [WEIGHT]) });
    const button = row(page, 'weight').locator(USE_VALUE);
    await expect(button).toHaveCount(1);
    await typeInto(page, 'weight', '58');
    await expect(button).toHaveCount(0);
    await expect(input(page, 'weight')).toHaveValue('58');
    await typeInto(page, 'weight', '');
    await expect(button).toHaveCount(1);
  },
);

check(
  's6-screen-use-value-not-over-filled',
  'Section 19, item 4, point 1: the weight filled in from the last visit (62): no button under it while it holds that answer, and none once the nurse types 58 over it',
  async ({ page }) => {
    await open(page, { patient: WOMAN, formText: FILL, lastTriage: last(LAST, [WEIGHT]) });
    await expect(input(page, 'weight')).toHaveValue('62');
    await expect(markOf(page, 'weight')).toHaveText(MARK);
    await expect(row(page, 'weight').locator(USE_VALUE)).toHaveCount(0);
    await typeInto(page, 'weight', '58');
    await expect(input(page, 'weight')).toHaveValue('58');
    await expect(row(page, 'weight').locator(USE_VALUE)).toHaveCount(0);
  },
);
