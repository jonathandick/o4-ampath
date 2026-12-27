// THE OWNER'S TWO CHOICES (docs/design/chart-from-the-replica.md, part 8), each in one place. Both
// were open when the checks were written and were answered on 27 December 2026, as they stand here.
// Should he change his mind, one line here is changed, by whoever writes checks and not by the
// builder. No other file of checks/chart-alerts/ says either answer. docs/chart-alerts/checks.md
// names the checks that depend on each.

export type Place =
  | 'a grey line on the chart' // way A
  | 'the bar at the top of every page' // way B
  | 'the "What this is" page only'; // way C

/**
 * CHOICE 1. Where the screen says that the data is made up, that the server is a stand-in and
 * how old the copy is. He chose way A, which the mockups draw.
 */
export const WHERE_IT_IS_SAID: Place = 'a grey line on the chart';

/**
 * CHOICE 2. Which of AMPATH's reminders are worked out here, by title. He chose
 * both; for one alone, the first title would be taken out. The order here does not matter: AMPATH's
 * own order is in ampath.ts.
 */
export const WORKED_OUT_HERE: readonly string[] = [
  'TPT Initiation Reminder',
  'Contraception start reminder',
];
