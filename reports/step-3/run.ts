// Step 3's one command (reports/3.sh): for one month, line 3.2 for each of the made-up
// patients that reports/1a.sh put on the Docker test backend. Prints the patients who met the
// line and those who did not, each with the reason, the facts read and an address for the chart;
// then the table of all the page's patients: the page's stated answer, the calculator's, and
// whether they agree. A patient the page has and the backend has not is "no record", never "No".
//
//   node reports/step-3/run.ts [--month 2026-03] [--replica <file>] [--json <file>]
//
// --replica <file>: what `reports/2b.sh --table` printed, kept as a file; its table's columns
// are laid beside the other two. That command is run as it stands and only its printout is read.
import { readFileSync, writeFileSync } from "node:fs";
import {
  LINE,
  MARK,
  NOT_JUDGED,
  PAGE,
  RULE_VERSION,
  currentlyOnArt,
} from "./currently-on-art.ts";
import type { Evidence, LineAnswer, Month } from "./facts.ts";
import { BACKEND_ADDRESS, readPatient } from "./reader.ts";
import { sayDay, type Kinds } from "./shared-rules.ts";

/**
 * The chart's address in the distribution's site. `./start` serves the site at this address by
 * default, and its checks open a chart at /patient/<id>/chart/<page>. That "Visits" is the right
 * page name, and that the site is pointed at the backend holding these patients, were NOT tried.
 */
const SITE = process.env["O4_SITE"] ?? "http://localhost:8050/openmrs/spa";
const chartOf = (patient: string): string =>
  `${SITE}/patient/${patient}/chart/Visits`;

const args = process.argv.slice(2);
const option = (name: string): string | undefined => {
  const at = args.indexOf(name);
  return at < 0 ? undefined : args[at + 1];
};
const monthSaid = option("--month") ?? "2026-03";
const parts = /^(\d{4})-(\d{2})$/.exec(monthSaid);
if (!parts) throw new Error("--month wants YYYY-MM");
const month: Month = { year: Number(parts[1]), month: Number(parts[2]) };

const root = (file: string): URL => new URL(`../../${file}`, import.meta.url);
const json = <T>(file: string): T =>
  JSON.parse(readFileSync(root(file), "utf8")) as T;
const stated = json<{
  month: string;
  patients: {
    patient: string;
    counted: boolean;
    answer: string;
    why: string;
    cells: string | null;
  }[];
}>("docs/reports/moh-731/currently-on-art.patients.json");
const list = json<{
  month: string;
  standsFor: string;
  patients: { patient: string; uuid: string; identifier: string }[];
}>("reports/step-1a/records.json");

/**
 * The kinds of visit record taken as clinical: DATA handed to the rule, not part of it. From
 * docs/reports/moh-731/kinds-of-visit.json: every kind that file ties to an identifier and whose
 * number is on the newer program's clinical list (1 to 4: adult and paediatric, initial and
 * return; J's and K's visits are 4). The antenatal kind's number is not known, so that file ties
 * it to none: it is added here because the patients file says H's visit is clinical. Every kind
 * is read.
 */
const kindsFile = json<{
  newer: { clinical: { kinds: number[] } };
  identifiers: { tied: { number: number; identifier: string }[] };
}>("docs/reports/moh-731/kinds-of-visit.json");
const KINDS: Kinds = {
  clinical: new Set([
    ...kindsFile.identifiers.tied
      .filter((k) => kindsFile.newer.clinical.kinds.includes(k.number))
      .map((k) => k.identifier),
    "26bfc6b7-28d0-41ab-90c5-e101af46d06d", // antenatal (patient H)
  ]),
  read: null,
};

// ---- The replica's printout, where one was given: rows of its table of patients.
const replicaFile = option("--replica");
let replicaHeads: string[] = [];
const replica = new Map<string, string[]>();
if (replicaFile) {
  const lines = readFileSync(replicaFile, "utf8").split("\n");
  const cells = (line: string): string[] =>
    line
      .split("|")
      .slice(1, -1)
      .map((c) => c.trim());
  const head = lines.findIndex((l) =>
    /^\|\s*Patient\s*\|.*(as 10|as 265)/i.test(l),
  );
  if (head >= 0) {
    replicaHeads = cells(lines[head] ?? "").slice(2);
    for (const line of lines.slice(head + 2)) {
      const row = cells(line);
      if (!line.startsWith("|") || !/^[A-Z]$/.test(row[0] ?? "")) break;
      replica.set(row[0] ?? "", row.slice(2));
    }
  }
  if (replica.size === 0)
    console.log(
      `step 3: no table of patients was found in ${replicaFile}; no replica columns.`,
    );
}

// ---- Ask, and answer.
const say = (text: string): void => void console.log(text);
say(`> ${MARK}`);
say(
  `> The page: ${PAGE}. The rule: ${LINE}, version ${RULE_VERSION}, written from the page alone.`,
);
say(
  `> Made-up patients only, read from the test backend at ${BACKEND_ADDRESS}.`,
);
say("");
say(
  `MOH 731 line 3.2, Currently on ART, for the month ${monthSaid}` +
    (monthSaid === list.month
      ? ` (the page's ${list.standsFor}, every date moved four years).`
      : "."),
);
say("Not judged by this rule:");
for (const n of NOT_JUDGED) say(`  - ${n}`);
say("");

const answers: { letter: string; identifier: string; answer: LineAnswer }[] =
  [];
for (const p of list.patients) {
  const facts = await readPatient(p.uuid);
  answers.push({
    letter: p.patient,
    identifier: p.identifier,
    answer: currentlyOnArt(facts, month, KINDS),
  });
}

const fact = (e: Evidence): string => {
  const where =
    e.record === null
      ? "the person's record"
      : `visit record ${e.record}${e.obs ? `, answer ${e.obs}` : ""}${e.visit ? `, visit ${e.visit}` : ", under no visit"}`;
  return `      - ${e.what}: ${e.value} [${e.date ? sayDay(e.date) : "no date"}; ${e.from}; ${where}]`;
};
const show = (title: string, counted: boolean): void => {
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
    for (const e of answer.evidence) say(fact(e));
    say(`    Chart: ${chartOf(answer.patient)}`);
    say("");
  }
};
show("Met line 3.2 (counted)", true);
show("Did not meet line 3.2 (not counted)", false);
say(
  `The chart addresses are the distribution's site as ./start serves it (${SITE}); they were not opened in this run, and the page name "Visits" is a guess.`,
);
say("");

// ---- The table of patients: every one the page has, on the backend or not.
const total = stated.patients.length;
const yn = (b: boolean): string => (b ? "Yes" : "No");
const rows: string[][] = [];
const differing: string[] = [];
const noRecord: string[] = [];
const otherCell: string[] = [];
const letters = [
  ...stated.patients.map((p) => p.patient),
  ...answers
    .map((a) => a.letter)
    .filter((l) => !stated.patients.some((p) => p.patient === l)),
];
for (const letter of letters) {
  const page = stated.patients.find((p) => p.patient === letter);
  const answer = answers.find((a) => a.letter === letter)?.answer;
  const agree = page !== undefined && page.counted === answer?.counted;
  if (!answer) noRecord.push(letter);
  else if (!agree) differing.push(letter);
  const cell = answer?.cell
    ? `${answer.cell.sex}, ${answer.cell.ageBand}`
    : null;
  if (agree && cell !== page.cells) otherCell.push(letter);
  rows.push([
    letter,
    page ? `${yn(page.counted)}. ${page.why}` : "not on the page",
    ...(replica.get(letter) ??
      replicaHeads.map(() => (replica.size > 0 ? "no row" : ""))),
    answer ? yn(answer.counted) : "no record",
    agree ? "agree" : answer ? "**DIFFER**" : "NOT TESTED",
  ]);
}
const agreeing = total - differing.length - noRecord.length;
const heads = [
  "Patient",
  "The page",
  ...replicaHeads.map((h) => `Replica: ${h}`),
  "The calculator",
  "Page and calculator",
];
say(`| ${heads.join(" | ")} |`);
say(`| ${heads.map(() => "---").join(" | ")} |`);
for (const row of rows) say(`| ${row.join(" | ")} |`);
say("");
say(
  `step 3: the calculator agrees with the page on ${String(agreeing)} of ${String(total)}` +
    (differing.length > 0 ? `; it differs on ${differing.join(", ")}` : "") +
    (noRecord.length > 0
      ? `; NO RECORD on the backend, so not tested: ${noRecord.join(", ")}`
      : "") +
    ".",
);
say(
  `step 3: of those, the cell for sex and age is the page's for all${otherCell.length > 0 ? ` BUT ${otherCell.join(", ")}` : ""}.`,
);
if (replica.size > 0) {
  replicaHeads.forEach((h, i) => {
    const same = answers.filter(({ letter, answer }) =>
      (replica.get(letter)?.[i] ?? "")
        .replace(/\*/g, "")
        .startsWith(yn(answer.counted)),
    ).length;
    say(
      `step 3: the calculator agrees with the replica (${h}) on ${String(same)} of ${String(total)}.`,
    );
  });
  say(
    "step 3: the replica is AMPATH's programs at a fixed commit; not shown equal to what AMPATH runs.",
  );
}

const out = option("--json");
if (out) writeFileSync(out, `${JSON.stringify(answers, null, 2)}\n`);
process.exitCode = agreeing === total && otherCell.length === 0 ? 0 : 1;
