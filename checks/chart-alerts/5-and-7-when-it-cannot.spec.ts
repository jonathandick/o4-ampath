// Scenarios 5 and 7 of docs/design/chart-from-the-replica.md, part 8: the stand-in not answering,
// no table, no visit. "Nothing could be worked out" never reads as "none", and nothing waits for
// ever.
import { expect, test } from '@playwright/test';
import { patient } from '../lib/backend.ts';
import { encounterRows, logIn, openEncounters, openFormsList, SLOW } from '../lib/site.ts';
import { named } from './pending.ts';
import { REPLICA, restartStandIn, STAND_IN, whileNoTable, whileService } from './replica.ts';
import {
  answered,
  expectNoNotice,
  expectNothingDrawn,
  expectOneNotice,
  goToChart,
  mustSpeakOfThisPatient,
  NONE,
  readable,
  saidInThePlace,
} from './screen.ts';
import { addressOf, ask, made, noVisit, remindersOf, whileOnAVisit } from './stand-in.ts';

/** A failure as AMPATH's server gives one: status 500, and nothing that reads as "none". */
async function expectFailure(uuid: string): Promise<void> {
  const said = await ask(addressOf(uuid));
  expect(said.status).toBe(500);
  expect(said.mark, 'it is the stand-in that says so').toBe('made-up data');
  expect(said.body.result?.reminders, 'a list of reminders').toBeUndefined();
  expect(said.text, 'no query is shown').not.toMatch(/\bselect\b[^"]*\bfrom\b/i);
}

// ---- Scenario 5. The stand-in is stopped.

test(
  ...named(
    'ca5-notice',
    'with the stand-in stopped A’s chart shows AMPATH’s module’s own notice, once, no reminder, and never "no reminder"',
  ),
  async ({ page, context }) => {
    test.setTimeout(180_000);
    await logIn(context);
    const { uuid } = await made('A');
    await whileService(STAND_IN, 'stopped', async () => {
      const asked = await goToChart(page, uuid);
      await expectOneNotice(page);
      await answered(page, asked, /^5\d\d$/);
      await expectNothingDrawn(page);
      expect(await readable(page)).not.toMatch(NONE);
    });
  },
);

test(
  ...named(
    'ca5-the-rest',
    'with the stand-in stopped the rest of the chart works: vitals, forms and visits',
  ),
  async ({ page, context }) => {
    test.setTimeout(180_000);
    await logIn(context);
    const { uuid } = await made('A');
    // The chart lists its forms only for a visit under way. That is so with or without the stand-in.
    await whileOnAVisit(uuid, () =>
      whileService(STAND_IN, 'stopped', async () => {
        await goToChart(page, uuid);
        await expectOneNotice(page);
        await expect(page.getByRole('main').first()).toContainText(/vitals/i, { timeout: SLOW });
        expect((await openFormsList(page)).length, 'forms offered').toBeGreaterThan(5);
        await goToChart(page, uuid);
        await openEncounters(page);
        await expect(encounterRows(page, 'POC Adult Return Visit Form').first()).toBeVisible({
          timeout: SLOW,
        });
      }),
    );
  },
);

// ---- Scenario 7. No table is not "no reminder"; and no visit is not a failure.

test(
  ...named(
    'ca7-no-table',
    'where no table was ever built every patient’s answer is a failure, soon, and not an empty list',
  ),
  async () => {
    const [a, njeri, wanjiru] = [await made('A'), await noVisit(), await patient('Wanjiru Sample')];
    await whileNoTable(async () => {
      for (const { uuid } of [a, njeri, wanjiru]) await expectFailure(uuid);
    });
    await remindersOf(a.uuid); // and it answers again as soon as there is a table
  },
);

test(
  ...named(
    'ca7-starts-without',
    'the stand-in starts where no table was ever built, and says so by failing each question',
  ),
  async () => {
    test.setTimeout(180_000);
    const { uuid } = await made('A');
    await whileNoTable(async () => {
      await restartStandIn();
      await expectFailure(uuid);
      await expectFailure(uuid);
    });
    await remindersOf(uuid);
  },
);

for (const [id, how, words] of [
  ['ca7-replica-stopped', 'stopped', 'with the replica stopped the stand-in says that it failed'],
  [
    'ca7-never-hangs',
    'held still',
    'with a replica that takes the question and never answers the stand-in still answers, and says that it failed',
  ],
] as const)
  test(...named(id, words), async () => {
    test.setTimeout(240_000);
    const { uuid } = await made('A');
    await remindersOf(uuid);
    await whileService(REPLICA, how, () => expectFailure(uuid));
    await remindersOf(uuid);
  });

test(
  ...named(
    'ca7-no-table-notice',
    'where no table was ever built any chart shows the module’s own notice, and no reminder',
  ),
  async ({ page, context }) => {
    await logIn(context);
    const patients = [await made('A'), await patient('Wanjiru Sample')];
    await whileNoTable(async () => {
      for (const { uuid } of patients) {
        const asked = await goToChart(page, uuid);
        await expectOneNotice(page);
        await answered(page, asked, /^500$/);
        await expectNothingDrawn(page);
        expect(await readable(page)).not.toMatch(NONE);
        page.removeAllListeners('response');
      }
    });
  },
);

test(
  ...named(
    'ca7-no-table-said',
    'where no table was ever built the place chosen says that no copy has been taken on this computer',
  ),
  async ({ page, context }) => {
    await logIn(context);
    const { uuid } = await made('A');
    await whileNoTable(async () => {
      await goToChart(page, uuid);
      const { words } = await saidInThePlace(page);
      expect(words).toMatch(/\bno copy of the record has been taken\b/i);
      expect(words).toMatch(/\bmade[- ]up\b/i);
    });
  },
);

test(
  ...named(
    'ca7-no-visit',
    'a patient with no HIV visit is answered with an empty list, as at AMPATH, and the answer says that the copy has no row',
  ),
  async () => {
    const { list, body, status } = await remindersOf((await noVisit()).uuid);
    expect(status).toBe(200);
    expect(list).toEqual([]);
    expect(body.o4?.basis?.rows).toBe(0);
    expect(body.o4?.basis?.state).toBe('no rows for this patient');
    expect(body.o4?.basis?.newestVisitInTable ?? null).toBeNull();
  },
);

test(
  ...named(
    'ca7-no-visit-chart',
    'the chart of a patient with no HIV visit has no line, no pop-up and no error notice',
  ),
  async ({ page, context }) => {
    await logIn(context);
    const asked = await goToChart(page, (await noVisit()).uuid);
    await answered(page, asked, /^200$/);
    await expectNothingDrawn(page);
    await expectNoNotice(page);
    expect(await readable(page)).not.toMatch(NONE);
  },
);

test(
  ...named(
    'ca7-no-visit-said',
    'the place chosen says of that patient that the copy has no HIV visit for them, and does not say it of A',
  ),
  async ({ page, context }) => {
    mustSpeakOfThisPatient();
    await logIn(context);
    const none = /\bno HIV visit\b/i;
    await goToChart(page, (await noVisit()).uuid);
    expect((await saidInThePlace(page)).words).toMatch(none);
    await goToChart(page, (await made('A')).uuid);
    expect((await saidInThePlace(page)).words).not.toMatch(none);
  },
);
