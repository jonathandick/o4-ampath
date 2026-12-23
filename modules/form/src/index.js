// The start file of the distribution's form module: O4's form in O3's form-widget-slot.
// It joins three things and holds nothing else: the screen (bundled from the forms engine),
// the engine's backend calls (bundled into src/data/, the one folder of a module that may call
// the backend), and this distribution's form files (copied from forms/ into src/generated/ by
// scripts/prepare.mjs, and by site/held.mjs for the forms that do not open here).
import React from 'react';
import { Button, InlineNotification } from '@carbon/react';
import { getSyncLifecycle } from '@openmrs/esm-framework';
import { FormPanel } from './dist/forms-ui.js';
import { formCalls } from './data/dist/form-calls.js';
import { forms } from './generated/forms.js';
import { held } from './generated/held.js';

export const moduleName = '@o4-ampath/form';

export function importTranslation() {
  return Promise.resolve({ default: {} });
}

/** A form that cannot be opened here: what it is, why, and nothing to type into (scenario 10). */
function CannotOpen({ name, reasons, close }) {
  return React.createElement(
    'div',
    { 'data-o4-form': '', 'data-o4-form-state': 'cannotOpen', style: { padding: '1rem' } },
    React.createElement('h4', null, name),
    React.createElement(InlineNotification, {
      kind: 'error',
      lowContrast: true,
      hideCloseButton: true,
      title: 'This form cannot be opened yet.',
    }),
    ...reasons.map((reason) =>
      React.createElement('p', { key: reason, style: { marginBlockEnd: '0.75rem' } }, reason),
    ),
    React.createElement(
      'p',
      { style: { marginBlockEnd: '1rem' } },
      'Nothing has been saved. The forms that open are listed on ',
      React.createElement(
        'a',
        { href: `${window.getOpenmrsSpaBase()}what-this-is.html` },
        'What this is',
      ),
      '.',
    ),
    React.createElement(
      Button,
      { kind: 'secondary', type: 'button', 'data-o4-action': 'discard', onClick: () => void close?.() },
      'Close',
    ),
  );
}

function O4Form(handed) {
  const refused = held[handed.formUuid];
  if (refused)
    return React.createElement(CannotOpen, { ...refused, close: handed.closeWorkspace });
  return React.createElement(FormPanel, { handed, calls: formCalls, forms });
}

export const o4Form = getSyncLifecycle(O4Form, { featureName: 'o4-form', moduleName });
