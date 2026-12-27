// The key table of the O3 dialect, written by hand (docs/one-engine/experiment-rulings.md). A key
// that AMPATH's table reads the same way takes AMPATH's row itself. A shared key whose row is not
// the same says why in `differs`. A key with no row here holds the form.
import type { KeyRow } from '../model/model.js';
import { MORE_QUESTION_KINDS, QUESTION_KINDS } from '../model/model.js';
import { MORE_HELPERS, type HelperRow } from '../rules/vocabulary.js';
import { KEY_TABLE } from './key-table.js';

export interface O3KeyRow extends Omit<KeyRow, 'class'> {
  class: KeyRow['class'] | 'notCarried';
  /** Where AMPATH's table has the key too and this row is read differently: why. */
  differs?: string;
}

const Q = 'pages.sections.questions';
const O = `${Q}.questionOptions`;

/** Keys of the five demo forms that AMPATH's table reads as the O3 dialect needs them. */
const SHARED: readonly string[] = [
  'description',
  'encounter',
  'encounterType',
  'name',
  'pages',
  'pages.hide',
  'pages.hide.hideWhenExpression',
  'pages.label',
  'pages.sections',
  'pages.sections.isExpanded',
  'pages.sections.label',
  Q,
  `${Q}.datePickerFormat`,
  `${Q}.hide`,
  `${Q}.hide.hideWhenExpression`,
  `${Q}.historicalExpression`,
  `${Q}.id`,
  `${Q}.label`,
  O,
  `${O}.answers`,
  `${O}.answers.concept`,
  `${O}.answers.conceptMappings`,
  `${O}.answers.label`,
  `${O}.attributeType`,
  `${O}.calculate`,
  `${O}.calculate.calculateExpression`,
  `${O}.concept`,
  `${O}.conceptMappings`,
  `${O}.conceptMappings.type`,
  `${O}.conceptMappings.value`,
  `${O}.datasource`,
  `${O}.datasource.config`,
  `${O}.datasource.config.tag`,
  `${O}.datasource.name`,
  `${O}.disallowDecimals`,
  `${O}.enablePreviousValue`,
  `${O}.isTransient`,
  `${O}.max`,
  `${O}.min`,
  `${O}.orderSettingUuid`,
  `${O}.orderType`,
  `${O}.rows`,
  `${O}.selectableOrders`,
  `${O}.selectableOrders.concept`,
  `${O}.selectableOrders.label`,
  `${O}.showDate`,
  `${O}.shownDateOptions`,
  `${O}.shownDateOptions.validators`,
  `${O}.shownDateOptions.validators.allowFutureDates`,
  `${O}.shownDateOptions.validators.type`,
  `${Q}.required.message`,
  `${Q}.required.referenceQuestionAnswers`,
  `${Q}.required.referenceQuestionId`,
  `${Q}.required.type`,
  `${Q}.type`,
  `${Q}.validators`,
  `${Q}.validators.allowFutureDates`,
  `${Q}.validators.failsWhenExpression`,
  `${Q}.validators.message`,
  `${Q}.validators.referenceQuestionAnswers`,
  `${Q}.validators.referenceQuestionId`,
  `${Q}.validators.type`,
  'processor',
  'published',
  'referencedForms',
  'retired',
  'uuid',
  'version',
];

const theirs = new Map(KEY_TABLE.map((row) => [row.key, row]));
function shared(key: string): KeyRow {
  const row = theirs.get(key);
  if (!row) throw new Error(`AMPATH's table has no row "${key}"`);
  return row;
}

const row = (key: string, kind: O3KeyRow['class'], reported: boolean, note: string): O3KeyRow => ({
  key,
  class: kind,
  reported,
  note,
});
const acted = (key: string, note: string): O3KeyRow => row(key, 'actedOn', false, note);
const told = (key: string, note: string): O3KeyRow => row(key, 'notActedOn', true, note);
const quiet = (key: string, note: string): O3KeyRow => row(key, 'notActedOn', false, note);
const refused = (key: string, note: string): O3KeyRow => row(key, 'notCarried', false, note);
/** A key both tables have, read differently here. */
const unlike = (mine: O3KeyRow, differs: string): O3KeyRow => ({ ...mine, differs });

/** Inside an entry of `behaviours`, each key is read as the same key on the question or page. */
const inside = (place: string, keys: readonly string[]): O3KeyRow[] =>
  keys.map((key) =>
    acted(
      `${place}.behaviours.${key}`,
      'Written for the intent "*": read as the same key on the question or page itself. Written for a named intent: reported and not acted on',
    ),
  );

const OWN: readonly O3KeyRow[] = [
  unlike(
    {
      ...shared(`${O}.rendering`),
      note: `${shared(`${O}.rendering`).note}. The kinds markdown, toggle, fixed-value and checkbox-searchable are held in the model; nothing draws them yet`,
    },
    'The O3 dialect also has the kinds markdown, toggle, fixed-value and checkbox-searchable',
  ),
  unlike(
    { ...shared(`${Q}.required`) },
    "A rule written as a text is read where it says only that one coded question's answer is a given concept; any other rule holds the form",
  ),
  unlike(
    told(`${O}.step`, 'The step of a number box arrows: a way of drawing; it limits nothing typed'),
    "Not understood in AMPATH's dialect; here it is read and reported",
  ),
  unlike(
    acted(`${Q}.readonly`, "The O3 engine's spelling of readOnly, as written inside behaviours"),
    "A misplaced spelling in AMPATH's dialect, read through its list of corrections",
  ),
  acted(
    `${Q}.value`,
    'The words a markdown question shows, held in the model; nothing draws or applies them yet',
  ),
  acted(`${Q}.disabled`, "The O3 engine's way of writing a rule that disables"),
  acted(`${Q}.disabled.disableWhenExpression`, 'The rule that disables the question'),
  acted(`${Q}.isDisabled`, 'The question is never typed in'),
  acted(
    `${Q}.validators.warningMessage`,
    'A check that only warns: read as an alert with these words, and refuses nothing',
  ),
  acted(
    `${O}.toggleOptions`,
    'The words on the two sides of a toggle, held in the model; nothing draws or applies them yet',
  ),
  acted(
    `${O}.toggleOptions.labelTrue`,
    'The word for yes, held in the model; nothing draws or applies it yet',
  ),
  acted(
    `${O}.toggleOptions.labelFalse`,
    'The word for no, held in the model; nothing draws or applies it yet',
  ),
  acted(`${O}.defaultValue`, 'The answer a fixed-value question of a new form holds'),
  acted(
    `${O}.locationTag`,
    'Which places may be chosen. Held in the model; nothing draws or applies it yet: a screen must narrow its list by it before an O3 form is filled in',
  ),
  acted(`${O}.diagnosis`, 'How a diagnosis question is asked and saved'),
  acted(`${O}.diagnosis.rank`, 'The rank the diagnosis is sent with'),
  acted(
    `${O}.diagnosis.isConfirmed`,
    'Every diagnosis is sent as confirmed: true says the same; anything else holds the form',
  ),
  acted(
    `${O}.diagnosis.conceptClasses`,
    'Which concepts may be chosen. Held in the model; nothing draws or applies it yet: a screen must narrow its list by it',
  ),
  acted(
    `${O}.diagnosis.conceptSet`,
    'Which concepts may be chosen. Held in the model; nothing draws or applies it yet: a screen must narrow its list by it',
  ),
  acted(`${O}.allowMultiple`, 'A drug question that takes several answers holds a list'),
  acted(
    `${O}.allowedFileTypes`,
    'Which files may be attached. Held in the model; nothing draws or applies it yet: a screen must refuse others',
  ),
  told(`${O}.orientation`, 'A way of drawing the choices'),
  told(`${O}.isSearchable`, 'A search box on a list: a convenience'),
  told(`${O}.isCheckboxSearchable`, 'A search box on a tick list: a convenience'),
  told(`${Q}.unspecified`, 'Lets a question be marked unspecified: a convenience not offered here'),
  told(
    'allowUnspecifiedAll',
    'Lets every question be marked unspecified: a convenience not offered',
  ),
  told('defaultPage', 'Which page is shown first: a way of drawing'),
  told('formOptions', 'Settings of the screen; previous values are offered by no O3 screen here'),
  quiet('formOptions.usePreviousValueDisabled', 'Part of formOptions'),
  quiet(
    'availableIntents',
    'Intents are not carried: the form is read as "*", and this is said once in the report',
  ),
  quiet('availableIntents.intent', 'Part of availableIntents'),
  quiet('availableIntents.display', 'Part of availableIntents'),
  acted(`${Q}.behaviours`, 'An entry for the intent "*" is acted on; a named intent is reported'),
  acted(`${Q}.behaviours.intent`, 'Which intent the entry is for'),
  ...inside(Q, [
    'required',
    'readonly',
    'hide',
    'hide.hideWhenExpression',
    'validators',
    'validators.type',
    'validators.allowFutureDates',
    'validators.failsWhenExpression',
  ]),
  told(`${Q}.behaviours.unspecified`, 'A convenience not offered here'),
  acted('pages.behaviours', 'An entry for the intent "*" is acted on; a named intent is reported'),
  acted('pages.behaviours.intent', 'Which intent the entry is for'),
  ...inside('pages', ['hide', 'hide.hideWhenExpression']),
  refused(`${O}.extensionId`, 'A part of another program drawn inside the form'),
  refused(`${O}.extensionSlotName`, 'A part of another program drawn inside the form'),
  refused(`${O}.identifierType`, 'Writes an identifier to the patient; there is no way to save it'),
  refused(`${O}.showComment`, 'A comment saved with the answer would be lost'),
  refused(
    'postSubmissionActions',
    'An action after saving, such as an enrolment, would not happen',
  ),
  refused('meta', 'Programme settings that change what is saved would be lost'),
];

const own = new Set(OWN.map((one) => one.key));
export const O3_KEY_TABLE: readonly O3KeyRow[] = [
  ...SHARED.filter((key) => !own.has(key)).map(shared),
  ...OWN,
];

/** What a table lets a file say. */
export interface Dialect {
  name: 'ampath' | 'o3';
  rows: readonly O3KeyRow[];
  /** The words `rendering` may hold. */
  kinds: readonly string[];
  /** Helpers a rule may call besides the vocabulary's own. */
  helpers: readonly HelperRow[];
}

export const DIALECTS: Record<Dialect['name'], Dialect> = {
  ampath: { name: 'ampath', rows: KEY_TABLE, kinds: QUESTION_KINDS, helpers: [] },
  o3: {
    name: 'o3',
    rows: O3_KEY_TABLE,
    kinds: [...QUESTION_KINDS, ...MORE_QUESTION_KINDS],
    helpers: MORE_HELPERS,
  },
};

export const KEY_TABLES: Record<Dialect['name'], readonly O3KeyRow[]> = {
  ampath: KEY_TABLE,
  o3: O3_KEY_TABLE,
};
