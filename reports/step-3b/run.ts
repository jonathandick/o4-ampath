// Step 3b's printout (reports/3b.sh): each sentence and its pair, beside what the calculator gives
// and what AMPATH's programs gave if reports/3b.sh --replica has kept it; every disagreement; and
// what moved when each recorded fact was taken away. Reads files only.
import { existsSync, readFileSync } from "node:fs";
import { PAIRS, ask, judge, type Made, type Stated } from "./pairs.ts";
import { ASKED, idOf } from "./people.ts";
import { ALL } from "./sheets.ts";

interface Row {
  person: string;
  onArt: boolean;
  status: string;
  seen: string | null;
  returnDate: string | null;
  transferOut: string | null;
}
type Rows = ReadonlyMap<string, Row>;
const read = (summary: string): Rows | null => {
  const file = new URL(`.out/${summary}.json`, import.meta.url);
  if (!existsSync(file)) return null;
  const { rows } = JSON.parse(readFileSync(file, "utf8")) as { rows: Row[] };
  return new Map(rows.map((r) => [r.person, r]));
};
const newer = read("newer");
const older = read("older");
const say = (text: string): void => void console.log(text);
const yn = (b: boolean): string => (b ? "Yes" : "No");
/** The programs' word: the month's row and its status, or that there is no row, which counts nobody. */
const given = (from: Rows | null, p: Made): string => {
  if (!from) return "not run";
  const row = from.get(idOf(p));
  return row ? `${yn(row.onArt)} (${row.status})` : "No (no row)";
};
const counts = (from: Rows, p: Made): boolean =>
  from.get(idOf(p))?.onArt ?? false;
const agrees = (from: Rows, p: Stated): boolean => {
  const status = from.get(idOf(p))?.status ?? "";
  return (
    counts(from, p) === p.counted &&
    (!p.status ||
      (status === "transfer_out" ? "transferred out" : status) === p.status)
  );
};
const table = (head: string[], rows: string[][]): void => {
  say(`| ${head.join(" | ")} |`);
  say(`| ${head.map(() => "---").join(" | ")} |`);
  for (const r of rows) say(`| ${r.join(" | ")} |`);
  say("");
};

say(
  "> Read from the code by an agent. Not confirmed by anyone who knows the report. Made-up patients only.",
);
say("");
say(
  "MOH 731 line 3.2, March 2030: what each sentence says of its pair, and what was given.",
);
say("");
const differing: string[][] = [];
const unexpected: string[] = [];
const rows: string[][] = [];
const mark = (text: string, same: boolean | null): string =>
  same === false ? `${text} **DIFFERS**` : text;
for (const pair of PAIRS)
  for (const p of pair.patients) {
    const j = judge(p);
    const calculator = j.sameCount && j.sameReason;
    if (calculator === (pair.expected_to_fail?.patient === p.patient))
      unexpected.push(p.patient);
    const byNewer = newer && agrees(newer, p);
    const byOlder = older && agrees(older, p);
    const row = [
      p.patient,
      p.status ? `${yn(p.counted)} (${p.status})` : yn(p.counted),
      mark(yn(j.answer.counted), calculator),
      mark(given(newer, p), byNewer),
      mark(given(older, p), byOlder),
    ];
    rows.push(row);
    if (!calculator || byNewer === false || byOlder === false)
      differing.push(row);
  }
const head = [
  "Patient",
  "The sentence",
  "The calculator",
  "AMPATH, newer summary",
  "AMPATH, older summary",
];
table(head, rows);
say(`== Where they are not all one: ${String(differing.length)} patients ==`);
table(head, differing);

const sentences = ALL.flatMap((s) => s.sentences.map((x) => x.id));
const pairsOf = (id: string) =>
  PAIRS.filter((x) => x.sentence === id && !x.unsaid);
const summary = (who: string, does: (id: string) => boolean): void => {
  const not = sentences.filter((id) => !does(id));
  say(
    `step 3b: ${who} does what the sentence says, in every pair, for ${String(sentences.length - not.length)} of ${String(sentences.length)}${not.length > 0 ? `; not for ${not.join(", ")}` : ""}.`,
  );
};
say(
  `step 3b: ${String(sentences.length)} sentences; ${String(PAIRS.length)} pairs, ${String(PAIRS.filter((x) => x.unsaid).length)} of them for what no sentence says; ${String(PAIRS.length * 2)} made-up patients.`,
);
summary("the calculator", (id) =>
  pairsOf(id).every((x) => !x.expected_to_fail),
);
for (const [name, from] of [
  ["newer", newer],
  ["older", older],
] as const)
  if (from)
    summary(`AMPATH's ${name} summary`, (id) =>
      pairsOf(id).every((x) => x.patients.every((p) => agrees(from, p))),
    );
  else
    say(
      `step 3b: AMPATH's ${name} summary has not been asked: reports/3b.sh --replica`,
    );

// ---- Each recorded fact taken away in turn.
const removed = ASKED.filter((a) => a.without !== null);
say("");
say(
  `== Each recorded fact taken away in turn: ${String(removed.length)} patients ==`,
);
const tally = (who: string, answer: (p: Made) => string): void => {
  const by = new Map<string, number>();
  for (const { patient, without } of removed)
    if (without && answer(patient) !== answer(without.of))
      by.set(without.fact, (by.get(without.fact) ?? 0) + 1);
  const facts = [...by]
    .sort((a, b) => b[1] - a[1])
    .map(([fact, n]) => `${fact} (${String(n)})`);
  say(`step 3b: ${who}: the answer moved for ${facts.join(", ")}.`);
};
tally("the calculator", (p) => yn(ask(p).counted));
if (newer) tally("AMPATH's newer summary", (p) => given(newer, p));
if (older) tally("AMPATH's older summary", (p) => given(older, p));
if (newer) {
  const apart = removed.filter(
    ({ patient }) => ask(patient).counted !== counts(newer, patient),
  );
  say(
    `step 3b: the calculator and the newer summary count ${String(removed.length - apart.length)} of the ${String(removed.length)} alike${apart.length > 0 ? "; not:" : "."}`,
  );
  for (const { patient } of apart) {
    const row = newer.get(idOf(patient));
    say(
      `  - ${patient.patient}: calculator ${yn(ask(patient).counted)}; newer ${given(newer, patient)}${row ? `, by dates of 2026: seen ${row.seen ?? "none"}, return date ${row.returnDate ?? "none"}, transferred ${row.transferOut ?? "none"}` : ""}`,
    );
  }
}
if (newer && older) {
  const recorded = PAIRS.flatMap((x) =>
    (x.programs_differ ?? []).map((d) => `${d.patient}, ${d.program}`),
  );
  const found = PAIRS.flatMap((x) =>
    x.patients.flatMap((p) => [
      ...(agrees(newer, p) ? [] : [`${p.patient}, newer`]),
      ...(agrees(older, p) ? [] : [`${p.patient}, older`]),
    ]),
  );
  const moved = [
    ...found.filter((x) => !recorded.includes(x)),
    ...recorded.filter((x) => !found.includes(x)),
  ];
  say(
    moved.length === 0
      ? "step 3b: the programs differ from the sentences exactly where the pairs file says."
      : `step 3b: NOT AS THE PAIRS FILE SAYS of the programs: ${moved.join("; ")}. (A9 in, newer, may change from run to run.)`,
  );
}
if (unexpected.length > 0) {
  say(`step 3b: NOT AS MARKED in the pairs file: ${unexpected.join(", ")}`);
  process.exitCode = 1;
}
