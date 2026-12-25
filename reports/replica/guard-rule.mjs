// The guard's rule, by itself, so that made-up patients can try it (guard.test.mjs).
//
// THE RULE. In AMPATH's HIV summary (flat_hiv_summary_v15b), every row that has a date ART began
// (arv_first_regimen_start_date) has one that THIS patient's own records, of that row's day or
// before, hold in one of three ways:
//   typed    an answer to "date ART began" (AMPATH's 1499) giving that day;
//   started  a visit record of that day on which ART was started: the plan (1255) answered "Start"
//            (1256), or a regimen started (1250) of any kind;
//   unknown  the day is 1 January 1900, the program's word for "on treatment, start not known",
//            and there is any answer about a regimen: started (1250), current (1088), reported
//            current (2154) or reported past (2157).
// These are the ways the program's own rule can give a date (build_flat_hiv_summary.sql lines 876 to
// 924; generate_hiv_summary_v15_12.sql lines 715 to 763). A row with no date is not judged.
// Answers and visit records struck out do not count.
//
// WHAT IT CANNOT SEE. A date that came from another patient and is by chance also this patient's;
// a 1900 that came from another where this patient has a regimen too; a row that lost its date; and
// every other column.
export const TYPED = 1499;
export const PLAN = 1255;
export const START = 1256;
export const REGIMEN_STARTED = 1250;
export const REGIMENS = [1250, 1088, 2154, 2157];
export const UNKNOWN = '1900-01-01';

/**
 * rows:    [{ person, record, day, start }]            start null when there is none
 * answers: [{ person, day, question, coded, date }]    day: of the answer's visit record
 * Days are texts, 2026-03-31. Gives the rows refused, each with whose typed date it is, if anyone's.
 */
export function refused(rows, answers) {
  const byPerson = new Map();
  for (const a of answers) {
    if (!byPerson.has(a.person)) byPerson.set(a.person, []);
    byPerson.get(a.person).push(a);
  }
  const out = [];
  for (const row of rows) {
    if (row.start === null) continue;
    const own = (byPerson.get(row.person) ?? []).filter((a) => a.day <= row.day);
    const held =
      own.some((a) => a.question === TYPED && a.date === row.start) ||
      own.some(
        (a) =>
          a.day === row.start &&
          (a.question === REGIMEN_STARTED || (a.question === PLAN && a.coded === START)),
      ) ||
      (row.start === UNKNOWN && own.some((a) => REGIMENS.includes(a.question)));
    if (held) continue;
    const typedFor = [
      ...new Set(
        answers
          .filter((a) => a.question === TYPED && a.date === row.start && a.person !== row.person)
          .map((a) => a.person),
      ),
    ];
    out.push({ ...row, typedFor });
  }
  return out;
}
