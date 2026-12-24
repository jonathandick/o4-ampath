// Scenarios 5 to 9: one HIV visit, from "Start visit" to an edit. One file, because all five are
// about Wanjiru Sample's visit of today and must not run beside each other. Each makes what it
// needs: a form is opened in a visit started by request, so scenario 5 alone judges "Start visit".
import { expect, test, type Page } from '@playwright/test';
import {
  conceptOf,
  kindsNamedByTheForm,
  question,
  RETURN_FORM,
  returnQuestions,
  worksOut,
} from '../lib/answers.ts';
import {
  active,
  ask,
  CLINIC,
  encounter,
  encountersOf,
  endVisits,
  flat,
  haveVisit,
  patient,
  valueOf,
  visitKinds,
  visitsOf,
} from '../lib/backend.ts';
import { dayOf, HIV_RETURN, today, written } from '../lib/people.ts';
import { offeredForms, type Question } from '../lib/repo.ts';
import { savedForm, visitKind } from '../lib/saved.ts';
import * as site from '../lib/site.ts';

const { asked, field, formHolds, give, openChart, openForm, panel, save, SLOW, squeeze } = site;
const WANJIRU = 'Wanjiru Sample';
test.beforeEach(async ({ context }) => {
  await site.logIn(context);
});
const label = (id: string): string => squeeze(question(id).label ?? '').replace(/:$/, '');

// ---- 5. "Start visit" offers the kinds of visit AMPATH's HIV forms name. Choosing the HIV return
// kind starts it, and the chart shows "Active visit".

/** OpenMRS's own way in: "Actions", "Add visit"; the panel is "Start a visit". */
async function openStartVisit(page: Page, who: string): Promise<void> {
  await endVisits(who);
  await openChart(page, who);
  await page.getByRole('button', { name: 'Actions' }).click();
  await page.getByRole('menuitem', { name: /^(add|start) (a )?visit$/i }).click();
  await expect(page.getByRole('button', { name: 'Start visit' })).toBeVisible({ timeout: SLOW });
}
const searchKind = (page: Page, name: string): Promise<void> =>
  page
    .getByRole('searchbox', { name: /visit type/i })
    .or(page.getByPlaceholder(/visit type/i))
    .first()
    .fill(name);

test(
  '5a: "Start visit" offers every kind of visit the adult return form names, by a name a person can read',
  { tag: '@s5' },
  async ({ page }) => {
    const { uuid } = await patient(WANJIRU);
    const named = kindsNamedByTheForm();
    const kinds = (await visitKinds()).filter((k) => named.includes(k.uuid));
    expect(kinds.map((k) => k.uuid).sort(), 'the kinds the form names, on the server').toEqual(
      named,
    );
    await openStartVisit(page, uuid);
    for (const kind of kinds) {
      await searchKind(page, kind.display);
      await expect(
        page.getByRole('radio', { name: kind.display, exact: true }),
        kind.display,
      ).toHaveCount(1);
    }
    const unread = kinds.map((k) => k.display).filter((n) => /^test kind|\b[0-9a-f]{8}\b/i.test(n));
    expect(unread, 'kinds of visit without a real name').toEqual([]);
  },
);

test(
  '5b: choosing the HIV return kind starts the visit, and the chart shows "Active visit"',
  { tag: '@s5' },
  async ({ page }) => {
    const { uuid } = await patient(WANJIRU);
    const kind = (await visitKinds()).find((k) => HIV_RETURN.test(k.display));
    expect(kind, 'a kind of visit named as an HIV return visit').toBeDefined();
    const name = kind?.display ?? '';
    await openStartVisit(page, uuid);
    await searchKind(page, name);
    await page.getByRole('radio', { name, exact: true }).check({ force: true });
    await page.getByRole('button', { name: 'Start visit' }).last().click();
    await expect(
      page
        .getByRole('main')
        .first()
        .getByText(/^active visit$/i)
        .first(),
    ).toBeVisible({ timeout: SLOW });
    const now = active(await visitsOf(uuid));
    expect(now.map((v) => v.visitType.display)).toEqual([name]);
  },
);

// ---- 6. "Clinical forms" lists the forms of part 4. Choosing "POC Adult Return Visit Form v2.1"
// opens it beside the chart, drawn by O4's forms engine, with the kind of visit named at its top,
// the visit date, the clinician and the clinic filled in.

test(
  '6a: "Clinical forms" lists the forms the distribution offers, every one and no other',
  { tag: '@s6' },
  async ({ page }) => {
    const { uuid } = await patient(WANJIRU);
    await haveVisit(uuid, (await visitKind()).uuid);
    await openChart(page, uuid);
    const listed = await site.openFormsList(page);
    const offered = offeredForms().map((f) => f.name);
    expect(offered, 'the adult return form is one of them').toContain(RETURN_FORM);
    const absent = offered.filter((name) => !listed.some((l) => l.startsWith(name)));
    expect(
      absent,
      `offered by forms/forms.json and not in the list, which has: ${listed.join('; ')}`,
    ).toEqual([]);
    const strangers = listed.filter((l) => !offered.some((name) => l.startsWith(name)));
    expect(strangers, 'in the list, and not offered by the distribution').toEqual([]);
  },
);

test(
  '6b: the HIV forms are in the list, the ones that do not open yet included',
  { tag: '@s6' },
  async ({ page }) => {
    const { uuid } = await patient(WANJIRU);
    await haveVisit(uuid, (await visitKind()).uuid);
    await openChart(page, uuid);
    const listed = await site.openFormsList(page);
    // The ones the spec names: the return and lab order forms, the refused one of scenario 10, and the
    // others of "What you will not be able to do yet". The whole list of "about 25" is not written.
    const wanted: [string, RegExp][] = [
      ['adult return', /adult return visit form v2\.1/i],
      ['lab order', /lab order (encounter )?form v1\.3/i],
      ['adult initial', /adult initial (visit|encounter) form v1\.8/i],
      ['paediatric initial', /pa?ediatric initial/i],
      ['paediatric return', /pa?ediatric return/i],
      ['youth initial', /youth initial/i],
      ['youth return', /youth return/i],
      ['post-exposure prophylaxis', /post exposure prophylaxis|\bPEP\b/i],
      ['medication refill', /medication refill/i],
    ];
    const absent = wanted
      .filter(([, name]) => !listed.some((l) => name.test(l)))
      .map(([which]) => which);
    expect(absent, 'HIV forms not in the list').toEqual([]);
    // The rest are on the "What this is" page only: some that are plainly not HIV forms.
    const others =
      /dental|theatre|ha?emodialysis|maternity|ebola|ana?esthesia|mortuary|physiotherapy/i;
    expect(
      listed.filter((l) => others.test(l)),
      'forms that belong on the page only',
    ).toEqual([]);
  },
);

test(
  '6c: choosing the adult return form opens it beside the chart, with the visit, the day, the clinician and the clinic filled in',
  { tag: '@s6' },
  async ({ page }) => {
    const { uuid } = await patient(WANJIRU);
    const visit = await haveVisit(uuid, (await visitKind()).uuid);
    await openForm(page, uuid, RETURN_FORM);
    await expect(page.getByRole('main').first(), 'the chart is still there').toContainText(WANJIRU);
    const top = panel(page).locator('[data-o4-visit]').first();
    await expect(top).toContainText('Kind of visit:');
    await expect(top).toContainText(visit.visitType.display);
    const kindAt = await top.boundingBox();
    const firstAt = await panel(page).locator('[data-o4-question]').first().boundingBox();
    expect(kindAt?.y ?? Infinity, 'the kind of visit is above the first question').toBeLessThan(
      firstAt?.y ?? 0,
    );
    const words = new Map((await formHolds(page)).map((h) => [h.id, h.words[0] ?? '']));
    expect(words.get('encDate'), 'the visit date').toBe(today());
    expect(words.get('provider'), 'the clinician').toContain('Jane Nurse');
    expect(words.get('location'), 'the clinic').toBe(CLINIC);
  },
);

// ---- 7. Answering a question shows or hides the questions that depend on it, as AMPATH's form says
// (for Wanjiru, who is recorded as female, the pregnancy questions show; for "Otieno Sample" they do
// not). A required question left empty is named when "Save" is pressed, and nothing is sent.

const PREGNANCY = ['noPregnancy', 'noDelivery', 'menStatus', 'pregnant'];

test(
  '7a: for Wanjiru the pregnancy questions show, and her answers show and hide the ones that depend on them',
  { tag: '@s7' },
  async ({ page }) => {
    const { uuid } = await patient(WANJIRU);
    await haveVisit(uuid, (await visitKind()).uuid);
    await openForm(page, uuid, RETURN_FORM);
    for (const id of PREGNANCY) {
      await expect(asked(page, id).first(), label(id)).toBeVisible();
      await expect(asked(page, id).first()).toContainText(label(id));
    }
    const step = async (id: string, answer: string, shown: string[], hidden: string[]) => {
      await give(page, id, answer);
      for (const q of shown)
        await expect(asked(page, q).first(), `${id} "${answer}" shows ${label(q)}`).toBeVisible();
      for (const q of hidden)
        await expect(asked(page, q), `${id} "${answer}" hides ${label(q)}`).toHaveCount(0);
    };
    await step('menStatus', 'Menstruating', ['lmpDate1', 'pregnant'], []);
    await step('pregnant', 'Pregnant', ['delDate'], ['reasonNotPreg']);
    await step('pregnant', 'Not pregnant', ['reasonNotPreg'], ['delDate']);
    await step('menStatus', 'Postmenopausal', [], ['lmpDate1', 'pregnant']);
    await step('onArt', 'Yes', ['current_arv_line', 'current_art_regimen_adult'], []);
    await step('onArt', 'No', [], ['current_arv_line', 'current_art_regimen_adult']);
  },
);

test(
  '7b: for Otieno Sample, a man, none of the pregnancy questions show',
  { tag: '@s7' },
  async ({ page }) => {
    const { uuid } = await patient('Otieno Sample');
    await haveVisit(uuid, (await visitKind()).uuid);
    await openForm(page, uuid, RETURN_FORM);
    await expect(asked(page, 'onArt').first(), 'the form itself is there').toBeVisible();
    // Every question of the form whose own rule asks for a woman.
    const women = returnQuestions.filter((q) =>
      /sex\s*!==?\s*'F'/.test(q.hide?.hideWhenExpression ?? ''),
    );
    expect(women.length).toBeGreaterThanOrEqual(5);
    for (const q of women) await expect(asked(page, q.id), squeeze(q.label ?? '')).toHaveCount(0);
    await expect(panel(page)).not.toContainText(/pregnan(t|cy) status|how many pregnancies/i);
  },
);

test(
  '7c: "Save" with required questions left empty names each of them, and nothing is sent',
  { tag: '@s7' },
  async ({ page }) => {
    const { uuid } = await patient(WANJIRU);
    await haveVisit(uuid, (await visitKind()).uuid);
    const before = (await encountersOf(uuid)).length;
    await openForm(page, uuid, RETURN_FORM);
    await give(page, 'nhif', 'No'); // one is answered, so that naming everything is not enough
    const filled = new Set((await formHolds(page)).map((h) => h.id));
    const required = await panel(page)
      .locator('[data-o4-question][data-o4-required]')
      .evaluateAll((all) => all.map((q) => q.getAttribute('data-o4-question') ?? ''));
    const empty = required.filter((id) => !filled.has(id));
    expect(empty.length, 'required questions left empty').toBeGreaterThan(10);
    const writes = site.writesFrom(page);
    await save(page).click();
    await expect(panel(page)).toHaveAttribute('data-o4-form-state', 'saveHeld');
    const words = squeeze(await panel(page).innerText());
    // Named by its label, or, where AMPATH's form has its own words for the empty question, by those;
    // words that several empty questions share must be there once for each.
    const times = (text: string) => words.split(text).length - 1;
    const own = (id: string) => ownWords(question(id)).filter((m) => times(m) > 0);
    const shared = (m: string) => empty.filter((id) => own(id).includes(m)).length;
    const unnamed = empty.filter(
      (id) =>
        !new RegExp(`“${escape(label(id))}[:.?]*” is required`, 'i').test(words) &&
        !own(id).some((m) => times(m) >= shared(m)),
    );
    expect(unnamed, 'required, empty, and not named').toEqual([]);
    expect(words, 'an answered one is not named').not.toMatch(
      new RegExp(`“${escape(label('nhif'))}:?” is required`),
    );
    await page.waitForTimeout(2_000); // long enough for a request that should not be sent
    expect(writes, 'requests sent').toEqual([]);
    expect((await encountersOf(uuid)).length, 'encounters on the server').toBe(before);
  },
);
/** What AMPATH's form says when the question is empty and must not be. */
const ownWords = (q: Question): string[] =>
  (q.validators ?? [])
    .filter((v) => /isEmpty\(\s*myValue\s*\)/.test(v.failsWhenExpression ?? ''))
    .map((v) => squeeze(v.message ?? ''))
    .filter(Boolean);
const escape = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// ---- 8. With the required questions answered, "Save" saves the form and says so. Without a reload,
// the chart's Visits page lists the new encounter under the form's name, in today's visit.

test(
  '8a: "Save" sends the form once, and the server holds exactly the answers that were on the form',
  { tag: '@s8' },
  async ({ browser }) => {
    const done = await savedForm(browser);
    expect(done.writes.filter((w) => /\/encounter/.test(w.to))).toEqual([
      { method: 'POST', to: '/rest/v1/encounter', status: 201 },
    ]);
    const e = await encounter(done.encounter);
    expect(e.form?.display).toContain(RETURN_FORM);
    expect(e.visit?.uuid, 'in today’s visit').toBe(done.visit);
    expect(e.location?.display).toBe(CLINIC);
    expect(e.encounterProviders.map((p) => p.display).join()).toContain('Jane Nurse');
    const concept = (id: string) => question(id).questionOptions?.concept;
    const onTheForm = done.held
      .filter((h) => question(h.id).type === 'obs' && concept(h.id))
      .flatMap((h) =>
        h.values.map(
          (v) => `${concept(h.id) ?? ''} = ${/^-?\d+(\.\d+)?$/.test(v) ? String(Number(v)) : v}`,
        ),
      );
    expect(onTheForm.length).toBeGreaterThan(40);
    const sum = (l: string) => worksOut.has(l.split(' = ')[0] ?? '');
    const held = flat(e.obs).map((o) => `${o.concept.uuid} = ${valueOf(o)}`);
    expect(held.filter((l) => !sum(l)).sort()).toEqual(onTheForm.filter((l) => !sum(l)).sort());
    for (const [id, answer] of done.given)
      for (const one of Array.isArray(answer) ? answer : [answer])
        if (typeof one === 'string' && question(id).questionOptions?.answers?.length)
          expect(held, `${id}: ${one}`).toContain(`${concept(id) ?? ''} = ${conceptOf(id, one)}`);
    const d = await ask('GET', `/encounter/${done.encounter}?v=custom:(diagnoses:(display))`);
    expect((d.body as { diagnoses: unknown[] }).diagnoses, 'the diagnosis').toHaveLength(1);
  },
);

test('8b: the page says that the form was saved', { tag: '@s8' }, async ({ browser }) => {
  const done = await savedForm(browser);
  expect(done.said).toMatch(/\bsaved\b/i);
  expect(done.said).toContain(RETURN_FORM);
});

test(
  '8c: without a reload, the Visits page lists the new encounter under the form’s name, in today’s visit',
  { tag: '@s8' },
  async ({ browser }) => {
    const done = await savedForm(browser);
    expect(done.line, 'the newest line').toContain(RETURN_FORM);
    expect(done.line).toContain(done.visitKind);
    const e = await encounter(done.encounter);
    expect(done.line).toMatch(written(dayOf(e.encounterDatetime)));
  },
);

// ---- 9. "Edit this encounter" on that line opens the same form with the saved answers. One answer
// changed and saved: the chart shows the new answer, and the old one is struck out on the server,
// not lost.

test(
  '9: "Edit this encounter" opens the saved answers; one changed is shown by the chart, and the old one is struck out, not lost',
  { tag: '@s9' },
  async ({ page, browser }) => {
    const done = await savedForm(browser);
    const before = await encounter(done.encounter);
    await openChart(page, done.patient);
    await site.openEncounters(page);
    const row = site.encounterRows(page, RETURN_FORM).first();
    await row
      .getByRole('button', { name: 'Encounter table actions menu' })
      .click({ timeout: SLOW });
    await page.getByRole('menuitem', { name: 'Edit this encounter' }).click();
    await expect(field(page, 'syst')).toHaveValue(/\S/, { timeout: SLOW });
    const answersOf = (all: site.Held[]) =>
      all.filter((h) => question(h.id).type === 'obs').map((h) => [h.id, h.words]);
    expect(answersOf(await formHolds(page))).toEqual(answersOf(done.held));

    const concept = question('syst').questionOptions?.concept;
    const pressure = (e: typeof before) => flat(e.obs).filter((o) => o.concept.uuid === concept);
    const [old] = pressure(before);
    if (!old) throw new Error('the saved form has no systolic pressure to change');
    const next = Number(old.value) + 6;
    await give(page, 'syst', next);
    await save(page).click();
    await expect(panel(page)).toHaveCount(0, { timeout: SLOW });

    const after = await encounter(done.encounter);
    expect(
      pressure(after).map((o) => o.value),
      'the new answer on the server',
    ).toEqual([next]);
    const others = (e: typeof before) =>
      flat(e.obs)
        .filter((o) => o.concept.uuid !== concept)
        .map((o) => o.uuid)
        .sort();
    expect(others(after), 'every other answer is the same one, untouched').toEqual(others(before));
    const struck = await ask('GET', `/obs/${old.uuid}?v=custom:(uuid,voided,value)`);
    expect(struck.status, 'the old answer can still be read').toBe(200);
    expect(struck.body).toMatchObject({ voided: true, value: old.value });

    // And the chart, without a reload.
    await site.openEncounters(page);
    await row.getByRole('button', { name: /expand/i }).click({ timeout: SLOW });
    const table = page.getByRole('table').filter({ hasText: 'Encounter type' });
    const shows = (value: unknown) =>
      new RegExp(`${escape(squeeze(old.concept.display))}\\s*${String(value)}(?!\\d)`);
    await expect(table).toContainText(shows(next));
    await expect(table).not.toContainText(shows(old.value));
  },
);
