// The data handed to the rules of lines 3.1 and 3.2, which hold none of it: which kinds of visit
// are clinical, and which regimens AMPATH's program knows. Read from the page's own files, and tied
// to long identifiers through the public 2020 dictionary export. Decides nothing about a patient.
import { readFileSync } from "node:fs";
import type { Regimens } from "./currently-on-art.ts";
import type { Kinds } from "./shared-rules.ts";

export const fromRoot = (file: string): URL =>
  new URL(`../../${file}`, import.meta.url);
export const json = <T>(file: string): T =>
  JSON.parse(readFileSync(fromRoot(file), "utf8")) as T;

/**
 * The kinds of visit record taken as clinical. From docs/reports/moh-731/kinds-of-visit.json: every
 * kind that file ties to an identifier and whose number is on the newer program's clinical list (1
 * to 4: adult and paediatric, initial and return). The antenatal kind's number is not known, so
 * that file ties it to none: it is added here because line 3.2's patients file says H's visit is
 * clinical. Every kind is read.
 */
const kindsFile = json<{
  newer: { clinical: { kinds: number[] } };
  identifiers: { tied: { number: number; identifier: string }[] };
}>("docs/reports/moh-731/kinds-of-visit.json");
export const KINDS: Kinds = {
  clinical: new Set([
    ...kindsFile.identifiers.tied
      .filter((k) => kindsFile.newer.clinical.kinds.includes(k.number))
      .map((k) => k.identifier),
    "26bfc6b7-28d0-41ab-90c5-e101af46d06d", // antenatal (line 3.2's patient H)
  ]),
  read: null,
};

/** The numbers of the regimens the program knows, from the one place they are listed: the page. */
const listed =
  /\*\*The 46 numbers the regimen routine knows:\*\* ([\d, ]+)\./.exec(
    readFileSync(fromRoot("docs/reports/moh-731/currently-on-art.md"), "utf8"),
  );
const numbers = new Set((listed?.[1] ?? "").split(", ").map(Number));
if (numbers.size !== 46)
  throw new Error(
    `the page of line 3.2 lists ${String(numbers.size)} regimens, not 46`,
  );
const { concepts } = json<{
  concepts: Record<string, { exportConceptId?: number | null }>;
}>("engine/harness/forms-dictionary/ampath-dictionary.json");
const numbered = Object.entries(concepts).flatMap(([id, c]) =>
  typeof c.exportConceptId === "number"
    ? [{ id, known: numbers.has(c.exportConceptId) }]
    : [],
);
export const REGIMENS: Regimens = {
  known: new Set(numbered.filter((c) => c.known).map((c) => c.id)),
  notKnown: new Set(numbered.filter((c) => !c.known).map((c) => c.id)),
};
