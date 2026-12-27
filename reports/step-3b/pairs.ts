// The pairs of made-up patients of line 3.2's term sheets
// (docs/reports/moh-731/currently-on-art.pairs.json), as the facts the calculator is given; what
// differs between the two of a pair; and the same patients with one recorded fact taken away.
// Pure but for reading the two data files. The calculator is used as it stands.
import { currentlyOnArt, type Regimens } from "../step-3/currently-on-art.ts";
import type { LineAnswer, Month, PatientFacts } from "../step-3/facts.ts";
import { KINDS, REGIMENS, json } from "../step-3/handed.ts";
import { dayOf } from "../step-3/shared-rules.ts";

export const TERMS = "docs/reports/moh-731/terms/";
export const PAIRS_FILE = "docs/reports/moh-731/currently-on-art.pairs.json";

// ---- The facts, in the dictionary's own terms (terms/facts.json).

export interface Question {
  readonly fact: string;
  readonly concept: string;
  readonly number: number;
  readonly dictionary_name: string;
  readonly form_question: { form: string; id: string; label: string } | null;
  readonly forms_that_ask: number;
  readonly note?: string;
}
export interface FactsFile {
  readonly questions: readonly Question[];
  readonly answers: readonly {
    answer: string;
    concept: string;
    number: number;
  }[];
  readonly kinds: readonly {
    kind: string;
    identifier: string;
    number: number | null;
    standing: string;
    tie: string;
  }[];
  readonly places: readonly { place: string; on_the_test_backend: string }[];
  readonly person: readonly string[];
}
export const FACTS = json<FactsFile>(`${TERMS}facts.json`);

const named = <T>(what: string, name: string, found: T | undefined): T => {
  if (found === undefined)
    throw new Error(`terms/facts.json has no ${what} "${name}"`);
  return found;
};
export const question = (fact: string): Question =>
  named(
    "question",
    fact,
    FACTS.questions.find((q) => q.fact === fact),
  );
export const kindOf = (kind: string): FactsFile["kinds"][number] =>
  named(
    "kind of visit",
    kind,
    FACTS.kinds.find((k) => k.kind === kind),
  );
/** What is saved for an answer: a coded answer's identifier; a date or a number as it is. */
export const valueOf = (value: string | number): string | number =>
  typeof value === "number" || /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? value
    : named(
        "answer",
        value,
        FACTS.answers.find((a) => a.answer === value),
      ).concept;

// ---- The pairs.

export type Said = readonly [fact: string, value: string | number];
export interface MadeRecord {
  readonly on: string;
  /** The time of day; 00:00 where there is none. */
  readonly at?: string;
  readonly kind: string;
  readonly place: string;
  readonly answers: readonly Said[];
}
export interface Made {
  readonly patient: string;
  readonly sex: string;
  readonly born: string;
  readonly died?: string;
  readonly dead?: boolean;
  readonly records: readonly MadeRecord[];
}
export interface Stated extends Made {
  /** What the sentence says of the patient; not what any program gave. */
  readonly counted: boolean;
  readonly status?: string;
  readonly why: string;
  /** A pattern the calculator's own reason must match. */
  readonly reason: string;
}
export interface Pair {
  readonly pair: string;
  readonly sentence: string;
  readonly one_fact: string;
  readonly unsaid?: true;
  readonly reason_only?: string;
  readonly makes_no_difference?: string;
  readonly expected_to_fail?: {
    patient: string;
    calculator: string;
    why: string;
  };
  /** What AMPATH's programs gave otherwise than the sentence, as last run; none where they agreed. */
  readonly programs_differ?: readonly {
    program: "newer" | "older";
    patient: string;
    gave: string;
    why: string;
  }[];
  readonly patients: readonly [Stated, Stated];
}
const file = json<{ month: string; pairs: Pair[] }>(PAIRS_FILE);
export const PAIRS: readonly Pair[] = file.pairs;
const [year = 0, month = 0] = file.month.split("-").map(Number);
export const MONTH: Month = { year, month };

/** The calculator's facts for a made-up patient. Identifiers of records are made from the letters. */
export function factsOf(p: Made): PatientFacts {
  const day = (iso: string) => {
    const read = dayOf(iso);
    if (!read) throw new Error(`${p.patient}: "${iso}" is not a day`);
    return read;
  };
  return {
    patient: p.patient,
    person: {
      sex: p.sex,
      born: day(p.born),
      died: p.died ? day(p.died) : null,
      dead: p.dead === true || p.died !== undefined,
      voided: false,
    },
    records: p.records.map((r, i) => {
      const [h = 0, m = 0] = (r.at ?? "00:00").split(":").map(Number);
      return {
        record: `${p.patient}, record ${String(i + 1)}`,
        visit: null,
        kind: kindOf(r.kind).identifier,
        kindName: r.kind,
        at: { date: day(r.on), minutes: h * 60 + m },
        place: r.place,
        answers: r.answers.map(([fact, value], n) => ({
          concept: question(fact).concept,
          value: valueOf(value),
          valueName: String(value),
          obs: `${p.patient}, record ${String(i + 1)}, answer ${String(n + 1)}`,
        })),
      };
    }),
  };
}
/** The existing calculator, unchanged, with the data its own command hands it. */
export const ask = (p: Made, regimens: Regimens = REGIMENS): LineAnswer =>
  currentlyOnArt(factsOf(p), MONTH, KINDS, regimens);

export interface Judged {
  readonly answer: LineAnswer;
  /** The count is what the sentence says. */
  readonly sameCount: boolean;
  /** So is the reason. */
  readonly sameReason: boolean;
}
export function judge(p: Stated): Judged {
  const answer = ask(p);
  return {
    answer,
    sameCount: answer.counted === p.counted,
    sameReason: new RegExp(p.reason).test(answer.why),
  };
}

// ---- One fact apart.

/** Each fact of a record: what it is about, and what it says. */
const recordFacts = (r: MadeRecord): [about: string, says: string][] => [
  ["day", r.on],
  ["time", r.at ?? "00:00"],
  ["kind", r.kind],
  ["place", r.place],
  ...r.answers.map(([fact, value]): [string, string] => [fact, String(value)]),
];
const minus = (
  a: readonly [string, string][],
  b: readonly [string, string][],
): [string, string][] =>
  a.filter(([about, says]) => !b.some((y) => y[0] === about && y[1] === says));

/**
 * What differs between two made-up patients, fact by fact. A changed value is one difference; an
 * answer that only one has is one; a whole record that only one has, with what it holds, is one.
 */
export function differences(a: Made, b: Made): string[] {
  const out: string[] = [];
  for (const key of ["sex", "born", "died", "dead"] as const)
    if (a[key] !== b[key])
      out.push(`${key}: ${String(a[key])} | ${String(b[key])}`);
  if (a.records.length !== b.records.length) {
    const [long, short] = a.records.length > b.records.length ? [a, b] : [b, a];
    const has = short.records.map((r) => JSON.stringify(r));
    const extra = long.records.filter((r) => !has.includes(JSON.stringify(r)));
    const kept = long.records.filter((r) => has.includes(JSON.stringify(r)));
    if (kept.length !== has.length) out.push("the records they share differ");
    return [...out, ...extra.map((r) => `a record of ${r.on}: ${r.kind}`)];
  }
  a.records.forEach((r, i) => {
    const other = b.records[i];
    if (!other) return;
    const mine = minus(recordFacts(r), recordFacts(other));
    const theirs = minus(recordFacts(other), recordFacts(r));
    // A value changed is one fact on both sides; an answer only one has is one by itself.
    for (const [about, says] of mine)
      out.push(
        `record ${String(i + 1)}, ${about}: ${says} | ${theirs.find((y) => y[0] === about)?.[1] ?? "none"}`,
      );
    for (const [about, says] of theirs)
      if (!mine.some((x) => x[0] === about))
        out.push(`record ${String(i + 1)}, ${about}: none | ${says}`);
  });
  return out;
}

// ---- One fact taken away (the design's part 8, "Remove each fact in turn").

export interface Removal {
  /** The fact taken away, by its name on terms/facts.json. */
  readonly fact: string;
  readonly from: string;
  readonly patient: Made;
}
/** The patient without each recorded fact in turn: each answer, and the death on the person's record. */
export function removals(p: Made): Removal[] {
  const { patient, sex, born, died, dead, records } = p;
  const base = {
    patient,
    sex,
    born,
    ...(died ? { died } : {}),
    ...(dead ? { dead } : {}),
  };
  const made: Removal[] = records.flatMap((r, i) =>
    r.answers.map(([fact], n) => ({
      fact,
      from: `the record of ${r.on}`,
      patient: {
        ...base,
        patient: `${patient}, without "${fact}" of ${r.on}${r.answers.filter(([f]) => f === fact).length > 1 ? ` (${String(n + 1)})` : ""}`,
        records: records.map((x, j) =>
          j === i ? { ...x, answers: x.answers.filter((_, k) => k !== n) } : x,
        ),
      },
    })),
  );
  if (died !== undefined || dead)
    made.push({
      fact: died === undefined ? "marked dead" : "recorded death date",
      from: "the person's record",
      patient: {
        patient: `${patient}, without the death on the person's record`,
        sex,
        born,
        records,
      },
    });
  return made;
}
