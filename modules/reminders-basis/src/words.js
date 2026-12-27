// The words of the grey line, from what the stand-in said. Pure: the present moment is handed in.
// Never a word about a reminder's content, and never "no reminder": a chart without one is not
// said to have none.
const DEMONSTRATION = 'Demonstration on a stand-in server, made-up data.';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const two = (n) => String(n).padStart(2, '0');

/** "today at 09:10" or "on 24 Dec at 09:10", by the reader's own clock. */
export function whenTaken(taken, now) {
  const clock = `${two(taken.getHours())}:${two(taken.getMinutes())}`;
  const sameDay =
    taken.getFullYear() === now.getFullYear() &&
    taken.getMonth() === now.getMonth() &&
    taken.getDate() === now.getDate();
  return sameDay
    ? `today at ${clock}`
    : `on ${String(taken.getDate())} ${MONTHS[taken.getMonth()]} at ${clock}`;
}

/** The line as { strong, rest }: `strong` is said first and in bold, and is empty for a fresh copy. */
export function wordsOf(basis, now) {
  if (basis.state === 'not answering')
    return {
      strong: '',
      rest: `${DEMONSTRATION} The stand-in is not answering: nothing is known here of the copy of the record.`,
    };
  if (basis.state === 'no table')
    return {
      strong: '',
      rest: `${DEMONSTRATION} No copy of the record has been taken on this computer, so no reminder can be worked out: run reports/chart.sh.`,
    };
  if (basis.state === 'could not be read')
    return {
      strong: '',
      rest: `${DEMONSTRATION} The copy of the record could not be read just now.`,
    };
  const { basis: b = {}, workedOutHere = [] } = basis.o4;
  const taken = new Date(b.copyTakenAt);
  if (Number.isNaN(taken.getTime()))
    return { strong: '', rest: `${DEMONSTRATION} When the copy of the record was taken is not known.` };
  const count = `${String(workedOutHere.length)} of AMPATH’s 25 are worked out here.`;
  const noVisit =
    b.state === 'no rows for this patient' ? ' The copy has no HIV visit for this patient.' : '';
  const days = Math.floor((now.getTime() - taken.getTime()) / 86_400_000);
  if (days >= 1)
    return {
      strong: `Copy of the record ${String(days)} ${days === 1 ? 'day' : 'days'} old`,
      rest: ` (taken ${whenTaken(taken, now)}): anything saved since is not counted. ${DEMONSTRATION} ${count}${noVisit}`,
    };
  return {
    strong: '',
    rest: `${DEMONSTRATION} Reminders from a copy of the record taken ${whenTaken(taken, now)}; ${count}${noVisit}`,
  };
}
