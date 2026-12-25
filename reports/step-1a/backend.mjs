// What step 1a's scripts share: the engine's own core and data layer, and plain requests to the
// Docker test backend. OPENMRS_URL may name another address of that backend; only this computer's
// own is taken, so that no other server can be written to by mistake.
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { fileURLToPath } from 'node:url';
import { forms } from '../../engine/packages/forms/bin/_load.mjs';
import { BACKEND } from '../../engine/harness/forms-fixtures.mjs';

const at = new URL(BACKEND.base);
if (!['localhost', '127.0.0.1'].includes(at.hostname))
  throw new Error(
    `${at.hostname} is not this computer: step 1a writes to the Docker test backend only`,
  );

// The data layer's sources import each other as './x.js' too, as the engine's save-case.mjs says.
registerHooks({
  resolve(specifier, context, next) {
    if (
      specifier.startsWith('.') &&
      specifier.endsWith('.js') &&
      /\/packages\/core\/src\/data\//.test(context.parentURL ?? '')
    )
      return next(specifier.slice(0, -3) + '.ts', context);
    return next(specifier, context);
  },
});
const layerFile = (name) =>
  fileURLToPath(new URL(`../../engine/packages/core/src/data/${name}`, import.meta.url));
const { createEncounter, readEncounter } = await import(layerFile('encounters.ts'));
const { formDictionary } = await import(layerFile('form-needs.ts'));

export { BACKEND, createEncounter, formDictionary, forms, readEncounter };

export const fromRoot = (file) => new URL(`../../${file}`, import.meta.url);
export const readJson = (file) => JSON.parse(readFileSync(fromRoot(file), 'utf8'));
export const RECORDS_FILE = 'reports/step-1a/records.json';
export const DICTIONARY = readJson(
  'engine/harness/forms-dictionary/ampath-dictionary.json',
).concepts;

/** AMPATH's number for a concept, where the public 2020 export gives one. */
export const numberOf = (concept) => DICTIONARY[concept]?.exportConceptId ?? null;

export async function call(method, path, body) {
  const res = await fetch(`${BACKEND.base}/ws/rest/v1${path}`, {
    method,
    headers: { Authorization: BACKEND.authorization, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(120_000),
  });
  const text = await res.text();
  let json;
  try {
    json = text ? JSON.parse(text) : undefined;
  } catch {
    json = undefined;
  }
  return { status: res.status, json, text };
}
/** The backend's own words from a refusal. */
export const wordsOf = ({ json, text }) => {
  const e = json?.error;
  if (!e) return text.slice(0, 300);
  const more = [
    ...(e.globalErrors ?? []).map((x) => x.message ?? x.code),
    ...Object.entries(e.fieldErrors ?? {}).flatMap(([field, list]) =>
      list.map((x) => `${field}: ${x.message ?? x.code}`),
    ),
  ];
  return [e.message, ...more].filter(Boolean).join('; ');
};
export async function ok(method, path, body) {
  const r = await call(method, path, body);
  if (r.status >= 300) throw new Error(`${method} ${path} answered ${r.status}: ${wordsOf(r)}`);
  return r.json;
}
