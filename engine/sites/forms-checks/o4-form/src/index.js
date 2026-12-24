// The start file of the forms checks' site's own piece: O4's form in O3's form-widget-slot.
// It joins three things and holds nothing else: the screen (bundled from packages/forms-ui with
// the form core), the data layer's calls (bundled from packages/core/src/data into src/data/,
// the one folder of a module that may call the backend), and this site's form files with their
// map from a form record's id (sites/forms-checks/o4-form/forms/).
import React from 'react';
import {
  getGlobalStore,
  getSyncLifecycle,
  launchWorkspace2,
  showSnackbar,
} from '@openmrs/esm-framework';
import { FormPanel } from './dist/forms-ui.js';
import { formCalls } from './data/dist/form-calls.js';
import settings from '../forms/forms.json';
import triage from '../forms/poc-triage-v1.2.json';
import heldMadeUp from '../forms/held-made-up.json';
import wardAdmission from '../forms/poc-ward-admission-v1.0.json';
import internalMovement from '../forms/poc-facility-internal-movement-v1.1.json';
import ruleMissing from '../forms/rule-missing.json';
import exclusiveHidden from '../forms/s5-exclusive-hidden.json';
import newbornReview from '../forms/poc-newborn-infant-review-v1.0.json';
import fill from '../forms/s5-fill.json';
import fillList from '../forms/s5-fill-list.json';
import corrected from '../forms/s5-corrected.json';
import correctionFailed from '../forms/s5-correction-failed.json';
import s6Slice from '../forms/s6-slice.json';
import s6Four from '../forms/s6-four.json';
import labOrder from '../forms/poc-lab-order-v1.3.json';
import s7Picker from '../forms/s7-picker.json';
import adultReturn from '../forms/poc-adult-return-v2.1.json';
import general from '../forms/poc-general-consultation-v1.2.json';
import s8Search from '../forms/s8-search.json';
import s8Prescribe from '../forms/s8-prescribe.json';
import s10Told from '../forms/s10-told.json';
import s10NoPlace from '../forms/s10-no-place.json';
import corrections from '../corrections.json';

export const moduleName = '@o4-sites/forms-checks-form';

export function importTranslation() {
  return Promise.resolve({ default: {} });
}

// Each file the map may name, by its name. Written by hand in the slice; checking the map
// against the files at build time is the site switch's work (session 4G).
const texts = {
  'poc-triage-v1.2.json': JSON.stringify(triage),
  'held-made-up.json': JSON.stringify(heldMadeUp),
  'poc-ward-admission-v1.0.json': JSON.stringify(wardAdmission),
  'poc-facility-internal-movement-v1.1.json': JSON.stringify(internalMovement),
  'rule-missing.json': JSON.stringify(ruleMissing),
  's5-exclusive-hidden.json': JSON.stringify(exclusiveHidden),
  'poc-newborn-infant-review-v1.0.json': JSON.stringify(newbornReview),
  's5-fill.json': JSON.stringify(fill),
  's5-fill-list.json': JSON.stringify(fillList),
  's5-corrected.json': JSON.stringify(corrected),
  's5-correction-failed.json': JSON.stringify(correctionFailed),
  's6-slice.json': JSON.stringify(s6Slice),
  's6-four.json': JSON.stringify(s6Four),
  's7-picker.json': JSON.stringify(s7Picker),
  'poc-lab-order-v1.3.json': JSON.stringify(labOrder),
  'poc-adult-return-v2.1.json': JSON.stringify(adultReturn),
  'poc-general-consultation-v1.2.json': JSON.stringify(general),
  's8-search.json': JSON.stringify(s8Search),
  's8-prescribe.json': JSON.stringify(s8Prescribe),
  's10-told.json': JSON.stringify(s10Told),
  's10-no-place.json': JSON.stringify(s10NoPlace),
};
const forms = {
  providerRole: settings.providerRole,
  corrections,
  files: Object.fromEntries(
    Object.entries(settings.forms)
      .filter(([, name]) => name in texts)
      .map(([record, name]) => [record, texts[name]]),
  ),
};

/**
 * Opens one of the chart's panels over the form, and answers when it has gone. The panel takes its
 * patient and visit from the chart's own open workspaces.
 */
async function openPanel(name) {
  if (!(await launchWorkspace2(name, {}, { encounterUuid: '' }))) return 'refused';
  const store = getGlobalStore('workspace2');
  const windows = () => store.getState().openedWindows;
  // The panel's window, not its name: inside it one panel may give way to another.
  const opened = windows().find((each) =>
    each.openedWorkspaces.some((one) => one.workspaceName === name),
  )?.windowName;
  await new Promise((resolve) => {
    const gone = () => !windows().some((each) => each.windowName === opened);
    if (gone()) return resolve();
    const stop = store.subscribe(() => {
      if (!gone()) return;
      stop();
      resolve();
    });
  });
  return 'closed';
}

/** O3's own notice of a good save: it stays until it is closed, and does not take the focus. */
function notify({ title, words }) {
  showSnackbar({ title, subtitle: words, kind: 'success', autoClose: false, isLowContrast: true });
}

// One object for every drawing: a new one would open the form again, and empty it.
const calls = { ...formCalls, openPanel, notify };

function O4Form(handed) {
  return React.createElement(FormPanel, { handed, calls, forms });
}

export const o4Form = getSyncLifecycle(O4Form, { featureName: 'o4-form', moduleName });
