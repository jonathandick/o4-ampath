// Step 2b: what AMPATH's programs have just made, written as JSON on the output, so that two runs
// can be compared after the database has been emptied for the next. Reads only.
//
//   node reports/step-2b/snapshot.mjs <antenatal> <older|newer>
//
// Kept: every row and every column of the HIV summary (flat_hiv_summary_v15b) and of the monthly
// dataset (hiv_monthly_report_dataset_v1_2), each with the long identifier of its visit record or
// person (the numbers change with each reports/1a.sh); the log; the summary's queue.
// Made-up patients only.
import { execFileSync } from "node:child_process";
import { CLIENT, SERVER } from "../step-1b/db.mjs";

const [antenatal, summary] = process.argv.slice(2);

/** The rows of one query, each an object by column name; a null comes back as the text "NULL". */
function table(sql) {
  const text = execFileSync("docker", [...CLIENT, "--batch", "-e", sql], {
    encoding: "utf8",
    maxBuffer: 256 * 1024 * 1024,
  });
  const [head, ...lines] = text.split("\n").filter((line) => line !== "");
  if (!head) return { columns: [], rows: [] };
  const columns = head.split("\t");
  return {
    columns,
    rows: lines.map((line) => {
      const cells = line.split("\t");
      return Object.fromEntries(columns.map((name, i) => [name, cells[i]]));
    }),
  };
}
const exists = (name) =>
  table(
    `select 1 from information_schema.tables where table_schema = 'etl' and table_name = '${name}'`,
  ).rows.length === 1;

process.stdout.write(
  JSON.stringify(
    {
      what: "Step 2b: a snapshot of what AMPATH's programs made. Made-up patients. Written by reports/2b.sh.",
      server: SERVER,
      antenatal,
      summary,
      summaryRows: table(
        `select e.uuid as o4_visit_record, s.* from etl.flat_hiv_summary_v15b s
           left join openmrs.encounter e using (encounter_id)
         order by s.person_id, s.encounter_datetime, s.encounter_id`,
      ),
      monthlyRows: table(
        `select p.uuid as o4_person, m.* from etl.hiv_monthly_report_dataset_v1_2 m
           join openmrs.person p using (person_id)
         order by m.person_id, m.endDate`,
      ),
      log: table("select * from etl.flat_log order by date_updated, table_name")
        .rows,
      queue: exists("flat_hiv_summary_sync_queue")
        ? Number(
            table("select count(*) as n from etl.flat_hiv_summary_sync_queue")
              .rows[0].n,
          )
        : null,
      flatRows: Number(
        table("select count(*) as n from etl.flat_obs").rows[0].n,
      ),
    },
    null,
    1,
  ),
);
