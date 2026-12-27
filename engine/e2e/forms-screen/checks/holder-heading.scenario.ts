// The heading of a holder: an entry that has a label and questions and nothing else (docs/forms/
// nested-groups-finding.md, at the top of the repository, sections 3 and 6, question 2, as the project
// owner answered it on 27 Dec 2026: the heading is shown above its questions). What is saved is held
// at the core too (e2e/forms/checks/holders.check.ts). Written from that page; the screen's code was
// not read. The form, the person and every answer are made up.
import { expect, test } from '@playwright/test';
import { C, number, onePage } from '../support/made-up.js';
import { save, sentObs, seven, state } from '../support/s7.js';
import {
  PIECE,
  axeProblems,
  drawnIds,
  open,
  panel,
  row,
  titled,
  typeInto,
} from '../support/screen.js';

const HEADING = 'Made-up heading';
const HOLDER = onePage('a holder', [
  number('before', 'Before it', {}, { concept: C.pulse }),
  {
    label: HEADING,
    questions: [
      number('first', 'First in it', {}, { concept: C.pulse }),
      number('last', 'Last in it', {}, { concept: C.pulse }),
    ],
  },
  number('after', 'After it', {}, { concept: C.pulse }),
]);

test(
  titled(
    'holder-screen-heading',
    'the holder’s label is a heading above its questions and below what stands before it; the questions are in the form’s order; nothing is drawn or sent for the holder itself; axe clean',
  ),
  PIECE,
  async ({ page }) => {
    await open(page, seven(HOLDER));
    const heading = panel(page).getByRole('heading', { name: HEADING, exact: true });
    await expect(heading).toHaveCount(1);
    await expect(heading).toBeVisible();
    const top = async (of: typeof heading): Promise<number> => (await of.boundingBox())?.y ?? NaN;
    const down = [
      await top(row(page, 'before')),
      await top(heading),
      await top(row(page, 'first')),
      await top(row(page, 'last')),
      await top(row(page, 'after')),
    ];
    expect(
      down.every((y, i) => i === 0 || y > (down[i - 1] ?? NaN)),
      down.join(', '),
    ).toBe(true);
    const asked = ['before', 'first', 'last', 'after'];
    expect((await drawnIds(page)).slice(-4)).toEqual(asked);
    expect(await axeProblems(page)).toEqual([]);
    for (const [i, id] of asked.entries()) await typeInto(page, id, String(70 + i));
    await save(page);
    await state(page, 'saved');
    expect((await sentObs(page)).map((o) => [o.kind, o.value])).toEqual(
      asked.map((_, i) => ['number', 70 + i]),
    );
  },
);
