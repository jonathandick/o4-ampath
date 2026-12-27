// The facts of one patient, as a rule is given them, and the answer a rule gives back.
// Nothing here is particular to one line of a report. No backend, no clock, no screen.
import type { CalendarDate } from "../../engine/packages/clinical/src/calendar-date.ts";

export type { CalendarDate };

/** A day and a time of day, as the record holds them, on the backend's clock. */
export interface Moment {
  readonly date: CalendarDate;
  /** Minutes since midnight, 0 to 1439. */
  readonly minutes: number;
}

/** One answer saved in a visit record (an observation). */
export interface Answer {
  /** The question's concept, by its long identifier, as forms name it. */
  readonly concept: string;
  /** A coded answer's concept identifier, a date as YYYY-MM-DD, a number or text. */
  readonly value: string | number | null;
  /** The backend's name for a coded answer, for a person to read. */
  readonly valueName?: string;
  /** The observation's own identifier in the record. */
  readonly obs: string;
}

/** One visit record (an encounter) with the answers saved in it. */
export interface VisitRecord {
  /** The visit record's identifier: its number, larger for one saved later, where the reader has it. */
  readonly record: string;
  /** The visit it was saved under, if any. */
  readonly visit: string | null;
  /** Its kind (encounter type), by long identifier, and the backend's name for it. */
  readonly kind: string | null;
  readonly kindName?: string;
  /** The form it was entered through, where the record names one. */
  readonly formName?: string;
  readonly at: Moment;
  /** The place it was recorded at. */
  readonly place: string | null;
  readonly answers: readonly Answer[];
}

export interface PatientFacts {
  /** The patient's identifier in the record. */
  readonly patient: string;
  readonly person: {
    /** As the person's record has it: "F", "M", or something else. */
    readonly sex: string | null;
    readonly born: CalendarDate | null;
    readonly died: CalendarDate | null;
    /** The person's record says dead, with or without a day. */
    readonly dead?: boolean;
    /** The person's record has been voided. */
    readonly voided: boolean;
  };
  /** Every visit record of the patient that is not voided, in any order. */
  readonly records: readonly VisitRecord[];
}

export interface Month {
  readonly year: number;
  /** 1 to 12 */
  readonly month: number;
}

/** One fact a rule read: what it was, its date, and where in the record it sits. */
export interface Evidence {
  /** What the fact is, in plain words. */
  readonly what: string;
  /** What it said. */
  readonly value: string;
  /** The day the fact belongs to: the visit's day, or the person's record's own date. */
  readonly date: CalendarDate | null;
  /** Where it was read. */
  readonly from:
    "the month's visit" | "an earlier visit record" | "the person's record";
  /** The visit record, the visit and the observation it came from, where it came from one. */
  readonly record: string | null;
  readonly visit: string | null;
  readonly obs: string | null;
  /** The question's concept, where the fact is an answer. */
  readonly concept: string | null;
}

export interface Cell {
  readonly ageBand: string;
  readonly sex: "F" | "M";
}

/** What a line's rule answers for one patient and one month. */
export interface LineAnswer {
  readonly line: string;
  readonly ruleVersion: string;
  readonly patient: string;
  readonly month: Month;
  readonly counted: boolean;
  /** The cell a counted patient falls in; null when not counted, or counted and in no cell. */
  readonly cell: Cell | null;
  /** Where a counted patient is counted, as the line's rule has it. */
  readonly place: string | null;
  /** The reason, in words a records clerk could read. */
  readonly why: string;
  /** Every fact the rule read to reach the answer. */
  readonly evidence: readonly Evidence[];
}
