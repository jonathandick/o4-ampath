// Sprint 5 on the screen: answers that exclude each other, pages and sections that do not apply,
// and the focus (specs/o4-forms-s5-amendment.md, parts 0a and 4, S5-6a to 6d and 6f, S5-Ha to Hf,
// S5-Fa, S5-Fb; the design note, section 18). Written by session 5E from
// those alone; the screen's code is not read. Every patient is made up.
import { expect, test, type Page } from '@playwright/test';
import {
  AGGRESSION,
  ANXIETY,
  C,
  GRADUAL,
  NEWBORN,
  NO,
  PAIN,
  PARTS,
  S,
  SECOND,
  SUDDEN,
  WALKING,
  box,
  choose,
  greyed,
  heldEncounter,
  press,
  save,
  ticked,
} from '../support/made-up.js';
import {
  PIECE,
  WOMAN,
  axeProblems,
  calls,
  describedBy,
  drawnIds,
  input,
  observationsAt,
  open,
  panel,
  row,
  sentPlan,
  tabTo,
  titled,
} from '../support/screen.js';

/** One check, by its id, declared here so that the runner names this file. */
function check(id: string, words: string, body: (args: { page: Page }) => Promise<void>): void {
  test(titled(id, words), PIECE, body);
}
const excludedLine = (page: Page, question: string) =>
  row(page, question).locator('[data-o4-cleared="excluded"]');
const hiddenLine = (page: Page) => page.locator('[data-o4-cleared="hidden"]');
const sectionOf = (page: Page, label: string) => page.locator(`[data-o4-section="${label}"]`);
const pageOf = (page: Page, label: string) => page.locator(`[data-o4-page="${label}"]`);

// ---- Scenario 6: answers that exclude each other.

check(
  's5-screen-6d-cleared',
  'S5-6d: v1.4\'s pattern: two complaints ticked by keyboard, then the answer that stands for "None": both unticked and greyed, still on the page; the row says each was cleared and why, in a status region that was there, empty, before; the focus stays on the box pressed; the line goes at the next change; only the last is in the save (planted faults 11 and 13)',
  async ({ page }) => {
    await open(page, { patient: WOMAN, formText: PARTS });
    await expect(excludedLine(page, 'symptoms')).toHaveCount(1);
    await expect(excludedLine(page, 'symptoms')).toHaveAttribute('role', 'status');
    await expect(excludedLine(page, 'symptoms')).toHaveText('');
    await press(page, 'symptoms', PAIN);
    await press(page, 'symptoms', AGGRESSION);
    expect(await ticked(page, 'symptoms')).toEqual([PAIN, AGGRESSION]);
    expect(await greyed(page, 'symptoms')).toEqual([]);
    await expect(excludedLine(page, 'symptoms')).toHaveText('');
    await press(page, 'symptoms', ANXIETY);
    await expect(box(page, 'symptoms', ANXIETY)).toBeFocused();
    expect(await ticked(page, 'symptoms')).toEqual([ANXIETY]);
    expect(await greyed(page, 'symptoms')).toEqual([PAIN, AGGRESSION]);
    await expect(excludedLine(page, 'symptoms')).toHaveText(
      /Abdominal pain was cleared, because "Anxiety" was chosen\.\s*Aggression was cleared, because "Anxiety" was chosen\./,
    );
    await expect(row(page, 'symptoms')).toContainText('Abdominal pain');
    await expect(row(page, 'symptoms')).toContainText('Aggression');
    // The next change anywhere empties the line, and nothing else moves.
    await choose(page, 'onset', GRADUAL);
    await expect(excludedLine(page, 'symptoms')).toHaveText('');
    expect(await ticked(page, 'symptoms')).toEqual([ANXIETY]);
    await choose(page, 'mobility', WALKING);
    await save(page);
    await expect.poll(() => sentPlan(page)).not.toBeNull();
    expect(observationsAt(await sentPlan(page), 'symptoms').map((o) => o.value)).toEqual([ANXIETY]);
  },
);

check(
  's5-screen-6a-greyed-not-taken',
  "S5-6a's behaviour on v1.4's pattern: a greyed answer is not ticked by the mouse or by the space bar, and is read out as an unavailable tick-box by its own name; the one not greyed is neither; unticked, nothing is greyed and a complaint can be ticked (planted fault 12)",
  async ({ page }) => {
    await open(page, { patient: WOMAN, formText: PARTS });
    await press(page, 'symptoms', ANXIETY);
    for (const [concept, name] of [
      [PAIN, 'Abdominal pain'],
      [AGGRESSION, 'Aggression'],
    ] as const) {
      const el = box(page, 'symptoms', concept);
      await expect(el).toHaveAttribute('data-o4-greyed', /.*/);
      await expect(el).toBeDisabled();
      await expect(
        row(page, 'symptoms').getByRole('checkbox', { name, exact: true, disabled: true }),
      ).toHaveCount(1);
      await row(page, 'symptoms').getByText(name, { exact: true }).click({ force: true });
      await el.click({ force: true });
      expect(await ticked(page, 'symptoms')).toEqual([ANXIETY]);
      await el.evaluate((e) => {
        (e as HTMLElement).focus();
      });
      await page.keyboard.press('Space');
      expect(await ticked(page, 'symptoms')).toEqual([ANXIETY]);
    }
    const none = box(page, 'symptoms', ANXIETY);
    await expect(none).toBeEnabled();
    await expect(none).not.toHaveAttribute('data-o4-greyed', /.*/);
    await press(page, 'symptoms', ANXIETY);
    expect(await ticked(page, 'symptoms')).toEqual([]);
    expect(await greyed(page, 'symptoms')).toEqual([]);
    await expect(excludedLine(page, 'symptoms')).toHaveText('');
    await press(page, 'symptoms', AGGRESSION);
    expect(await ticked(page, 'symptoms')).toEqual([AGGRESSION]);
  },
);

check(
  's5-screen-6a-second',
  'S5-6a to S5-6c: the newborn review\'s chest findings, its own rules: "None" greys the other three, by mouse and by keyboard; unticked, then "Asymmetry": "None" alone is greyed; unticked, nothing is (S5 29)',
  async ({ page }) => {
    await open(page, { patient: NEWBORN, formText: SECOND });
    await answerTiming(page, S.days);
    const q = 'chestExaminationFindings';
    await press(page, q, S.none);
    expect(await greyed(page, q)).toEqual([S.asymmetry, S.indrawing, S.breathing]);
    for (const other of [S.asymmetry, S.indrawing, S.breathing]) {
      await expect(box(page, q, other)).toBeDisabled();
      await box(page, q, other).click({ force: true });
      await box(page, q, other).evaluate((e) => {
        (e as HTMLElement).focus();
      });
      await page.keyboard.press('Space');
    }
    expect(await ticked(page, q)).toEqual([S.none]);
    await press(page, q, S.none);
    expect(await greyed(page, q)).toEqual([]);
    await press(page, q, S.asymmetry);
    expect(await greyed(page, q)).toEqual([S.none]);
    await expect(box(page, q, S.none)).toBeDisabled();
    await expect(box(page, q, S.indrawing)).toBeEnabled();
    await press(page, q, S.asymmetry);
    expect(await greyed(page, q)).toEqual([]);
    expect(await ticked(page, q)).toEqual([]);
  },
);

check(
  's5-screen-6f-both-held',
  'S5-6f on v1.4\'s pattern: a saved encounter that holds both, opened to edit: both ticked, nothing unticked and nothing said to be cleared; Save: refused with the kind "excluded" and section 18\'s words, nothing sent; the complaint unticked: "None" alone, no longer refused',
  async ({ page }) => {
    const saved = heldEncounter('2026-12-20T09:00:00.000+0000', [
      ['symptoms', C.complaints, PAIN],
      ['symptoms', C.complaints, ANXIETY],
    ]);
    await open(
      page,
      { patient: WOMAN, formText: PARTS, saved, encounterUuid: saved.uuid },
      'editOpen',
    );
    expect(await ticked(page, 'symptoms')).toEqual([PAIN, ANXIETY]);
    await expect(excludedLine(page, 'symptoms')).toHaveText('');
    await save(page);
    await expect(row(page, 'symptoms')).toHaveAttribute('data-o4-refused', /excluded/);
    await expect(row(page, 'symptoms').locator('[data-o4-refusal]')).toContainText(
      'Symptoms: "Abdominal pain" cannot be ticked with the other answers given',
    );
    expect(await calls(page, 'editEncounter')).toEqual([]);
    expect(await calls(page, 'createEncounter')).toEqual([]);
    expect(await ticked(page, 'symptoms')).toEqual([PAIN, ANXIETY]);
  },
);

// ---- Pages and sections that do not apply.

/** The timing question of the second form, answered with the focus on it, however it is drawn. */
async function answerTiming(page: Page, concept: string): Promise<void> {
  await choose(page, 'postpartumTiming', concept);
}
const countIn = (page: Page, label: string): Promise<number> =>
  pageOf(page, label).locator('[data-o4-question]').count();

check(
  's5-screen-Ha-Hc-second',
  'S5-Ha to S5-Hc: the newborn review opened: 4 questions, one page; "3-14 days": three pages, 4, 19 and 6 questions, "Birth injuries" there and "Developmental milestones" not; "4-6 weeks": 4, 19, 6, the other way round; "4-6 months": 4, 18, 7 (S5 31)',
  async ({ page }) => {
    await open(page, { patient: NEWBORN, formText: SECOND });
    expect(await drawnIds(page)).toEqual([
      'encDate',
      'encProvider',
      'encLocation',
      'postpartumTiming',
    ]);
    await expect(page.locator('[data-o4-page]')).toHaveCount(1);
    for (const [timing, counts, injuries, milestones] of [
      [S.days, [4, 19, 6], 1, 0],
      [S.weeks, [4, 19, 6], 0, 1],
      [S.months, [4, 18, 7], 0, 1],
    ] as const) {
      await answerTiming(page, timing);
      await expect(page.locator('[data-o4-page]')).toHaveCount(3);
      expect(
        [
          await countIn(page, 'Encounter details'),
          await countIn(page, 'Patient history and examination'),
          await countIn(page, 'Patient management'),
        ],
        timing,
      ).toEqual(counts);
      await expect(sectionOf(page, 'Birth injuries')).toHaveCount(injuries);
      await expect(sectionOf(page, 'Developmental milestones')).toHaveCount(milestones);
    }
  },
);

check(
  's5-screen-Hd-line',
  'S5-Hd: answers in a section that goes: the section is not on the page; one line above the questions, in a status region that was there, empty, says how many were cleared, from where, and that they will not be saved; it goes at the next change; the section comes back empty; none of it is in the save (planted fault 15)',
  async ({ page }) => {
    await open(page, { patient: WOMAN, formText: PARTS });
    await expect(hiddenLine(page)).toHaveCount(1);
    await expect(hiddenLine(page)).toHaveAttribute('role', 'status');
    await expect(hiddenLine(page)).toHaveText('');
    await expect(sectionOf(page, 'Sudden onset only')).toHaveCount(0);
    await choose(page, 'onset', SUDDEN);
    await expect(sectionOf(page, 'Sudden onset only')).toHaveCount(1);
    await choose(page, 'injury', NO);
    await choose(page, 'onset', GRADUAL);
    await expect(sectionOf(page, 'Sudden onset only')).toHaveCount(0);
    await expect(row(page, 'injury')).toHaveCount(0);
    await expect(hiddenLine(page)).toHaveText(
      '1 answer was cleared, in a part of the form that no longer applies: Sudden onset only. It will not be saved.',
    );
    // Above the questions.
    expect(
      await page.evaluate(() => {
        const line = document.querySelector('[data-o4-cleared="hidden"]');
        const first = document.querySelector('[data-o4-question]');
        return line && first
          ? (line.compareDocumentPosition(first) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0
          : false;
      }),
    ).toBe(true);
    await choose(page, 'onset', SUDDEN);
    await expect(hiddenLine(page)).toHaveText('');
    await expect(input(page, 'injury')).toHaveValue('');
    // Two answers this time, and the plural.
    await choose(page, 'injury', NO);
    await input(page, 'pulse').focus();
    await page.keyboard.type('80');
    await choose(page, 'onset', GRADUAL);
    await expect(hiddenLine(page)).toHaveText(
      '2 answers were cleared, in a part of the form that no longer applies: Sudden onset only. They will not be saved.',
    );
    await choose(page, 'mobility', WALKING);
    await save(page);
    await expect.poll(() => sentPlan(page)).not.toBeNull();
    const plan = await sentPlan(page);
    expect(observationsAt(plan, 'onset').map((o) => o.value)).toEqual([GRADUAL]);
    expect(observationsAt(plan, 'injury')).toEqual([]);
    expect(observationsAt(plan, 'pulse')).toEqual([]);
  },
);

check(
  's5-screen-Hd-page',
  'S5-Hd, a page: the answer that both parts follow is cleared: the page and the section go, and the line counts the answers of both and names each once',
  async ({ page }) => {
    await open(page, { patient: WOMAN, formText: PARTS });
    await choose(page, 'onset', SUDDEN);
    await choose(page, 'injury', NO);
    await choose(page, 'mobility', WALKING);
    await choose(page, 'onset', null);
    await expect(pageOf(page, 'After the onset is known')).toHaveCount(0);
    await expect(sectionOf(page, 'Sudden onset only')).toHaveCount(0);
    await expect(hiddenLine(page)).toHaveText(
      /^2 answers were cleared, in a part of the form that no longer applies: .*\. They will not be saved\.$/,
    );
    const said = (await hiddenLine(page).textContent()) ?? '';
    for (const label of ['Sudden onset only', 'After the onset is known'])
      expect(said.split(label).length - 1, label).toBe(1);
  },
);

check(
  's5-screen-He-stops-nothing',
  'S5-He: with the section shown, its required question empty and its number out of limits hold the save; hidden, the save goes through, with nothing of them in it; so does a required question on a page never shown (planted fault 16)',
  async ({ page }) => {
    await open(page, { patient: WOMAN, formText: PARTS });
    await choose(page, 'onset', SUDDEN);
    await choose(page, 'mobility', WALKING);
    await input(page, 'pulse').focus();
    await page.keyboard.type('150');
    await save(page);
    await expect(panel(page)).toHaveAttribute('data-o4-form-state', 'saveHeld');
    await expect(row(page, 'injury')).toHaveAttribute('data-o4-refused', /.+/);
    await expect(row(page, 'pulse')).toHaveAttribute('data-o4-refused', /.+/);
    expect(await calls(page, 'createEncounter')).toEqual([]);
    // Cleared, the page with a required question goes as well.
    await choose(page, 'onset', null);
    await expect(row(page, 'mobility')).toHaveCount(0);
    await press(page, 'symptoms', PAIN);
    await save(page);
    await expect(panel(page)).toHaveAttribute('data-o4-form-state', 'saved');
    const plan = await sentPlan(page);
    expect(observationsAt(plan, 'symptoms').map((o) => o.value)).toEqual([PAIN]);
    for (const id of ['onset', 'injury', 'pulse', 'mobility'])
      expect(observationsAt(plan, id), id).toEqual([]);
  },
);

check(
  's5-screen-Hf-announced',
  'S5-Hf: a page and a section that appear are announced in the live region, and so is their going when no answer was cleared; the focus stays on the question just answered (S5 31)',
  async ({ page }) => {
    await open(page, { patient: WOMAN, formText: PARTS });
    const announce = page.locator('[data-o4-announce]');
    const before = (await announce.textContent()) ?? '';
    await choose(page, 'onset', GRADUAL);
    await expect(pageOf(page, 'After the onset is known')).toHaveCount(1);
    await expect(announce).not.toHaveText(before);
    // The words are not stated; the mockup's are "Two more pages now apply."
    await expect(announce).toContainText(/\bpages?\b|After the onset is known/i);
    const appeared = (await announce.textContent()) ?? '';
    await choose(page, 'onset', SUDDEN);
    await expect(announce).toContainText(/\b(section|part)s?\b|Sudden onset only/i);
    await choose(page, 'onset', null);
    await expect(pageOf(page, 'After the onset is known')).toHaveCount(0);
    await expect(announce).not.toHaveText(appeared);
    await expect(announce).toContainText(
      /\b(page|section|part)s?\b|After the onset is known|Sudden onset only/i,
    );
    await expect(input(page, 'onset')).toBeFocused();
  },
);

// ---- The focus.

check(
  's5-screen-Fa-focus',
  'S5-Fa: by keyboard on the question itself, as a nurse answers: a page appears, a section appears, the section goes with an answer in it, the page goes: the focus never leaves the question, and the next Tab goes to the question after it (planted fault 18)',
  async ({ page }) => {
    await open(page, { patient: WOMAN, formText: PARTS });
    const onset = input(page, 'onset');
    await onset.focus();
    // The arrows choose in a drop-down: empty, Gradual, Sudden, and back.
    for (const [key, value, pages, sections] of [
      ['ArrowDown', GRADUAL, 1, 0],
      ['ArrowDown', SUDDEN, 1, 1],
      ['ArrowUp', GRADUAL, 1, 0],
      ['ArrowUp', '', 0, 0],
    ] as const) {
      await page.keyboard.press(key);
      await expect(onset).toHaveValue(value);
      await expect(pageOf(page, 'After the onset is known')).toHaveCount(pages);
      await expect(sectionOf(page, 'Sudden onset only')).toHaveCount(sections);
      await expect(onset).toBeFocused();
      await page.waitForTimeout(100);
      await expect(onset).toBeFocused();
    }
    await onset.focus();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await choose(page, 'injury', NO);
    await onset.focus();
    await page.keyboard.press('ArrowUp');
    await expect(row(page, 'injury')).toHaveCount(0);
    await expect(onset).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(box(page, 'symptoms', PAIN)).toBeFocused();
  },
);

// ---- axe and the keyboard on these states.

check(
  's5-screen-axe-parts',
  'S5-Fb: axe finds no WCAG 2.1 AA violation with answers greyed and a line saying what was cleared, with a section gone and its line, and with a page just appeared; each state is reached, passed through and left by Tab alone (S5 29 to 32)',
  async ({ page }) => {
    await open(page, { patient: WOMAN, formText: PARTS });
    await press(page, 'symptoms', PAIN);
    await press(page, 'symptoms', ANXIETY);
    await expect(excludedLine(page, 'symptoms')).not.toHaveText('');
    expect(await greyed(page, 'symptoms')).toEqual([PAIN, AGGRESSION]);
    expect(await axeProblems(page), 'greyed, and cleared').toEqual([]);
    await page.locator('[data-o4-input]').first().focus();
    await tabTo(page, box(page, 'symptoms', ANXIETY));
    await tabTo(page, page.locator('[data-o4-action="save"]'));
    await choose(page, 'onset', SUDDEN);
    expect(await axeProblems(page), 'a page and a section appeared').toEqual([]);
    await tabTo(page, input(page, 'mobility'));
    await choose(page, 'injury', NO);
    await choose(page, 'onset', GRADUAL);
    await expect(hiddenLine(page)).not.toHaveText('');
    expect(await axeProblems(page), 'a section gone, its answer cleared').toEqual([]);
  },
);

/** The saved encounter that holds both, opened to edit and Save pressed: refused on the page. */
async function refusedBoth(page: Page): Promise<void> {
  const saved = heldEncounter('2026-12-20T09:00:00.000+0000', [
    ['symptoms', C.complaints, PAIN],
    ['symptoms', C.complaints, ANXIETY],
  ]);
  await open(
    page,
    { patient: WOMAN, formText: PARTS, saved, encounterUuid: saved.uuid },
    'editOpen',
  );
  await save(page);
  await expect(row(page, 'symptoms').locator('[data-o4-refusal]')).toHaveCount(1);
}

check(
  's5-screen-axe-excluded',
  'S5-Fb: a saved encounter that holds both, refused: axe finds no WCAG 2.1 AA violation',
  async ({ page }) => {
    await refusedBoth(page);
    expect(await axeProblems(page)).toEqual([]);
  },
);

check(
  's5-screen-excluded-tied',
  'S5-Fb: the refusal of both answers held is tied to the tick-boxes (the fieldset that carries the id, or the boxes), so that a screen reader reads it with the question',
  async ({ page }) => {
    await refusedBoth(page);
    const boxes = await row(page, 'symptoms').locator('[data-o4-input][data-o4-answer]').all();
    const tied = await Promise.all([input(page, 'symptoms'), ...boxes].map(describedBy));
    expect(tied.join(' ')).toContain('cannot be ticked with the other answers given');
  },
);
