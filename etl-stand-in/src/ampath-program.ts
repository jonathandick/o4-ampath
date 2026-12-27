// AMPATH's reminders program (ampath/patient-reminder.service.js), loaded UNEDITED: the file is
// read by Node itself, byte for byte as ampath/SOURCE.md records it. No character of it is changed
// on disk or in memory, and no text is run as a program.
//
// What it asks for when it loads, and what it is given (the README lists these as differences):
//   - `require(...)` of three libraries: moment and lodash are the real ones, at the versions in
//     this folder's lock file (which versions AMPATH's server pins was not read); bluebird is
//     answered with Node's own Promise, which the file uses only as `new Promise`.
//   - `require(...)` of five files of AMPATH's server that are not kept here: each is answered
//     with an EMPTY stand-in. Nobody has a programme enrolment, a family testing visit or a
//     cervical screening row, and AMPATH's cervical screening query is never run.
//   - one `import` of a sixth such file: sent to src/empty/family-history.service.js.
//
// The file mixes `require` with `import`, which AMPATH's server passes through a translator
// before running. Here it is loaded as the module it says it is (this folder's package.json
// says "module"); the two names it then expects to find, `require` and `module`, are supplied
// for the moment of loading and taken away again.
import { createRequire, registerHooks } from 'node:module';
import { fileURLToPath } from 'node:url';

export interface AmpathReminder {
  message: string;
  title: string;
  type: string;
  display?: { banner?: boolean; toast?: boolean };
  [more: string]: unknown;
}
export interface AmpathResult {
  person_id?: number;
  person_uuid?: string;
  reminders: AmpathReminder[];
}
type Row = Record<string, unknown>;
export type GenerateReminders = (etlResults: Row[], eidResults: unknown) => Promise<AmpathResult>;

const PROGRAM = new URL('../ampath/patient-reminder.service.js', import.meta.url);
const EMPTY_IMPORT = new URL('./empty/family-history.service.js', import.meta.url);
const ownRequire = createRequire(import.meta.url);

/** What each `require` of the program is answered with. Anything else stops the load. */
const GIVEN: Record<string, () => unknown> = {
  bluebird: () => Promise,
  moment: () => ownRequire('moment'),
  lodash: () => ownRequire('lodash'),
  '../request-config': () => ({}),
  '../conf/config.json': () => ({}),
  './openmrs-rest/encounter': () => ({
    getEncountersByEncounterType: () => Promise.resolve(null),
  }),
  './openmrs-rest/program.service': () => ({
    getProgramEnrollmentByPatientUuid: () => Promise.resolve({ results: [] }),
  }),
  './cervical-cancer-screening-service': () => ({
    getPatientLatestCericalScreeningResult: () => Promise.resolve({ size: 0, result: [] }),
  }),
};

let loaded: Promise<GenerateReminders> | undefined;
/** AMPATH's own `generateReminders`, loaded once. */
export function ampathProgram(): Promise<GenerateReminders> {
  loaded ??= load();
  return loaded;
}

async function load(): Promise<GenerateReminders> {
  const hooks = registerHooks({
    resolve(specifier, context, next) {
      if (context.parentURL === PROGRAM.href && specifier.endsWith('/family-history.service'))
        return { url: EMPTY_IMPORT.href, shortCircuit: true };
      return next(specifier, context);
    },
  });
  const scope = globalThis as { require?: unknown; module?: { exports?: unknown } };
  const holder: { exports?: { generateReminders?: unknown } } = {};
  scope.require = (name: string): unknown => {
    const given = GIVEN[name];
    if (!given)
      throw new Error(`AMPATH's program asks for "${name}", which the stand-in does not give`);
    return given();
  };
  scope.module = holder;
  try {
    await import(PROGRAM.href);
  } finally {
    delete scope.require;
    delete scope.module;
    hooks.deregister();
  }
  const generate = holder.exports?.generateReminders;
  if (typeof generate !== 'function')
    throw new Error(`${fileURLToPath(PROGRAM)} did not give its generateReminders`);
  return generate as GenerateReminders;
}
