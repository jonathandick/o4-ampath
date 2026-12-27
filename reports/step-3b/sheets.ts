// The three term sheets of line 3.2 (docs/reports/moh-731/terms/): their shape, the lines they cite
// looked up in the files they name, and the page a clinician reads, written from the sheet so that
// the two cannot part. Decides nothing about a patient.
import { existsSync, readFileSync } from "node:fs";
import { fromRoot, json } from "../step-3/handed.ts";
import { FACTS, PAIRS, TERMS, type Pair } from "./pairs.ts";

export const SHEETS = ["the-months-visit", "active", "on-art"] as const;
/** AMPATH's programs, where the replica's commands fetch them. Not kept in git; never edited. */
export const ETL = "reports/step-1b/.fetched/etl/etl-scripts/";

export interface RuleLine {
  readonly file: string;
  readonly line: number;
  /** A piece of that line, so that a line that has moved is noticed. */
  readonly has: string;
  readonly does: string;
}
export interface ProgramLine {
  readonly program: string;
  readonly file: string;
  readonly line: number;
  readonly has: string;
}
export interface Sentence {
  readonly id: string;
  readonly says: string;
  readonly design_says?: string;
  readonly reads: readonly string[];
  readonly rule: readonly RuleLine[];
  readonly programs: readonly ProgramLine[];
  readonly said_by: readonly ("ministry" | "practice" | "reading")[];
  readonly ministry: {
    says: "nothing" | "the same" | "otherwise";
    where: string | null;
    words: string | null;
  };
  readonly standing: string;
  readonly for_the_owner?: string;
  readonly note?: string;
}
export interface Unsaid {
  readonly id: string | null;
  readonly does: string;
  readonly rule: readonly RuleLine[];
  readonly programs: readonly ProgramLine[];
  readonly pair: string | null;
}
export interface Sheet {
  readonly mark: string;
  readonly confirmed: boolean;
  readonly term: string;
  readonly answers: string;
  readonly as_of: string;
  readonly numbers: Readonly<
    Record<string, { stated_by_line_3_2: number; constant: string }>
  >;
  readonly term_version: string;
  readonly ampath_column: string;
  readonly uses_terms: readonly string[];
  readonly ministry_wording: readonly {
    report: string;
    words: readonly string[] | null;
    hand: string;
  }[];
  readonly sentences: readonly Sentence[];
  readonly unsaid: readonly Unsaid[];
}
export const readSheet = (name: string): Sheet =>
  json<Sheet>(`${TERMS}${name}.json`);
export const ALL: readonly Sheet[] = SHEETS.map(readSheet);

/** A cited line that is not there any more, in words; null when it is where the sheet says. */
export function misplaced(
  path: string,
  line: number,
  has: string,
): string | null {
  const at = readFileSync(fromRoot(path), "utf8").split("\n")[line - 1] ?? "";
  return at.includes(has)
    ? null
    : `${path} line ${String(line)} has not "${has}"`;
}
export const programsFetched = (): boolean =>
  existsSync(fromRoot(`${ETL}stored-procedures/build_flat_hiv_summary.sql`));

/** The sentence with the numbers line 3.2 states put in. */
export const inWords = (sheet: Sheet, says: string): string =>
  says.replace(/\{(\w+)\}/g, (_, name: string) => {
    const number = sheet.numbers[name];
    if (!number)
      throw new Error(`the sheet "${sheet.term}" has no number ${name}`);
    return String(number.stated_by_line_3_2);
  });

// ---- The page.

const SAID_BY = {
  ministry: "the ministry’s wording says it",
  practice: "AMPATH’s practice says it",
  reading: "**OUR READING, for the owner**",
} as const;
const PROGRAMS: Readonly<Record<string, string>> = {
  newer: "newer summary",
  older: "older summary",
  monthly: "monthly dataset",
  arvs: "regimen routine",
};
const programs = (lines: readonly ProgramLine[]): string =>
  lines.length === 0
    ? "nowhere"
    : [...new Set(lines.map((l) => l.program))]
        .map(
          (p) =>
            `${PROGRAMS[p] ?? p} ${lines
              .filter((l) => l.program === p)
              .map((l) => String(l.line))
              .join(", ")}`,
        )
        .join("; ");
const rule = (lines: readonly RuleLine[]): string =>
  lines
    .map(
      (l) => `\`${l.file.replace(/^.*\//, "")}\` ${String(l.line)} (${l.does})`,
    )
    .join("; ");
const reads = (names: readonly string[]): string =>
  names.length === 0
    ? "none"
    : names
        .map((name) => {
          const q = FACTS.questions.find((x) => x.fact === name);
          return q ? `${name} (${String(q.number)})` : name;
        })
        .join("; ");
function pairLines(pair: Pair): string[] {
  const [a, b] = pair.patients;
  const says = (p: typeof a): string =>
    pair.reason_only
      ? `**${p.status ?? ""}**`
      : p.counted
        ? "**counted**"
        : "**not counted**";
  return [
    `- **Pair ${pair.pair}.** They differ in ${pair.one_fact}.`,
    `  - ${a.patient}: ${says(a)}. ${a.why}.`,
    `  - ${b.patient}: ${says(b)}. ${b.why}.`,
    ...(pair.reason_only ? [`  - ${pair.reason_only}`] : []),
    ...(pair.expected_to_fail
      ? [
          `  - **⚠ The calculator does otherwise** for ${pair.expected_to_fail.patient}: ${pair.expected_to_fail.calculator}. ${pair.expected_to_fail.why}`,
        ]
      : []),
    ...(pair.programs_differ ?? []).map(
      (d) =>
        `  - **⚠ AMPATH’s ${d.program} summary gave otherwise** for ${d.patient}: ${d.gave}. ${d.why}`,
    ),
    ...(pair.programs_differ
      ? []
      : ["  - AMPATH’s two summaries, run on both, gave the same."]),
  ];
}
export function pageOf(name: string): string {
  const sheet = readSheet(name);
  const out: string[] = [
    `> ${sheet.mark}`,
    "",
    `# Term sheet: ${sheet.term}`,
    "",
    `Written from [\`${name}.json\`](${name}.json) by \`reports/3b.sh --pages\`; change that file and not this page. What it is and how it was made: [step 3b](../../steps/3b.md).`,
    "",
    `- **Answers:** ${sheet.answers}.`,
    `- **As of:** ${sheet.as_of}.`,
    `- **AMPATH’s column for it:** ${sheet.ampath_column}.`,
    ...(sheet.uses_terms.length > 0
      ? [`- **Uses the terms:** ${sheet.uses_terms.join(", ")}.`]
      : []),
    ...Object.entries(sheet.numbers).map(
      ([n, v]) =>
        `- **Number left to the report:** ${n}; line 3.2 states ${String(v.stated_by_line_3_2)}.`,
    ),
    "- **The ministry’s wording:**",
    ...sheet.ministry_wording.map(
      (w) =>
        `  - ${w.report}: ${w.words ? w.words.map((x) => `“${x}”`).join("; ") : "none"} (${w.hand}).`,
    ),
    "",
    "Numbers in brackets after a fact are AMPATH’s for the question; [`facts.json`](facts.json) has each with its identifier and a form that asks it. Numbers after a program or a file are its lines. The pairs are invented patients, for March 2030.",
    "",
    "## The sentences",
    "",
  ];
  for (const s of sheet.sentences) {
    out.push(
      `### ${s.id}. ${inWords(sheet, s.says)}`,
      "",
      `- **Who says it:** ${s.said_by.map((x) => SAID_BY[x]).join("; ")}. The ministry’s wording ${s.ministry.says === "nothing" ? "that could be found says nothing of it" : `says ${s.ministry.says}: “${s.ministry.words ?? ""}” (${s.ministry.where ?? ""})`}.`,
      `- **Standing:** ${s.standing}. Not confirmed by anyone.`,
      `- **Rests on:** ${reads(s.reads)}.`,
      `- **In the calculator:** ${rule(s.rule)}.`,
      `- **In AMPATH’s programs:** ${programs(s.programs)}.`,
      ...(s.design_says
        ? [`- **The design’s words were:** ${s.design_says}`]
        : []),
      ...(s.note ? [`- **Note:** ${s.note}`] : []),
      ...(s.for_the_owner ? [`- **For the owner:** ${s.for_the_owner}`] : []),
      ...PAIRS.filter((p) => p.sentence === s.id && !p.unsaid).flatMap(
        pairLines,
      ),
      "",
    );
  }
  out.push(
    "## What the calculator does and no sentence says",
    "",
    ...sheet.unsaid.flatMap((u) => [
      `- ${u.id ? `**${u.id}.** ` : ""}${u.does} In the calculator: ${rule(u.rule)}. In AMPATH’s programs: ${programs(u.programs)}.${u.pair ? "" : " No pair."}`,
      ...PAIRS.filter((p) => p.pair === u.pair).flatMap((p) =>
        pairLines(p).map((l) => `  ${l}`),
      ),
    ]),
    "",
  );
  return out.join("\n");
}
