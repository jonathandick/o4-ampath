// From the fresh run of 23 Dec 2026. An earlier visit's form, opened, read "(AMPATH test data)" or
// "(stand-in, test data)" after very many questions and answers: the names of the made-up concepts
// on the test server. A reader could take the page for AMPATH's own data.
import { expect, test } from '@playwright/test';
import { RETURN_FORM } from '../lib/answers.ts';
import { encountersOf, patient } from '../lib/backend.ts';
import { dayOf, earlierForms, written } from '../lib/people.ts';
import { encounterRows, logIn, openChart, openEncounters, SLOW, squeeze } from '../lib/site.ts';

const MARKS = /\(AMPATH test data\)|\(stand-in, test data\)/gi;

test(
  '4e: an earlier form, opened, names nothing as AMPATH’s or a stand-in’s test data',
  { tag: '@s4' },
  async ({ context, page }) => {
    await logIn(context);
    const { uuid } = await patient('Wanjiru Sample');
    const earlier = earlierForms(await encountersOf(uuid));
    expect(earlier.length, 'earlier adult return forms on the test backend').toBeGreaterThan(0);
    await openChart(page, uuid);
    await openEncounters(page);
    for (const e of earlier) {
      const row = encounterRows(page, RETURN_FORM).filter({
        hasText: written(dayOf(e.encounterDatetime)),
      });
      await row.getByRole('button', { name: /expand/i }).click({ timeout: SLOW });
    }
    const tables = page.getByRole('table').filter({ hasText: 'Encounter type' });
    await expect(tables.first()).toContainText(/weight/i, { timeout: SLOW });
    const said = squeeze((await tables.allInnerTexts()).join(' '));
    expect(said.match(MARKS) ?? [], 'marks of test data on the page').toEqual([]);
  },
);
