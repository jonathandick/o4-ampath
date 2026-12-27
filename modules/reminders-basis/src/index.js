// The grey line on the patient chart, above AMPATH's reminders (the design's part 8, way A, chosen
// by the project owner on 27 December 2026). One plain line: no colour, no title, no "x", no
// pop-up. It is not a reminder, and it is drawn outside AMPATH's own.
import React from 'react';
import { getSyncLifecycle, usePatient } from '@openmrs/esm-framework';
import { basisOfReminders } from './data/basis.js';
import { wordsOf } from './words.js';

export const moduleName = '@o4-ampath/reminders-basis';

export function importTranslation() {
  return Promise.resolve({ default: {} });
}

const STYLE = {
  margin: 0,
  padding: '0.25rem 1rem',
  background: '#f4f4f4',
  color: '#525252',
  fontSize: '0.75rem',
  lineHeight: 1.4,
};

function Line() {
  const { patientUuid } = usePatient();
  const [basis, setBasis] = React.useState(null);
  React.useEffect(() => {
    if (!patientUuid) return undefined;
    const given = new AbortController();
    setBasis(null);
    // The browser's own day, written as AMPATH's module writes it.
    const day = new Date().toLocaleDateString('en-CA');
    void basisOfReminders(patientUuid, day, given.signal).then((found) => {
      if (!given.signal.aborted) setBasis(found);
    });
    return () => given.abort();
  }, [patientUuid]);
  if (!basis) return null;
  const { strong, rest } = wordsOf(basis, new Date());
  return React.createElement(
    'p',
    { style: STYLE, 'data-o4-reminders-basis': basis.state },
    strong ? React.createElement('strong', null, strong) : null,
    rest,
  );
}

export const remindersBasisLine = getSyncLifecycle(Line, {
  featureName: 'reminders-basis-line',
  moduleName,
});
