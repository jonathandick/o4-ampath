// Sitting E2: how long each batch took, from what AMPATH's own programs print as they go, each line
// kept with its moment (`watched` in e2.sh), and what the whole would take by them.
//
//   node reports/measure/batches.mjs reports/measure/.out/passes/large-start-summary [patients]
//
// With the number of patients of the whole list, the arithmetic of the extrapolation is printed. It is
// what the run took before its first batch and after its last, the first counted as it was and the last
// in proportion to the patients, and the middle batch's time for every batch.
import { readFileSync } from "node:fs";

const [file, all] = process.argv.slice(2);
const size = /monthly/.test(file) ? 100 : 20;
const lines = readFileSync(`${file}.lines`, "utf8")
  .split("\n")
  .filter(Boolean)
  .map((l) => l.split("\t"));
const begun = Number(lines[0][0]);
const over = Number(lines.at(-1)[0]);
// The line after a batch: how many patients are left, the seconds, the batches left, the minutes left.
// The monthly program puts an empty one before them.
const after = lines
  .map(([at, ...rest]) => [at, ...rest.slice(rest[0] === "NULL" ? 1 : 0)])
  .filter((l) => l.length === 5 && l.slice(1).every((x) => /^[\d.]+$/.test(x)))
  .map((l) => ({ at: Number(l[0]), left: Number(l[1]) }));
const took = after.slice(1).map((b, i) => b.at - after[i].at);
const middle = (list) => [...list].sort((a, b) => a - b)[list.length >> 1];
const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
const f = (x) => x.toFixed(2);
console.log(
  `${file.split("/").at(-1)}: ${after.length} batches of ${size}; a batch: middle ${f(middle(took))}, mean ${f(mean(took))}, ${f(Math.min(...took))} to ${f(Math.max(...took))} s; after the last ${f(over - after.at(-1).at)} s; from first word to last ${f(over - begun)} s`,
);
if (after.length >= 100)
  for (let k = 0; k < 10; k++) {
    const part = took.slice(
      Math.floor((k * took.length) / 10),
      Math.floor(((k + 1) * took.length) / 10),
    );
    console.log(
      `  tenth ${k + 1}: mean ${f(mean(part))}, middle ${f(middle(part))}, longest ${f(Math.max(...part))} s`,
    );
  }
if (all) {
  const batches = Math.ceil(Number(all) / size);
  const end = over - after.at(-1).at;
  const ends = (end * Number(all)) / (after.length * size);
  console.log(
    `  the whole by these: ${batches} x ${f(mean(took))} = ${Math.round(batches * mean(took))} s, and ${f(end)} x ${Number(all) / (after.length * size)} = ${Math.round(ends)} s after the last: ${Math.round(batches * mean(took) + ends)} s`,
  );
}
