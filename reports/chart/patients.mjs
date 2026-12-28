// The made-up patients of the chart's reminders, for the SITE's own test backend: the fourteen of
// MOH 731 line 3.2, exactly as reports/step-1a/patients.mjs has them, and one more, T.
//
// What differs from the reports' own making of the fourteen (reports/1a.sh), all of it said to
// reports/step-1a/make-records.mjs in LIST below (docs/design/chart-from-the-replica.md, part 4):
//   - the backend is the site's, and nothing is reset;
//   - the kind of visit is the site's own "Adult HIV Return Visit", the clinic "Mto Clinic";
//   - EVERY DATE, birthdays included, is moved by the same number of days, so that the page's
//     31 March 2026 falls on the day of making: no visit lies in the future of the day a chart is
//     opened, and each patient is as old as the page says;
//   - the list of what was made is kept apart (reports/chart/.made/, not in git), so that the
//     reports' own list, which their guard and comparison read, is not overwritten.
//
// T is on no definition page. The design asks for him: a man of 30 whose one visit records the
// plan to START TB preventive therapy (the fact of line 3.4's patient A), so that AMPATH's
// "TPT Initiation Reminder", which every one of the fourteen is given, can be seen off.
// The people are invented: no name, birthday or number here belongs to anyone.
import process from 'node:process';
import * as fourteen from '../step-1a/patients.mjs';

export const { YEARS_BACK, PATIENTS_FILE, QUESTIONS, FORMS } = fourteen;

/** The day the page's month ends on, as reports/step-1a/patients.mjs moved it. */
const PAGE_DAY = '2026-03-31';
const today = new Date().toISOString().slice(0, 10);
const shiftDays = Number(
  process.env.O4_CHART_SHIFT_DAYS ??
    Math.round((Date.parse(today) - Date.parse(PAGE_DAY)) / 86_400_000),
);
if (!Number.isInteger(shiftDays)) throw new Error('O4_CHART_SHIFT_DAYS is not a number of days');

const A = fourteen.PATIENTS.find((p) => p.patient === 'A');
const START = 'a89b77aa-1350-11df-a1f1-0026b9348838'; // "Start", among the plan's answers
const T = {
  patient: 'T',
  sex: 'M',
  birthdate: '1995-09-12', // 30 on the page's day
  visits: [
    {
      day: '2026-03-03',
      form: 'adultReturn',
      // As A's visit, and the form's own question "TB prophylaxis plan:" answered "Start".
      answers: { ...A.visits[0].answers, tbpropplan: START },
      facts: { ...A.visits[0].facts, returnDate: '2026-04-28' },
    },
  ],
};
export const PATIENTS = [...structuredClone(fourteen.PATIENTS), T];

export const LIST = {
  step: 'the chart',
  recordsFile: 'reports/chart/.made/records.json',
  visitTypeName: 'Adult HIV Return Visit',
  clinic: 'Mto Clinic (made up)',
  shiftDays,
  onNoPage: ['T'],
  // The antenatal form H's visit is filled in is published to be saved, and is not one the site offers.
  withdrawnForms: [FORMS.ancEncounter.record],
  alreadyThere:
    'the fourteen and T are there already, and are left as they are (they can be made once only; ./start-over throws them away)',
  what: 'The chart: the fourteen invented patients of MOH 731 line 3.2 and patient T as records on the SITE’s test backend, every date moved by the same number of days. Made-up data. Written by reports/chart.sh; not edited by hand; not kept in git.',
};
