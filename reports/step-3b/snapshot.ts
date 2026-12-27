// Step 3b: what AMPATH's programs have just made for the pairs' patients, for the month, written as
// JSON on the output. Reads the replica only. reports/3b.sh --replica runs it after each summary.
import { MONTH } from "./pairs.ts";
import { PEOPLE, YEARS_BACK } from "./people.ts";

const { query } = (await import(
  new URL("../step-1b/db.mjs", import.meta.url).href
)) as { query: (sql: string) => string[][] };

const end = new Date(Date.UTC(MONTH.year - YEARS_BACK, MONTH.month, 0))
  .toISOString()
  .slice(0, 10);
const none = (text: string | undefined): string | null =>
  text === undefined || text === "NULL" ? null : text;
const rows = query(
  `select p.uuid, m.on_art_this_month, m.status, date(m.encounter_date), m.rtc_date,
          date(m.transfer_out_date), m.death_date, m.cur_arv_meds
   from etl.hiv_monthly_report_dataset_v1_2 m join openmrs.person p using (person_id)
   where date(m.endDate) = '${end}'`,
)
  .filter(([uuid]) => PEOPLE.has(uuid ?? ""))
  .map((r) => ({
    person: r[0],
    onArt: r[1] === "1",
    status: r[2],
    seen: none(r[3]),
    returnDate: none(r[4]),
    transferOut: none(r[5]),
    death: none(r[6]),
    regimen: none(r[7]),
  }));
console.log(JSON.stringify({ month: end, rows }, null, 1));
