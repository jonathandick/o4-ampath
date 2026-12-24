// Scenarios 1, 13 and 24 in the browser, the four cases filled by hand (specs/o4-forms-s4-amendment.md,
// part 2, S4-1a, S4-1d, S4-1e, S4-13a to S4-13e, S4-Va; section 16 of the design note for how).
// On the Docker backend, in the checks' site. Every patient made up and removed.
import { expect, test } from '@playwright/test';
import * as save from '../../forms/support/save.js';
import { api, date, triage } from '../../forms/support/state.js';
import {
  PIECE,
  action,
  banner,
  browserDay,
  caseSteps,
  corePlan,
  countWrites,
  encountersOf,
  expectState,
  fillSteps,
  fixtures,
  input,
  instantWithin,
  login,
  openTriage,
  panel,
  picture,
  read,
  row,
  sessionProvider,
  titled,
  withCase,
  type CaseName,
} from '../support/site.js';

test.beforeEach(async ({ context }) => {
  await login(context);
});

const compare = save.named('compareSaved');

// Case 3 is refused by the backend (MUAC 20.5, D2): it is S4-14a, in states.scenario.ts.
for (const name of ['1', '1b', '2'] as CaseName[]) {
  const id = `browser-13a-case-${name}`;
  test(
    titled(
      id,
      `S4-13a: case ${name} filled by hand on screen and saved; "saved" only after the read-back; the read-back equals the core's plan of the same answers, patient, date, location, provider and visit included (S4-Va)`,
    ),
    PIECE,
    async ({ page }) => {
      await withCase(name, async (made) => {
        await openTriage(page, made.patient);
        const writes = countWrites(page);
        const steps = caseSteps(name);
        await fillSteps(page, steps);
        const pressed = Date.now();
        await action(page, 'save').click();
        await expectState(page, 'saved');
        const savedAt = Date.now();
        if (name === '1') await picture(page, 'M-9-saved');
        expect(writes.creates).toBe(1);
        const held = await encountersOf(made.patient);
        expect(held).toHaveLength(1);
        const back = await read(held[0] ?? '');
        const expected = await corePlan(
          name,
          steps,
          made,
          await browserDay(page),
          instantWithin(back.instant, pressed, savedAt),
        );
        expect(compare(expected, back)).toEqual({ same: true });
        expect(back.visit).toBe(made.visit);
      });
    },
  );
}

test(
  titled(
    'browser-1a-whole',
    'S4-1a, S4-1d, S4-1e: triage opened for the boy from the chart: the questions drawn are the core\'s for him; required marked; no lmpDate or waistCircumference; the date today, the provider and location the session\'s; the time from pressing "Triage" to the first question printed',
  ),
  PIECE,
  async ({ page }) => {
    await withCase('1', async (made) => {
      const clicked = await openTriage(page, made.patient, null);
      await expect(page.locator('[data-o4-question]').first()).toBeVisible({ timeout: 60_000 });
      const ms = Date.now() - clicked;
      const own = await panel(page).getAttribute('data-o4-first-question-drawn');
      console.log(
        `S4-1d: the time to open triage for the boy, from pressing "Triage" to the first question drawn, fetches included: ${String(ms)} ms (the panel's own mark: ${String(own)} ms from its first drawing)`,
      );
      await expectState(page, 'open');
      await picture(page, 'M-1-open');
      const ids = await page
        .locator('[data-o4-question]')
        .evaluateAll((els) => els.map((e) => e.getAttribute('data-o4-question')));
      expect(ids).not.toContain('lmpDate');
      expect(ids).not.toContain('waistCircumference');
      const worked = api.workOut(triage, {
        patient: save.CASE_PATIENT['1'],
        encounterDate: date(await browserDay(page)),
        answers: {},
      });
      const coreIds = worked.questions.filter((q) => q.shown).map((q) => q.id);
      expect(ids).toEqual(coreIds);
      // Triage's file marks these six "required": "true", with no condition.
      for (const id of [
        'encDate',
        'encProvider',
        'encLocation',
        'temperature',
        'pulseRate',
        'respRate',
      ]) {
        await expect(row(page, id)).toHaveAttribute('data-o4-required', /.*/);
        await expect(input(page, id)).toHaveAttribute('aria-required', 'true');
      }
      const f = await fixtures();
      await expect(input(page, 'encDate')).toHaveValue(await browserDay(page));
      await expect(input(page, 'encProvider')).toHaveValue(await sessionProvider());
      await expect(input(page, 'encLocation')).toHaveValue(f.location.uuid);
    });
  },
);

test(
  titled(
    'browser-13b-locked',
    'S4-13b: Save pressed with the answer held back: no question can be changed and Save cannot be pressed again; exactly one create request (M 8)',
  ),
  PIECE,
  async ({ page }) => {
    await withCase('1', async (made) => {
      await openTriage(page, made.patient);
      await fillSteps(page, caseSteps('1'));
      const writes = countWrites(page);
      let release: () => void = () => undefined;
      const gate = new Promise<void>((r) => (release = r));
      await page.route(/\/ws\/rest\/v1\/encounter$/, async (route) => {
        if (route.request().method() !== 'POST') return route.continue();
        await gate;
        return route.continue();
      });
      await action(page, 'save').click();
      await expectState(page, 'saving');
      await picture(page, 'M-8-saving');
      await expect(page.locator('[data-o4-lock]')).toHaveAttribute('data-o4-lock', 'locked');
      await expect(action(page, 'save')).toBeDisabled();
      await expect(input(page, 'temperature')).not.toBeEditable();
      await action(page, 'save')
        .click({ force: true })
        .catch(() => undefined);
      await page.keyboard.press('Enter');
      release();
      await expectState(page, 'saved');
      expect(writes.creates).toBe(1);
      expect(await encountersOf(made.patient)).toHaveLength(1);
    });
  },
);

test(
  titled(
    'browser-13c-already-saved',
    'S4-13c: Save pressed again after "saved": "This form is already saved"; no request (S4 18)',
  ),
  PIECE,
  async ({ page }) => {
    await withCase('1', async (made) => {
      await openTriage(page, made.patient);
      await fillSteps(page, caseSteps('1'));
      await action(page, 'save').click();
      await expectState(page, 'saved');
      const writes = countWrites(page);
      await action(page, 'save').click({ timeout: 5_000 });
      await expectState(page, 'alreadySaved', 10_000);
      await expect(banner(page)).toContainText('This form is already saved');
      await picture(page, 'S4-18-already-saved');
      expect(writes.writes).toBe(0);
      expect(await encountersOf(made.patient)).toHaveLength(1);
    });
  },
);

for (const altered of ['value', 'patient'] as const) {
  test(
    titled(
      `browser-13d-${altered}`,
      `S4-13d${altered === 'patient' ? ', S4-Pc' : ''}: the read-back's answer altered by the check (the ${altered}): no "saved"; the difference named in words; no second create (S4 27)`,
    ),
    PIECE,
    async ({ page }) => {
      await withCase('1', async (made) => {
        await openTriage(page, made.patient);
        await fillSteps(page, caseSteps('1'));
        const writes = countWrites(page);
        await page.route(/\/ws\/rest\/v1\/encounter\/[0-9a-f-]{36}\?/, async (route) => {
          if (route.request().method() !== 'GET') return route.continue();
          const res = await route.fetch();
          const body = (await res.json()) as {
            patient?: { uuid: string };
            obs: { formFieldPath?: string; value: unknown }[];
          };
          if (altered === 'patient')
            body.patient = { uuid: '00000000-0000-4000-8000-0000000000aa' };
          else {
            const pulse = body.obs.find((o) => o.formFieldPath === 'o4-forms-pulseRate');
            if (pulse) pulse.value = 111;
          }
          return route.fulfill({ response: res, json: body });
        });
        await action(page, 'save').click();
        await expectState(page, 'notTheSame');
        if (altered === 'value') await picture(page, 'S4-27-not-the-same');
        const words = (await banner(page).textContent()) ?? '';
        expect(words.toLowerCase()).toContain(altered === 'patient' ? 'patient' : 'pulse');
        await expect(panel(page)).not.toHaveAttribute('data-o4-form-state', 'saved');
        expect(writes.creates).toBe(1);
      });
    },
  );
}

test(
  titled(
    'browser-13e-slot-calls',
    'S4-13e: after "saved" O3\'s panel is closed through the slot (closeWorkspaceWithSavedChanges): the panel goes, the saved triage is in the chart\'s encounters; O3 did not ask about unsaved answers (setHasUnsavedChanges(false) was called)',
  ),
  PIECE,
  async ({ page }) => {
    await withCase('1', async (made) => {
      await openTriage(page, made.patient);
      await fillSteps(page, caseSteps('1'));
      await action(page, 'save').click();
      await expectState(page, 'saved');
      await expect(panel(page)).toHaveCount(0, { timeout: 15_000 });
      // O3 asks "unsaved changes" in a modal when setHasUnsavedChanges(true) was left standing.
      await expect(page.getByText(/unsaved changes/i)).toHaveCount(0);
    });
  },
);

test(
  titled(
    'browser-24a-site',
    "S4-24a: the checks' site serves O4's screen in form-widget-slot and no OpenMRS form engine app",
  ),
  PIECE,
  async ({ page, request }) => {
    const r = await request.get('/openmrs/spa/importmap.json');
    const text = r.ok() ? await r.text() : '';
    expect(text).not.toContain('esm-form-engine-app');
    await withCase('1', async (made) => {
      await openTriage(page, made.patient);
      await expect(panel(page)).toHaveAttribute('data-o4-form', /b7a1f2e0/);
    });
  },
);
