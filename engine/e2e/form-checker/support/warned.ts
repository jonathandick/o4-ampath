// Made-up questions, each with one thing the reader warns of, for every shelf of the sorting
// (specs/form-checker-rulings.md, B2). Every id, name and rule is made up here.
import type { Json } from './files.js';
import {
  ANSWERS,
  HOLDS,
  VISIT,
  dictionaryOf,
  formOf,
  listQuestion,
  madeUpId,
  question,
  type Dictionary,
} from './made-up.js';

const YES_OR_NO = madeUpId(9);
export const warnedDictionary = (changes: Record<string, Json | null> = {}): Dictionary =>
  dictionaryOf({ [YES_OR_NO]: { source: 'made-up', datatype: 'Boolean' }, ...changes });

const number = (id: string, more: Json = {}): Json => question(id, 'number', HOLDS.number, more);
const hidden = (id: string, rule: string): Json =>
  number(id, { hide: { hideWhenExpression: rule } });
const lastVisit = (concept: string, more = ''): string =>
  `HD.getObject('prevEnc').getValue('${concept}'${more})`;
const choices = ANSWERS.map((concept, i) => ({
  concept,
  label: `Made-up answer ${String(i + 1)}`,
}));

/** The tick-box list and the drop-down that the rules below name. */
export const TICKS = question('ticks', 'multiCheckbox', HOLDS.list, {
  questionOptions: { answers: choices },
});
export const CHOICE = listQuestion('choice');

// Shelf A.
/** `times` of the list's answers carry a rule on one answer's id, so there are `times` findings. */
export const notActedOn = (id: string, times = 1): Json =>
  question(id, 'select', HOLDS.list, {
    questionOptions: {
      answers: choices.map((choice, i) =>
        i >= 1 && i <= times
          ? { ...choice, disableWhenExpression: `myValue === '${ANSWERS[0]!}'` }
          : choice,
      ),
    },
  });
export const spaced = (id: string): Json => number(`${id} `);
export const alwaysHidden = (id: string): Json => hidden(id, 'true');
export const notOffered = (id: string): Json => hidden(id, `choice !== '${madeUpId(77)}'`);
export const joined = (id: string): Json =>
  number(id, {
    required: {
      type: 'conditionalRequired',
      message: 'Made-up words',
      referenceQuestionId: 'choice',
      referenceQuestionAnswers: [`${ANSWERS[0]!}, ${ANSWERS[1]!}`],
    },
  });
export const weeks = (id: string): Json =>
  question(id, 'date', HOLDS.date, { questionOptions: { weeksList: [2, 4, 8, 12, 16] } });
export const keptElsewhere = (id: string): Json =>
  question(id, 'remote-select', HOLDS.text, {
    questionOptions: {
      datasource: {
        name: 'endpoint',
        config: { endpointUrl: '/made-up/places', labelKey: 'display', valueKey: 'uuid' },
      },
    },
  });
/** Shelf A of a kind of its own: a list drawn on a concept that holds a number. */
export const listOnNumber = (id: string): Json => listQuestion(id, HOLDS.number);
/** The same, a rule that asks the length of a number. */
export const lengthAsked = (id: string, of: string): Json => hidden(id, `${of}.length !== 5`);

// Shelf A, since no line of the ruling's table has their sentence.
export const neitherDaysNorWeeks = (id: string): Json =>
  question(id, 'date', HOLDS.date, { questionOptions: { weeksList: [2, 500, 3.5] } });
export const emptyFill = (id: string): Json => number(id, { historicalExpression: 'myValue' });

// Shelf B.
export const secondValue = (id: string): Json =>
  number(id, { historicalExpression: lastVisit(HOLDS.number, ", 'x'") });
export const cannotHold = (id: string): Json =>
  listQuestion(id, HOLDS.list, { historicalExpression: lastVisit(YES_OR_NO) });
export const identifierShown = (id: string, label: string): Json => ({ ...number(id), label });

// Shelf C.
export const noText = (id: string): Json => hidden(id, '');
export const neverYes = (id: string): Json => hidden(id, 'false');
/** A form that does not ask for the visit's provider. */
export const formWithoutProvider = (questions: Json[]): Json =>
  formOf([], {
    pages: [
      { label: 'Visit', sections: [{ label: 'The visit', questions: VISIT.slice(0, 2) }] },
      { label: 'Questions', sections: [{ label: 'The questions', questions }] },
    ],
  });

// Shelf D.
export const ticked = (id: string, answer = ANSWERS[0]!, sign = '==='): Json =>
  hidden(id, `ticks ${sign} '${answer}'`);
export const noLimit = (id: string): Json => number(id, { questionOptions: { max: '' } });
export const numberAsText = (id: string, text: string): Json => hidden(id, `aNumber === '${text}'`);
export const A_NUMBER = number('aNumber');
/** Two sentences that differ only in the key each quotes. */
export const twoKeys = (id: string): Json =>
  number(id, {
    questionOptions: { useMostRecentValue: 'true', autoPopulateWithMostRecentValue: 'true' },
  });

export const ids = (name: string, n: number): string[] =>
  Array.from({ length: n }, (_, i) => `${name}${String(i + 1)}`);
