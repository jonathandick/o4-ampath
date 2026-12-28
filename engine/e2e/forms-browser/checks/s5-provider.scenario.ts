// The provider changed in an edit, in the browser on the Docker backend (specs/o4-forms-s5-
// amendment.md, S5-P1 to P4; mockups S5 42 and S4 27; the project owner's fourth answer, part 0a).
// Case 1 of triage, saved and opened again from O3's chart. Written by session 5E-2 from the
// amendment, its mockups and section 16 of the design note; the screen's code was not read. Every
// patient is made up and removed. What the banner says when only the provider changed is not stated,
// so only the state `editSaved` is held.
import { expect, test, type Page } from '@playwright/test';
import {
  PIECE,
  action,
  banner,
  browserDay,
  caseSteps,
  countWrites,
  encountersOf,
  expectState,
  fillSteps,
  heldProviders,
  input,
  login,
  obsIds,
  openEdit,
  openTriage,
  otherProvider,
  panel,
  picture,
  row,
  setAnswer,
  titled,
  withCase,
} from '../support/site.js';

test.beforeEach(async ({ context }) => {
  await login(context);
});

async function saveCase1(page: Page, patient: string): Promise<void> {
  await openTriage(page, patient);
  await fillSteps(page, caseSteps('1'));
  await action(page, 'save').click();
  await expectState(page, 'saved');
  await expect(panel(page)).toHaveCount(0, { timeout: 15_000 });
}
async function openAgain(page: Page, patient: string): Promise<void> {
  await openEdit(page, patient);
  await expectState(page, 'editOpen');
}
const provider = (page: Page) => input(page, 'encProvider');

test(
  titled(
    's5-browser-P1-provider',
    'S5-P1: a saved triage, the provider changed and nothing else: beside it who it was and that no answer is changed by it; saved with one write; the new provider alone; every observation keeps its identity (S5 42)',
  ),
  PIECE,
  async ({ page }) => {
    await withCase('1', async (made) => {
      await saveCase1(page, made.patient);
      await openAgain(page, made.patient);
      const was = await provider(page).inputValue();
      const name = ((await provider(page).locator('option:checked').textContent()) ?? '').trim();
      expect(name).not.toBe('');
      expect(await heldProviders(made.patient)).toEqual([was]);
      const before = await obsIds(made.patient);
      const second = await otherProvider(page);
      const writes = countWrites(page);
      await setAnswer(page, 'encProvider', second);
      await expect(row(page, 'encProvider')).toContainText(`Was: ${name}`);
      await expect(row(page, 'encProvider')).toContainText('no answer is changed by it');
      await picture(page, 'S5-42-provider-changed');
      await action(page, 'save').click();
      await expectState(page, 'editSaved');
      expect(writes.writes).toBe(1);
      expect(await heldProviders(made.patient)).toEqual([second]);
      expect(await obsIds(made.patient)).toEqual(before);
    });
  },
);

test(
  titled(
    's5-browser-P2-answer',
    'S5-P2: the provider changed with an answer (pulse 104): saved with one write, "1 answer changed"; the new provider alone; the pulse replaced, every other observation keeps its identity',
  ),
  PIECE,
  async ({ page }) => {
    await withCase('1', async (made) => {
      await saveCase1(page, made.patient);
      await openAgain(page, made.patient);
      const before = await obsIds(made.patient);
      const second = await otherProvider(page);
      const writes = countWrites(page);
      await setAnswer(page, 'encProvider', second);
      await setAnswer(page, 'pulseRate', 104);
      await action(page, 'save').click();
      await expectState(page, 'editSaved');
      await expect(banner(page)).toContainText(/1 answer changed/);
      expect(writes.writes).toBe(1);
      expect(await heldProviders(made.patient)).toEqual([second]);
      const after = await obsIds(made.patient);
      const pulse = 'o4-forms-pulseRate';
      expect(after.filter((o) => o.path === pulse).map((o) => o.value)).toEqual([104]);
      expect(after.filter((o) => o.path !== pulse)).toEqual(before.filter((o) => o.path !== pulse));
    });
  },
);

test(
  titled(
    's5-browser-P2-date',
    "S5-P2: the provider changed with the date: state 21's words first; confirmed: two writes, the provider first and the date after; the new provider alone; every observation saved again with its value",
  ),
  PIECE,
  async ({ page }) => {
    await withCase(
      '1',
      async (made) => {
        await saveCase1(page, made.patient);
        await openAgain(page, made.patient);
        const before = await obsIds(made.patient);
        const second = await otherProvider(page);
        const past = new Date(Date.parse(`${await browserDay(page)}T12:00:00Z`) - 86_400_000)
          .toISOString()
          .slice(0, 10);
        const writes = countWrites(page);
        const sent: Record<string, unknown>[] = [];
        page.on('request', (req) => {
          if (req.method() === 'POST' && req.url().includes('/ws/rest/v1/encounter'))
            sent.push(req.postDataJSON() as Record<string, unknown>);
        });
        await setAnswer(page, 'encProvider', second);
        await setAnswer(page, 'encDate', past);
        await action(page, 'save').click();
        await expectState(page, 'confirmDateOrLocation');
        expect(writes.writes).toBe(0);
        await action(page, 'confirm').click();
        await expectState(page, 'editSaved');
        expect(writes.writes).toBe(2);
        expect(sent[0]).toHaveProperty('encounterProviders');
        expect(sent[0]).not.toHaveProperty('encounterDatetime');
        expect(sent[1]).toEqual({ encounterDatetime: past });
        expect(await heldProviders(made.patient)).toEqual([second]);
        const after = await obsIds(made.patient);
        const said = (list: typeof after) =>
          list.map((o) => `${o.path} = ${JSON.stringify(o.value)}`).sort();
        expect(said(after)).toEqual(said(before));
        expect(after.filter((o) => before.some((b) => b.uuid === o.uuid))).toEqual([]);
      },
      { visitMinutesAgo: 3 * 24 * 60 },
    );
  },
);

test(
  titled(
    's5-browser-P3-back',
    'S5-P3: the provider changed and saved, then changed back and saved: the first provider alone, never none; every observation keeps its identity (planted fault 31)',
  ),
  PIECE,
  async ({ page }) => {
    await withCase('1', async (made) => {
      await saveCase1(page, made.patient);
      await openAgain(page, made.patient);
      const first = await provider(page).inputValue();
      const before = await obsIds(made.patient);
      const second = await otherProvider(page);
      for (const to of [second, first]) {
        if (to === first) await openAgain(page, made.patient);
        await setAnswer(page, 'encProvider', to);
        await action(page, 'save').click();
        await expectState(page, 'editSaved');
        expect(await heldProviders(made.patient)).toEqual([to]);
        await expect(panel(page)).toHaveCount(0, { timeout: 15_000 });
      }
      expect(await obsIds(made.patient)).toEqual(before);
    });
  },
);

// Each id is written out, so that a row of features.json may name it (section 19, item 4, point 3).
for (const [id, after, held] of [
  ['s5-browser-P4-create-none', 'create', 'none'],
  ['s5-browser-P4-create-two', 'create', 'two'],
  ['s5-browser-P4-edit-none', 'edit', 'none'],
  ['s5-browser-P4-edit-two', 'edit', 'two'],
  ['s5-browser-P4-provider-none', 'provider', 'none'],
  ['s5-browser-P4-provider-two', 'provider', 'two'],
] as const)
  test(
    titled(
      id,
      `S5-P4: after ${{ create: 'a first save', edit: 'an edit of an answer', provider: 'an edit of the provider' }[after]}, the read-back altered by the check to hold ${held === 'none' ? 'no provider' : 'two providers'}: not "saved"; the provider named as what differs (S4 27; planted fault 32)`,
    ),
    PIECE,
    async ({ page }) => {
      await withCase('1', async (made) => {
        if (after === 'create') {
          await openTriage(page, made.patient);
          await fillSteps(page, caseSteps('1'));
        } else {
          await saveCase1(page, made.patient);
          await openAgain(page, made.patient);
          if (after === 'edit') await setAnswer(page, 'pulseRate', 104);
          else await setAnswer(page, 'encProvider', await otherProvider(page));
        }
        // Only what is read after the write is altered: before it, the screen is told the truth.
        const writes = countWrites(page);
        let altered = 0;
        await page.route(/\/ws\/rest\/v1\/encounter\/[0-9a-f-]{36}\?/, async (route) => {
          if (route.request().method() !== 'GET' || writes.writes === 0) return route.continue();
          const res = await route.fetch();
          const body = (await res.json()) as {
            encounterProviders?: { uuid?: string; provider?: { uuid: string } }[];
          };
          const rows = body.encounterProviders;
          if (rows) {
            altered++;
            body.encounterProviders =
              held === 'none'
                ? []
                : [
                    ...rows,
                    ...rows.slice(0, 1).map((r) => ({
                      ...r,
                      uuid: '00000000-0000-4000-8000-0000000000ab',
                      provider: { ...r.provider, uuid: '00000000-0000-4000-8000-0000000000aa' },
                    })),
                  ];
          }
          return route.fulfill({ response: res, json: body });
        });
        await action(page, 'save').click();
        await expectState(page, 'notTheSame');
        expect(altered).toBeGreaterThan(0);
        expect(((await banner(page).textContent()) ?? '').toLowerCase()).toContain('provider');
        expect(writes.writes).toBe(1);
        expect(await encountersOf(made.patient)).toHaveLength(1);
      });
    },
  );
