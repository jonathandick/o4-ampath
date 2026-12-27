// Step 3b: writes, as SQL on its output, what the pairs add to the replica's layer named `amrs`,
// after step 2's (reports/step-2/layer.mjs, not edited): two more kinds of visit under AMPATH's
// numbers, as docs/reports/moh-731/terms/facts.json ties them. Both ties are marked as guesses in
// the table (made_up = 2). The triage kind is left under its made-up number, which is on no list.
//   node reports/step-3b/layer.mjs
import { readFileSync } from "node:fs";
import { query } from "../step-1b/db.mjs";

const { kinds } = JSON.parse(
  readFileSync(
    new URL("../../docs/reports/moh-731/terms/facts.json", import.meta.url),
    "utf8",
  ),
);
for (const name of ["outreach", "transfer form"]) {
  const { identifier, number } = kinds.find((k) => k.kind === name);
  const [[id] = []] = query(
    `select encounter_type_id from openmrs.encounter_type where uuid = '${identifier}'`,
  );
  if (!id)
    throw new Error(
      `the backend has no kind of visit "${name}": run reports/3b.sh --records first`,
    );
  console.log(
    `update amrs.o4_visit_kind_pairs set ampath_number = ${number}, made_up = 2 where backend_encounter_type_id = ${id};`,
  );
}
