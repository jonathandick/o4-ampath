// Sprint 9 on the screen: the box for a time of day, a phone number, ids of any shape, and the
// orthopaedic form's rows with their diagnoses (specs/o4-forms-s9-amendment.md, rows S9-Fb, Fd, Hb, Hc,
// Pa and Pg; the mockups S9 102 and 104). Written from those, section 22e of
// the design note and AMPATH's own form files alone; the screen's code is not
// read. That a time is held and told as saved by a real server is the backend suite's. Every person is
// made up.
import { expect, test, type Page } from '@playwright/test';
import type { Json } from '../support/made-up.js';
import { sentEdit } from '../support/s6.js';
import { give, heldNow, openSaved, refusal, save, sentObs, state } from '../support/s7.js';
import { addRow, at } from '../support/s8.js';
import {
  NCD,
  ORTHOPAEDIC,
  SIGN_IN,
  ampath,
  answerOf,
  asked,
  conceptsNamed,
  nine,
  outcome,
  questionOf,
  questionsIn,
  typeOver,
} from '../support/s9.js';
import {
  PIECE,
  axeProblems,
  calls,
  input,
  open,
  row,
  sentPlan,
  titled,
  typeInto,
} from '../support/screen.js';

/** One check, by its id, declared here so that the runner names this file. */
function check(id: string, words: string, body: (args: { page: Page }) => Promise<void>): void {
  test(titled(id, words), PIECE, body);
}

// ---- A time of day (S9 102).

const TIME = 'anesthesiaDateTime';
const TIME_CONCEPT = questionOf(SIGN_IN, TIME).questionOptions.concept ?? '';
const NOT_A_TIME = 'Enter a time from 00:00 to 23:59, for example 14:05.';
const clock = (value: unknown): string => /(\d\d:\d\d)/.exec(String(value))?.[1] ?? '';

check(
  's9-screen-Fb',
  'S9-Fb: the surgical checklist (sign in) with "Sign in time" 10:30, saved on a server that gives it back with a meaningless day before it: told as saved; opened to edit, the box holds 10:30 and no day is shown; Save with nothing changed sends nothing; 11:15 sends that one answer in the place of the old one, and the line says "10:30 to 11:15"; axe clean (S9 102; planted fault 10)',
  async ({ page }) => {
    const setup = nine(SIGN_IN, { serverTimes: true });
    await open(page, setup);
    await input(page, TIME).fill('10:30');
    await input(page, TIME).blur();
    await expect(refusal(page, TIME)).toHaveCount(0);
    expect(await axeProblems(page)).toEqual([]);
    await save(page);
    await state(page, 'saved');
    const sent = (await sentObs(page)).filter((o) => o.concept === TIME_CONCEPT);
    expect(sent.map((o) => clock(o.value))).toEqual(['10:30']);
    const held = await heldNow(page);
    const old = (held['observations'] as Json[]).find((o) => o['concept'] === TIME_CONCEPT);
    expect(old?.['value']).toBe('1970-01-01T10:30:00.000+0000');

    const same = await openSaved(page, setup, held);
    await expect(input(same, TIME)).toHaveValue('10:30');
    await expect(same.locator('[data-o4-form]')).not.toContainText(/1970/);
    await save(same);
    await state(same, 'nothingChanged');
    expect(await calls(same, 'editEncounter')).toEqual([]);

    const after = structuredClone(held);
    for (const o of after['observations'] as Json[])
      if (o['concept'] === TIME_CONCEPT) {
        o['value'] = '1970-01-01T11:15:00.000+0000';
        o['uuid'] = 'the-new-time';
      }
    const edit = await openSaved(page, setup, held, { savedAfterEdit: after });
    await input(edit, TIME).fill('11:15');
    await input(edit, TIME).blur();
    await save(edit);
    await state(edit, 'editSaved');
    const written = JSON.stringify(await sentEdit(edit));
    expect(written).toContain('11:15');
    expect(written).toContain(String(old?.['uuid']));
    await expect(outcome(edit)).toContainText('1 answer changed: Sign in time');
    await expect(outcome(edit)).toContainText('10:30 to 11:15');
  },
);

check(
  's9-screen-Fd',
  `S9-Fd: 25:10, 24:00, "half past" and a time half typed, each typed key by key: refused at the question, "${NOT_A_TIME}", and Save sends nothing; then 14:05 is taken; axe clean (S9 102; planted fault 12)`,
  async ({ page }) => {
    await open(page, nine(SIGN_IN, { serverTimes: true }));
    for (const typed of ['25:10', '24:00', 'half past', '10']) {
      await typeOver(page, input(page, TIME), typed);
      await save(page);
      await expect(refusal(page, TIME), typed).toContainText(NOT_A_TIME);
      expect(await calls(page, 'createEncounter'), typed).toEqual([]);
    }
    expect(await axeProblems(page)).toEqual([]);
    await input(page, TIME).fill('14:05');
    await input(page, TIME).blur();
    await expect(refusal(page, TIME)).toHaveCount(0);
    await save(page);
    await state(page, 'saved');
    expect(
      (await sentObs(page)).filter((o) => o.concept === TIME_CONCEPT).map((o) => clock(o.value)),
    ).toEqual(['14:05']);
  },
);

// ---- A phone number, by a pattern the form writes (S9 104).

const PHONE = 'treatmentSupportedNumber';
const NOT_A_PHONE = 'Enter a valid phone number, with an optional country code.';

check(
  's9-screen-Hb',
  `S9-Hb, S9-Hc: NCD encounter v1.1 opens; in the kinds of visit in which the form asks for a treatment supporter, one is named: "+254 700 000 000" and "0700000000" are taken; "07 call me", "12345" and "call 0700000000 now" are refused at the question, "${NOT_A_PHONE}"; emptied, it is not refused; on a revisit, where the form hides it, it is not asked; axe clean (S9 104; planted fault 19)`,
  async ({ page }) => {
    // The row says "a return visit"; the form's own rule hides the question on "Revisit" and asks it
    // on "New" and "Transfer in" (README, "Sprint 9").
    await open(page, nine(NCD));
    await expect(row(page, PHONE)).toHaveCount(0);
    await input(page, 'visitType').selectOption(answerOf(NCD, 'visitType', 'New'));
    await typeInto(page, 'tSupporterNames', 'Synthetic Supporter 001');
    const box = input(page, PHONE);
    for (const typed of ['+254 700 000 000', '0700000000']) {
      await typeOver(page, box, typed);
      await expect(box).toHaveValue(typed);
      await expect(refusal(page, PHONE), typed).toHaveCount(0);
    }
    for (const typed of ['07 call me', '12345', 'call 0700000000 now']) {
      await typeOver(page, box, typed);
      await expect(refusal(page, PHONE), typed).toContainText(NOT_A_PHONE);
    }
    expect(await axeProblems(page)).toEqual([]);
    await typeOver(page, box, '');
    await expect(refusal(page, PHONE)).toHaveCount(0);
    await input(page, 'visitType').selectOption(answerOf(NCD, 'visitType', 'Revisit'));
    await expect(row(page, PHONE)).toHaveCount(0);
  },
);

// ---- Ids of any shape.

for (const [id, file] of [
  ['mental-health', 'poc mental health treatment form v1.0.json'],
  ['newborn', 'poc newborn admission form v1.0.json'],
] as const)
  check(
    `s9-screen-Pa-${id}`,
    `S9-Pa: ${file.slice(4, -5)}, the server holding its concepts: it opens; the dictionary was asked for exactly the concepts the core says the form names, as the form writes them, those inside rules too, and every concept written in the file’s questions and answers is among them (planted fault 24)`,
    async ({ page }) => {
      const text = ampath(file);
      await open(page, nine(text));
      const written = questionsIn(JSON.parse(text)).flatMap((q) => [
        q.questionOptions.concept,
        ...(q.questionOptions.answers ?? []).map((a) => a.concept),
      ]);
      const ids = [...new Set(written.filter((c): c is string => Boolean(c)))];
      const got = await asked(page);
      expect(ids.filter((c) => c.length !== 36).length, 'some are not 36 long').toBeGreaterThan(0);
      expect(ids.filter((c) => !got.includes(c))).toEqual([]);
      expect([...got].sort()).toEqual([...(await conceptsNamed(page, text))].sort());
    },
  );

// ---- The orthopaedic form's rows, each with its own diagnoses.

const ROWS = 'rangeAssessment';
const IMPRESSION = 'clinicalDiagnosisId';
const SPRAINS = ['ankle', 'wrist', 'knee', 'shoulder'].map((part, i) => ({
  uuid: `7e000000-0000-4000-8000-00000000091${String(i)}`,
  display: `Sprain of the ${part}`,
}));
const [ANKLE, WRIST, KNEE] = SPRAINS as [
  (typeof SPRAINS)[number],
  (typeof SPRAINS)[number],
  (typeof SPRAINS)[number],
];

check(
  's9-screen-Pg',
  'S9-Pg: orthopaedic clinic v1.0 as AMPATH wrote it opens; two rows of the range of motion, the first with two impressions and the second with one, saved: each diagnosis is sent once, with its row; opened to edit from a server that gives them in another order, each row shows its own, in the order entered; the first row’s first removed: that one alone is struck out, and nothing else is written (planted fault 28)',
  async ({ page }) => {
    const setup = nine(ORTHOPAEDIC, {
      diagnoses: SPRAINS,
      names: Object.fromEntries(SPRAINS.map((d) => [d.uuid, d.display])),
    });
    await open(page, setup);
    const required = questionsIn(JSON.parse(ORTHOPAEDIC)).filter(
      (q) => String(q['required']) === 'true' && q['type'] === 'obs',
    );
    for (const q of required) {
      const r = row(page, q.id ?? '');
      if ((await r.count()) === 0) continue;
      const [first] = q.questionOptions.answers ?? [];
      await give(page, q.id ?? '', first?.concept ?? 7);
    }
    const under = (p: Page, n: number) =>
      at(p, `${IMPRESSION}#${String(n)}`).locator('[data-o4-chosen-name]');
    const add = async (n: number, what: { uuid: string; display: string }): Promise<void> => {
      const address = `${IMPRESSION}#${String(n)}`;
      await input(page, address).focus();
      await page.keyboard.press('ControlOrMeta+A');
      await page.keyboard.press('Backspace');
      await page.keyboard.type(what.display);
      await at(page, address).locator(`[data-o4-result="${what.uuid}"]`).focus();
      await page.keyboard.press('Enter');
    };
    for (const n of [0, 1])
      if ((await at(page, `${IMPRESSION}#${String(n)}`).count()) === 0) await addRow(page, ROWS);
    await add(0, WRIST);
    await add(0, ANKLE);
    await add(1, KNEE);
    await expect(under(page, 0)).toHaveText([WRIST.display, ANKLE.display]);
    await expect(under(page, 1)).toHaveText([KNEE.display]);
    await save(page);
    await state(page, 'saved');
    const sent = ((await sentPlan(page))?.['diagnoses'] ?? []) as {
      path: string;
      concept: string;
    }[];
    expect(sent.map((d) => d.concept)).toEqual([WRIST.uuid, ANKLE.uuid, KNEE.uuid]);
    expect(sent[0]?.path).toBe(sent[1]?.path);
    expect(sent[2]?.path).not.toBe(sent[0]?.path);

    // As the server holds them: under version 7 ids made one after another, which carry the order
    // where a question holds more than one (section 22b), and given in another order.
    const held = await heldNow(page);
    const diagnoses = (held['diagnoses'] as Json[]).map((d, i) => ({
      ...d,
      uuid: `0198d000-000${String(i)}-7000-8000-00000000000${String(9 - i)}`,
    }));
    const saved = { ...held, diagnoses: [...diagnoses].reverse() };
    const edit = await openSaved(page, setup, saved);
    await expect(under(edit, 0)).toHaveText([WRIST.display, ANKLE.display]);
    await expect(under(edit, 1)).toHaveText([KNEE.display]);
    await at(edit, `${IMPRESSION}#0`)
      .locator(`[data-o4-chosen="${WRIST.uuid}"] [data-o4-action="removeChosen"]`)
      .click();
    await expect(under(edit, 0)).toHaveText([ANKLE.display]);
    await expect(under(edit, 1)).toHaveText([KNEE.display]);
    await save(edit);
    await expect.poll(async () => (await calls(edit, 'editEncounter')).length).toBe(1);
    const written = (await sentEdit(edit)) as unknown as {
      diagnoses: { void: { uuid: string }[]; add: unknown[] };
      void: unknown[];
      replace?: unknown[];
      add?: unknown[];
    };
    expect(written.diagnoses.void.map((d) => d.uuid)).toEqual([diagnoses[0]?.uuid]);
    expect(written.diagnoses.add).toEqual([]);
    expect([written.void, written.replace ?? [], written.add ?? []]).toEqual([[], [], []]);
  },
);
