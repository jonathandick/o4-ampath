// Sprint 7 on the screen: the facility a patient is referred to, on general consultation v1.2 as
// AMPATH wrote it, and "Admit to location" (specs/o4-forms-s7-amendment.md, rows S7-Fa to Fk; the
// mockups S7 64, 65 and 78). Written by session 7E from those and section 21 of the design note
// alone; the screen's code is not read. The woman and the places are made up.
import { expect, test, type Page } from '@playwright/test';
import { type Json } from '../support/made-up.js';
import { chosen, chosenIds, removeOf, said, search, status } from '../support/s6.js';
import {
  INPATIENT,
  NO,
  PHARMACY,
  answer,
  conceptOf,
  general,
  give,
  heldNow,
  mend,
  nothingUntilEnter,
  openSaved,
  report,
  save,
  searchAndChoose,
  sentFor,
  showReport,
  state,
  withObs,
  writesOfEdit,
} from '../support/s7.js';
import { PIECE, axeProblems, calls, input, open, row, tabTo, titled } from '../support/screen.js';

/** One check, by its id, declared here so that the runner names this file. */
function check(id: string, words: string, body: (args: { page: Page }) => Promise<void>): void {
  test(titled(id, words), PIECE, body);
}

const FACILITY = 'transferToFacility';
const CONCEPT = conceptOf(FACILITY, 'general');
const OUTCOME = conceptOf('outcomePatient', 'general');
const resultsOf = (page: Page) => row(page, FACILITY).locator('[data-o4-result]');
const words = async (page: Page) =>
  (await calls(page, 'searchLocations')).map((c) => String(c.args[0]).trim());
const outcome = (page: Page, label: string) =>
  give(page, 'outcomePatient', answer('outcomePatient', label, 'general'));
const referredTo = (page: Page, label: string) =>
  give(page, 'referralTo', answer('referralTo', label, 'general'));
/** The two answers that show the question, as the form has it. */
async function refer(page: Page): Promise<void> {
  await expect(row(page, FACILITY)).toHaveCount(0);
  await outcome(page, 'Refer');
  await referredTo(page, 'Other health facility');
  await expect(row(page, FACILITY)).toHaveCount(1);
}
/** What the form requires besides, made up. */
async function theRest(page: Page): Promise<void> {
  await give(page, 'visitReferral', NO);
  await give(page, 'clinicalDiagnosisId', '');
  await give(page, 'finalDiagnosisId', '');
  await give(page, 'dxCategory', answer('dxCategory', 'New case', 'general'));
}
const name = (page: Page, uuid: string) =>
  chosen(page, FACILITY, uuid).locator('[data-o4-chosen-name]');

check(
  's7-screen-Fa',
  'S7-Fa: "Facility referred to:" is asked once the patient is referred to another facility; one letter searches nothing; "in" is one search: the places whose names begin so, by name, the count announced; one reached by Tab and chosen by Enter; axe clean while listed and once chosen (S7 64; planted fault 26)',
  async ({ page }) => {
    await open(page, general());
    await refer(page);
    await search(page, FACILITY, 'i');
    await page.waitForTimeout(800);
    expect(await words(page)).toEqual([]);
    await search(page, FACILITY, 'in');
    await expect(resultsOf(page)).toHaveText(['Inpatient Ward', 'Injection Room']);
    await expect(status(page, FACILITY)).toHaveAttribute('role', 'status');
    await expect(status(page, FACILITY)).toContainText(/^2\b/);
    await page.waitForTimeout(800);
    expect(await words(page)).toEqual(['in']);
    expect(await axeProblems(page)).toEqual([]);
    await tabTo(page, row(page, FACILITY).locator(`[data-o4-result="${INPATIENT.uuid}"]`), 6);
    await page.keyboard.press('Enter');
    await expect(name(page, INPATIENT.uuid)).toHaveText('Inpatient Ward');
    await expect(input(page, FACILITY)).toBeFocused();
    await expect(resultsOf(page)).toHaveCount(0);
    expect(await axeProblems(page)).toEqual([]);
  },
);

check(
  's7-screen-Fa-mouse',
  'S7-Fa: a place chosen with the mouse, the first thing done in the question; "Type more to shorten the list" where the server’s page came back full (S7 64)',
  async ({ page }) => {
    await open(page, general({ placesMore: ['main'] }));
    await refer(page);
    await search(page, FACILITY, 'main');
    await expect(row(page, FACILITY)).toContainText('Type more to shorten the list');
    await row(page, FACILITY).locator(`[data-o4-result="${PHARMACY.uuid}"]`).click();
    await expect(name(page, PHARMACY.uuid)).toHaveText('Main Pharmacy');
  },
);

check(
  's7-screen-Fa-words',
  'S7-Fa: "Inpatient Ward" typed whole and nothing chosen; the rest of the form filled and saved: the words are never the answer: nothing is sent on the picker’s concept (S7 64; planted fault 26)',
  async ({ page }) => {
    await open(page, general());
    await refer(page);
    await theRest(page);
    await search(page, FACILITY, 'Inpatient Ward');
    await expect(resultsOf(page)).toHaveCount(1);
    await save(page);
    await expect(page.locator('[data-o4-form]')).toHaveAttribute(
      'data-o4-form-state',
      /^(saved|saveHeld)$/,
    );
    expect(await sentFor(page, CONCEPT)).toEqual([]);
    expect(JSON.stringify(await calls(page, 'createEncounter'))).not.toContain('Inpatient Ward');
  },
);

check(
  's7-screen-Fa-keys',
  'S7-Fa: "Facility referred to:", by keyboard: the letters typed, a place’s whole name typed, the arrows in the box and on a result, and Tab away choose nothing; Enter on a result chooses that one alone; in a fresh form a click does (section 21a, B7)',
  async ({ page }) => {
    // Two places by the whole name typed: made up for this check.
    const wards = [INPATIENT, { ...PHARMACY, display: 'Inpatient Ward 2' }];
    const setup = general({ places: wards });
    await open(page, setup);
    await refer(page);
    await nothingUntilEnter(page, FACILITY, ['in', 'patient ward'], wards);
    const other = await page.context().newPage();
    await open(other, setup);
    await refer(other);
    await search(other, FACILITY, 'inpatient');
    await other.locator(`[data-o4-result="${INPATIENT.uuid}"]`).click();
    expect(await chosenIds(other, FACILITY)).toEqual([INPATIENT.uuid]);
  },
);

check(
  's7-screen-Fb',
  'S7-Fb: "zz" finds nothing: No facility found for "zz"; then the list cannot be read: said, with "Try again", which by keyboard searches again; axe clean in both (S7 64; planted fault 26)',
  async ({ page }) => {
    await open(page, general());
    await refer(page);
    const list = row(page, FACILITY).locator('[data-o4-list]');
    await search(page, FACILITY, 'zz');
    await expect(list).toHaveAttribute('data-o4-list', 'empty');
    await expect(row(page, FACILITY)).toContainText(/No facility found for ["“]zz["”]/);
    expect(await axeProblems(page)).toEqual([]);
    await page.evaluate(() => {
      window.__o4.setup.fail = ['searchLocations'];
    });
    await search(page, FACILITY, 'in');
    await expect(list).toHaveAttribute('data-o4-list', 'failed');
    await expect(row(page, FACILITY)).toContainText('The list could not be read');
    await expect(resultsOf(page)).toHaveCount(0);
    expect(await axeProblems(page)).toEqual([]);
    await mend(page);
    await list.locator('[data-o4-action="tryAgain"]').focus();
    await page.keyboard.press('Enter');
    await expect(resultsOf(page)).toHaveText(['Inpatient Ward', 'Injection Room']);
  },
);

/** The form saved with a place chosen; gives the page's setup. */
async function saved(page: Page, setup = general()): Promise<ReturnType<typeof general>> {
  await open(page, setup);
  await refer(page);
  await theRest(page);
  await searchAndChoose(page, FACILITY, 'in', INPATIENT.uuid);
  await save(page);
  return setup;
}

check(
  's7-screen-Fc',
  'S7-Fc: Inpatient Ward chosen and saved: one observation on the picker’s concept, sent as the place’s id; the server gives the place’s record back, and the form says "saved" (S7 64; planted fault 27)',
  async ({ page }) => {
    await saved(page);
    await state(page, 'saved');
    expect(await sentFor(page, CONCEPT)).toEqual([INPATIENT.uuid]);
  },
);

for (const [id, held, what] of [
  ['s7-screen-Fd-place', PHARMACY, 'another place'],
  ['s7-screen-Fd-text', 'Made-up dispensary', 'text'],
] as const)
  check(
    id,
    `S7-Fd: the read-back holds ${what} where Inpatient Ward was sent: not "saved": the server holds something else (S4 27; planted fault 27)`,
    async ({ page }) => {
      await saved(page, general({ spoilPlace: held }));
      await state(page, 'notTheSame');
    },
  );

check(
  's7-screen-Fe',
  'S7-Fe, S7-Ff: opened to edit: Inpatient Ward by its name, with no request for it; another answer given and saved: the place is not in the request; axe clean (S7 65; planted faults 28 and 29)',
  async ({ page }) => {
    const setup = await saved(page);
    await state(page, 'saved');
    const edit = await openSaved(page, setup, await heldNow(page));
    await expect(name(edit, INPATIENT.uuid)).toHaveText('Inpatient Ward');
    await expect(row(edit, FACILITY)).not.toContainText(INPATIENT.uuid);
    expect(await words(edit)).toEqual([]);
    expect(await axeProblems(edit)).toEqual([]);
    await give(edit, 'pastSurg', 'Synthetic note');
    await save(edit);
    await expect.poll(async () => (await calls(edit, 'editEncounter')).length).toBe(1);
    const writes = JSON.stringify(await writesOfEdit(edit));
    expect(writes).toContain('Synthetic note');
    expect(writes).not.toContain(CONCEPT);
    expect(writes).not.toContain(INPATIENT.uuid);
  },
);

check(
  's7-screen-Fg',
  'S7-Fg: in an edit the place is changed to Main Pharmacy; saved, the new place alone is written on the picker’s concept, and "saved" follows; in another edit it is cleared: struck out and nothing put in its place; axe clean (S7 65; planted fault 30)',
  async ({ page }) => {
    const setup = await saved(page);
    await state(page, 'saved');
    const before = await heldNow(page);
    const after = withObs(before, CONCEPT, { value: { ...PHARMACY }, display: PHARMACY.display });
    const edit = await openSaved(page, setup, before, { savedAfterEdit: after });
    await removeOf(edit, FACILITY, INPATIENT.uuid).click();
    await searchAndChoose(edit, FACILITY, 'main', PHARMACY.uuid);
    await expect(chosen(edit, FACILITY)).toHaveCount(1);
    expect(await axeProblems(edit)).toEqual([]);
    await save(edit);
    await state(edit, 'editSaved');
    expect(JSON.stringify(await writesOfEdit(edit))).toContain(PHARMACY.uuid);
    const cleared = await openSaved(page, setup, before, {
      savedAfterEdit: withObs(before, CONCEPT, null),
    });
    await removeOf(cleared, FACILITY, INPATIENT.uuid).focus();
    await cleared.keyboard.press('Enter');
    await expect(chosen(cleared, FACILITY)).toHaveCount(0);
    await save(cleared);
    await state(cleared, 'editSaved');
    const held = (before['observations'] as Json[]).find((o) => o['concept'] === CONCEPT);
    const writes = (await writesOfEdit(cleared)) as { void?: unknown[] };
    expect(Object.keys(writes)).toEqual(['void']);
    expect(writes.void).toHaveLength(1);
    expect(JSON.stringify(writes.void)).toContain(held?.['uuid']);
  },
);

check(
  's7-screen-Fh',
  'S7-Fh: a referral saved long ago as words: shown as those words, with "not a facility on this server’s list"; an edit that changes something else leaves it out of the request; a place chosen replaces it; axe clean (S7 65; planted fault 31)',
  async ({ page }) => {
    const WORDS = 'Made-up dispensary';
    const setup = await saved(page);
    await state(page, 'saved');
    const old = withObs(await heldNow(page), CONCEPT, { value: WORDS, display: WORDS });
    const edit = await openSaved(page, setup, old);
    const mark = row(edit, FACILITY)
      .locator('[data-o4-not-a-place]')
      .or(edit.locator(`[data-o4-question="${FACILITY}"][data-o4-not-a-place]`));
    await expect(mark.first()).toContainText(WORDS);
    await expect(mark.first()).toContainText(said('not a facility on this server’s list'));
    expect(await axeProblems(edit)).toEqual([]);
    await give(edit, 'pastSurg', 'Synthetic note');
    await save(edit);
    await expect.poll(async () => (await calls(edit, 'editEncounter')).length).toBe(1);
    const writes = JSON.stringify(await writesOfEdit(edit));
    expect(writes).not.toContain(CONCEPT);
    expect(writes).not.toContain(WORDS);
    const other = await openSaved(page, setup, old);
    await searchAndChoose(other, FACILITY, 'in', INPATIENT.uuid);
    await save(other);
    await expect.poll(async () => (await calls(other, 'editEncounter')).length).toBe(1);
    expect(JSON.stringify(await writesOfEdit(other))).toContain(INPATIENT.uuid);
  },
);

check(
  's7-screen-Fi',
  'S7-Fi, S7-Fj: a place chosen, then the patient is referred to the community health unit instead: the question goes and the place is not sent; the visit’s own location is the session’s all along (planted faults 28 and 30)',
  async ({ page }) => {
    await open(page, general());
    await refer(page);
    await theRest(page);
    await searchAndChoose(page, FACILITY, 'in', INPATIENT.uuid);
    await referredTo(page, 'Community health unit (CHU)');
    await expect(row(page, FACILITY)).toHaveCount(0);
    await save(page);
    await state(page, 'saved');
    expect(await sentFor(page, CONCEPT)).toEqual([]);
    expect(await sentFor(page, OUTCOME)).toHaveLength(1);
    const plan = (await calls(page, 'createEncounter'))[0]?.args[0] as Json;
    expect(plan['location']).toBe('location-made-up-1');
    expect(JSON.stringify(plan)).not.toContain(INPATIENT.uuid);
  },
);

check(
  's7-screen-Fk',
  'S7-Fk: the outcome "Admit": "Admit to location" is asked and takes no answer: no input, and a line that its list is not kept on this server; no request leaves for the address the form names or for any other; the report says so; axe clean (S7 78; planted fault 32)',
  async ({ page }) => {
    const asked: { url: string; font: boolean; opened: boolean }[] = [];
    let opened = false;
    page.on('request', (r) =>
      asked.push({ url: r.url(), font: r.resourceType() === 'font', opened }),
    );
    await open(page, general());
    await page.evaluate(async () => {
      await document.fonts.ready;
    });
    opened = true;
    await outcome(page, 'Admit');
    const mark = page
      .locator('[data-o4-question="admitToLocation"][data-o4-not-kept-here]')
      .or(row(page, 'admitToLocation').locator('[data-o4-not-kept-here]'));
    await expect(mark.first()).toBeVisible();
    await expect(row(page, 'admitToLocation')).toContainText(/kept on (a|this) server/);
    await expect(row(page, 'admitToLocation').locator('input, select, textarea')).toHaveCount(0);
    expect(await axeProblems(page)).toEqual([]);
    await showReport(page);
    await expect(report(page)).toContainText('its list is not kept on this server');
    // The address the form names is on the site's own server, so it is looked for by name.
    expect(asked.filter((r) => /admission-locations|\/etl\//i.test(r.url))).toEqual([]);
    // Any address that is neither the site's own nor its backend's (here one server). The one thing
    // let by is the check page's own: the fonts its stylesheet (Carbon's) names, read as it opens.
    const site = new URL(page.url()).origin;
    const elsewhere = asked.filter((r) => /^https?:/.test(r.url) && new URL(r.url).origin !== site);
    expect(elsewhere.filter((r) => r.opened || !r.font)).toEqual([]);
  },
);
