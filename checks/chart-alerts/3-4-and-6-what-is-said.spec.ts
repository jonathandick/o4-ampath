// Scenarios 3, 4 and 6 of docs/design/chart-from-the-replica.md, part 8: that the data is made up
// and the server a stand-in, how old the copy is, and that none of it is said among AMPATH's
// reminders. Where it is said was the owner's choice (choices.ts).
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { patient } from '../lib/backend.ts';
import { PEOPLE } from '../lib/people.ts';
import { root } from '../lib/repo.ts';
import { logIn } from '../lib/site.ts';
import { lineOf, readThePage } from '../lib/the-page.ts';
import { ALL_REMINDERS, CD4, CONTRACEPTION, expectedFor, LETTERS, TPT } from './ampath.ts';
import { WHERE_IT_IS_SAID, WORKED_OUT_HERE } from './choices.ts';
import { named } from './pending.ts';
import { whileCopyIs } from './replica.ts';
import {
  answered,
  expectLines,
  expectPopUps,
  goToChart,
  LINES,
  lookOf,
  POP_UPS,
  saidInThePlace,
  written,
} from './screen.ts';
import {
  addressOf,
  ask,
  drawn,
  made,
  NOBODY,
  noVisit,
  remindersOf,
  type Body,
} from './stand-in.ts';

type Basis = NonNullable<NonNullable<Body['o4']>['basis']>;
async function basisOf(uuid: string): Promise<Basis & { copyTakenAt: string }> {
  const basis = (await remindersOf(uuid)).body.o4?.basis;
  const { copyTakenAt = '' } = basis ?? {};
  // An instant and not a wall clock's time: it must mean the same in every browser.
  expect(copyTakenAt, 'when the copy was taken').toMatch(/T.*(Z|[+-]\d{2}:?\d{2})$/);
  return { ...basis, copyTakenAt };
}
/** The hour and minute of an instant, as the checks' browser (UTC) shows them. */
const clock = (instant: string): string => new Date(instant).toISOString().slice(11, 16);

// ---- Scenario 3. Every chart says what its reminders rest on, outside the reminders.

test(
  ...named(
    'ca3-basis',
    'every answer says from which table, from a copy taken when, built when, asked for which day',
  ),
  async () => {
    const a = await made('A');
    const { body } = await remindersOf(a.uuid, '2026-12-31');
    const basis = body.o4?.basis;
    expect(basis?.table).toBe('flat_hiv_summary_v15b');
    expect(basis?.dateAsked).toContain('2026-12-31');
    expect(basis?.rows).toBeGreaterThanOrEqual(1);
    expect(basis?.state).toMatch(/^(fresh|older than a day)$/);
    const { copyTakenAt } = await basisOf(a.uuid);
    const [copied, built] = [Date.parse(copyTakenAt), Date.parse(basis?.builtAt ?? '')];
    expect(built, 'the build ends after the copy was taken').toBeGreaterThan(copied);
    expect(copied, 'the copy is not of the future').toBeLessThanOrEqual(Date.now() + 60_000);
  },
);

test(
  ...named(
    'ca3-said',
    'the place chosen says, on charts with and without a line, that the data is made up, the server a stand-in, and when the copy was taken',
  ),
  async ({ page, context }) => {
    await logIn(context);
    for (const one of [await made('A'), await made('C'), await made('T'), await noVisit()]) {
      const { copyTakenAt } = await basisOf(one.uuid);
      await goToChart(page, one.uuid);
      const { words } = await saidInThePlace(page);
      expect(words, one.name).toMatch(/\bmade[- ]up\b/i);
      expect(words, one.name).toMatch(/\bstand-?in\b/i);
      expect(words, `${one.name}: when the copy was taken`).toContain(clock(copyTakenAt));
      page.removeAllListeners('response');
    }
  },
);

test(
  ...named(
    'ca3-not-a-reminder',
    'what is said there cannot be taken for a reminder: it is not among them, has no colour, no "x" and no pop-up',
  ),
  async ({ page, context }) => {
    await logIn(context);
    const { uuid } = await made('A');
    await goToChart(page, uuid);
    await expectPopUps(page, expectedFor('A'));
    await expectLines(page, expectedFor('A'));
    const said = await saidInThePlace(page);
    if (WHERE_IT_IS_SAID !== 'a grey line on the chart') return; // the bar and the page are the site's
    expect(said.controls, 'buttons in it').toBe(0);
    expect(said.words).not.toMatch(/\bx$/);
    for (const colour of [said.background, said.colour]) {
      const [r = 0, g = 0, b = 0] = (colour?.match(/\d+/g) ?? []).map(Number);
      expect(Math.max(r, g, b) - Math.min(r, g, b), `${String(colour)} is grey`).toBeLessThan(16);
    }
  },
);

test(
  ...named(
    'ca3-above',
    'the grey line stands once on the chart, above AMPATH’s lines, in plain words; only the age of an old copy is bold',
  ),
  async ({ page, context }) => {
    await logIn(context);
    const { uuid } = await made('A');
    const { state } = await basisOf(uuid);
    await goToChart(page, uuid);
    await expectLines(page, expectedFor('A'));
    const said = await saidInThePlace(page);
    if (WHERE_IT_IS_SAID !== 'a grey line on the chart') return; // the owner's other answers
    expect(said.times, 'how many times it is said').toBe(1);
    for (const r of expectedFor('A'))
      expect(said.bottom, `it ends above ${r.title}`).toBeLessThanOrEqual(
        ((await lookOf(page, LINES, r))?.box.top ?? 0) + 1,
      );
    if (state === 'fresh') expect(said.bold, 'bold words over a fresh copy').toBe('');
    else expect(said.bold, 'bold words over an old copy').toMatch(/\bdays? old\b/i);
  },
);

// ---- Scenario 4. Nobody could take the demonstration for AMPATH's server.

test(
  ...named(
    'ca4-nothing-of-ours',
    'whoever is asked for, every reminder is one of those worked out here, in AMPATH’s own words and with its source, and none is ours',
  ),
  async () => {
    const theirs = [TPT, CONTRACEPTION].filter((r) => WORKED_OUT_HERE.includes(r.title));
    const order = ALL_REMINDERS.map(([title]) => title);
    const patients = [
      ...(await Promise.all(LETTERS.map(made))),
      ...(await Promise.all(PEOPLE.map((p) => patient(p.name)))),
    ];
    let seen = 0;
    for (const one of patients) {
      const { list } = await remindersOf(one.uuid);
      for (const r of drawn(list)) expect(theirs, `${one.name}: ${r.title}`).toContainEqual(r);
      const places = list.map((r) => order.indexOf(r.title));
      expect(places, `${one.name}: AMPATH’s order, none twice`).toEqual(
        [...new Set(places)].sort((a, b) => a - b),
      );
      for (const r of list) {
        expect(r.o4?.ampath?.repository, r.title).toBe('AMPATH/etl-rest-server');
        expect(r.o4?.ampath?.commit, r.title).toMatch(/^e2db4e4/);
        expect(r.o4?.ampath?.file, r.title).toBe('service/patient-reminder.service.js');
      }
      seen += list.length;
    }
    expect(seen, 'reminders looked at').toBeGreaterThan(0);
  },
);

test(
  ...named('ca4-marked', 'every answer, a refusal too, is marked as a stand-in’s on made-up data'),
  async () => {
    const { uuid } = await made('A');
    const { body } = await remindersOf(uuid);
    expect(body.o4).toMatchObject({ standIn: true, data: 'made-up', notAmpath: true });
    expect([...(body.o4?.workedOutHere ?? [])].sort()).toEqual([...WORKED_OUT_HERE].sort());
    for (const [what, said] of [
      ['a success', await ask(addressOf(uuid))],
      ['not logged in', await ask(addressOf(uuid), null)],
      ['no such patient', await ask(addressOf(NOBODY))],
      ['no such day', await ask(addressOf(uuid, 'no-day'))],
      ['an address it does not know', await ask(`patient/${uuid}/clinical-notes`)],
    ] as const)
      expect(said.mark, what).toBe('made-up data');
  },
);

test(
  ...named(
    'ca4-withheld',
    'a reminder held back is named beside the answer with the reason, never among the reminders; and no query is shown',
  ),
  async () => {
    const titles = ALL_REMINDERS.map(([title]) => title);
    let held = 0;
    for (const letter of LETTERS) {
      const { list, body, text } = await remindersOf((await made(letter)).uuid);
      const withheld = body.o4?.withheld;
      expect(Array.isArray(withheld), `${letter}: a list, if an empty one`).toBe(true);
      for (const w of withheld ?? []) {
        expect(titles, letter).toContain(w.title);
        expect(WORKED_OUT_HERE, letter).not.toContain(w.title);
        expect(w.why.split(' ').length, `${letter}, ${w.title}: why`).toBeGreaterThan(4);
        expect(list.map((r) => r.title)).not.toContain(w.title);
        held++;
      }
      expect(Object.keys(body).sort(), 'the parts of an answer').toEqual(['o4', 'result']);
      expect(text, letter).not.toMatch(/\bselect\b[^"]*\bfrom\b/i);
    }
    // Which patient it is follows a known fault, so only that there is one is held (checks.md).
    expect(held, 'patients for whom AMPATH’s program gave one that is held back').toBeGreaterThan(
      0,
    );
  },
);

test(
  ...named(
    'ca4-what-this-is',
    'the "What this is" page lists which of AMPATH’s 25 are worked out here, which are not and why, and what a chart without a line means',
  ),
  async ({ page }) => {
    test.setTimeout(120_000);
    const read = await readThePage(page);
    const wrong: string[] = [];
    for (const [title] of ALL_REMINDERS) {
      const line = lineOf(read, title);
      const here = WORKED_OUT_HERE.includes(title);
      if (!line) wrong.push(`${title}: not on the page`);
      else if (/withheld|not worked out/i.test(line.under) === here)
        wrong.push(
          `${title}: ${here ? 'is worked out here' : 'is not'}, and the page says otherwise`,
        );
      else if (!here && line.under.replace(title, '').trim().split(' ').length < 6)
        wrong.push(`${title}: held back with no reason`);
    }
    expect(wrong).toEqual([]);
    expect(
      lineOf(read, CD4.title)?.words.length,
      'CD4 Reminder has a reason of its own',
    ).toBeGreaterThan(40);
    expect(read.words).toMatch(
      /\bstand-?in\b[^.]*\bmade[- ]up\b|\bmade[- ]up\b[^.]*\bstand-?in\b/i,
    );
    expect(read.words).toMatch(
      /without a (line|reminder)[^.]*\bnot\b[^.]*\bAMPATH\b[^.]*\bempty\b/i,
    );
  },
);

test(
  ...named(
    'ca4-copied-files',
    'AMPATH’s three files are kept as copied: each with its fingerprint, repository and commit, and AMPATH’s words in them',
  ),
  () => {
    const kept = (file: string): Buffer =>
      readFileSync(path.join(root, 'etl-stand-in/ampath', file));
    const source = kept('SOURCE.md').toString('utf8');
    expect(source).toContain('AMPATH/etl-rest-server');
    expect(source).toContain('e2db4e4');
    expect(source).toMatch(/changed: nothing/i);
    for (const file of [
      'patient-reminder.service.js',
      'clinical-reminder-report.json',
      'labs-and-imaging-dataset-base.json',
    ]) {
      const line = source.split('\n').find((l) => l.includes(file) && /[0-9a-f]{64}/.test(l));
      expect(line, `${file} has a line with its SHA-256`).toBeDefined();
      expect(line).toContain(createHash('sha256').update(kept(file)).digest('hex'));
    }
    // A sentence that the program joins from pieces is read as one.
    const program = kept('patient-reminder.service.js')
      .toString('utf8')
      .replace(/['"`]\s*\+\s*['"`]/g, '')
      .replace(/\s+/g, ' ');
    for (const r of [TPT, CONTRACEPTION]) {
      expect(program).toContain(r.title);
      expect(program).toContain(r.message);
    }
  },
);

// ---- Scenario 6. An old copy is said in stronger words, in the place chosen, and nowhere else.

test(
  ...named(
    'ca6-same-reminders',
    'from a copy three days old A, C and T are given the same as from a new one, and the answer says that it is old',
  ),
  async () => {
    const { copyTakenAt } = await basisOf((await made('A')).uuid);
    await whileCopyIs(72.2, copyTakenAt, async () => {
      for (const letter of ['A', 'C', 'T']) {
        const { list, body } = await remindersOf((await made(letter)).uuid);
        expect(drawn(list), letter).toEqual(expectedFor(letter));
        expect(body.o4?.basis?.state, letter).toBe('older than a day');
      }
    });
  },
);

test(
  ...named('ca6-a-day', 'a copy of 23 hours is fresh and one of 25 hours is older than a day'),
  async () => {
    const { uuid } = await made('A');
    const { copyTakenAt } = await basisOf(uuid);
    for (const [hours, state] of [
      [23, 'fresh'],
      [25, 'older than a day'],
    ] as const)
      await whileCopyIs(hours, copyTakenAt, async () => {
        expect((await basisOf(uuid)).state, `${String(hours)} hours old`).toBe(state);
      });
  },
);

test(
  ...named(
    'ca6-said',
    'with a copy three days old the place chosen says so, and that what was saved since is not counted; AMPATH’s lines are as before',
  ),
  async ({ page, context }) => {
    await logIn(context);
    const { uuid } = await made('A');
    const { copyTakenAt } = await basisOf(uuid);
    await whileCopyIs(72.2, copyTakenAt, async () => {
      const asked = await goToChart(page, uuid);
      await expectPopUps(page, expectedFor('A'));
      await expectLines(page, expectedFor('A'));
      await answered(page, asked, /^200$/);
      expect(await written(page, LINES)).not.toMatch(/\bold\b|\bcopy\b/i);
      expect(await written(page, POP_UPS)).not.toMatch(/\bold\b|\bcopy\b/i);
      const { words } = await saidInThePlace(page);
      expect(words).toMatch(/\b(3|three) days\b/i);
      expect(words).toMatch(/\bsaved since\b[^.]*\bnot counted\b/i);
    });
  },
);
