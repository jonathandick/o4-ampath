// The link to the "What this is" page, in the app menu (scenario 2).
import React from 'react';
import { getSyncLifecycle } from '@openmrs/esm-framework';

export const moduleName = '@o4-ampath/what-this-is';

export function importTranslation() {
  return Promise.resolve({ default: {} });
}

function AppMenuLink() {
  return React.createElement(
    'a',
    { className: 'cds--switcher__item-link', href: `${window.getOpenmrsSpaBase()}what-this-is.html` },
    'What this is',
  );
}

export const whatThisIsLink = getSyncLifecycle(AppMenuLink, {
  featureName: 'what-this-is-link',
  moduleName,
});
