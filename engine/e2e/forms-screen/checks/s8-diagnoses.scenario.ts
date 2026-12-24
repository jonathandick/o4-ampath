// Sprint 8 on the screen: diagnoses in the order entered (specs/o4-forms-s8-amendment.md, rows S8-Ga,
// Gb and Gd; the mockup S8 90). Written from those and sections 22 and 22b of
// the design note alone; the screen's code is not read. Every person is made up.
import { expect, test, type Page } from '@playwright/test';
import { type Json } from '../support/made-up.js';
import {
  ANAEMIA,
  HYPERTENSION,
  LIST,
  LISTS,
  MALARIA,
  NAMES,
  PRIMARY,
  SECONDARY,
  SEVERE_MALARIA,
  TODAY,
  action,
  chosen,
  diagnosis,
  pick,
  removeOf,
  savedSlice,
  sentEdit,
} from '../support/s6.js';
import { save, state } from '../support/s7.js';

import {
  PIECE,
  axeProblems,
  calls,
  open,
  sentPlan,
  titled,
  type Setup,
} from '../support/screen.js';

/** One check, by its id, declared here so that the runner names this file. */
function check(id: string, words: string, body: (args: { page: Page }) => Promise<void>): void {
  test(titled(id, words), PIECE, body);
}

// ---- Diagnoses in the order entered (S8 90).

const FOUR = [HYPERTENSION, ANAEMIA, MALARIA, SEVERE_MALARIA];
const NEW: Setup = { ...TODAY, formText: LISTS, diagnoses: LIST, names: NAMES };
const primary = diagnosis(PRIMARY, MALARIA, 2, 'diagnosis-primary');
const rows = (page: Page) => chosen(page, SECONDARY).locator('[data-o4-chosen-name]');
const namesOf = (...concepts: string[]) => concepts.map((c) => NAMES[c] ?? c);
const editOf = (diagnoses: Json[]): Setup => {
  const saved = savedSlice({ diagnoses });
  return { ...NEW, encounterUuid: saved.uuid, saved };
};
/**
 * The n-th diagnosis entered, held under a version 7 id made after the one before it, which is what
 * carries the order (section 22b). Made up; the data layer makes the real ones.
 */
const entered = (concept: string, n: number): Json =>
  diagnosis(
    SECONDARY,
    concept,
    3,
    `0198d000-000${String(n)}-7000-8000-00000000000${String(9 - n)}`,
  );
interface DiagnosesEdit {
  diagnoses: { void: { uuid: string }[]; add: { concept: string }[] };
}

check(
  's8-screen-Ga',
  'S8-Ga, S8-Gc: four diagnoses entered in one question and saved: each is sent once, in the order entered, all with the question’s one rank and confirmed; opened to edit from a server that answers in another order, they stand in the order entered; axe clean (S8 90; planted faults 30 and 31)',
  async ({ page }) => {
    await open(page, NEW);
    await pick(page, PRIMARY, MALARIA);
    for (const c of FOUR) await pick(page, SECONDARY, c);
    await expect(rows(page)).toHaveText(namesOf(...FOUR));
    await save(page);
    await state(page, 'saved');
    const sent = ((await sentPlan(page))?.['diagnoses'] ?? []) as {
      concept: string;
      rank: number;
      certainty: string;
    }[];
    expect(sent.slice(1).map((d) => [d.concept, d.rank, d.certainty])).toEqual(
      FOUR.map((c) => [c, 3, 'CONFIRMED']),
    );
    const [a, b, c, d] = FOUR.map(entered) as [Json, Json, Json, Json];
    for (const server of [
      [c, primary, a, d, b],
      [d, c, b, a, primary],
    ]) {
      const other = await page.context().newPage();
      await open(other, editOf(server), 'editOpen');
      await expect(rows(other)).toHaveText(namesOf(...FOUR));
      expect(await axeProblems(other)).toEqual([]);
    }
  },
);

check(
  's8-screen-Gb',
  'S8-Gb: four held, the second removed and another added: the edit strikes out the one and adds the other, and names none of the three kept; opened again, whatever the server’s order: first, third, fourth, the new one last (S8 90; planted fault 30)',
  async ({ page }) => {
    const MIXED = LIST.find((d) => d.display === 'Mixed Malaria')?.uuid ?? '';
    const held = FOUR.map(entered);
    await open(page, editOf([primary, ...held].reverse()), 'editOpen');
    await expect(rows(page)).toHaveText(namesOf(...FOUR));
    await removeOf(page, SECONDARY, ANAEMIA).click();
    await pick(page, SECONDARY, MIXED);
    const now = [HYPERTENSION, MALARIA, SEVERE_MALARIA, MIXED];
    await expect(rows(page)).toHaveText(namesOf(...now));
    await action(page, 'save').click();
    await expect.poll(async () => (await calls(page, 'editEncounter')).length).toBe(1);
    const { diagnoses } = (await sentEdit(page)) as unknown as DiagnosesEdit;
    expect(diagnoses.void.map((d) => d.uuid)).toEqual([held[1]?.['uuid']]);
    expect(diagnoses.add.map((d) => d.concept)).toEqual([MIXED]);
    const kept = held.filter((d) => d['concept'] !== ANAEMIA);
    const again = await page.context().newPage();
    await open(again, editOf([entered(MIXED, 4), ...kept.reverse(), primary]), 'editOpen');
    await expect(rows(again)).toHaveText(namesOf(...now));
  },
);

check(
  's8-screen-Gd',
  'S8-Gd: a form saved before this sprint, whose diagnoses carry no order: each is shown once, in its own question, as the server gives them; one added: it alone is in the edit, nothing is struck out or sent again; at the next opening, the server giving it first, it is still last (S8 90; planted fault 32)',
  async ({ page }) => {
    // Ids that are not version 7, and that would sort the other way.
    const old = [
      diagnosis(SECONDARY, MALARIA, 3, 'f0000000-0000-4000-8000-000000000001'),
      diagnosis(SECONDARY, HYPERTENSION, 3, 'a0000000-0000-4000-8000-000000000002'),
    ];
    await open(page, editOf([primary, ...old]), 'editOpen');
    await expect(rows(page)).toHaveText(namesOf(MALARIA, HYPERTENSION));
    await expect(chosen(page, PRIMARY)).toHaveCount(1);
    await pick(page, SECONDARY, ANAEMIA);
    await expect(rows(page)).toHaveText(namesOf(MALARIA, HYPERTENSION, ANAEMIA));
    await action(page, 'save').click();
    await expect.poll(async () => (await calls(page, 'editEncounter')).length).toBe(1);
    const { diagnoses } = (await sentEdit(page)) as unknown as DiagnosesEdit;
    expect(diagnoses.void).toEqual([]);
    expect(diagnoses.add.map((d) => d.concept)).toEqual([ANAEMIA]);
    const again = await page.context().newPage();
    await open(again, editOf([entered(ANAEMIA, 0), primary, ...old]), 'editOpen');
    await expect(rows(again)).toHaveText(namesOf(MALARIA, HYPERTENSION, ANAEMIA));
  },
);
