// Who is put on the test backend for the replica: the two patients of every pair, and each of them
// again without one recorded fact in turn. Two that come out the same are made once. Every date is
// moved four years back, as in every earlier step. Pure.
import { createHash } from "node:crypto";
import { PAIRS, removals, type Made, type Stated } from "./pairs.ts";

export const YEARS_BACK = 4;
export const moved = (iso: string): string =>
  `${String(Number(iso.slice(0, 4)) - YEARS_BACK)}${iso.slice(4)}`;

/** An identifier that is the same on every run. */
export const fixedId = (what: string): string => {
  const h = createHash("sha1")
    .update(`o4 reports step 3b: ${what}`)
    .digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
};

const sameAs = (p: Made): string => {
  const { sex, born, died, dead, records } = p;
  return JSON.stringify([sex, born, died ?? null, dead ?? false, records]);
};
export const idOf = (p: Made): string => fixedId(sameAs(p));

export interface Asked {
  readonly patient: Made;
  /** What the sentence says, for a patient of a pair; not known for one with a fact taken away. */
  readonly stated: Stated | null;
  /** The patient a fact was taken from, and which. */
  readonly without: { of: Stated; fact: string } | null;
}
export const ASKED: readonly Asked[] = PAIRS.flatMap(({ patients }) =>
  patients.flatMap((p): Asked[] => [
    { patient: p, stated: p, without: null },
    ...removals(p).map((r) => ({
      patient: r.patient,
      stated: null,
      without: { of: p, fact: r.fact },
    })),
  ]),
);
/** Each different patient once. */
export const PEOPLE: ReadonlyMap<string, Made> = new Map(
  ASKED.map((a) => [idOf(a.patient), a.patient]),
);
