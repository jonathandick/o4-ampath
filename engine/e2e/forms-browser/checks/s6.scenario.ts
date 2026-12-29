// Sprint 6 in O3's chart on the Docker backend: one diagnosis on the slice (built), then FOUR (two
// diagnosis questions, tests, the person's details, a dated answer), and the screen points that need
// the chart (specs/o4-forms-s6-amendment.md, as mended in its part 0a; the mockups S6 43 to 45, 50,
// 51, 54 to 56 and 63). Written by session 6E from those and sections 20 and 20a of the design note
// alone; the screen's code is not read. Every patient is made up, and removed.
import { expect, test, type Page } from '@playwright/test';
import { listed } from '../../forms/support/backend.js';
import {
  ANAEMIA,
  CREATININE,
  DETECTED,
  HYPERTENSION,
  MALARIA,
  NAME_TYPE,
  SEVERE_MALARIA,
  VIRAL_LOAD,
} from '../../forms/support/s6.js';
import {
  PRIMARY,
  RESULT,
  SECONDARY,
  addTest,
  chosen,
  chosenIds,
  clearOf,
  labelOf,
  pick,
  removeOf,
  results,
  said,
  search,
  status,
} from '../../forms-screen/support/s6.js';
import {
  box,
  choose,
  dayFrom,
  haveForm,
  openForm,
  openNewestEncounter,
  press,
  typeDate,
  withGirl,
} from '../support/s5.js';
import {
  diagnosesOf,
  heldOrders,
  newest,
  openSix,
  recordOf,
  restOk,
  withWoman,
  writesOf,
} from '../support/s6.js';
import {
  PIECE,
  action,
  axeProblems,
  banner,
  browserDay,
  caseSteps,
  encountersOf,
  expectState,
  fillSteps,
  input,
  login,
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
import { serverDay } from '../support/zones.js';

test.beforeEach(async ({ context }) => {
  await login(context);
});

const ONE = 'primaryDiagnosis';
const gone = (page: Page) => expect(panel(page)).toHaveCount(0, { timeout: 15_000 });
async function save(page: Page, state: string): Promise<void> {
  await action(page, 'save').click();
  await expectState(page, state);
}

// ---- Item 1, built: one diagnosis on the slice.

// Changed for sprint 8 with the project owner's yes (the decisions record, 23 Dec 2026): the search is
// two requests, the nurse's own language and then every language, where it was one. Nothing else in
// this check is changed.
test(
  titled(
    's6-browser-slice-saved',
    'S6-Da, S6-Df on the slice: "mal" typed: one search of the server in its two parts, a request each; every result is a concept the server classes as a diagnosis; Malaria chosen by keyboard, saved with one write: the encounter holds the pulse once and Malaria once, rank 2, confirmed, at its question’s path; axe clean (S6 43; planted faults 6 and 11)',
  ),
  PIECE,
  async ({ page }) => {
    await withWoman('four', async (made) => {
      await openSix(page, made.patient, 'slice');
      await setAnswer(page, 'pulse', 80);
      const searches: string[] = [];
      page.on('request', (r) => {
        const to = /\/ws\/rest\/v1\/(concept(search)?)\?/.exec(r.url())?.[1];
        if (to && /mal\b/i.test(r.url())) searches.push(to);
      });
      await search(page, ONE, 'mal');
      await expect(status(page, ONE)).toHaveAttribute('data-o4-search-status', 'found', {
        timeout: 20_000,
      });
      expect([...searches].sort()).toEqual(['concept', 'conceptsearch']);
      const ids = await results(page, ONE).evaluateAll((els) =>
        els.map((e) => e.getAttribute('data-o4-result') ?? ''),
      );
      await expect(status(page, ONE)).toHaveText(`${String(ids.length)} diagnoses found`);
      expect(ids).toContain(MALARIA);
      const classes = await Promise.all(
        ids.map((id) =>
          restOk<{ conceptClass: { display: string }; retired: boolean }>(
            'GET',
            `/concept/${id}?v=custom:(retired,conceptClass:(display))`,
          ),
        ),
      );
      expect(new Set(classes.map((c) => `${c.conceptClass.display} ${String(c.retired)}`))).toEqual(
        new Set(['Diagnosis false']),
      );
      expect(await axeProblems(page)).toEqual([]);
      await picture(page, 'S6-43-typing');
      await row(page, ONE).locator(`[data-o4-result="${MALARIA}"]`).focus();
      await page.keyboard.press('Enter');
      await expect(chosen(page, ONE, MALARIA)).toHaveCount(1);
      await expect(input(page, ONE)).toBeFocused();
      const writes = writesOf(page);
      await save(page, 'saved');
      expect(writes.map((w) => w.to)).toEqual(['encounter']);
      const uuid = await newest(made.patient);
      expect(await diagnosesOf(uuid)).toEqual([
        expect.objectContaining({
          concept: MALARIA,
          rank: 2,
          certainty: 'CONFIRMED',
          namespace: 'o4-forms',
          path: `o4-forms-${ONE}`,
        }),
      ]);
      expect((await listed(uuid)).obs.map((o) => [o.path, o.value])).toEqual([
        ['o4-forms-pulse', 80],
      ]);
    });
  },
);

test(
  titled(
    's6-browser-slice-words',
    'S6-De on the slice: "malaria" typed and nothing chosen; Save: refused at the question, no write, no encounter (S6 44; planted fault 12)',
  ),
  PIECE,
  async ({ page }) => {
    await withWoman('four', async (made) => {
      await openSix(page, made.patient, 'slice');
      const writes = writesOf(page);
      await search(page, ONE, 'malaria');
      await save(page, 'saveHeld');
      await expect(row(page, ONE).locator('[data-o4-refusal]')).toContainText('is required');
      await picture(page, 'S6-44-refused');
      expect(writes).toEqual([]);
      expect(await encountersOf(made.patient)).toEqual([]);
    });
  },
);

// ---- FOUR.

const NAME = 'supporterName';
const LABEL = labelOf(NAME);
const FIRST = 'Synthetic Supporter 001';
const SECOND = 'Synthetic Supporter 002';
/** The supporter's name on the person's record, as registration would have left it. */
const haveSupporter = (patient: string): Promise<unknown> =>
  restOk('POST', `/person/${patient}/attribute`, { attributeType: NAME_TYPE, value: FIRST });
async function saveFour(page: Page, patient: string): Promise<void> {
  await openSix(page, patient, 'four');
  await setAnswer(page, 'pulse', 80);
  await pick(page, PRIMARY, MALARIA);
  await pick(page, SECONDARY, ANAEMIA);
  await save(page, 'saved');
  await gone(page);
}
/** A diagnosis made elsewhere: no namespace, no path (tried on the Docker backend, as 6D's S6-Dk). */
const madeElsewhere = async (patient: string): Promise<unknown> =>
  restOk('POST', `/encounter/${await newest(patient)}`, {
    diagnoses: [{ diagnosis: { coded: HYPERTENSION }, certainty: 'PROVISIONAL', rank: 1 }],
  });

test(
  titled(
    's6-browser-D-edit',
    'S6-Dh to S6-Dk on FOUR: Malaria and Anaemia saved, a hypertension added elsewhere; opened to edit: each in its question, the third in the line; the pulse alone changed: all three keep their identities; Malaria replaced by Severe malaria and Anaemia removed: one write, the two struck out, the new one of rank 2, the hypertension untouched (S6 45; planted faults 1, 5, 8 and 9)',
  ),
  PIECE,
  async ({ page }) => {
    await withWoman('four', async (made) => {
      await saveFour(page, made.patient);
      await madeElsewhere(made.patient);
      const uuid = await newest(made.patient);
      const sorted = async () =>
        (await diagnosesOf(uuid)).sort((a, b) => a.uuid.localeCompare(b.uuid));
      const before = await sorted();
      expect(before).toHaveLength(3);
      await openNewestEncounter(page, made.patient);
      expect(await chosenIds(page, PRIMARY)).toEqual([MALARIA]);
      expect(await chosenIds(page, SECONDARY)).toEqual([ANAEMIA]);
      await expect(page.locator('[data-o4-elsewhere="diagnoses"]')).toContainText('Hypertension');
      expect(await axeProblems(page)).toEqual([]);
      await picture(page, 'S6-45-edit');
      const writes = writesOf(page);
      await setAnswer(page, 'pulse', 84);
      await save(page, 'editSaved');
      await gone(page);
      expect(writes.map((w) => w.to)).toEqual(['encounter']);
      expect(writes[0]?.body).not.toHaveProperty('diagnoses');
      expect(await sorted()).toEqual(before);
      await openNewestEncounter(page, made.patient);
      await removeOf(page, PRIMARY, MALARIA).click();
      await pick(page, PRIMARY, SEVERE_MALARIA);
      await removeOf(page, SECONDARY, ANAEMIA).click();
      await save(page, 'editSaved');
      expect(writes.map((w) => w.to)).toEqual(['encounter', 'encounter']);
      const after = await sorted();
      expect(after.map((d) => [d.concept, d.rank]).sort()).toEqual(
        [
          [HYPERTENSION, 1],
          [SEVERE_MALARIA, 2],
        ].sort(),
      );
      const other = (list: typeof before) => list.filter((d) => d.concept === HYPERTENSION);
      expect(other(after)).toEqual(other(before));
      expect(before.map((d) => d.uuid)).not.toContain(
        after.find((d) => d.concept === SEVERE_MALARIA)?.uuid,
      );
    });
  },
);

test(
  titled(
    's6-browser-Wa',
    'S6-Wa, S6-Pc, S6-Tc, S6-We: FOUR filled whole: two diagnoses, two tests, a supporter’s name changed, a dated result and a pulse; saved with two writes, the visit’s and then the person’s; each is on the server once and as entered, the result with its own date; the banner says each kind (S6 50, S6 54, S6 63)',
  ),
  PIECE,
  async ({ page }) => {
    await withWoman('four', async (made) => {
      await haveSupporter(made.patient);
      await openSix(page, made.patient, 'four');
      const today = await browserDay(page);
      await expect(input(page, NAME)).toHaveValue(FIRST);
      await expect(row(page, NAME).locator('[data-o4-from-record]')).toHaveCount(1);
      await picture(page, 'S6-50-from-record');
      await setAnswer(page, 'pulse', 80);
      await pick(page, PRIMARY, MALARIA);
      await pick(page, SECONDARY, ANAEMIA);
      await setAnswer(page, RESULT, DETECTED);
      await typeDate(page, `${RESULT}-date`, dayFrom(today, -2));
      await addTest(page, VIRAL_LOAD);
      await addTest(page, CREATININE);
      await setAnswer(page, NAME, SECOND);
      await picture(page, 'S6-54-dated-answer');
      expect(await axeProblems(page)).toEqual([]);
      const writes = writesOf(page);
      await save(page, 'saved');
      await expect(banner(page)).toContainText('2 diagnoses.');
      await expect(banner(page)).toContainText('2 tests ordered: Viral load, Creatinine.');
      await expect(banner(page)).toContainText(said(`The patient's record was updated: ${LABEL}.`));
      await picture(page, 'S6-63-saved-four');
      expect(writes.map((w) => w.to)).toEqual(['encounter', 'person']);
      expect(await encountersOf(made.patient)).toHaveLength(1);
      const uuid = await newest(made.patient);
      expect((await diagnosesOf(uuid)).map((d) => [d.concept, d.rank]).sort()).toEqual(
        [
          [MALARIA, 2],
          [ANAEMIA, 3],
        ].sort(),
      );
      expect((await heldOrders(made.patient)).map((o) => o.concept).sort()).toEqual(
        [VIRAL_LOAD, CREATININE].sort(),
      );
      expect((await recordOf(made.patient))[NAME_TYPE]).toEqual([SECOND]);
      const { obs } = await restOk<{ obs: { formFieldPath: string; obsDatetime: string }[] }>(
        'GET',
        `/encounter/${uuid}?v=custom:(obs:(formFieldPath,obsDatetime))`,
      );
      expect(obs.map((o) => [o.formFieldPath, o.obsDatetime.slice(0, 10)]).sort()).toEqual([
        [`o4-forms-${RESULT}`, dayFrom(today, -2)],
        ['o4-forms-pulse', await serverDay(Date.now())],
      ]);
    });
  },
);

test(
  titled(
    's6-browser-Ph',
    'S6-Ph on FOUR: the name changed; the visit taken, the person’s request cut off by the check: the banner says which is saved and which is not; "Try again" sends the person’s alone; one encounter, the new name on the record once; axe clean (S6 51; planted fault 20)',
  ),
  PIECE,
  async ({ page }) => {
    await withWoman('four', async (made) => {
      await haveSupporter(made.patient);
      await openSix(page, made.patient, 'four');
      await setAnswer(page, 'pulse', 80);
      await pick(page, PRIMARY, MALARIA);
      await setAnswer(page, NAME, SECOND);
      const PERSON = /\/ws\/rest\/v1\/person\//;
      await page.route(PERSON, (route) =>
        route.request().method() === 'GET' ? route.continue() : route.abort(),
      );
      const writes = writesOf(page);
      await save(page, 'detailNotSaved');
      await expect(banner(page)).toContainText(said(`The visit is saved. ${LABEL} is not.`));
      expect(await axeProblems(page)).toEqual([]);
      await picture(page, 'S6-51-detail-not-saved');
      expect(writes.map((w) => w.to)).toEqual(['encounter', 'person']);
      expect((await recordOf(made.patient))[NAME_TYPE]).toEqual([FIRST]);
      await page.unroute(PERSON);
      await action(page, 'tryAgainDetail').click();
      await expectState(page, 'saved');
      expect(writes.map((w) => w.to)).toEqual(['encounter', 'person', 'person']);
      expect(await encountersOf(made.patient)).toHaveLength(1);
      expect((await recordOf(made.patient))[NAME_TYPE]).toEqual([SECOND]);
    });
  },
);

test(
  titled(
    's6-browser-Pi',
    'S6-Pi, S6-Wb on FOUR: the server refuses the visit: no request for the person, no encounter, the name on the record as it was, and every answer still on the screen (S4 17a; planted fault 19)',
  ),
  PIECE,
  async ({ page }) => {
    await withWoman('four', async (made) => {
      await haveSupporter(made.patient);
      await openSix(page, made.patient, 'four');
      await setAnswer(page, 'pulse', 80);
      await pick(page, PRIMARY, MALARIA);
      await setAnswer(page, NAME, SECOND);
      await page.route(/\/ws\/rest\/v1\/encounter(\?|$)/, (route) =>
        route.request().method() === 'POST'
          ? route.fulfill({
              status: 400,
              contentType: 'application/json',
              body: JSON.stringify({ error: { message: 'Refused by the check' } }),
            })
          : route.continue(),
      );
      const writes = writesOf(page);
      await save(page, 'refusedGeneral');
      expect(writes.map((w) => w.to)).toEqual(['encounter']);
      expect(await encountersOf(made.patient)).toEqual([]);
      expect((await recordOf(made.patient))[NAME_TYPE]).toEqual([FIRST]);
      await expect(input(page, NAME)).toHaveValue(SECOND);
      await expect(input(page, 'pulse')).toHaveValue('80');
      expect(await chosenIds(page, PRIMARY)).toEqual([MALARIA]);
    });
  },
);

// ---- The screen points that need the chart around the form.

test(
  titled(
    's6-browser-Sa',
    'S6-Sa, S6-Sc in O3’s chart, where the panel is what scrolls: the newborn review, a birth injury ticked and its section gone: at the last question the line is still in view, and the question with the focus is clear of it (S6 55; planted fault 29)',
  ),
  PIECE,
  async ({ page }) => {
    await haveForm('review');
    await withGirl(42, async (made) => {
      await openForm(page, made.patient, 'review');
      const days = 'a4a4f118-b4f6-48cf-ad91-271d375b6230';
      const weeks = 'fbb01e3b-7e6b-4569-ad36-c0602e818228';
      const fractures = 'a893465c-1350-11df-a1f1-0026b9348838';
      await choose(page, 'postpartumTiming', days);
      await press(page, 'birthInjuries', fractures);
      await expect(box(page, 'birthInjuries', fractures)).toBeChecked();
      await choose(page, 'postpartumTiming', weeks);
      const line = page.locator('[data-o4-cleared="hidden"]');
      await expect(line).toContainText('Birth injuries');
      await input(page, 'nextVisitDate').focus();
      await expect(input(page, 'nextVisitDate')).toBeInViewport();
      await expect(line).toBeInViewport({ ratio: 0.99 });
      expect(await clearOf(line, input(page, 'nextVisitDate'))).toBeGreaterThanOrEqual(-1);
      await picture(page, 'S6-55-line-in-view');
      await input(page, 'postpartumTiming').focus();
      expect(await clearOf(line, input(page, 'postpartumTiming'))).toBeGreaterThanOrEqual(-1);
    });
  },
);

test(
  titled(
    's6-browser-Sd',
    'S6-Sd: a saved triage, the provider alone changed and saved: the banner names the new provider and does not say "0 answers changed" (S6 56; planted fault 30)',
  ),
  PIECE,
  async ({ page }) => {
    await withCase('1', async (made) => {
      await openTriage(page, made.patient);
      await fillSteps(page, caseSteps('1'));
      await save(page, 'saved');
      await gone(page);
      await openEdit(page, made.patient);
      await expectState(page, 'editOpen');
      await setAnswer(page, 'encProvider', await otherProvider(page));
      const name = await input(page, 'encProvider').locator('option:checked').textContent();
      await save(page, 'editSaved');
      const words = (await banner(page).textContent()) ?? '';
      expect(words).toContain(`Provider changed to ${(name ?? '').trim()}`);
      expect(words).not.toMatch(/\b0 answers/);
      await picture(page, 'S6-56-provider-changed');
    });
  },
);
