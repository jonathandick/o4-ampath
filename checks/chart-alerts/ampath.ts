// AMPATH's own words, copied from docs/reports/ampath-predefined-reminders.md ("the reminders
// page") and held to it by words.test.ts. Nothing here is ours but the letters of the made-up
// patients. A title, a message or a type is never mended here: odd spacing and spelling are AMPATH's.
import { WORKED_OUT_HERE } from './choices.ts';

/** AMPATH's 25 reminders in the order of its program, with the type or types each may have. */
export const ALL_REMINDERS: readonly (readonly [title: string, ...types: string[]])[] = [
  ['New Viral Load present', 'success'],
  ['Lab Error Reminder', 'danger'],
  ['Overdue Viral Load Order', 'danger'],
  ['Pending Lab Order Result', 'info'],
  ['TPT Treatment Reminder', 'danger'],
  ['TPT Initiation Reminder', 'danger'],
  ['Differentiated Care Reminder', 'warning'],
  ['Viral Load Reminder', 'danger'],
  ['CD4 Reminder', 'success'],
  ['Viremia Program', 'warning'],
  ['DNA/PCR Reminder', 'warning'],
  ['DRT/DST Reminders', 'success'],
  ['GeneXpert Reminders', 'success'],
  ['TPT Completion Reminder', 'danger'],
  ['Contact Elicitation Reminder', 'warning', 'info'],
  ['OVC Transition Reminder', 'info'],
  ['Cervical Cancer Screening Reminder', 'danger'],
  ['Modern Contraception screening reminder', 'warning'],
  ['Contraception start reminder', 'info'],
  ['Contraception discontinuation reminder', 'danger'],
  ['HPV Test Reminder', 'warning', 'danger'],
  ['VIA/VILI Test Reminder', 'warning', 'danger'],
  ['Appointment no show risk reminder', 'warning', 'danger'],
  ['Appointment reschedule request', 'ml'],
  ['HIV Rapid Test Reminder', 'warning'],
];

export interface Reminder {
  title: string;
  message: string;
  type: string;
}
export const TPT: Reminder = {
  title: 'TPT Initiation Reminder',
  message:
    'Patients aged one year and above, who have never used TPT and are not on TB treatment, should be initiated on TPT',
  type: 'danger',
};
export const CONTRACEPTION: Reminder = {
  title: 'Contraception start reminder',
  message: 'Female client within the reproductive age but not started on any contraception',
  type: 'info',
};
/** Turned on by AMPATH's query and withheld here. Its message begins with a space. */
export const CD4: Reminder = {
  title: 'CD4 Reminder',
  message: ' Patient requires a baseline CD4',
  type: 'success',
};

/** The colours of AMPATH's module: the line's background and words, and the pop-up's. */
export const COLOURS: Record<
  string,
  { line: [string, string]; popUp: [string, string] } | undefined
> = {
  danger: { line: ['#ffd7d9', '#a2191f'], popUp: ['#bd362f', '#ffffff'] },
  warning: { line: ['#ffd700', '#8a6d3b'], popUp: ['#ffd700', '#8a6d3b'] },
  info: { line: ['#d0e2ff', '#1855d3'], popUp: ['#d0e2ff', '#1855d3'] },
  success: { line: ['#a7f0ba', '#23743b'], popUp: ['#a7f0ba', '#23743b'] },
};

/**
 * What the two rules say of each made-up patient (the design, part 3, "Who shows what"), in
 * AMPATH's order, before the owner's second choice. G has died and is "not known": left out.
 */
const BY_THE_RULES: Record<string, Reminder[]> = {
  A: [TPT, CONTRACEPTION], // a woman of 39
  B: [TPT, CONTRACEPTION],
  C: [TPT], // a man
  D: [TPT],
  E: [TPT, CONTRACEPTION],
  F: [TPT],
  H: [TPT], // pregnant
  I: [TPT, CONTRACEPTION],
  J: [TPT], // a girl of nine
  K: [TPT],
  L: [TPT, CONTRACEPTION], // fifteen
  M: [TPT],
  N: [TPT],
  T: [], // a man who has begun TPT
};
export const LETTERS = Object.keys(BY_THE_RULES);
/** Only those worked out here, in the order given: what is left when the owner has chosen. */
export const here = (reminders: Reminder[]): Reminder[] =>
  reminders.filter((r) => WORKED_OUT_HERE.includes(r.title));
export function expectedFor(letter: string): Reminder[] {
  const known = BY_THE_RULES[letter];
  if (!known) throw new Error(`nothing is known of a made-up patient ${letter}`);
  return here(known);
}
