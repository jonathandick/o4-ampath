// Not run by ./check while red: docs/edit-panel-behind.md. Written to live in checks/scenarios/.
//
// Beside scenario 9. A form saved and then opened again for editing from "All encounters", with no
// reload of the page between: the edit panel stands in front, its "Save" can be pressed, and the
// change is sent. Scenario 9 loads the chart again before it edits, so it cannot see this.
//
// The patient is made here, so that the forms this saves are nobody else's "newest".
import { expect, test } from '@playwright/test';
import { question, RETURN_FORM, STABLE_WOMAN } from '../lib/answers.ts';
import { clinicId, encounter, encountersOf, flat, haveVisit, must } from '../lib/backend.ts';
import { visitKind } from '../lib/saved.ts';
import * as site from '../lib/site.ts';

const { field, give, giveAll, openForm, panel, save, SLOW } = site;

/** A made-up woman of this run's own, on a visit. */
async function newPatient(): Promise<string> {
  const [source] = (
    await must<{ results: { uuid: string; identifierType: { uuid: string } }[] }>(
      'GET',
      '/idgen/identifiersource?v=custom:(uuid,identifierType:(uuid))',
    )
  ).results;
  if (!source) throw new Error('the test backend gives no patient identifiers');
  const id = await must<{ identifier: string }>(
    'POST',
    `/idgen/identifiersource/${source.uuid}/identifier`,
    {},
  );
  const made = await must<{ uuid: string }>('POST', '/patient', {
    person: {
      names: [{ givenName: 'Reopened', familyName: 'Reopencheck', preferred: true }],
      gender: 'F',
      birthdate: '1990-01-01',
    },
    identifiers: [
      {
        identifier: id.identifier,
        identifierType: source.identifierType.uuid,
        location: await clinicId(),
        preferred: true,
      },
    ],
  });
  await haveVisit(made.uuid, (await visitKind()).uuid);
  return made.uuid;
}

test(
  '9b: a form just saved, opened again with no reload, is in front; its "Save" can be pressed and sends the change',
  { tag: '@s9' },
  async ({ page, context }) => {
    await site.logIn(context);
    const patient = await newPatient();
    await openForm(page, patient, RETURN_FORM);
    await giveAll(page, STABLE_WOMAN);
    await save(page).click();
    await expect(panel(page)).toHaveCount(0, { timeout: SLOW });
    const [saved] = await encountersOf(patient);
    if (!saved) throw new Error('the new form was not saved');

    // From here on the page is never loaded again.
    await site.openEncounters(page);
    await site
      .encounterRows(page, RETURN_FORM)
      .first()
      .getByRole('button', { name: 'Encounter table actions menu' })
      .click({ timeout: SLOW });
    await page.getByRole('menuitem', { name: 'Edit this encounter' }).click();
    await expect(field(page, 'syst')).toHaveValue(/\S/, { timeout: SLOW });

    await save(page).scrollIntoViewIfNeeded();
    const where = (): Promise<string> =>
      save(page).evaluate((button) => {
        const { x, y, width, height } = button.getBoundingClientRect();
        const [atX, atY] = [x + width / 2, y + height / 2];
        if (atX < 0 || atY < 0 || atX > window.innerWidth || atY > window.innerHeight)
          return `outside the window, at x=${String(Math.round(atX))} y=${String(Math.round(atY))}`;
        return button.contains(document.elementFromPoint(atX, atY))
          ? 'in front'
          : 'under something else';
      });
    await expect.poll(where, { message: 'where the "Save" of the edit is' }).toBe('in front');

    const concept = question('syst').questionOptions?.concept;
    const pressure = async () =>
      flat((await encounter(saved.uuid)).obs)
        .filter((o) => o.concept.uuid === concept)
        .map((o) => Number(o.value));
    const next = Number((await pressure())[0]) + 6;
    await give(page, 'syst', next);
    await save(page).click();
    await expect(panel(page)).toHaveCount(0, { timeout: SLOW });
    expect(await pressure(), 'the change is on the server').toEqual([next]);
  },
);
