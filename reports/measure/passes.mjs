// Sitting E1: where the time went, from the server's own history of statements for one stage.
//
//   node reports/measure/passes.mjs reports/measure/.out/passes/held-full-summary.tsv
//
// The summary's statements are gathered under the passes of docs/design/extraction.md, part 1; any
// other file's are listed as they ran, the dearest first.
import { readFileSync } from "node:fs";

const file = process.argv[2];
const lines = readFileSync(file, "utf8")
  .split("\n")
  .filter(Boolean)
  .map((line) => {
    const [id, level, ms, examined, affected, sorted, ...words] =
      line.split("\t");
    return {
      id: Number(id),
      level: Number(level),
      ms: Number(ms),
      examined: Number(examined),
      affected: Number(affected),
      sorted: Number(sorted),
      words: words.join(" ").replace(/\s+/g, " ").trim(),
    };
  });
const PASSES = [
  [
    "0  gather the batch",
    /table flat_hiv_summary_0a|^insert into flat_hiv_summary_0a/i,
  ],
  ["1  enrolment", /flat_hiv_summary_enrollment/i],
  ["3  return date, chosen", /flat_rtc_lag/i],
  ["2  return date, carried", /flat_rtc/i],
  ["4  the copy, in order", /flat_hiv_summary_0( |\(|$)/i],
  ["-  the drug, from the record", /tb_prophylaxis_medication_obs/i],
  ["5  the main pass", /flat_hiv_summary_1( |$)/i],
  ["6  next, clinical", /flat_hiv_summary_02/i],
  ["7  next", /flat_hiv_summary_2( |$)/i],
  ["8  previous, clinical", /flat_hiv_summary_03/i],
  ["9  previous", /flat_hiv_summary_3( |$)/i],
  ["10 transfers", /flat_hiv_summary_4/i],
  [
    "-  rows written (and other prepared statements)",
    /^execute|^prepare|^deallocate/i,
  ],
];
const whole = lines.filter((l) => l.level === 0 && /^call/i.test(l.words));
// Statements inside the stored functions (level 2) are part of the pass that calls them.
const inner = lines.filter((l) => l.level === 1);
const row = (name, rows) => {
  const ms = rows.reduce((sum, r) => sum + r.ms, 0);
  return {
    name,
    statements: rows.length,
    seconds: Number((ms / 1000).toFixed(2)),
    ms,
  };
};
if (/summary\.tsv$/.test(file) && whole.length) {
  const by = new Map(PASSES.map(([name]) => [name, []]));
  by.set("-  everything else", []);
  for (const l of inner)
    by.get(
      (PASSES.find(([, words]) => words.test(l.words)) ?? [
        "-  everything else",
      ])[0],
    ).push(l);
  const total = inner.reduce((sum, l) => sum + l.ms, 0);
  const call = whole.reduce((sum, l) => sum + l.ms, 0);
  const batches = inner.filter((l) =>
    /^create temporary table flat_hiv_summary_1 /i.test(l.words),
  ).length;
  const table = [...by]
    .map(([name, rows]) => row(name, rows))
    .sort((a, b) => b.ms - a.ms);
  for (const t of table)
    console.log(
      `${t.name.padEnd(50)} ${String(t.statements).padStart(7)} ${t.seconds.toFixed(2).padStart(9)} s ${((100 * t.ms) / total).toFixed(1).padStart(6)} %`,
    );
  // What the main pass spends inside the two stored functions that read a regimen out of the text.
  const within = new Map([
    [
      "of it, inside normalize_arvs",
      /^select concat\( case when obs regexp concat\('!!',question_conce/i,
    ],
    [
      "of it, inside normalizeArvsDrugFormulation",
      /^select concat\(case when obs regexp '!!1088_d/i,
    ],
  ]);
  for (const [name, words] of within) {
    const t = row(
      name,
      lines.filter((l) => l.level === 2 && words.test(l.words)),
    );
    console.log(
      `${name.padEnd(50)} ${String(t.statements).padStart(7)} ${t.seconds.toFixed(2).padStart(9)} s ${((100 * t.ms) / total).toFixed(1).padStart(6)} %`,
    );
  }
  console.log(
    `${batches} batches in the history, ${(total / 1000).toFixed(2)} s; the whole call ${(call / 1000).toFixed(2)} s`,
  );
} else {
  for (const l of [...lines]
    .filter((l) => l.ms >= 1)
    .sort((a, b) => b.ms - a.ms)
    .slice(0, 16))
    console.log(
      `${(l.ms / 1000).toFixed(3).padStart(9)} s  read ${String(l.examined).padStart(9)}  wrote ${String(l.affected).padStart(8)}  ${l.words.slice(0, 110)}`,
    );
}
