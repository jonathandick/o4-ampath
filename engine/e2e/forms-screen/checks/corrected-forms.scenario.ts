// Defaulter tracing v1.2 as the site's correction leaves it, drawn, filled and saved on the screen.
// The entry itself, and how it is applied, are held by e2e/forms/checks/corrected-forms.check.ts;
// that the panel puts a site's corrections in, by the browser suite's S5 40. This suite's page hands
// the panel no corrections, so the entry's new text is put where its old text stands here, in
// memory. AMPATH's file is not edited. Everyone and every answer is made up.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import type { Json } from '../support/made-up.js';
import { giveAll, heldNow, save, sentObs, seven, state } from '../support/s7.js';
import { PIECE, input, open, row, titled } from '../support/screen.js';

const FORMS = path.join(import.meta.dirname, '../../../harness/forms');
const read = (name: string): string => readFileSync(path.join(FORMS, name), 'utf8');
const [entry] = (
  JSON.parse(read('site-corrections.json')) as { id: string; old: Json; new: Json }[]
).filter((each) => each.id === 'defaulter-tracing-1.2-facilityDrugs');
if (!entry) throw new Error('the site’s list has no entry for defaulter tracing v1.2');

const form = JSON.parse(read('ampath/poc defaulter tracing form v1.2.json')) as {
  pages: { sections: { questions: Json[] }[] }[];
};
let put = 0;
for (const { questions } of form.pages.flatMap((page) => page.sections))
  for (const [at, question] of questions.entries())
    if (JSON.stringify(question) === JSON.stringify(entry.old)) {
      questions[at] = entry.new;
      put += 1;
    }

const YES = 'a899b35c-1350-11df-a1f1-0026b9348838';
const REFILL_ELSEWHERE = '116977f1-aeaa-4a4e-91db-d63a1be9d3f5';
const PLACE_TYPED = 'Synthetic facility 0042';

test(
  titled(
    'corrected-screen-tracing',
    'defaulter tracing v1.2, corrected: "Which facility did the patient pick drugs from:" comes when a refill in another facility is ticked, as a box to type in; the form is saved, and the server holds the name as typed, on AMPATH’s concept',
  ),
  PIECE,
  async ({ page }) => {
    expect(put).toBe(1);
    await open(page, seven(JSON.stringify(form)));
    await expect(row(page, 'facilityDrugs')).toHaveCount(0);
    await giveAll(page, {
      date_missed_appointment: '2026-12-01',
      followUp: 'a89de832-1350-11df-a1f1-0026b9348838',
      whoReached: 'a8a089fc-1350-11df-a1f1-0026b9348838',
      phoneAttempts: YES,
      patientIssues: [REFILL_ELSEWHERE],
      facilityDrugs: PLACE_TYPED,
      attemptNumber: 1,
      outcomeReached: '0ff6c442-9610-4017-8435-e05676825632',
      assNote: 'Synthetic note 0042',
    });
    await expect(input(page, 'facilityDrugs')).toHaveValue(PLACE_TYPED);
    await save(page);
    await state(page, 'saved');
    const { concept } = entry.old['questionOptions'] as { concept: string };
    const asked = { concept, value: PLACE_TYPED };
    expect((await sentObs(page)).filter((o) => o.concept === concept)).toEqual([
      expect.objectContaining({ ...asked, kind: 'text' }),
    ]);
    const held = (await heldNow(page))['observations'] as Json[];
    expect(held.filter((o) => o['concept'] === concept)).toEqual([expect.objectContaining(asked)]);
  },
);
