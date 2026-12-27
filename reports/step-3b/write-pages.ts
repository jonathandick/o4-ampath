// Writes the three pages of the term sheets from the sheets (reports/3b.sh --pages).
import { writeFileSync } from "node:fs";
import { fromRoot } from "../step-3/handed.ts";
import { TERMS } from "./pairs.ts";
import { SHEETS, pageOf } from "./sheets.ts";

for (const name of SHEETS) {
  writeFileSync(fromRoot(`${TERMS}${name}.md`), pageOf(name));
  console.log(`step 3b: written: ${TERMS}${name}.md`);
}
