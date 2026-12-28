// Every word the screen shows that is not the form file's own (section 16, item 9).
type Searched = 'drug' | 'problem' | 'facility';
const PLURAL = { drug: 'drugs', problem: 'problems', facility: 'facilities' };

/** A day as the sentences of a refused edit write it: "12 March 2026". */
const longDay = (iso: string): string =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
/** What a visit that has ended, and a session that has, say after what is known of the save. */
const visitHasEnded = (at: string): string =>
  `This visit was ended at ${at}, while the form was open, so the server does not take a form dated after that.`;
const LOGGED_OUT = 'You are no longer logged in.';
const NOTHING_RECORDED = 'Not saved. Nothing was recorded.';

export const WORDS = {
  opening: 'Opening the form…',
  needs: {
    session: 'Who is logged in',
    dictionary: 'The form and its dictionary',
    lastTriage: 'The last triage',
    ranges: 'Reference ranges for this patient',
    locations: 'The locations',
    providers: 'The providers',
    encounter: 'The saved form',
    details: 'The patient’s details',
    visit: 'The visit',
  },
  needState: { waiting: 'waiting', done: 'done', failed: 'could not be read' },
  fetchFailed: (names: string[]): string =>
    `The form did not open. Could not be read: ${names.join('; ')}. Nothing has been recorded.`,
  tryAgain: 'Try again',
  noFile: (form: string): string =>
    `This form cannot be opened: this site has no form file for it, so it has been held back rather than shown empty. Nothing has been recorded. Tell your administrator: form ${form} has no file in this site.`,
  cannotOpen:
    'This form cannot be opened. Something in the form itself has to be put right first. Nothing has been recorded. Please use another form or paper, and tell your administrator.',
  notSetUp:
    'This form cannot be opened. This server is not set up for it yet. Nothing has been recorded. Please use another form or paper, and tell your administrator.',
  lacked: (times: number, concept: string): string =>
    `${String(times)} ${times === 1 ? 'question or answer names' : 'questions or answers name'} the concept \u201c${concept}\u201d, which the server does not have.`,
  forAuthor: 'For the form\u2019s author',
  close: 'Close',
  showReport: 'Show the form’s report',
  hideReport: 'Back to the form',
  reportHeading: 'The form’s report',
  required: '(required)',
  calculated: 'calculated',
  notCalculated: 'Not calculated',
  choose: 'Choose an option',
  notANumber: 'Enter a number.',
  visitKind: (name: string): string => `Kind of visit: ${name}`,
  noVisit: 'No visit was found. Questions that depend on the kind of visit are shown as for none.',
  searchFor: (kind: Searched): string => `Search for a ${kind}`,
  noneFound: (kind: Searched, words: string): string => `No ${kind} found for “${words}”.`,
  foundCount: (kind: Searched, count: number): string =>
    `${String(count)} ${count === 1 ? kind : PLURAL[kind]} found`,
  searchFailed: 'The list could not be read. Try again.',
  notAPlace: (text: string): string => `${text}: not a facility on this server’s list`,
  notKeptHere: 'Its list is not kept on this server, so it takes no answer here.',
  noAnswers: 'This question’s answers are kept on the server, and it lists none.',
  answersFailed: 'This question’s answers could not be read.',
  returnButton: (n: number, unit: string): string => `+${String(n)} ${unit}`,
  shownNotSaved: 'shown, not saved',
  /** Under a button that opens a panel of the chart (sprint 8). */
  panelOpens:
    'Opens the order panel over this form. Your answers here are kept. What you order there is signed there, not with this form.',
  panelNoVisit:
    'Not available: this patient has no open visit. Start one, or prescribe from the patient’s chart.',
  panelEditing:
    'Not available while editing a saved form: an order would be made in today’s visit, not in this one. Prescribe from the patient’s chart.',
  panelNotHere: 'Not available from this form. Use the patient’s chart; nothing is saved here.',
  panelFailed: 'The order panel could not be opened. Prescribe from the patient’s chart.',
  needs_: (n: number): string =>
    n === 0 ? '' : `${String(n)} ${n === 1 ? 'needs' : 'need'} an answer`,
  hiddenAnswer: (label: string): string =>
    `${label} is no longer asked. What you entered there will not be saved.`,
  twoPlaces: (one: string, other: string): string =>
    `“${one}” and “${other}” set the same detail of the patient and hold different places. Make them the same before saving.`,
  diagnosisSearch: 'Search for a diagnosis',
  diagnosisSearching: 'Searching…',
  diagnosisSearchFailed: 'The list could not be searched. Try again.',
  diagnosisNoneFound: (words: string): string => `No diagnosis found for “${words}”.`,
  diagnosisFound: (count: number): string =>
    count === 1 ? '1 diagnosis found' : `${String(count)} diagnoses found`,
  removeNamed: (name: string): string => `Remove ${name}`,
  removed: (name: string): string => `${name} removed`,
  alreadyListed: (name: string): string => `${name} is already in this list.`,
  searchMore: 'Type more to shorten the list',
  /** Heading over what only a name in another language found (sprint 8). */
  otherLanguages: 'Also found by a name in another language',
  otherLanguagesFailed: 'Names in other languages could not be searched',
  addTest: 'Add a test',
  begun: 'Begun by the laboratory',
  orderNote: 'Ordered when you save, in the name of the provider above.',
  elsewhere: (names: string[]): string =>
    names.length === 1
      ? `This visit also holds 1 diagnosis that was not entered in this form: ${names[0] ?? ''}. This form does not change it.`
      : `This visit also holds ${String(names.length)} diagnoses that were not entered in this form: ${names.join(', ')}. This form does not change them.`,
  fromRecord: 'From the patient’s record',
  asToday: (day: string): string => `As it is today, not as it was on ${day}.`,
  detailWas: (was: string): string =>
    `Was: ${was}. Saving changes the patient’s record, on every form.`,
  detailCleared: (held: string): string =>
    `Clearing this box does not remove ${held} from the patient’s record.`,
  dateOf: (label: string): string => `Date of ${label}`,
  /** The label of the time's box beside the day's, for a date with a time. */
  timeOf: (label: string): string => `Time of ${label}`,
  detailTypeMissing: (label: string, type: string): string =>
    `This form cannot be opened: the server has no detail of the person of the kind “${label}” asks for (type ${type}), so it has been held back rather than shown. Nothing has been recorded. Tell your administrator.`,
  detailNotSaved: (labels: string): string => `The visit is saved. ${labels} is not.`,
  detailEntered: (label: string, value: string): string => `${label}: ${value} is not saved.`,
  detailChanged:
    'The visit is saved. The patient’s record was changed by someone else while this form was open. Choose what it should hold.',
  theirs: (label: string, value: string): string => `${label}, now on the record: ${value}`,
  yours: (label: string, value: string): string => `${label}, as you entered it: ${value}`,
  keepTheirs: 'Keep theirs',
  useMine: 'Use mine',
  detailKept: (labels: string): string => `Kept as the record had it: ${labels}.`,
  recordUpdated: (labels: string): string => `The patient’s record was updated: ${labels}.`,
  noAnswerChanged: 'No answer of this visit was changed.',
  diagnosesSaved: (count: number): string =>
    count === 1 ? '1 diagnosis.' : `${String(count)} diagnoses.`,
  testsOrdered: (names: string[]): string =>
    `${names.length === 1 ? '1 test' : `${String(names.length)} tests`} ordered: ${names.join(', ')}.`,
  providerChanged: (name: string): string => `Provider changed to ${name}.`,
  everyAnswerAsWas: (what: string): string => `${what} updated. Every answer is as it was.`,
  datesKept: 'Tests already ordered keep their own date.',
  reportOpen: 'This form is open',
  cannotBeOpened: 'This form cannot be opened',
  ordersNotRead: 'The orders could not be read again, so nothing was sent. Try again.',
  addRow: 'Add',
  removeRow: 'Remove',
  rowOf: (group: string, position: number): string => `${group} ${String(position)}`,
  lastValue: (value: number | string, day: string, from?: string): string =>
    `Last value: ${String(value)}, ${from ? `from ${from}, ` : ''}${day}`,
  useLastValue: 'Use this value',
  /** A note of this same visit, offered beside a question (sprint 9). */
  noteOffered: (from: string, when: string, text: string): string =>
    `From ${from}, ${when}, in this visit: \u201c${text}\u201d`,
  noteNotLooked: 'An earlier note could not be looked for. Type the results.',
  appeared: (label: string): string => `${label} is now asked.`,
  /** Under a question shown because a rule names an id two questions share (sprint 8). */
  eitherWay:
    'This form uses one name for two questions; this question is shown whenever either of them calls for it.',
  partApplies: (label: string): string => `${label} now applies.`,
  partGone: (label: string): string => `${label} no longer applies.`,
  filledFrom: (day: string): string => `From last visit, ${day}`,
  dateInFuture: 'The date cannot be in the future.',
  emptiedByRule: 'Its answer was cleared.',
  disabledKept: 'Cannot be changed now. It will be saved.',
  disabledEmpty: 'Cannot be changed now.',
  ageToday: "Range for the patient's age today, not on the day of the visit.",
  /** An answer the saved form has no place for: Save is refused, said above the buttons and at
   *  the question (S10-Ca, Cb). */
  formCannotKeep: (labels: string[]): string =>
    `Not saved. Nothing was recorded. This form cannot keep an answer to ${labels.map((each) => `\u201c${each}\u201d`).join(' and ')}. Your answers are still here. Tell your administrator.`,
  cannotKeep: (what: 'place' | 'provider' | 'date'): string =>
    `This form can keep one ${what} only, so this answer cannot be kept. Tell your administrator.`,
  /** Under a date drawn as a list, which can hold no day (S10-Aa, Ab). */
  dateToday: (day: string): string =>
    `This form will be dated today, ${day}. It cannot be given another day here.`,
  dateSaved: (day: string): string => `This form is dated ${day}. The day cannot be changed here.`,
  /** What O4 fills by itself, said at the top (S10-Fa to Fc). */
  filledPlace: (name: string): string => `Place: ${name}, where you are logged in.`,
  filledProvider: (name: string): string => `Provider: ${name}, as you are logged in.`,
  filledNotAsked: (count: number): string =>
    `This form does not ask for ${count === 1 ? 'it' : 'them'}.`,
  filledDate: (day: string): string =>
    `Date: today, ${day}. This form does not ask for it, and cannot be given another day.`,
  chooseYourPlace: 'Choose your place at login first.',
  noProviderRecord: 'Your login has no provider record. Tell your administrator.',
  tellAdministrator: 'Tell your administrator.',
  providerWas: (name: string): string =>
    `Was: ${name}. Saved with your other changes; no answer is changed by it.`,
  correctedHeading: 'Corrected by this site',
  corrected: (id: string, was: string, is: string, why: string): string =>
    `${id}: was ${was}; is ${is}. ${why}`,
  providerHeld: (meant: string, held: string): string =>
    `The provider: meant ${meant}, held ${held}`,
  alertNow: (words: string): string => words,
  discard: 'Discard',
  save: 'Save',
  saving: 'Saving…',
  open: 'The form is open.',
  saveHeld: (count: number): string =>
    count === 1
      ? 'Not saved yet: 1 answer needs attention.'
      : `Not saved yet: ${String(count)} answers need attention.`,
  savedAt: (what: string, when: string): string => `${what} saved ${when}`,
  recorded: (answers: number, workedOut: number): string =>
    `${String(answers)} ${answers === 1 ? 'answer' : 'answers'} recorded${
      workedOut === 0 ? '' : `, ${String(workedOut)} of them worked out by the form`
    }.`,
  next: 'Next',
  nothingMissing: 'Every answer that was needed is now given. Press Save.',
  requiredNamed: (label: string): string => `\u201c${label}\u201d is required.`,
  needsNamed: (label: string): string => `Needs \u201c${label}\u201d.`,
  needsUnnamed: 'Needs an answer this form has not been given.',
  divisionByZero: 'Cannot be worked out, because it would divide by zero.',
  outsideTable: 'The answers are outside what WHO\u2019s table covers.',
  notWorkedOut: 'Cannot be worked out from the answers given.',
  visitEndedPanel: (at: string): string =>
    `Not available: this visit was ended at ${at}. Your answers here are kept. Start a visit, or prescribe from the patient\u2019s chart.`,
  visitEndedSave: (at: string): string =>
    `${NOTHING_RECORDED} ${visitHasEnded(at)} Your answers are still here. Ask for the visit to be opened again, then save.`,
  loggedOutLook:
    'You are no longer logged in. It is not known whether this form was recorded. Your answers are still here. Log in again in another tab, then press \u201cLook and save\u201d: O4 looks for the form on the server first, so it is not recorded twice.',
  alreadySaved: 'This form is already saved.',
  notTheSame:
    'Not confirmed as saved. What the server holds is not what was entered. Do not save again.',
  refusedNamed:
    'Not saved. Nothing was recorded. The server refused the form. The answer it most likely refused is named below. Your answers are still here.',
  refusedQuestion: (labels: string[]): string =>
    `Not saved. Nothing was recorded. The server refused ${labels.map((each) => `\u201c${each}\u201d`).join(' and ')}. Your answers are still here.`,
  takesNoAnswer: 'The server does not take an answer here. Tell your administrator.',
  refusedGeneral:
    'Not saved. Nothing was recorded. The server refused the form, and the server did not say which answer. Your answers are still here.',
  administratorDictionary:
    'Tell your administrator: the form and the server’s dictionary disagree about this question.',
  sessionEnded: `${NOTHING_RECORDED} ${LOGGED_OUT} Your answers are still here. Log in again, then save again.`,
  noAnswer:
    'No answer came from the server. It is not known whether the form was recorded. Your answers are still here.',
  noAnswerLook: 'Before sending again, O4 will look for this triage on the server.',
  look: 'Look and save',
  looking: 'Looking for this triage on the server…',
  lookFailed: 'The look could not be made, so nothing has been sent again. Do not save again yet.',
  lookFoundSame: 'The first sending had reached the server. Nothing was sent twice.',
  lookFoundOther:
    'A triage was found, but it is not the same as this form. Nothing has been sent again. Tell your administrator before saving again.',
  lookNotFound: 'The first sending did not reach the server. Sending the form now.',
  readBackFailed:
    'Sent, but what the server holds could not be read back, so it is not confirmed as saved. Do not save again.',
  editing: (what: string): string => `Editing a saved ${what}`,
  clearedExcluded: (gone: string, by: string): string =>
    `${gone} was cleared, because ${by} was chosen.`,
  clearedHidden: (count: number, parts: string): string =>
    `${count === 1 ? '1 answer was cleared' : `${String(count)} answers were cleared`}, in a part of the form that no longer applies: ${parts}. ${count === 1 ? 'It' : 'They'} will not be saved.`,
  editingHelp:
    'Changes are recorded only when you save. The date, location and provider are those of the saved form.',
  saveChanges: 'Save changes',
  nothingChanged: 'Nothing changed. No answer differs from the saved form, so nothing was sent.',
  editSaved: (what: string, count: number, list: string): string =>
    `${what} updated. ${count === 1 ? '1 answer changed' : `${String(count)} answers changed`}${list === '' ? '' : `: ${list}`}. Every other answer is as it was.`,
  confirmHeading: (field: string): string =>
    `The ${field} was changed. So the server saves every answer of this form again under the new ${field}; each new one points back to the old, which is kept, struck out.`,
  confirmChanges: 'No value changes except these:',
  confirmNone: 'No value changes.',
  goBack: 'Go back',
  providerRefused:
    'Changing the provider of a saved encounter is not built. Nothing was sent. Set it back to save your other changes.',
  editFetch: 'The saved form',
  // ---- A refused edit. The sentences of docs/forms/nested-groups-finding.md, at the top of the
  // repository, sections 16 to 18. THEY WAIT FOR THE PROJECT OWNER'S YES.
  /** The server refused, and what was then read is the form as it was opened. */
  editNothingRecorded:
    "Not saved. Nothing was recorded: the server refused the change, and the form on the server is as it was before. Your answers are still here. You can press 'Save changes' again.",
  /** The server refused, and the form could not then be read. */
  editNotRead:
    "The server refused the change, and O4 could not then read the form to see what was recorded. It is not known whether your changes were saved. Your answers are still here. When you press 'Save changes', O4 will read the form first and send nothing twice.",
  /** The server refused, and part of the change is held: the two lists stand between these. */
  partlyOpening:
    'Only part of your changes was saved. The server refused the change, but O4 has read the form and found that part of it was kept.',
  /** A day written in one of the two lists, as `dateNow` writes the form's. */
  listDay: longDay,
  partlySaved: 'Saved:',
  partlyNotSaved: 'Not saved:',
  partlyClosing:
    "Your answers are still here. Check this list, then press 'Save changes' to send what was not saved.",
  testStruck: (test: string): string => `the test ${test} is no longer ordered`,
  testNotOrdered: (test: string): string => `the test ${test} was not ordered`,
  dateNow: (iso: string): string => `the form's date is now ${longDay(iso)}`,
  providerStill: (name: string): string => `the provider is still ${name}`,
  /** The answers taken, the date then refused; `held` is the day the form still has. */
  dateNotChanged: (held: string): string =>
    `Your answers were saved. The date was not changed: the server refused it. The form is still dated ${longDay(held)}. Your new date is still here. Press 'Save changes' to send the date again.`,
  /** In the confirmation of a new date, for an answer whose own date is the form's old day. */
  ownDateMoves: (answer: string, from: string, to: string): string =>
    `The date of '${answer}' is ${longDay(from)}, the form's old date. It will change with the form's date to ${longDay(to)}. To keep ${longDay(from).replace(/ \d{4}$/, '')}, set it again after saving.`,
  /**
   * In the confirmation of a new date or place, for a number in a group whose mark will be another
   * (section 20, parts (1) and (5)). That it is said was decided by the owner, 28 December 2026.
   */
  judgedAgain: (label: string, value: number, now: string, then: string): string =>
    `${label} ${String(value)}, ${now}, will be marked ${then}: the server judges it again by the patient's age today`,
  // The sections give no sentence for these cases of a save in two requests. THEY WAIT TOO.
  /** The answers taken, the place, or the date and the place, then refused. */
  placeNotChanged: (place: string): string =>
    `Your answers were saved. The place was not changed: the server refused it. The form's place is still ${place}. Your new place is still here. Press 'Save changes' to send the place again.`,
  dateAndPlaceNotChanged: (held: string, place: string): string =>
    `Your answers were saved. The date and the place were not changed: the server refused them. The form is still dated ${longDay(held)}, and its place is still ${place}. Your new date and place are still here. Press 'Save changes' to send them again.`,
  /** The answers taken, and it cannot be told what became of the date or the place. */
  fieldNotKnown: (what: 'date' | 'place' | 'date and the place'): string =>
    `Your answers were saved. It is not known whether the ${what} ${what === 'date and the place' ? 'were' : 'was'} changed. Your new ${what === 'date and the place' ? 'date and place are' : `${what} is`} still here. When you press 'Save changes', O4 will read the form first and send nothing twice.`,
  // The diagnoses and tests sent in a request of their own, after the answers (section 19).
  /** No answer came to them, or they were taken and could not be read. Approved, 28 December 2026. */
  restNotKnown:
    'Your answers were saved. It is not known whether the diagnoses and tests were recorded. Press Save changes to check.',
  /** They were refused, and the form could not then be read. Approved, 28 December 2026. */
  restRefusedNotRead:
    "Your answers were saved. The server refused the diagnoses and tests, and O4 could not then read the form to see what was recorded. It is not known whether the diagnoses and tests were recorded. Your answers are still here. When you press 'Save changes', O4 will read the form first and send nothing twice.",
  /** They were saved too, and it cannot be told what became of the date or the place, sent last. Approved, 28 December 2026. */
  restSavedFieldNotKnown: (what: 'date' | 'place' | 'date and the place'): string =>
    `Your answers were saved. The diagnoses and tests were saved too. It is not known whether the ${what} ${what === 'date and the place' ? 'were' : 'was'} changed. Your new ${what === 'date and the place' ? 'date and place are' : `${what} is`} still here. When you press 'Save changes', O4 will read the form first and send nothing twice.`,
  /** The server took the last save, it could not be read, and the form is now found changed. */
  changedUnread:
    'O4 could not read the form after your last save. It has now read it and found that it has changed, so nothing was sent this time.',
  dateHeld: (meant: string, held: string): string =>
    `The date: meant ${longDay(meant)}, held ${longDay(held)}`,
  placeHeld: (meant: string, held: string): string => `The place: meant ${meant}, held ${held}`,
  // Not among the sections' sentences: the few words their cases also need. THEY WAIT TOO.
  testNow: (test: string): string => `the test ${test} is now ordered`,
  testStill: (test: string): string => `the test ${test} is still ordered`,
  dateStill: (iso: string): string => `the form's date is still ${longDay(iso)}`,
  placeNow: (name: string): string => `the place is now ${name}`,
  placeStill: (name: string): string => `the place is still ${name}`,
  providerNow: (name: string): string => `the provider is now ${name}`,
  enteredNotSaved: (label: string, entered: string): string => `${label}: ${entered}`,
  heldAsNeither: (label: string, was: string, entered: string, held: string): string =>
    `${label}: was ${was}, entered ${entered}, now ${held}`,
  /** No answer came to the last save, and the form is found changed: nothing is sent. */
  changedUnheard:
    'No answer came from the server to your last save. O4 has now read the form and found that it has changed, so nothing was sent this time.',
  loggedOutAgain: `${LOGGED_OUT} Log in again, then save again.`,
  visitEndedAgain: (at: string): string =>
    `${visitHasEnded(at)} Ask for the visit to be opened again, then save.`,
} as const;
