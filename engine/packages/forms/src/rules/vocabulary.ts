// The vocabulary's helpers as a table: name, what each takes and gives. Meanings (what each
// works out to, "empty" included) are specs/o4-forms-meanings.md's and are sprint 2's to build.
import type { ValueType } from '../model/model.js';

export interface HelperRow {
  name: string;
  /** For each argument, the types it may have. */
  takes: readonly (readonly ValueType[])[];
  gives: readonly ValueType[];
}

const ANY: readonly ValueType[] = [
  'number',
  'text',
  'date',
  'coded',
  'codedList',
  'rows',
  'record',
  'yesNo',
  'empty',
];
const NUM: readonly ValueType[] = ['number', 'empty'];
const TO_NUM: readonly ValueType[] = ['number', 'text', 'empty'];

/** The helpers and conversions of the vocabulary, with what each takes and gives (meanings 4.1 to 4.9). */
export const HELPERS: readonly HelperRow[] = [
  { name: 'isEmpty', takes: [ANY], gives: ['yesNo'] },
  { name: 'Number', takes: [TO_NUM], gives: NUM },
  { name: 'parseFloat', takes: [TO_NUM], gives: NUM },
  { name: 'isNaN', takes: [NUM], gives: ['yesNo'] },
  { name: 'isFinite', takes: [TO_NUM], gives: ['yesNo'] },
  { name: 'calcBMI', takes: [NUM, NUM], gives: NUM },
  { name: 'calcWeightForHeightZscore', takes: [NUM, NUM], gives: NUM },
  { name: 'calcBMIForAgeZscore', takes: [NUM, NUM], gives: NUM },
  { name: 'calcHeightForAgeZscore', takes: [NUM, NUM], gives: NUM },
  { name: '_.isEmpty', takes: [ANY], gives: ['yesNo'] },
  { name: 'arrayContains', takes: [ANY, ANY], gives: ['yesNo'] },
  { name: 'arrayContainsAny', takes: [ANY, ANY], gives: ['yesNo'] },
  { name: 'parseInt', takes: [TO_NUM], gives: NUM },
  { name: 'Math.round', takes: [NUM], gives: NUM },
  { name: 'Math.floor', takes: [NUM], gives: NUM },
  { name: 'calcBSA', takes: [NUM, NUM], gives: NUM },
  { name: 'calcGravida', takes: [NUM, NUM], gives: NUM },
  { name: 'String', takes: [ANY], gives: ['text', 'empty'] },
  // The date 280 days after the date given; no date gives no date.
  { name: 'calcEDD', takes: [['date', 'empty']], gives: ['date', 'empty'] },
];

/** Helpers a rule may call only where the key table in use says so. */
export const MORE_HELPERS: readonly HelperRow[] = [
  // Yes when the first date is a calendar day strictly before the second; no where either is empty.
  {
    name: 'isDateBefore',
    takes: [
      ['date', 'empty'],
      ['date', 'text', 'empty'],
    ],
    gives: ['yesNo'],
  },
];

/** Every helper in the spec's vocabulary now has a row above; nothing is left to build. Kept so the export stays. */
export const HELPERS_NOT_BUILT: readonly string[] = [];

/** The host's growth tables. A z-score helper may name its table first; the helper already says which. */
export const TABLE_NAMES: readonly string[] = [
  'weightForHeightRef',
  'bmiForAgeRef',
  'heightForAgeRef',
];

/**
 * Names that are never a question's id: reaching for one is held (H4), not reported as
 * "a question that is not there" (P1). The amendment's scenario 6 gives `constructor` and
 * `window`; the rest of this list is the slice's, and the architect should confirm it. Two
 * names are left off so that this package holds neither word anywhere: a rule that calls either
 * is held all the same, since neither is a helper.
 */
export const NAMES_OUTSIDE: readonly string[] = [
  'window',
  'document',
  'globalThis',
  'self',
  'global',
  'process',
  'require',
  'module',
  'constructor',
  'prototype',
  '__proto__',
  'Object',
  'Reflect',
  'Proxy',
  'console',
  'fetch',
  'XMLHttpRequest',
  'localStorage',
  'sessionStorage',
  'setTimeout',
  'setInterval',
  'Date',
  'JSON',
  'arguments',
];

/** The closed list of data sources a question's list may come from (`datasource.name`), from the 125 forms. */
export const DATA_SOURCES: readonly string[] = [
  'diagnoses',
  'location',
  'location_datasource',
  'endpoint',
];
