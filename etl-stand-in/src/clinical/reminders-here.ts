// What is OURS between AMPATH's program and the screen, and nothing else of ours is: which of the
// reminders AMPATH's program gave are passed on. Pure: no library, no clock, no database. The
// words, types and order of what passes are AMPATH's and are not touched.
//
//   1. THE LIST. A reminder passes only if its title is on the list of what is worked out here.
//      One that is held back is named, with the reason, beside the answer and never among the
//      reminders.
//   2. THE GUARD on "TPT Initiation Reminder". Where the visit's own row says the patient is on
//      TPT (on_ipt = 1) and has no start date, the date was lost by a known fault of AMPATH's
//      summary program, and AMPATH's rule would tell a patient already on TPT to begin. The
//      reminder is then left out, in silence.
// Not verified by a clinician or by the project owner.

export interface Given {
  title: string;
  [more: string]: unknown;
}
export interface TheList {
  workedOutHere: readonly string[];
  whyNot: Readonly<Record<string, string>>;
  whyNotOtherwise: string;
}
/** The two facts of the visit's own row that the guard reads. */
export interface VisitFacts {
  on_ipt: unknown;
  ipt_start_date: unknown;
}
export const TPT_INITIATION = 'TPT Initiation Reminder';

export const startWasLost = (visit: VisitFacts): boolean =>
  Number(visit.on_ipt) === 1 && (visit.ipt_start_date === null || visit.ipt_start_date === undefined);

export function passedOn<R extends Given>(
  given: readonly R[],
  visit: VisitFacts,
  list: TheList,
): { shown: R[]; withheld: { title: string; why: string }[] } {
  const shown: R[] = [];
  const withheld: { title: string; why: string }[] = [];
  for (const reminder of given) {
    if (!list.workedOutHere.includes(reminder.title)) {
      if (!withheld.some((w) => w.title === reminder.title))
        withheld.push({
          title: reminder.title,
          why: list.whyNot[reminder.title] ?? list.whyNotOtherwise,
        });
    } else if (reminder.title === TPT_INITIATION && startWasLost(visit)) {
      // The guard: silent.
    } else shown.push(reminder);
  }
  return { shown, withheld };
}

/** "fresh" up to a day after the copy was taken; then "older than a day". */
export const ageOfCopy = (takenAt: Date, now: Date): 'fresh' | 'older than a day' =>
  now.getTime() - takenAt.getTime() > 24 * 3_600_000 ? 'older than a day' : 'fresh';
