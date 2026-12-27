// Scenarios 1 and 2 of docs/design/chart-from-the-replica.md, part 8: AMPATH's own reminders, in
// AMPATH's words, order and colours, for this patient and from this patient's rows alone.
import { readdirSync } from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { patient } from '../lib/backend.ts';
import { dayOf, PEOPLE } from '../lib/people.ts';
import { root } from '../lib/repo.ts';
import { logIn, SLOW } from '../lib/site.ts';
import {
  ALL_REMINDERS,
  COLOURS,
  CONTRACEPTION,
  expectedFor,
  here,
  LETTERS,
  TPT,
  type Reminder,
} from './ampath.ts';
import { named } from './pending.ts';
import { setOn, whileChanged } from './replica.ts';
import {
  answered,
  askedOfTheStandIn,
  expectLines,
  expectNoNotice,
  expectNothingDrawn,
  expectPopUps,
  goToChart,
  LINES,
  lookOf,
  NONE,
  POP_UPS,
  readable,
  seenAs,
  written,
} from './screen.ts';
import { day, drawn, made, newestDay, remindersOf } from './stand-in.ts';

const listOf = async (letter: string, date?: string): Promise<Reminder[]> =>
  drawn((await remindersOf((await made(letter)).uuid, date)).list);

// ---- Scenario 1. Patient A: two lines, the same two pop-ups, and not a word added.

test(
  ...named(
    'ca1-answer',
    'patient A is given AMPATH’s reminders word for word, type for type, in AMPATH’s order',
  ),
  async () => {
    const a = await made('A');
    expect([a.gender, a.age], 'A is a woman of 39').toEqual(['F', 39]);
    const { list, body } = await remindersOf(a.uuid);
    expect(drawn(list)).toEqual(expectedFor('A'));
    expect(body.result?.person_uuid).toBe(a.uuid);
    expect(typeof body.result?.person_id).toBe('number');
    for (const r of list) expect(r.display, r.title).toEqual({ banner: true, toast: true });
  },
);

test(
  ...named(
    'ca1-lines',
    'on A’s chart the lines read as AMPATH wrote them, in its order, in view near the top',
  ),
  async ({ page, context }) => {
    await logIn(context);
    const { uuid } = await made('A');
    const asked = await goToChart(page, uuid);
    await expectLines(page, expectedFor('A'));
    await answered(page, asked, /^200$/);
    expect(await written(page, LINES), 'still, once all is drawn').not.toBe('');
    for (const r of expectedFor('A')) {
      const look = await lookOf(page, LINES, r);
      expect(look?.box.top, `${r.title} is in the upper half`).toBeLessThan(500);
      expect(look?.box.top).toBeGreaterThanOrEqual(0);
    }
    // Part 2: on the site's own address, with the browser's own date, and nowhere else.
    const date = await page.evaluate(() => new Date().toLocaleDateString('en-CA'));
    for (const { url } of asked) expect(url).toBe(askedOfTheStandIn(uuid, date));
    expect(await readable(page)).not.toMatch(NONE);
    await expectNoNotice(page);
  },
);

test(
  ...named(
    'ca1-pop-ups',
    'the same reminders pop up at the bottom right and go by themselves; the lines stay',
  ),
  async ({ page, context }) => {
    await logIn(context);
    const { uuid } = await made('A');
    await goToChart(page, uuid);
    await expectPopUps(page, expectedFor('A'));
    const size = page.viewportSize() ?? { width: 0, height: 0 };
    for (const r of expectedFor('A')) {
      const box = (await lookOf(page, POP_UPS, r))?.box;
      expect(box?.right, `${r.title} is at the right`).toBeGreaterThan(size.width - 60);
      expect(box?.right).toBeLessThanOrEqual(size.width);
      expect(box?.top, `${r.title} is in the lower half`).toBeGreaterThan(size.height / 2);
      expect(box?.bottom).toBeLessThanOrEqual(size.height);
    }
    await expect
      .poll(() => written(page, POP_UPS), { message: 'the pop-ups have gone', timeout: 20_000 })
      .toBe('');
    await expectLines(page, expectedFor('A'));
  },
);

test(
  ...named('ca1-colours', 'each line and each pop-up is in the colours of AMPATH’s module'),
  async ({ page, context }) => {
    await logIn(context);
    const { uuid } = await made('A');
    await goToChart(page, uuid);
    await expectPopUps(page, expectedFor('A'));
    const popUps = await Promise.all(expectedFor('A').map((r) => lookOf(page, POP_UPS, r)));
    await expectLines(page, expectedFor('A'));
    for (const [i, r] of expectedFor('A').entries()) {
      const wanted = COLOURS[r.type];
      const line = await lookOf(page, LINES, r);
      for (const [what, look, [background, words]] of [
        ['line', line, wanted?.line ?? ['', '']],
        ['pop-up', popUps[i], wanted?.popUp ?? ['', '']],
      ] as const)
        expect(
          [look?.background, look?.title, look?.message],
          `the ${what} of ${r.title}: background, title, message`,
        ).toEqual([seenAs(background), seenAs(words), seenAs(words)]);
    }
  },
);

test(
  ...named('ca1-close', 'the "x" of a line closes that line and leaves the others'),
  async ({ page, context }) => {
    await logIn(context);
    const { uuid } = await made('A');
    await goToChart(page, uuid);
    await expectLines(page, expectedFor('A'));
    await page.locator(LINES).getByText('x', { exact: true }).first().click();
    await expectLines(page, expectedFor('A').slice(1));
  },
);

// ---- Scenario 2. The neighbours differ as AMPATH's rules say, on any day.

test(
  ...named(
    'ca2-neighbours',
    'C, a man, and H, who is pregnant, are given the red reminder and not the blue one',
  ),
  async () => {
    const [c, h] = [await made('C'), await made('H')];
    expect([c.gender, c.age], 'C is a man of 45').toEqual(['M', 45]);
    expect([h.gender, h.age], 'H is a woman of 31').toEqual(['F', 31]);
    expect(await listOf('C')).toEqual(expectedFor('C'));
    expect(await listOf('H')).toEqual(expectedFor('H'));
  },
);

test(
  ...named(
    'ca2-T',
    'T, a man of 30 who has begun TPT, is given none, although the copy holds his visit',
  ),
  async () => {
    const t = await made('T');
    expect([t.gender, t.age], 'T is a man of 30').toEqual(['M', 30]);
    const { list, body } = await remindersOf(t.uuid);
    expect(list).toEqual([]);
    expect(body.o4?.basis?.rows, 'rows the copy holds for him').toBeGreaterThanOrEqual(1);
    expect(body.o4?.basis?.state).not.toBe('no rows for this patient');
  },
);

test(
  ...named(
    'ca2-the-rest',
    'every other made-up patient of the page is given what AMPATH’s two rules say',
  ),
  async () => {
    const wrong: string[] = [];
    for (const letter of LETTERS.filter((l) => !'ACHT'.includes(l))) {
      const [got, wanted] = [await listOf(letter), expectedFor(letter)];
      if (JSON.stringify(got) !== JSON.stringify(wanted))
        wrong.push(
          `${letter}: ${got.map((r) => r.title).join(', ') || 'none'}, not ${wanted.map((r) => r.title).join(', ') || 'none'}`,
        );
    }
    expect(wrong).toEqual([]);
  },
);

for (const [id, letters, words] of [
  ['ca2-lines-C-H', ['C', 'H'], 'C’s chart and H’s have the red line and pop-up and no blue one'],
  [
    'ca2-lines-T',
    ['T'],
    'T’s chart has no line, no pop-up and no notice, and nothing says "no reminder"',
  ],
] as const)
  test(...named(id, words), async ({ page, context }) => {
    await logIn(context);
    for (const letter of letters) {
      const { uuid } = await made(letter);
      const asked = await goToChart(page, uuid);
      if (expectedFor(letter).length > 0) await expectPopUps(page, expectedFor(letter));
      await answered(page, asked, /^200$/);
      await expect(page.getByRole('button', { name: 'Clinical forms' }).first()).toBeVisible({
        timeout: SLOW,
      });
      await expectLines(page, expectedFor(letter));
      if (expectedFor(letter).length === 0) await expectNothingDrawn(page);
      await expectNoNotice(page);
      expect(await readable(page)).not.toMatch(NONE);
      page.removeAllListeners('response');
    }
  });

test(
  ...named(
    'ca2-any-day',
    'A, C, H and T are given the same whichever later day the chart is opened, and nothing for a day before their first visit',
  ),
  async () => {
    for (const letter of ['A', 'C', 'H', 'T']) {
      for (const from of [0, 1, 31, 200])
        expect(await listOf(letter, day(from)), `${letter}, ${String(from)} days on`).toEqual(
          expectedFor(letter),
        );
      expect(await listOf(letter, '2001-01-01'), `${letter}, long before`).toEqual([]);
    }
  },
);

test(
  ...named(
    'ca2-by-the-rule',
    'the blue reminder goes when A’s own visit says she is pregnant, means to be, or has a method; not when it says "none"',
  ),
  async () => {
    const { uuid } = await made('A');
    const blue = async () => (await listOf('A')).some((r) => r.title === CONTRACEPTION.title);
    const wanted = here([CONTRACEPTION]).length === 1;
    await whileChanged(async () => {
      const clean =
        'is_pregnant = null, with_pregnancy_intentions = null, contraceptive_method = null';
      expect(await blue()).toBe(wanted);
      for (const [column, value, shown] of [
        ['is_pregnant', '1', false],
        ['with_pregnancy_intentions', '1', false],
        ['contraceptive_method', '5279', false],
        ['contraceptive_method', '10817', false],
        ['contraceptive_method', '1107', true], // "none"
      ] as const) {
        setOn({ of: uuid }, `${column} = ${value}`);
        expect(await blue(), `${column} is ${value}`).toBe(shown && wanted);
        setOn({ of: uuid }, clean);
      }
    });
  },
);

test(
  ...named(
    'ca2-guard',
    'a patient on TPT whose start date was lost is not told to begin; nothing else changes and nothing is said',
  ),
  async () => {
    const { uuid } = await made('A');
    await whileChanged(async () => {
      setOn({ of: uuid }, 'on_ipt = 1, ipt_start_date = null');
      expect(await listOf('A'), 'on_ipt 1 and no start').toEqual(
        expectedFor('A').filter((r) => r.title !== TPT.title),
      );
      setOn({ of: uuid }, 'on_ipt = 0');
      expect(await listOf('A'), 'not on TPT, and no start').toEqual(expectedFor('A'));
    });
  },
);

test(
  ...named(
    'ca2-hidden-status',
    'nothing is shown for AMPATH’s seven care statuses, as an empty list; another status hides nothing',
  ),
  async () => {
    const { uuid } = await made('A');
    await whileChanged(async () => {
      for (const status of [10502, 1287, 9068, 1593, 159, 5622, 9083]) {
        setOn({ of: uuid }, `patient_care_status = ${String(status)}`);
        expect(await listOf('A'), `care status ${String(status)}`).toEqual([]);
      }
      setOn({ of: uuid }, 'patient_care_status = 6101');
      expect(await listOf('A'), 'care status 6101').toEqual(expectedFor('A'));
    });
  },
);

// ---- No reminder from another patient's row (the fault read in AMPATH's cervical screening query).

test(
  ...named(
    'ca2-others-rows',
    'what everybody else’s rows say changes nothing for A; what A’s say changes nothing for anybody else',
  ),
  async () => {
    const { uuid } = await made('A');
    const begun =
      "is_pregnant = 1, contraceptive_method = 5279, on_ipt = 1, ipt_start_date = '2020-01-01'";
    await whileChanged(async () => {
      setOn({ notOf: uuid }, begun);
      expect(await listOf('B'), 'the change is seen: B has nothing now').toEqual([]);
      expect(await listOf('A')).toEqual(expectedFor('A'));
    });
    await whileChanged(async () => {
      setOn({ of: uuid }, begun);
      expect(await listOf('A'), 'the change is seen: A has nothing now').toEqual([]);
      for (const letter of ['B', 'C', 'E', 'T'])
        expect(await listOf(letter), letter).toEqual(expectedFor(letter));
    });
  },
);

test(
  ...named(
    'ca2-all-at-once',
    'with every chart opened at the same moment each patient is given their own',
  ),
  async () => {
    const everybody = await Promise.all(
      LETTERS.map(async (letter) => ({ letter, ...(await made(letter)) })),
    );
    await remindersOf(everybody[0]?.uuid ?? ''); // logged in once, before the crowd
    const answers = await Promise.all(
      [...everybody, ...everybody, ...everybody].map(async ({ letter, uuid }) => ({
        letter,
        uuid,
        said: await remindersOf(uuid),
      })),
    );
    for (const { letter, uuid, said } of answers) {
      expect(drawn(said.list), letter).toEqual(expectedFor(letter));
      if (said.list.length > 0) expect(said.body.result?.person_uuid, letter).toBe(uuid);
    }
  },
);

test(
  ...named(
    'ca2-own-evidence',
    'the visit an answer rests on, and each fact given beside a reminder, is of this patient’s own newest visit',
  ),
  async () => {
    const patients = [
      ...(await Promise.all(['A', 'C', 'H', 'I'].map(made))),
      ...(await Promise.all(PEOPLE.filter((p) => p.visits > 0).map((p) => patient(p.name)))),
    ];
    for (const one of patients) {
      const { list, body } = await remindersOf(one.uuid);
      const basis = body.o4?.basis;
      const newest = await newestDay(one.uuid, basis?.copyTakenAt ?? '');
      expect(newest, `${one.name} has a visit in the record`).toBeDefined();
      expect(dayOf(basis?.newestVisitInTable ?? ''), one.name).toBe(newest);
      for (const r of list) {
        // A fact of the person, such as the birth date, has no visit; the others name theirs.
        const facts = (r.o4?.facts ?? []).filter((f) => Boolean(f.visitDate));
        expect(facts.length, `${one.name}, ${r.title}: facts of a visit`).toBeGreaterThan(0);
        for (const f of facts)
          expect(dayOf(f.visitDate ?? ''), `${one.name}, ${r.title}, ${f.column ?? ''}`).toBe(
            newest,
          );
      }
    }
  },
);

test(
  ...named(
    'ca2-no-cervical',
    'the reminder worked out from any patient’s row is given to nobody, and its program is not kept here',
  ),
  async () => {
    const cervical = ALL_REMINDERS[16]?.[0] ?? '';
    expect(cervical).toMatch(/^Cervical/);
    for (const letter of LETTERS) {
      const { list, body } = await remindersOf((await made(letter)).uuid);
      expect(list.map((r) => r.title)).not.toContain(cervical);
      expect(body.o4?.workedOutHere).not.toContain(cervical);
    }
    const kept = readdirSync(path.join(root, 'etl-stand-in/ampath'));
    expect(kept.filter((f) => /cervical/i.test(f))).toEqual([]);
  },
);
