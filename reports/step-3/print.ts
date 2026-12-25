// Printing that the commands of lines 3.2 and 3.1 share: the patients who met a line and those who
// did not, each with the reason, every fact read and an address for the chart. Decides nothing.
import type { Evidence, LineAnswer } from "./facts.ts";
import { sayDay } from "./shared-rules.ts";

/**
 * The chart's address in the distribution's site. `./start` serves the site at this address by
 * default, and its checks open a chart at /patient/<id>/chart/<page>. That "Visits" is the right
 * page name, and that the site is pointed at the backend holding these patients, were NOT tried.
 */
export const SITE =
  process.env["O4_SITE"] ?? "http://localhost:8050/openmrs/spa";
export const chartOf = (patient: string): string =>
  `${SITE}/patient/${patient}/chart/Visits`;

export const say = (text: string): void => void console.log(text);
export const yn = (b: boolean): string => (b ? "Yes" : "No");

/** One patient's answer, with the letter and the identifier it is printed under. */
export interface Answered<A extends LineAnswer = LineAnswer> {
  readonly letter: string;
  readonly identifier: string;
  readonly answer: A;
}

const fact = (e: Evidence): string => {
  const where =
    e.record === null
      ? "the person's record"
      : `visit record ${e.record}${e.obs ? `, answer ${e.obs}` : ""}${e.visit ? `, visit ${e.visit}` : ", under no visit"}`;
  return `      - ${e.what}: ${e.value} [${e.date ? sayDay(e.date) : "no date"}; ${e.from}; ${where}]`;
};
/** The patients of one of the two lists. */
export function show(
  title: string,
  answers: readonly Answered[],
  counted: boolean,
): void {
  const these = answers.filter((a) => a.answer.counted === counted);
  say(`== ${title}: ${String(these.length)} ==`);
  for (const { letter, identifier, answer } of these) {
    const cell = answer.cell
      ? `cell: ${answer.cell.sex}, ${answer.cell.ageBand}`
      : counted
        ? "in no cell"
        : "";
    say(`  Patient ${letter} (${identifier})${cell ? `, ${cell}` : ""}`);
    say(`    Why: ${answer.why}`);
    say("    The facts read:");
    if (answer.evidence.length === 0) say("      - none");
    for (const e of answer.evidence) say(fact(e));
    say(`    Chart: ${chartOf(answer.patient)}`);
    say("");
  }
}
