// What sprint 8 left owed, at the core (the design note, section 22c, items 3.4,
// 3.7 and 3.9): fault s7 33 of harness/planted-bugs.md, the key table and its generator, and the line
// the report gives a rule that asks the length of a number. Written from that section, the fault's
// description and the stated interfaces (section 12 for @o4/clinical, section 16 for the store).
import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { formFiles, forms, marks, readFile, repoRoot, type FormModel } from '../support/forms.js';
import { WOMAN_A, DAY } from '../support/s6.js';
import {
  ENC_21,
  KIND_UNNAMED,
  NO,
  YES,
  fill7,
  open21,
  opened,
  type Answers,
} from '../support/s7.js';
import { eightOf, hiddenWhen, num, refusedWhen, workedOut } from '../support/s8.js';
import { BOY_OF_5, api, triage, type FormState, type Patient } from '../support/state.js';

// ---- Every call to a clinical function is counted here, outside the engine and its state. The
// functions themselves are the real ones.

const calls = vi.hoisted(() => new Map<string, number>());
vi.mock('@o4/clinical', async (importOriginal) => {
  const real = await importOriginal<Record<string, unknown>>();
  return Object.fromEntries(
    Object.entries(real).map(([name, what]) => [
      name,
      typeof what === 'function'
        ? (...given: unknown[]): unknown => {
            calls.set(name, (calls.get(name) ?? 0) + 1);
            return (what as (...given: unknown[]) => unknown)(...given);
          }
        : what,
    ]),
  );
});
const called = (name: string): number => calls.get(name) ?? 0;
/** How often the state says that the rules which name a helper were worked out. */
const said = (state: FormState, helper: string): number =>
  workedOut(state)
    .filter((c) => c.text.includes(`${helper}(`))
    .reduce((sum, c) => sum + c.times, 0);

interface Store {
  answers(): Answers;
  state(): FormState;
  set(address: string, value: unknown): void;
}
const uiName = '@o4/forms-ui';
const { createFormStore } = (await import(uiName)) as {
  createFormStore: (start: unknown) => Store;
};
const storeOf = (model: FormModel, patient: Patient, answers: Answers): Store =>
  createFormStore({ model, patient, today: DAY, visitTypeUuid: KIND_UNNAMED, answers });

describe('one change works the form out once (fault s7 33)', () => {
  beforeEach(() => {
    calls.clear();
  });
  test(
    's8-Cm-outside: one working out of v2.1 asks for the BMI once, and one of triage v1.2 for each z-score once, counted outside the state: as often as the state says, and no more',
    marks('s8-Cm-outside'),
    () => {
      const { model } = open21();
      calls.clear();
      const { state } = fill7(model, [{ ...ENC_21, height: 160, weight: 60 }]);
      expect(said(state, 'calcBMI')).toBe(1);
      expect(called('bodyMassIndex')).toBe(1);

      calls.clear();
      const boy = api.workOut(triage, {
        patient: BOY_OF_5,
        encounterDate: { year: 2026, month: 12, day: 21 },
        answers: { height: 108, weight: 17.5 },
      });
      for (const [helper, name] of [
        ['calcHeightForAgeZscore', 'heightForAgeZscore'],
        ['calcBMIForAgeZscore', 'bmiForAgeZscore'],
        ['calcWeightForHeightZscore', 'weightForHeightZscore'],
      ] as const) {
        expect(said(boy, helper), helper).toBeGreaterThan(0);
        expect(called(name), name).toBe(said(boy, helper));
      }
    },
  );
  test(
    's8-Cm-change: in the form’s store on v2.1, an answer changed works the form out once; one that hides an answer already given, twice at most, since that answer goes and the form is worked out without it',
    marks('s8-Cm-change'),
    () => {
      const store = storeOf(open21().model, WOMAN_A, { ...ENC_21, height: 160, weight: 60 });
      const costs = (address: string, value: unknown): number => {
        calls.clear();
        store.set(address, value);
        expect(said(store.state(), 'calcBMI'), address).toBe(1);
        return called('bodyMassIndex');
      };
      expect(costs('weight', 61), 'a number').toBe(1);
      expect(costs('onArt', YES), 'a choice that shows more').toBe(1);
      expect(costs('muac', 250), 'a number no rule of the BMI names').toBe(1);
      const asked = 'forget';
      expect(costs(asked, 1), 'an answer to what was shown').toBe(1);
      expect(store.answers()[asked]).toBe(1);
      const hiding = costs('onArt', NO);
      expect(store.answers()[asked], 'the hidden answer is gone').toBeUndefined();
      expect(hiding).toBeGreaterThanOrEqual(1);
      expect(hiding).toBeLessThanOrEqual(2);
    },
  );
});

// ---- The key table is what its generator writes.

const TABLE = 'packages/forms/src/reader/key-table.ts';
/**
 * A folder that is the repo to whoever reads it, and holds no key table: every file is a link to the
 * repo's own but on the way down to the table, so what the generator writes is written there.
 */
function repoWithoutTheTable(): string {
  const copy = mkdtempSync(path.join(tmpdir(), 'o4-key-table-'));
  let at = '';
  for (const next of TABLE.split('/')) {
    for (const name of readdirSync(path.join(repoRoot, at)))
      if (name !== next) symlinkSync(path.join(repoRoot, at, name), path.join(copy, at, name));
    at = path.join(at, next);
    if (at !== path.normalize(TABLE)) mkdirSync(path.join(copy, at));
  }
  return copy;
}
interface Row {
  key: string;
}
const rowsOf = (source: string): Map<string, string> => {
  // The file is one list of plain values: read as text and never run.
  const rows = new Map<string, string>();
  for (const block of source.split(/^ {2}\{$/m).slice(1)) {
    const plain = block
      .slice(0, block.search(/^ {2}\}/m))
      .replace(/^(\s*)"?(\w+)"?:\s*/gm, '$1$2: ')
      .replace(/\s+/g, ' ')
      .replace(/,? *$/, '')
      .trim();
    const key = /key: (["'])(.+?)\1/.exec(plain)?.[2];
    if (key !== undefined) rows.set(key, plain.replace(/\\?["']/g, "'"));
  }
  return rows;
};

describe('the key table', () => {
  test(
    's9-key-table-generated: the generator, run on the repo as it is, writes the key table the repo has: the same rows, and the same file byte for byte',
    marks('s9-key-table-generated'),
    () => {
      const before = readFileSync(path.join(repoRoot, TABLE), 'utf8');
      const copy = repoWithoutTheTable();
      try {
        execFileSync(process.execPath, ['packages/forms/scripts/make-key-table.mjs'], {
          cwd: copy,
          stdio: 'pipe',
        });
        const here = readFileSync(path.join(repoRoot, TABLE), 'utf8');
        if (here !== before) writeFileSync(path.join(repoRoot, TABLE), before);
        expect(here === before, 'the generator writes under the folder it is run in').toBe(true);
        expect(existsSync(path.join(copy, TABLE)), 'the generator wrote the table').toBe(true);
        const written = readFileSync(path.join(copy, TABLE), 'utf8');
        const [ours, its] = [rowsOf(before), rowsOf(written)];
        expect(ours.size).toBe(forms.KEY_TABLE.length);
        expect([...its.keys()]).toEqual(forms.KEY_TABLE.map((row: Row) => row.key));
        expect(
          [...ours].filter(([key, row]) => its.get(key) !== row).map(([key]) => key),
          'rows the generator writes otherwise',
        ).toEqual([]);
        expect(written === before, 'byte for byte').toBe(true);
      } finally {
        rmSync(copy, { recursive: true, force: true });
      }
    },
  );
});

// ---- What the forms' authors are told of a rule that asks how long a number is.

describe('a rule that asks the length of a number, in the report', () => {
  const READ_AS = /count of (its|the) (digits|characters)/i;
  const ASKS = /asks (how long|the length of) a number/i;
  test(
    's8-Tc-words: over the 125 forms the two rules that ask how long a number is are each reported once, in plain words: what the rule asks, and that it is read as the count of its digits; so is each such rule of a made-up form, once though it asks twice; the printed report says it',
    marks('s8-Tc-words'),
    () => {
      const told = formFiles().flatMap((file) => {
        const { report } = readFile(file);
        return report.reported
          .filter((f) => ASKS.test(f.what))
          .map((f) => {
            expect(f.what, file).toMatch(READ_AS);
            expect(forms.printReport(report), file).toContain(f.what);
            return [file, f.where.question, f.ruleText];
          });
      });
      const rule = '(myValue).length > 5';
      expect(told).toEqual([
        ['poc defaulter tracing form v1.2.json', 'mfl', rule],
        ['poc medication refill encounter form v1.6.json', 'mfl', rule],
      ]);
      const twice = 'q0.length > 3 || q0.length < 2';
      const { report } = opened(
        eightOf(
          num('q0', refusedWhen('myValue.length > 5', 'Too long')),
          num('q1', hiddenWhen(twice)),
          num('q2', hiddenWhen('q0 > 3')),
        ),
      );
      const lines = report.reported.filter((f) => ASKS.test(f.what));
      expect(lines.map((f) => [f.where.question, f.ruleText])).toEqual([
        ['q0', 'myValue.length > 5'],
        ['q1', twice],
      ]);
      for (const f of lines) expect(f.what).toMatch(READ_AS);
    },
  );
});
