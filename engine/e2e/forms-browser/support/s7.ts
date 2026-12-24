// What sprint 7's browser scenarios share: AMPATH's adult HIV return form v2.1 by the record session
// 7A's fixtures give it, the made-up form that holds the facility picker's question, a made-up
// patient of a case in a visit of a kind, and what the server holds. Written by session 7E from
// specs/o4-forms-s7-amendment.md (parts 4 and 5) and the design note, section
// 21; the screen's code is not read. Every patient is made up, and removed by the check.
import { expect, type Page } from '@playwright/test';
import { fixture } from '../../forms/support/backend.js';
import { restOk } from '../../forms/support/s6-backend.js';
import { TRIAGE_TYPE } from './s5.js';
import { fixtures, panel, rest } from './site.js';

interface Fixtures7 {
  returnForm: string;
  /** A kind of visit v2.1 names in no rule. */
  unnamedKind: string;
}
/** Session 7A's test data: v2.1's concepts, encounter type, form record and kinds of visit. */
export function fixtures7(): Promise<Fixtures7> {
  const f = (fixture as unknown as { sprint7Fixtures?: () => Promise<Fixtures7> }).sprint7Fixtures;
  if (!f) throw new Error('harness/forms-fixtures.mjs has no sprint7Fixtures (session 7A)');
  return f();
}
/** The kind of visit in which v2.1 asks its "PHDP" question (S7-Va). */
export const KIND_D164 = 'd164c76c-cc91-4ac2-89e9-ab7c29152ee0';
export const kindName = async (kind: string): Promise<string> =>
  (await restOk<{ display: string }>('GET', `/visittype/${kind}?v=custom:(display)`)).display;

// ---- The made-up form with the picker's question, word for word less its hide.

const PICKER_RECORD = 'b7a1f2e0-03a3-4c1e-9d0f-0f4a5e3c2a1d';
const PICKER_NAME = 'Synthetic form, a facility referred to (7E)';
/** AMPATH's concept for the facility; in the 2020 dictionary, loaded with session 7A's. */
export const PICKER_CONCEPT = '2722deae-f4e6-42f4-8259-f7e47d425d61';
async function havePicker(): Promise<void> {
  await fixtures(); // triage's encounter type, which the form names
  if ((await rest('GET', `/form/${PICKER_RECORD}`)).status === 200) return;
  const form = { uuid: PICKER_RECORD, name: PICKER_NAME, version: '1', published: true };
  await restOk('POST', '/form', { ...form, encounterType: TRIAGE_TYPE });
}

/** Opens a form from the chart's "Clinical forms" by its name; gives the clock at the click. */
export async function openSeven(
  page: Page,
  patient: string,
  which: 'return' | 'picker',
  state = 'open',
): Promise<number> {
  if (which === 'picker') await havePicker();
  else await fixtures7();
  await page.goto(`/openmrs/spa/patient/${patient}/chart/Patient%20Summary`);
  await page.getByRole('button', { name: 'Clinical forms' }).first().click({ timeout: 60_000 });
  const name = which === 'picker' ? PICKER_NAME : /Adult Return.*v2\.1/i;
  const item = page.getByText(name).first();
  await item.waitFor({ timeout: 60_000 });
  const clicked = Date.now();
  await item.click();
  await expect(panel(page)).toHaveAttribute('data-o4-form-state', state, { timeout: 60_000 });
  return clicked;
}

// ---- A made-up patient, and visits.

export async function beginVisit(patient: string, kind: string, hoursAgo = 2): Promise<string> {
  const { location } = await fixtures();
  const begun = new Date(Date.now() - hoursAgo * 3_600_000).toISOString();
  const visit = { patient, visitType: kind, location: location.uuid, startDatetime: begun };
  return (await restOk<{ uuid: string }>('POST', '/visit', visit)).uuid;
}
export const endVisit = (visit: string): Promise<unknown> =>
  restOk('POST', `/visit/${visit}`, {
    stopDatetime: new Date(Date.now() - 1000).toISOString(),
  });
/** Runs with a made-up patient of the sex and birth date, in a visit of the kind; removed after. */
export async function withPerson<T>(
  who: { gender: 'M' | 'F'; birthdate: string; kind?: string },
  run: (made: { patient: string; visit: string }) => Promise<T>,
): Promise<T> {
  const f = (await fixtures()) as unknown as {
    source: string;
    idType: string;
    location: { uuid: string };
  };
  const { identifier } = await restOk<{ identifier: string }>(
    'POST',
    `/idgen/identifiersource/${f.source}/identifier`,
    {},
  );
  const { uuid: patient } = await restOk<{ uuid: string }>('POST', '/patient', {
    person: {
      names: [{ givenName: 'Synthetic', familyName: 'Formscaseseven', preferred: true }],
      gender: who.gender,
      birthdate: who.birthdate,
      birthdateEstimated: false,
    },
    identifiers: [
      { identifier, identifierType: f.idType, location: f.location.uuid, preferred: true },
    ],
  });
  const more = fixture as unknown as {
    newVisit(patient: string): Promise<string>;
    removePatient(patient: string): Promise<void>;
  };
  try {
    const visit = who.kind ? await beginVisit(patient, who.kind) : await more.newVisit(patient);
    return await run({ patient, visit });
  } finally {
    await more.removePatient(patient);
  }
}

// ---- What the server holds, by the check's own reading.

export interface Held {
  uuid: string;
  /** The question's id in the form, from the path. */
  question: string;
  concept: string;
  /** A coded value or a place by its id; anything else as it is, a date by its day. */
  value: unknown;
  /** The group observation's own question, if it is in one. */
  group: string | null;
}
interface Wire {
  uuid: string;
  voided?: boolean;
  formFieldPath: string | null;
  concept: { uuid: string };
  value: unknown;
  groupMembers?: Wire[] | null;
}
const OBS = 'uuid,voided,formFieldPath,concept:(uuid),value';
/** Every answer the encounter lists, those in groups too; the struck out left out. */
export async function answersHeld(encounter: string): Promise<Held[]> {
  const { obs } = await restOk<{ obs: Wire[] }>(
    'GET',
    `/encounter/${encounter}?v=custom:(obs:(${OBS},groupMembers:(${OBS},groupMembers:(${OBS}))))`,
  );
  const plain = (v: unknown): unknown => {
    if (v !== null && typeof v === 'object') return (v as { uuid?: string }).uuid ?? v;
    return typeof v === 'string' && /^\d{4}-\d\d-\d\dT/.test(v) ? v.slice(0, 10) : v;
  };
  const flat = (list: Wire[], group: string | null): Held[] =>
    list
      .filter((o) => o.voided !== true)
      .flatMap((o) => {
        const question = (o.formFieldPath ?? '').replace(/^o4-forms-/, '');
        const members = o.groupMembers ?? [];
        const own = { uuid: o.uuid, question, concept: o.concept.uuid, group };
        return members.length > 0 ? flat(members, question) : [{ ...own, value: plain(o.value) }];
      });
  return flat(obs, null);
}
/** The answers as "question = value", sorted, to be compared whole. */
export const lines = (held: Held[]): string[] =>
  held.map((o) => `${o.question} = ${String(o.value)}`).sort();

/** The backend's places whose names begin with the letters, by its own search. */
export async function placesBeginning(words: string): Promise<{ uuid: string; display: string }[]> {
  const { results } = await restOk<{ results: { uuid: string; display: string }[] }>(
    'GET',
    '/location?v=custom:(uuid,display)&limit=100',
  );
  return results.filter((p) => p.display.toLowerCase().startsWith(words.toLowerCase()));
}
