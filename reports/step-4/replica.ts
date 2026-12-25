// What AMPATH's programs gave for line 3.1's patients, read from the snapshots that
// `reports/2b.sh` keeps (every row of the summary and of the monthly dataset, for every patient on
// the backend). Reads files only; decides nothing. "Yes" is the monthly row's column
// started_art_this_month being 1 (the monthly program's lines 372 to 375); that the report counts
// that column is the page's word.
import { existsSync, readFileSync } from "node:fs";

/** Which replica: the one on MySQL 5.7.44, unless O4_REPLICA names another (reports/4.sh sets it). */
export const SERVER = process.env["O4_REPLICA"] || "mysql";
export const FOLDER = new URL(`../step-2b/.out/${SERVER}/`, import.meta.url);
export const SUMMARIES = ["newer", "older"] as const;
export type Summary = (typeof SUMMARIES)[number];
/** The two readings of the antenatal kind's number. No patient of line 3.1 has such a visit. */
const READINGS = ["10", "265"] as const;

export interface ReplicaRow {
  /** The month's row, or null when the monthly dataset has none for the patient. */
  readonly month: {
    readonly started: boolean;
    readonly status: string;
    readonly start: string | null;
    readonly returnDate: string | null;
  } | null;
  /** Every other month (YYYY-MM) in which the programs count the patient as starting. */
  readonly otherMonths: readonly string[];
  /** The first month the patient has a row in. */
  readonly firstMonth: string | null;
}
type Row = Record<string, string>;
const day = (v: string | undefined): string | null =>
  v === undefined || v === "NULL" ? null : v.slice(0, 10);

/** The answers by summary, then by the patient's identifier; or null if a snapshot is missing. */
export function readReplica(
  patients: readonly string[],
  monthEnd: string,
): Record<Summary, Map<string, ReplicaRow>> | null {
  const read = (summary: Summary, reading: string): Map<string, ReplicaRow> => {
    const { monthlyRows } = JSON.parse(
      readFileSync(new URL(`${summary}-${reading}.json`, FOLDER), "utf8"),
    ) as { monthlyRows: { rows: Row[] } };
    return new Map(
      patients.map((patient) => {
        const rows = monthlyRows.rows.filter((r) => r["o4_person"] === patient);
        const at = rows.find((r) => day(r["endDate"]) === monthEnd);
        const monthOf = (r: Row): string => (r["endDate"] ?? "").slice(0, 7);
        return [
          patient,
          {
            month: at
              ? {
                  started: at["started_art_this_month"] === "1",
                  status: at["status"] ?? "",
                  start: day(at["arv_first_regimen_start_date"]),
                  returnDate: day(at["rtc_date"]),
                }
              : null,
            otherMonths: rows
              .filter((r) => r !== at && r["started_art_this_month"] === "1")
              .map(monthOf),
            firstMonth: rows.map(monthOf).sort()[0] ?? null,
          },
        ];
      }),
    );
  };
  if (
    SUMMARIES.some((s) =>
      READINGS.some((r) => !existsSync(new URL(`${s}-${r}.json`, FOLDER))),
    )
  )
    return null;
  const both = (summary: Summary): Map<string, ReplicaRow> => {
    const [one, other] = READINGS.map((r) => read(summary, r)) as [
      Map<string, ReplicaRow>,
      Map<string, ReplicaRow>,
    ];
    for (const [patient, row] of one)
      if (JSON.stringify(row) !== JSON.stringify(other.get(patient)))
        throw new Error(
          `the ${summary} summary answers otherwise for ${patient} under the two readings of the antenatal kind, which line 3.1's patients do not have`,
        );
    return one;
  };
  return { newer: both("newer"), older: both("older") };
}
