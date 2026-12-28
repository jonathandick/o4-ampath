// The sentences of a refused edit, and of a date sent apart, each in ONE place: a change of wording is
// a change of one line here, and of no check. They are those of docs/forms/nested-groups-finding.md, at
// the top of the repository: section 16, part (b), section 17, part (6), and section 18, part (4). THEY WAIT FOR THE PROJECT
// OWNER'S YES. Where the page gives no whole sentence, the few words asked for are said to be so.

/**
 * A day as those sentences write it: "12 March 2026". The screen's other dates are "12 Mar 2026"; if
 * these are to be the same, change `month` to 'short' here.
 */
export const day = (iso: string): string =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });

/** The page writes "normal" and "high"; the others are written here in the same way. */
type Mark = 'low' | 'normal' | 'high' | 'critically low' | 'critically high';

export const WORDS = {
  /** The server refused, and what was then read is the form as it was opened. */
  nothingRecorded:
    "Not saved. Nothing was recorded: the server refused the change, and the form on the server is as it was before. Your answers are still here. You can press 'Save changes' again.",
  /** The server refused, and the form could not then be read. */
  notRead:
    "The server refused the change, and O4 could not then read the form to see what was recorded. It is not known whether your changes were saved. Your answers are still here. When you press 'Save changes', O4 will read the form first and send nothing twice.",
  /** The answers taken, the date then refused; `held` is the day the form still has. */
  dateNotChanged: (held: string): string =>
    `Your answers were saved. The date was not changed: the server refused it. The form is still dated ${day(held)}. Your new date is still here. Press 'Save changes' to send the date again.`,
  /** The provider changed and a diagnosis struck out: stopped before anything is sent. */
  providerAndDiagnosis:
    'Not sent. The server does not take a change of provider and the removal of a diagnosis in one save. Nothing has been sent. Put the diagnosis back and save the change of provider. Then remove the diagnosis and save again.',
  /** Added after a refusal where a held answer was changed beside a diagnosis or a test (section 18). */
  answersFirst:
    'This server may refuse answers changed in the same save as diagnoses or tests. Save the changed answers first, then the diagnoses and tests.',
  /**
   * The answers taken, and no answer to the diagnoses and tests after them (section 20, part (3)).
   * Approved by the project owner on 28 December 2026.
   */
  restNotKnown:
    'Your answers were saved. It is not known whether the diagnoses and tests were recorded. Press Save changes to check.',
  /**
   * In the confirmation of a new date or place, for a number in a group whose mark will be another by
   * today's range (section 20, parts (1) and (5)): that it is said is the owner's decision of the same day.
   */
  judgedAgain: (label: string, value: number, now: Mark, then: Mark): string =>
    `${label} ${String(value)}, ${now}, will be marked ${then}: ${FRAGMENT.judgedAgain}`,
  /** In the confirmation of a new date, for an answer whose own date is the form's old day. */
  ownDateMoves: (answer: string, from: string, to: string): string =>
    `The date of '${answer}' is ${day(from)}, the form's old date. It will change with the form's date to ${day(to)}. To keep ${day(from).replace(/ \d{4}$/, '')}, set it again after saving.`,
};

/** "Only part of your changes was saved", in its parts: the two lists stand between them. */
export const PARTLY = {
  opening:
    'Only part of your changes was saved. The server refused the change, but O4 has read the form and found that part of it was kept.',
  saved: 'Saved:',
  notSaved: 'Not saved:',
  closing:
    "Your answers are still here. Check this list, then press 'Save changes' to send what was not saved.",
  testStruck: (test: string): string => `the test ${test} is no longer ordered`,
  dateNow: (iso: string): string => `the form's date is now ${day(iso)}`,
  testNotOrdered: (test: string): string => `the test ${test} was not ordered`,
  providerStill: (name: string): string => `the provider is still ${name}`,
};

/** Not whole sentences of the page's: the few words that must, or must never, be there. */
export const FRAGMENT = {
  /** Never said of an edit unless the form was read and found as it was. */
  nothingRecorded: 'Nothing was recorded',
  /** Said when no answer came, and when what the server holds could not be read. */
  notKnown: 'It is not known whether',
  /** Today's words, which stay for an edit the server TOOK and holds otherwise (section 17, 5). */
  notConfirmed: 'Not confirmed as saved',
  answersSaved: 'Your answers were saved',
  judgedAgain: "the server judges it again by the patient's age today",
  loggedOut: 'You are no longer logged in',
  visitEnded: 'This visit was ended at',
};
