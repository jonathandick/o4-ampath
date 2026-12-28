// Form core and checker. No UI, no browser, no backend call, no clock.
// specs/o4-forms.md, specs/o4-forms-s1-amendment.md; the design note, section 10.
export * from './model/model.js';
export { KEY_TABLE } from './reader/key-table.js';
export { KEY_TABLES, type O3KeyRow } from './reader/o3-key-table.js';
export { conceptsNamed, readForm, type ReadOptions, type ReadResult } from './reader/read.js';
export { type ConceptIds } from './model/ids.js';
export { parseRule, type ParseResult } from './rules/parse.js';
export {
  typeRule,
  findConcept,
  type TypeContext,
  type TypeFinding,
  type TypeResult,
} from './rules/type.js';
export {
  HELPERS,
  HELPERS_NOT_BUILT,
  MORE_HELPERS,
  NAMES_OUTSIDE,
  TABLE_NAMES,
  type HelperRow,
} from './rules/vocabulary.js';
export { printReport } from './report/print.js';
export {
  printCensus,
  censusFigures,
  waitsOn,
  type CensusEntry,
  type CensusFigures,
} from './census/census.js';
export { logicSheet, words, escapeHtml } from './sheet/sheet.js';
export { evaluateRule, type Outcome, type Scope, type Value } from './rules/evaluate.js';
export {
  workOut,
  TRIAGE_CORRECTIONS,
  type StateFinding,
  type Calculation,
  type Correction,
  type Difference,
  type FormInput,
  type Login,
  type Filled,
  type FormState,
  type QuestionState,
  type Refusal,
  type RuleOutcome,
  type LastValue,
  type NoteGiven,
  type LastVisitGiven,
  type RangeGiven,
  type RangesGiven,
  type ConceptAnswer,
} from './state/work-out.js';
export { returnDate } from '@o4/clinical';
export {
  beforeVisitWords,
  dayOfInstant,
  encounterDay,
  isBeforeVisit,
  visitStartWords,
} from './state/visit.js';
export { printState } from './state/print-state.js';
export { dropHidden } from './save/drop-hidden.js';
export {
  planSave,
  pathOf,
  questionKeys,
  FORM_FIELD_NAMESPACE,
  DIAGNOSIS_CERTAINTY,
  type PlannedDiagnosis,
  type PlannedOrder,
  type PlannedDetail,
  type EncounterFields,
  type Now,
  type PlanResult,
  type PlannedDate,
  type PlannedKind,
  type PlannedObservation,
  type SavePlan,
  type SaveStop,
} from './save/plan.js';
export {
  compareSaved,
  type Comparison,
  type HeldDiagnosis,
  type HeldOrder,
  type HeldEncounter,
  type HeldObservation,
  type SaveDifference,
} from './save/compare.js';
export { printSaved, describeDifference } from './save/print-save.js';
export { judgedAgain, type JudgedAgain } from './save/judged-again.js';
export {
  readAnswers,
  requestsOf,
  planEdit,
  nameRefused,
  cannotTake,
  type CannotTake,
  lookFor,
  type LookOutcome,
  saveOnce,
  DATE_OR_LOCATION_WORDS,
  DIAGNOSIS_EDIT_NOT_BUILT,
  PROVIDER_NOT_BUILT,
  PROVIDER_WITH_STRUCK_DIAGNOSIS,
  type EditPlan,
  type EditResult,
  type EncounterChange,
  type Replacement,
  type Voiding,
} from './save/edit.js';
export {
  checkCorrections,
  readCorrected,
  type CorrectedResult,
  type CorrectionRefusal,
  type CorrectionsDone,
  type FileCorrection,
} from './reader/corrections.js';
