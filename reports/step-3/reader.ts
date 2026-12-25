// The reader: one patient's facts from the Docker test backend, through the backend's ordinary
// interface (its REST interface, read only). Apart from the rule; the rule never calls it.
//
// What is used: the list of a patient's visit records and the person's record are plain GET
// requests; each visit record is then read with the engine's own data layer (`readEncounter` of
// engine/packages/core/src/data/encounters.ts), as reports/step-1a/backend.mjs loads it. Only
// this computer's backend is asked (that file refuses any other address).
import { parseOpenmrsDate } from "../../engine/packages/clinical/src/calendar-date.ts";
import type { Answer, Moment, PatientFacts, VisitRecord } from "./facts.ts";

interface HeldObservation {
  uuid: string;
  concept: string;
  value: number | string | null;
  display?: string;
  members?: string[];
}
interface HeldEncounter {
  uuid: string;
  instant: string;
  encounterType: string | null;
  location: string | null;
  visit: string | null;
  observations: HeldObservation[];
}
interface Layer {
  BACKEND: { base: string; authorization: string };
  readEncounter: (
    uuid: string,
    backend: Layer["BACKEND"],
  ) => Promise<
    { ok: true; encounter: HeldEncounter } | { ok: false; message?: string }
  >;
  ok: (method: "GET", path: string) => Promise<unknown>;
}
const layerAt: string = new URL("../step-1a/backend.mjs", import.meta.url).href;
const layer = (await import(layerAt)) as Layer;

/** The backend's address, for the head of a printout. */
export const BACKEND_ADDRESS = layer.BACKEND.base;

/** "2026-01-30T10:00:00.000+0000": the day and time as written, on the backend's clock. */
function momentOf(instant: string): Moment {
  const date = parseOpenmrsDate(instant);
  const time = /T(\d{2}):(\d{2})/.exec(instant);
  if (!date) throw new Error(`reader: "${instant}" is not a date`);
  return { date, minutes: time ? Number(time[1]) * 60 + Number(time[2]) : 0 };
}

interface Listed {
  uuid: string;
  encounterType?: { display?: string } | null;
  form?: { display?: string } | null;
}

export async function readPatient(patient: string): Promise<PatientFacts> {
  const id = encodeURIComponent(patient);
  const person = (await layer.ok(
    "GET",
    `/person/${id}?v=custom:(uuid,gender,birthdate,dead,deathDate,voided)`,
  )) as {
    gender?: string | null;
    birthdate?: string | null;
    dead?: boolean;
    deathDate?: string | null;
    voided?: boolean;
  };

  const listed: Listed[] = [];
  for (let start = 0; ; start += 50) {
    const page = (await layer.ok(
      "GET",
      `/encounter?patient=${id}&v=custom:(uuid,encounterType:(uuid,display),form:(uuid,display))&limit=50&startIndex=${String(start)}`,
    )) as { results: Listed[] };
    listed.push(...page.results);
    if (page.results.length < 50) break;
  }

  const records: VisitRecord[] = [];
  for (const row of listed) {
    const read = await layer.readEncounter(row.uuid, layer.BACKEND);
    if (!read.ok)
      throw new Error(
        `reader: visit record ${row.uuid}: ${read.message ?? "refused"}`,
      );
    const held = read.encounter;
    const answers: Answer[] = held.observations
      .filter((o) => o.members === undefined) // a group holds answers; it is not one
      .map((o) => ({
        concept: o.concept,
        value: o.value,
        obs: o.uuid,
        ...(o.display === undefined ? {} : { valueName: o.display }),
      }));
    records.push({
      record: held.uuid,
      visit: held.visit,
      kind: held.encounterType,
      at: momentOf(held.instant),
      place: held.location,
      answers,
      ...(row.encounterType?.display
        ? { kindName: row.encounterType.display }
        : {}),
      ...(row.form?.display ? { formName: row.form.display } : {}),
    });
  }
  return {
    patient,
    person: {
      sex: person.gender ?? null,
      born: parseOpenmrsDate(person.birthdate),
      died: parseOpenmrsDate(person.deathDate),
      dead: person.dead === true,
      voided: person.voided === true,
    },
    records,
  };
}
