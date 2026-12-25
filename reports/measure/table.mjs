// Sitting E1: the times of .out/times.tsv as tables, one line a round. The last time taken for a
// server, a round and a stage is the one shown.
//
//   node reports/measure/table.mjs
import { readFileSync } from "node:fs";

const rounds = new Map();
const stages = [
  "flat_obs",
  "flat_lab_obs",
  "flat_orders",
  "queue",
  "summary",
  "monthly",
];
for (const line of readFileSync(
  new URL("./.out/times.tsv", import.meta.url),
  "utf8",
)
  .split("\n")
  .filter(Boolean)) {
  const [server, label, stage, seconds] = line.split("\t");
  const name = `${server} ${label}`;
  rounds.set(name, { ...rounds.get(name), [stage]: Number(seconds) });
}
console.log(
  `| Round | ${stages.join(" | ")} | Before the monthly |\n| --- |${" ---: |".repeat(stages.length + 1)}`,
);
for (const [name, t] of rounds) {
  const sum = stages.slice(0, 5).reduce((a, s) => a + (t[s] ?? 0), 0);
  console.log(
    `| ${name} | ${stages.map((s) => t[s]?.toFixed(2) ?? "").join(" | ")} | ${sum.toFixed(2)} |`,
  );
}
