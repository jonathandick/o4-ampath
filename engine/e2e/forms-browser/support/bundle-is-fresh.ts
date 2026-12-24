// The stale-bundle guard (the design note, section 17, item 3(c); sprint 5,
// session 5A). The checks' site is built in two steps: the engine and the screen are bundled into
// the site's piece, then the site is built. `npm run check:forms-browser` and `npm run
// forms-checks:build` do both every time; but CHECK_FORMS_BROWSER_NO_BUILD=1, or Playwright run by
// hand, uses the site as it lies, which could hold yesterday's engine, or a planted fault since
// taken out. This runs before the scenarios however they are started, and stops the run when the
// bundle, or the built site, is older than any file it was made from.
import { existsSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

const SITE = 'sites/forms-checks';
/** What the bundle is made from: the engine, the screen, the clinical logic, the data layer. */
const ENGINE = [
  'packages/forms/package.json',
  'packages/forms/src',
  'packages/forms-ui/package.json',
  'packages/forms-ui/src',
  'packages/forms-ui/scripts',
  'packages/clinical/package.json',
  'packages/clinical/src',
  'packages/core/src/data',
];
const BUNDLE = [
  `${SITE}/o4-form/src/dist/forms-ui.js`,
  `${SITE}/o4-form/src/data/dist/form-calls.js`,
];
/** What the site is made from besides: the piece with its bundle and form files, its settings. */
const SITE_FILES = [
  `${SITE}/o4-form`,
  `${SITE}/modules.json`,
  `${SITE}/site-config.json`,
  `${SITE}/spa-assemble-config.json`,
  `${SITE}/package-lock.json`,
];
const BUILT = [`${SITE}/dist/index.html`];

function filesUnder(root: string, at: string): string[] {
  const full = path.join(root, at);
  if (!existsSync(full)) return [];
  if (!statSync(full).isDirectory()) return [at];
  return readdirSync(full)
    .filter((name) => name !== 'node_modules')
    .flatMap((name) => filesUnder(root, path.join(at, name)));
}
const time = (root: string, file: string): number => statSync(path.join(root, file)).mtimeMs;

/** Why the built site may not be used, one line each; empty when it is as new as its sources. */
export function staleBecause(root: string): string[] {
  const why: string[] = [];
  for (const [made, from] of [
    [BUNDLE, ENGINE],
    [BUILT, SITE_FILES],
  ] as const) {
    const sources = from.flatMap((each) => filesUnder(root, each));
    for (const file of made) {
      if (!existsSync(path.join(root, file))) {
        why.push(`${file} is not there`);
        continue;
      }
      const newer = sources.filter((source) => time(root, source) > time(root, file));
      if (newer.length > 0)
        why.push(
          `${file} is older than ${newer[0] ?? ''}${newer.length > 1 ? ` and ${String(newer.length - 1)} more` : ''}`,
        );
    }
  }
  return why;
}

/** Playwright's global set-up: the run stops here, with no scenario run, when the site is stale. */
export default function bundleIsFresh(): void {
  const why = staleBecause(path.resolve(import.meta.dirname, '..', '..', '..'));
  if (why.length > 0)
    throw new Error(
      `the checks' site is older than the code it should hold, so nothing was run:\n  ${why.join('\n  ')}\nBuild it again: npm run forms-checks:build`,
    );
}
