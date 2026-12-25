// Sitting E4: adds up the parts of sums-record.sql, which e4.sh asks for in four. Whole numbers of any
// length. MADE-UP DATA ONLY.
import { readFileSync } from "node:fs";

const tenths = new Map();
for (const line of readFileSync(0, "utf8").split("\n").filter(Boolean)) {
  const [tenth, answers, fingerprints] = line.split("\t");
  const held = tenths.get(tenth) ?? [0n, 0n];
  tenths.set(tenth, [
    held[0] + BigInt(answers),
    held[1] + BigInt(fingerprints),
  ]);
}
for (const tenth of [...tenths.keys()].sort())
  console.log(
    `E4: tenth ${tenth}; answers ${tenths.get(tenth)[0]}; fingerprints ${tenths.get(tenth)[1]}`,
  );
