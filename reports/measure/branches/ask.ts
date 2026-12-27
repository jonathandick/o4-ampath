// The made-up patients of patients.ts asked of (a) the calculators of lines 3.2 and 3.1 and (b) the
// walk, none of them changed, each handed the kinds of visit it is handed today: the calculators by
// long identifier (reports/step-3/handed.ts), the walk by AMPATH's number, as it reads the copy of
// the record (reports/measure/e3/database.ts). Pure: no backend, no database, no clock.
import { currentlyOnArt } from "../../step-3/currently-on-art.ts";
import type { CalendarDate, PatientFacts } from "../../step-3/facts.ts";
import { KINDS, REGIMENS, json } from "../../step-3/handed.ts";
import { monthsVisit } from "../../step-3/shared-rules.ts";
import { startingArt } from "../../step-4/starting-art.ts";
import { KINDS_BY_NUMBER } from "../e3/database.ts";
import { activeAt, monthsRow, walk } from "../e3/walk.ts";
import type { MadeUp, Seen } from "./patients.ts";

export const WAYS = ["the calculators", "the walk"] as const;
export type Way = (typeof WAYS)[number];
export const QUESTIONS = ["visit", "onArt", "start"] as const;
export type Question = (typeof QUESTIONS)[number];
export type Answers = Record<Question, string>;

const { identifiers } = json<{
  identifiers: { tied: { number: number; identifier: string }[] };
}>("docs/reports/moh-731/kinds-of-visit.json");
/** A kind's long identifier; most of AMPATH's numbers have no public one, and keep a name here. */
const identifierOf = (kind: number): string =>
  identifiers.tied.find((k) => k.number === kind)?.identifier ??
  `no public identifier (kind ${String(kind)})`;

export const calendar = (text: string): CalendarDate => ({
  year: Number(text.slice(0, 4)),
  month: Number(text.slice(5, 7)),
  day: Number(text.slice(8, 10)),
});
const two = (n: number): string => String(n).padStart(2, "0");
export const say = (d: CalendarDate | null | undefined): string =>
  d ? `${String(d.year)}-${two(d.month)}-${two(d.day)}` : "none";

/** A made-up patient as the rules are given one; the records in the order handed. */
export function factsOf(
  one: MadeUp,
  way: Way,
  records: readonly Seen[] = one.records,
): PatientFacts {
  return {
    patient: one.id,
    person: {
      sex: "F",
      born: { year: 1990, month: 7, day: 4 },
      died: null,
      dead: one.deadNoDay === true,
      voided: false,
    },
    records: records.map((r) => {
      const n = one.records.indexOf(r) + 1;
      return {
        record: `${one.id}, record ${String(n)}`,
        visit: `${one.id}, visit ${String(n)}`,
        kind: way === "the walk" ? String(r.kind) : identifierOf(r.kind),
        at: {
          date: calendar(r.at),
          minutes: Number(r.at.slice(11, 13)) * 60 + Number(r.at.slice(14, 16)),
        },
        place: "a made-up place",
        answers: r.said.map(([question, value], m) => ({
          concept: question.concept,
          value: typeof value === "string" ? value : value.concept,
          obs: `${one.id}, answer ${String(n)}.${String(m + 1)}`,
        })),
      };
    }),
  };
}

/** The three answers for one month ("2030-03"), in words that can be set beside the page's. */
export function ask(facts: PatientFacts, way: Way, name: string): Answers {
  const month = {
    year: Number(name.slice(0, 4)),
    month: Number(name.slice(5, 7)),
  };
  if (way === "the calculators")
    return {
      visit: say(monthsVisit(facts, month, KINDS)?.visit.at.date),
      onArt: String(currentlyOnArt(facts, month, KINDS, REGIMENS).counted),
      start: say(startingArt(facts, month, KINDS, REGIMENS).startDate),
    };
  const row = monthsRow(walk(facts, KINDS_BY_NUMBER, REGIMENS), month);
  return {
    visit: say(row?.at.date),
    onArt: String(row !== null && activeAt(row, month) && row.regimenOnRecord),
    start: say(row?.startDate),
  };
}

/** One thing the pages say of one patient, and what a way answered. */
export interface Check {
  readonly patient: string;
  readonly branch: string;
  /** "2030-03", or "2030-03 before the late visit". */
  readonly when: string;
  readonly question: Question;
  readonly way: Way;
  readonly page: string;
  readonly got: string;
}
export function checksOf(one: MadeUp): Check[] {
  const asked = Object.entries(one.expected).map(([month, expected]) => ({
    when: month,
    month,
    expected,
    records: one.records,
  }));
  if (one.before)
    asked.unshift({
      when: "2030-03 before the late visit",
      month: "2030-03",
      expected: one.before,
      records: one.records.filter((r) => !r.late),
    });
  return asked.flatMap(({ when, month, expected, records }) =>
    WAYS.flatMap((way) => {
      const got = ask(factsOf(one, way, records), way, month);
      return QUESTIONS.flatMap((question): Check[] => {
        const page = expected[question];
        return page === undefined
          ? []
          : [
              {
                patient: one.id,
                branch: one.branch,
                when,
                question,
                way,
                page: page === null ? "none" : String(page),
                got: got[question],
              },
            ];
      });
    }),
  );
}
