// The start file of the distribution's form module: O4's form in O3's form-widget-slot.
// It joins three things and holds nothing else: the screen (bundled from the forms engine),
// the engine's backend calls (bundled into src/data/, the one folder of a module that may call
// the backend), and this distribution's form files (copied from forms/ into src/generated/ by
// scripts/prepare.mjs when the site is built).
import React from 'react';
import { getSyncLifecycle } from '@openmrs/esm-framework';
import { FormPanel } from './dist/forms-ui.js';
import { formCalls } from './data/dist/form-calls.js';
import { forms } from './generated/forms.js';

export const moduleName = '@o4-ampath/form';

export function importTranslation() {
  return Promise.resolve({ default: {} });
}

function O4Form(handed) {
  return React.createElement(FormPanel, { handed, calls: formCalls, forms });
}

export const o4Form = getSyncLifecycle(O4Form, { featureName: 'o4-form', moduleName });
