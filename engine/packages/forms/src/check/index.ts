// The form checker's own entry (`@o4/forms/check`), apart from the package's main one, so that
// nothing of the entry engine takes it in by importing `@o4/forms`. specs/form-checker-how.md.
export {
  checkForm,
  conceptsNamed,
  CERTAINTIES,
  FAULT_KINDS,
  KINDS_BUILT,
  MEETS,
  type Certainty,
  type CheckGiven,
  type CheckResult,
  type Fault,
  type FaultKind,
  type FaultPlace,
  type FormCheck,
  type Meets,
  type Note,
} from './check.js';
export {
  countsOf,
  printCheck,
  printChecks,
  printSummary,
  type CheckCounts,
  type PrintOptions,
} from './print-check.js';
