// Rows in rows on the screen (docs/forms/nested-groups-finding.md, at the top of the repository,
// section 13, "What the screen draws", and item 11 of "For a checks sitting to write first"). Written
// from that section, by the attributes and the words the rows one level deep have today; the screen's
// code decides nothing here. The form, the patient and every answer are made up.
import { expect, test, type Locator, type Page } from '@playwright/test';
import { C, heldEncounter, number, onePage, type Json } from '../support/made-up.js';
import { save, seven, state, writesOfEdit } from '../support/s7.js';
import { at } from '../support/s8.js';
import {
  PIECE,
  axeProblems,
  calls,
  input,
  open,
  sentPlan,
  titled,
  typeInto,
  type Setup,
} from '../support/screen.js';

/** One check, by its id, declared here so that the runner names this file. */
function check(id: string, words: string, body: (args: { page: Page }) => Promise<void>): void {
  test(titled(id, words), PIECE, body);
}

const group = (id: string, label: string, concept: string, questions: Json[]): Json => ({
  label,
  type: 'obsGroup',
  id,
  questionOptions: { rendering: 'repeating', concept },
  questions,
});
const FORM = onePage('rows in rows', [
  group('outer', 'Illness', C.complaints, [
    number('direct', 'Year'),
    group('inner', 'Drugs', C.onset, [number('deep', 'Tablets'), number('other', 'Days')]),
  ]),
]);

/** Today's words: a row is named by its group's label and its place; so is the button that ends it. */
const rowNamed = (within: Page | Locator, name: string): Locator =>
  within.getByRole('group', { name, exact: true });
/** The "Add" of one group at one address, and not that of a group drawn inside it. */
const addOf = (page: Page, address: string): Locator =>
  page.locator(
    `xpath=//*[@data-o4-action="addRow"][ancestor::*[@data-o4-address][1][@data-o4-address="${address}"]]`,
  );
const add = async (page: Page, address: string): Promise<void> => {
  await addOf(page, address).focus();
  await page.keyboard.press('Enter');
};
const remove = async (within: Page | Locator, page: Page, name: string): Promise<void> => {
  await within.getByRole('button', { name: `Remove ${name}`, exact: true }).focus();
  await page.keyboard.press('Enter');
};
/** The addresses at which a question is drawn, in the page's order. */
const drawnAt = (page: Page, id: string): Promise<(string | null)[]> =>
  page
    .locator(`[data-o4-question="${id}"]`)
    .evaluateAll((els) => els.map((e) => e.getAttribute('data-o4-address')));

type Tree = [path: string, holds: unknown];
interface Sent {
  path: string;
  value: unknown;
  members?: Sent[];
}
const treeOf = (o: Sent): Tree => [
  o.path.replace(/^o4-forms-/, ''),
  o.members ? o.members.map(treeOf) : o.value,
];
const sentTrees = async (page: Page): Promise<Tree[]> =>
  (((await sentPlan(page))?.['observations'] ?? []) as Sent[]).map(treeOf);

/** Two illnesses: the first with one row of drugs, the second with two. */
async function fillTwo(page: Page): Promise<void> {
  await add(page, 'outer');
  await typeInto(page, 'direct#0', '20');
  await add(page, 'inner#0');
  await typeInto(page, 'deep#0#0', '30');
  await add(page, 'outer');
  await typeInto(page, 'direct#1', '21');
  await add(page, 'inner#1');
  await add(page, 'inner#1');
  await typeInto(page, 'deep#1#0', '31');
  await typeInto(page, 'other#1#1', '41');
}

check(
  'rows-in-rows-screen-drawn',
  'an inner row added in the second outer row is drawn there and nowhere else, at the address of both rows, and is named by its place inside the outer row it is in; each answer goes to its own row, and what is saved holds each inner row in its own outer row; axe clean',
  async ({ page }) => {
    await open(page, seven(FORM));
    await add(page, 'outer');
    await add(page, 'outer');
    await expect(addOf(page, 'inner#0')).toHaveCount(1);
    await expect(addOf(page, 'inner#1')).toHaveCount(1);
    expect(await drawnAt(page, 'deep')).toEqual([]);
    await add(page, 'inner#1');
    await expect(at(page, 'deep#1#0')).toHaveCount(1);
    expect(await drawnAt(page, 'deep')).toEqual(['deep#1#0']);
    await expect(rowNamed(rowNamed(page, 'Illness 2'), 'Drugs 1').locator(at(page, 'deep#1#0'))).toHaveCount(1); // prettier-ignore
    await expect(rowNamed(rowNamed(page, 'Illness 1'), 'Drugs 1')).toHaveCount(0);
    await add(page, 'inner#1');
    await add(page, 'inner#0');
    expect(await drawnAt(page, 'deep')).toEqual(['deep#0#0', 'deep#1#0', 'deep#1#1']);
    await expect(rowNamed(rowNamed(page, 'Illness 2'), 'Drugs 2').locator(at(page, 'deep#1#1'))).toHaveCount(1); // prettier-ignore
    await typeInto(page, 'deep#1#0', '31');
    await expect(input(page, 'deep#0#0')).toHaveValue('');
    await expect(input(page, 'deep#1#1')).toHaveValue('');
    await typeInto(page, 'deep#0#0', '30');
    await typeInto(page, 'other#1#1', '41');
    expect(await axeProblems(page)).toEqual([]);
    await save(page);
    await state(page, 'saved');
    expect(await sentTrees(page)).toEqual([
      ['outer-0', [['inner-0-0', [['deep-0-0', 30]]]]],
      ['outer-1', [['inner-1-0', [['deep-1-0', 31]]], ['inner-1-1', [['other-1-1', 41]]]]], // prettier-ignore
    ]);
  },
);
check(
  'rows-in-rows-screen-removed',
  'an inner row removed is gone, with its answers, and the other outer row’s is not; an outer row removed takes its inner rows with it, and an outer row added after begins with none of them; the rows that stay keep their addresses, and what is saved holds them alone',
  async ({ page }) => {
    await open(page, seven(FORM));
    await fillTwo(page);
    await remove(rowNamed(page, 'Illness 2'), page, 'Drugs 1');
    expect(await drawnAt(page, 'deep')).toEqual(['deep#0#0', 'deep#1#1']);
    await expect(input(page, 'deep#0#0')).toHaveValue('30');
    await expect(input(page, 'other#1#1')).toHaveValue('41');
    await remove(page, page, 'Illness 1');
    expect(await drawnAt(page, 'direct')).toEqual(['direct#1']);
    expect(await drawnAt(page, 'deep')).toEqual(['deep#1#1']);
    await add(page, 'outer');
    expect(await drawnAt(page, 'direct')).toEqual(['direct#1', 'direct#2']);
    expect(await drawnAt(page, 'deep')).toEqual(['deep#1#1']);
    // The last outer row removed with what is in it, and one added: whatever its number, it is empty.
    await typeInto(page, 'direct#2', '22');
    await add(page, 'inner#2');
    await typeInto(page, 'deep#2#0', '32');
    await remove(page, page, 'Illness 2');
    await add(page, 'outer');
    const [, last = ''] = (await drawnAt(page, 'direct')) as string[];
    const row = last.replace('direct#', '');
    await expect(input(page, last)).toHaveValue('');
    expect(await drawnAt(page, 'deep')).toEqual(['deep#1#1']);
    await add(page, `inner#${row}`);
    expect(await drawnAt(page, 'deep')).toEqual(['deep#1#1', `deep#${row}#0`]);
    await expect(input(page, `deep#${row}#0`)).toHaveValue('');
    await save(page);
    await state(page, 'saved');
    expect(await sentTrees(page)).toEqual([['outer-1', [['direct-1', 21], ['inner-1-1', [['other-1-1', 41]]]]]]); // prettier-ignore
  },
);

/** Two outer rows as the server holds them, the inner rows not running on: 0 in the first, 1 and 3. */
function heldRows(): Setup['saved'] {
  const held = heldEncounter('2026-12-22T08:00:00.000+0000', []);
  const W = C.weight;
  const of = (path: string, concept: string, value: number | null, group: string | null): Json => ({
    uuid: `made-up ${path}`,
    namespace: 'o4-forms',
    path: `o4-forms-${path}`,
    concept,
    value,
    group: group === null ? null : `made-up ${group}`,
  });
  const observations = [
    of('outer-0', C.complaints, null, null),
    of('direct-0', W, 20, 'outer-0'),
    of('inner-0-0', C.onset, null, 'outer-0'),
    of('deep-0-0', W, 30, 'inner-0-0'),
    of('outer-1', C.complaints, null, null),
    of('direct-1', W, 21, 'outer-1'),
    of('inner-1-1', C.onset, null, 'outer-1'),
    of('deep-1-1', W, 30, 'inner-1-1'),
    of('inner-1-3', C.onset, null, 'outer-1'),
    of('other-1-3', W, 43, 'inner-1-3'),
  ].map((o, _, list) =>
    o['value'] === null
      ? { ...o, members: list.filter((m) => m['group'] === o['uuid']).map((m) => m['uuid']) }
      : o,
  );
  return { ...held, observations } as Setup['saved'];
}
check(
  'rows-in-rows-screen-saved',
  'a saved encounter opened to edit draws the rows its answers name, at both levels, each answer in its own; an inner answer changed and an inner row added in the second outer row: the edit changes that one and adds that row there, numbered after the last, and touches nothing else',
  async ({ page }) => {
    const saved = heldRows() as Json & { uuid: string };
    const setup = { ...seven(FORM), saved, encounterUuid: saved.uuid } as Setup;
    await open(page, setup, 'editOpen');
    expect(await drawnAt(page, 'direct')).toEqual(['direct#0', 'direct#1']);
    expect(await drawnAt(page, 'deep')).toEqual(['deep#0#0', 'deep#1#1', 'deep#1#3']);
    for (const [address, value] of [
      ['deep#0#0', '30'],
      ['deep#1#1', '30'],
      ['deep#1#3', ''],
      ['other#1#3', '43'],
    ] as const)
      // prettier-ignore
      await expect(input(page, address)).toHaveValue(value);
    await typeInto(page, 'deep#1#1', '35');
    await add(page, 'inner#1');
    expect(await drawnAt(page, 'deep')).toEqual(['deep#0#0', 'deep#1#1', 'deep#1#3', 'deep#1#4']);
    await typeInto(page, 'deep#1#4', '34');
    await save(page);
    await expect.poll(async () => (await calls(page, 'editEncounter')).length).toBe(1);
    const writes = await writesOfEdit(page);
    expect(Object.keys(writes).sort()).toEqual(['add', 'replace']);
    expect(writes['replace']).toMatchObject([{ uuid: 'made-up deep-1-1', value: 35 }]);
    expect(writes['add']).toMatchObject([
      { path: 'o4-forms-inner-1-4', inGroup: 'made-up outer-1', members: [{ path: 'o4-forms-deep-1-4', value: 34 }] }, // prettier-ignore
    ]);
    for (const list of Object.values(writes)) expect(list).toHaveLength(1);
  },
);
