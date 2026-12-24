// Sprint 7 in O3's chart on the Docker backend: AMPATH's adult HIV return form v2.1 filled for case 3
// and case 6, saved, read back and opened to edit; the kind of visit of an edited encounter; and the
// facility picker's saving (specs/o4-forms-s7-amendment.md, S7-H3, S7-H6, S7-Va to Vc and S7-Fa to
// Fh; the mockups S7 64 to 66 and 70 to 72). Written by session 7E from those and section 21 of the
// design note alone; the screen's code is not read. Every patient is made up, and removed.
//
// The checks on v2.1 need session 7A's test data and v2.1 in the checks' site. "Is the patient on
// ART?" is held as a coded concept there, against AMPATH's dictionary: test data (Q2).
import { expect, test, type Page } from '@playwright/test';
import { chosen, removeOf, results, said, search, status } from '../../forms-screen/support/s6.js';
import {
  CASE_3,
  CASE_6,
  PLAINLY,
  answer,
  conceptOf,
  giveAll,
  returnDate,
  searchAndChoose,
  tag,
  type Answers,
} from '../../forms-screen/support/s7.js';
import { choose, dayFrom, openNewestEncounter } from '../support/s5.js';
import { heldOrders, newest, recordOf, restOk, writesOf } from '../support/s6.js';
import {
  KIND_D164,
  PICKER_CONCEPT,
  answersHeld,
  beginVisit,
  endVisit,
  fixtures7,
  kindName,
  lines,
  openSeven,
  placesBeginning,
  withPerson,
  type Held,
} from '../support/s7.js';
import {
  PIECE,
  action,
  axeProblems,
  banner,
  browserDay,
  expectState,
  fixtures,
  input,
  login,
  panel,
  picture,
  row,
  setAnswer,
  titled,
} from '../support/site.js';

test.beforeEach(async ({ context }) => {
  await login(context);
});

const gone = (page: Page) => expect(panel(page)).toHaveCount(0, { timeout: 15_000 });
async function save(page: Page, state: string): Promise<void> {
  await action(page, 'save').click();
  await expectState(page, state, 120_000); // the server takes seconds over a form of this size
}
/** The answers given, as the server should hold them: one line each, a tick-box list one for each. */
const given = (answers: Answers): string[] =>
  Object.entries(answers)
    .filter(([id]) => id !== 'finalDiagnosisId' && id !== 'order1')
    .flatMap(([id, v]) => (Array.isArray(v) ? v : [v]).map((one) => `${id} = ${String(one)}`))
    .sort();
const byUuid = (held: Held[]): string[] => held.map((o) => o.uuid).sort();

// ---- S7-H3 and S7-H6: the two cases saved.

test(
  titled(
    's7-browser-H3',
    'S7-H3, steps 7 to 9: case 3 filled whole, "+15 days" pressed, saved in one request; the server holds every answer once and nothing else, the viral load ordered once, the rating not at all; opened to edit; the indication changed: it alone is struck out and replaced, the order is the same one (planted faults 20, 22 and 29)',
  ),
  PIECE,
  async ({ page }) => {
    test.setTimeout(300_000);
    const { unnamedKind } = await fixtures7();
    await withPerson({ gender: 'M', birthdate: '1974-03-14', kind: unnamedKind }, async (made) => {
      const clicked = await openSeven(page, made.patient, 'return');
      console.log(`s7-browser-H3: v2.1 open after ${String(Date.now() - clicked)} ms`);
      const today = await browserDay(page);
      await giveAll(page, { ...PLAINLY, ...CASE_3 });
      await returnDate(page, 'rtc', 15, 'days').click();
      const back = dayFrom(today, 15);
      await expect(input(page, 'rtc')).toHaveValue(back);
      await expect(tag(page, 'scoreMo4', 'notSaved')).toHaveCount(1);
      await picture(page, 'S7-72-case-3');
      const writes = writesOf(page);
      await save(page, 'saved');
      expect(writes.map((w) => w.to)).toEqual(['encounter']);
      await gone(page);
      const uuid = await newest(made.patient);
      const before = await answersHeld(uuid);
      const all = { ...PLAINLY, ...CASE_3, rtc: back, moriskyScore4: 3, moriskyScore: 3 };
      expect(lines(before)).toEqual(given(all));
      const orders = await heldOrders(made.patient);
      expect(orders.map((o) => o.concept)).toEqual([answer('order1', 'Viral load')]);

      await openNewestEncounter(page, made.patient);
      await expect(input(page, 'dtgIndication')).toHaveValue(String(CASE_3['dtgIndication']));
      await expect(input(page, 'rtc')).toHaveValue(back);
      await expect(chosen(page, 'order1', answer('order1', 'Viral load'))).toHaveCount(1);
      await picture(page, 'S7-72-case-3-edit');
      const OTHER = answer('dtgIndication', 'Constructive regimen');
      await choose(page, 'dtgIndication', OTHER);
      await save(page, 'editSaved');
      expect(writes.map((w) => w.to)).toEqual(['encounter', 'encounter']);
      const after = await answersHeld(uuid);
      expect(lines(after)).toEqual(given({ ...all, dtgIndication: OTHER }));
      const others = (held: Held[]) => byUuid(held.filter((o) => o.question !== 'dtgIndication'));
      expect(others(after)).toEqual(others(before));
      expect(byUuid(after)).not.toEqual(byUuid(before));
      expect((await heldOrders(made.patient)).map((o) => o.uuid)).toEqual(
        orders.map((o) => o.uuid),
      );
    });
  },
);

const HEALTH_CENTER = '8d87236c-c2cc-11de-8d13-0010c6dffd0f';
const CLINIC = 'transfered_out_to_ampath';

test(
  titled(
    's7-browser-H6',
    'S7-H6, steps 4 and 5: case 6, transferred out to an AMPATH clinic: the visit in one request, then the person’s clinic once; the server holds each answer once and the clinic on the person, not in the visit; opened to edit, the place is the record’s, marked so; saved unchanged: no request',
  ),
  PIECE,
  async ({ page }) => {
    test.setTimeout(300_000);
    const { unnamedKind } = await fixtures7();
    await withPerson({ gender: 'F', birthdate: '1980-05-02', kind: unnamedKind }, async (made) => {
      const [ward] = await placesBeginning('Inpatient Ward');
      if (!ward) throw new Error('the backend has no Inpatient Ward');
      await openSeven(page, made.patient, 'return');
      const back = dayFrom(await browserDay(page), 29);
      const all = { ...PLAINLY, ...CASE_6, rtc: back };
      await giveAll(page, { ...PLAINLY, ...CASE_6 });
      await input(page, CLINIC).selectOption(ward.uuid);
      await setAnswer(page, 'rtc', back);
      await picture(page, 'S7-75-case-6');
      const writes = writesOf(page);
      await action(page, 'save').click();
      await expectState(page, 'saved', 120_000);
      await expect(banner(page)).toContainText(said('The patient’s record was updated'));
      expect(writes.map((w) => w.to)).toEqual(['encounter', 'person']);
      await gone(page);
      const uuid = await newest(made.patient);
      expect(lines(await answersHeld(uuid))).toEqual(given(all));
      expect((await recordOf(made.patient))[HEALTH_CENTER]).toEqual([ward.uuid]);

      await openNewestEncounter(page, made.patient);
      await expect(input(page, CLINIC)).toHaveValue(ward.uuid);
      await expect(row(page, CLINIC).locator('[data-o4-from-record]')).toContainText(
        said('From the patient’s record'),
      );
      await save(page, 'nothingChanged');
      expect(writes).toHaveLength(2);
    });
  },
);

// ---- The kind of visit (S7 66).

const PHDP = '__HnKEzCuJE';
const visitLine = (page: Page) => page.locator('[data-o4-visit]');

test(
  titled(
    's7-browser-V',
    'S7-Va, S7-Vb, S7-Vc: v2.1 opened in a visit of the kind d164c76c names that kind and asks "PHDP"; an encounter of that visit opened to edit once it has ended: the kind is still that one, read with the encounter; and still, when the patient has a later open visit of another kind (S7 66; planted faults 11 and 12)',
  ),
  PIECE,
  async ({ page }) => {
    test.setTimeout(240_000);
    const { returnForm, unnamedKind } = await fixtures7();
    await withPerson({ gender: 'M', birthdate: '1974-03-14', kind: KIND_D164 }, async (made) => {
      const known = async () => {
        await expect(visitLine(page)).toHaveAttribute('data-o4-visit', 'known');
        await expect(visitLine(page)).toContainText(await kindName(KIND_D164));
        await expect(row(page, PHDP)).toHaveCount(1);
      };
      await openSeven(page, made.patient, 'return');
      await known();
      expect(await axeProblems(page)).toEqual([]);
      await picture(page, 'S7-66-known');
      // The encounter as an earlier save would have left it, with one answer.
      const f = (await fixtures()) as unknown as {
        location: { uuid: string };
        provider: { uuid: string };
        role: { uuid: string };
      };
      const record = await restOk<{ encounterType: { uuid: string } }>(
        'GET',
        `/form/${returnForm}?v=custom:(encounterType:(uuid))`,
      );
      await restOk('POST', '/encounter', {
        patient: made.patient,
        visit: made.visit,
        form: returnForm,
        encounterType: record.encounterType.uuid,
        encounterDatetime: new Date(Date.now() - 60_000).toISOString(),
        location: f.location.uuid,
        encounterProviders: [{ provider: f.provider.uuid, encounterRole: f.role.uuid }],
        obs: [
          {
            concept: conceptOf('muac'),
            value: 250,
            formFieldNamespace: 'o4-forms',
            formFieldPath: 'o4-forms-muac',
          },
        ],
      });
      await endVisit(made.visit);
      await openNewestEncounter(page, made.patient);
      await known();
      await expect(input(page, 'muac')).toHaveValue('250');
      await beginVisit(made.patient, unnamedKind, 0);
      await openNewestEncounter(page, made.patient);
      await known();
    });
  },
);

// ---- The facility picker, on a made-up form that holds AMPATH's question.

const FACILITY = 'transferToFacility';
const WOMAN = { gender: 'F', birthdate: '1992-04-01' } as const;
const facility = async (patient: string): Promise<Held[]> =>
  (await answersHeld(await newest(patient))).filter((o) => o.concept === PICKER_CONCEPT);

test(
  titled(
    's7-browser-F',
    'S7-Fa, Fc, Fe, Ff and Fg: "in" lists the places the server has whose names begin so; Inpatient Ward chosen by keyboard and saved: held once, "saved"; opened to edit by its name with no search; the pulse changed: the place is not in the request and keeps its identity; changed to another place: replaced; cleared: struck out (S7 64, S7 65; planted faults 27 to 30)',
  ),
  PIECE,
  async ({ page }) => {
    test.setTimeout(240_000);
    await withPerson(WOMAN, async (made) => {
      const places = await placesBeginning('in');
      const [ward] = await placesBeginning('Inpatient Ward');
      const other = (await placesBeginning('')).find((p) => p.uuid !== ward?.uuid);
      if (!ward || !other) throw new Error('the backend has too few places');
      await openSeven(page, made.patient, 'picker');
      await setAnswer(page, 'pulse', 80);
      await search(page, FACILITY, 'in');
      await expect(results(page, FACILITY)).toHaveCount(places.length, { timeout: 20_000 });
      const names = await results(page, FACILITY).allInnerTexts();
      expect(names.map((n) => n.trim()).sort()).toEqual(places.map((p) => p.display).sort());
      await expect(status(page, FACILITY)).toContainText(String(places.length));
      expect(await axeProblems(page)).toEqual([]);
      await picture(page, 'S7-64-typing');
      await searchAndChoose(page, FACILITY, 'inpatient', ward.uuid);
      const writes = writesOf(page);
      await save(page, 'saved');
      await gone(page);
      const [held, ...more] = await facility(made.patient);
      expect(more).toEqual([]);
      expect(held?.value).toBe(ward.uuid);

      const name = (uuid: string) => chosen(page, FACILITY, uuid).locator('[data-o4-chosen-name]');
      await openNewestEncounter(page, made.patient);
      await expect(name(ward.uuid)).toHaveText(ward.display);
      await picture(page, 'S7-65-edit');
      await setAnswer(page, 'pulse', 84);
      await save(page, 'editSaved');
      await gone(page);
      expect(writes.map((w) => w.to)).toEqual(['encounter', 'encounter']);
      expect(JSON.stringify(writes[1]?.body)).not.toContain(PICKER_CONCEPT);
      expect(await facility(made.patient)).toEqual([held]);

      await openNewestEncounter(page, made.patient);
      await removeOf(page, FACILITY, ward.uuid).click();
      await searchAndChoose(page, FACILITY, other.display, other.uuid);
      await save(page, 'editSaved');
      await gone(page);
      const [changed, ...none] = await facility(made.patient);
      expect(none).toEqual([]);
      expect(changed?.value).toBe(other.uuid);
      expect(changed?.uuid).not.toBe(held?.uuid);

      await openNewestEncounter(page, made.patient);
      await removeOf(page, FACILITY, other.uuid).click();
      await save(page, 'editSaved');
      expect(await facility(made.patient)).toEqual([]);
    });
  },
);

test(
  titled(
    's7-browser-Fh',
    'S7-Fh: an encounter that holds words on the picker’s concept, saved long ago: opened to edit it shows the words and says that they are not a facility on this server’s list; the pulse added and saved: the words are still there, the same observation; axe clean (S7 65; planted fault 31)',
  ),
  PIECE,
  async ({ page }) => {
    test.setTimeout(180_000);
    const WORDS = 'Made-up dispensary';
    await withPerson(WOMAN, async (made) => {
      await openSeven(page, made.patient, 'picker');
      await setAnswer(page, 'pulse', 80);
      await save(page, 'saved');
      await gone(page);
      const uuid = await newest(made.patient);
      await restOk('POST', '/obs', {
        person: made.patient,
        encounter: uuid,
        obsDatetime: new Date(Date.now() - 1000).toISOString(),
        concept: PICKER_CONCEPT,
        value: WORDS,
        formFieldNamespace: 'o4-forms',
        formFieldPath: `o4-forms-${FACILITY}`,
      });
      const before = await facility(made.patient);
      expect(before.map((o) => o.value)).toEqual([WORDS]);
      await openNewestEncounter(page, made.patient);
      const mark = page
        .locator(`[data-o4-question="${FACILITY}"][data-o4-not-a-place]`)
        .or(row(page, FACILITY).locator('[data-o4-not-a-place]'))
        .first();
      await expect(mark).toContainText(WORDS);
      await expect(mark).toContainText(said('not a facility on this server’s list'));
      expect(await axeProblems(page)).toEqual([]);
      await picture(page, 'S7-65-words');
      await setAnswer(page, 'pulse', 84);
      await save(page, 'editSaved');
      expect(await facility(made.patient)).toEqual(before);
    });
  },
);
