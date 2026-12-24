// Sprint 9, the core: the day of a saved encounter, `encounterDay(instant)`, by the clock of the machine
// it runs on, but a day as it is written where the time is exactly 00:00:00
// (the design note, section 22f, item 1, rows S9-Za to Zc). Written from that
// section alone, before the function. Each is run in a process of its own, whose zone is set as it
// starts. The same rows on a form opened to edit are in e2e/forms-screen/checks/s9-day.scenario.ts.
import { execFileSync } from 'node:child_process';
import { describe, expect, test } from 'vitest';
import { marks, repoRoot } from '../support/forms.js';

/** What the core answers for each instant on a machine in the zone. */
function daysIn(zone: string, instants: string[]): string[] {
  // Run from source, a package's './x.js' is './x.ts': as packages/forms/bin/report.mjs has it.
  const script = `
    import { registerHooks } from 'node:module';
    registerHooks({
      resolve: (name, context, next) =>
        name.startsWith('.') &&
        name.endsWith('.js') &&
        /\\/packages\\/(forms|clinical)\\/src\\//.test(context.parentURL ?? '')
          ? next(name.slice(0, -3) + '.ts', context)
          : next(name, context),
    });
    const core = await import('@o4/forms');
    console.log(JSON.stringify(${JSON.stringify(instants)}.map((i) => core.encounterDay(i))));`;
  const out = execFileSync(process.execPath, ['--input-type=module', '-e', script], {
    cwd: repoRoot,
    encoding: 'utf8',
    env: { ...process.env, TZ: zone },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  return JSON.parse(out) as string[];
}

describe('S9-Za to Zc: the day of a saved encounter', () => {
  test(
    's9-Za-day: in New York, 00:28 UTC of the 24th is the 23rd; 05:00 UTC, midnight there, is the 24th',
    marks('s9-Za-day'),
    () => {
      expect(
        daysIn('America/New_York', [
          '2026-12-24T00:28:00.000+0000',
          '2026-12-24T04:59:59.000+0000',
          '2026-12-24T05:00:00.000+0000',
        ]),
      ).toEqual(['2026-12-23', '2026-12-23', '2026-12-24']);
    },
  );
  test(
    's9-Zb-day: in Nairobi, 22:00 UTC of the 23rd is the 24th, and so is the same moment written by a server on Nairobi’s time',
    marks('s9-Zb-day'),
    () => {
      expect(
        daysIn('Africa/Nairobi', [
          '2026-12-23T22:00:00.000+0000',
          '2026-12-24T01:00:00.000+0300',
          '2026-12-23T20:59:59.000+0000',
        ]),
      ).toEqual(['2026-12-24', '2026-12-24', '2026-12-23']);
    },
  );
  test(
    's9-Zc-day: a day in the past, held at exactly 00:00:00, is the day as written, on either side of UTC; a second later it is not',
    marks('s9-Zc-day'),
    () => {
      const past = '2026-12-20T00:00:00.000+0000';
      expect(daysIn('America/New_York', [past, '2026-12-20T00:00:01.000+0000'])).toEqual([
        '2026-12-20',
        '2026-12-19',
      ]);
      expect(daysIn('Africa/Nairobi', [past])).toEqual(['2026-12-20']);
    },
  );
});
