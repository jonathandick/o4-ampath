// The experiment's measure over the five O3 demo forms (docs/design/one-engine-many-schemas.md,
// part 5): how many open, what is held and why, and that nothing is passed over in silence.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import { allQuestions, repoRoot } from '../../forms/support/forms.js';
import {
  demoDir,
  drawings,
  filesIn,
  madeUpDictionary,
  readDemo,
  readJson,
} from '../support/dialects.mjs';
import { forms, marks } from '../support/interface.js';
import * as m from '../support/measure.js';

const textOf = (file: string): string => readFileSync(path.join(demoDir, file), 'utf8');
/** Every object of a file, with the key it is under. */
function walk(value: unknown, visit: (key: string, inner: unknown) => void): void {
  if (Array.isArray(value)) for (const one of value) walk(one, visit);
  else if (value !== null && typeof value === 'object')
    for (const [key, inner] of Object.entries(value)) {
      visit(key, inner);
      walk(inner, visit);
    }
}

describe('what the measure stands on', () => {
  test(
    'fd-forms-pinned: the five demo forms are byte for byte the files at the commit the design names',
    marks('fd-forms-pinned'),
    () => {
      const pinned = (readJson('../forms-sha256.json') as { files: Record<string, string> }).files;
      const now = filesIn(demoDir).map((file) => [
        file,
        createHash('sha256')
          .update(readFileSync(path.join(demoDir, file)))
          .digest('hex'),
      ]);
      expect(now).toHaveLength(5);
      expect(Object.fromEntries(now)).toEqual(pinned);
    },
  );

  test(
    'fd-dictionary-covers: the made-up dictionary has every concept the five forms name, says it is made up, and no form is held for a concept, with the mark or without',
    marks('fd-dictionary-covers'),
    () => {
      const named = new Set<string>();
      for (const file of filesIn(demoDir))
        walk(JSON.parse(textOf(file)), (key, inner) => {
          if (['concept', 'conceptSet'].includes(key) && typeof inner === 'string')
            named.add(inner);
        });
      expect(named.size).toBeGreaterThan(70);
      expect([...named].filter((id) => !(id in madeUpDictionary.concepts))).toEqual([]);
      const sources = new Set(Object.values(madeUpDictionary.concepts).map((one) => one.source));
      expect([...sources]).toEqual(['made-up']);
      for (const readings of [readDemo(forms), readDemo(forms, 'o3')])
        expect(m.heldByCause(readings)['H10'] ?? 0).toBe(0);
    },
  );
});

describe('the measure', () => {
  test(
    "fd-open-four: with the caller's mark, 3 of the 5 would open whole, and the two held are the cookbook and the mental health form",
    marks('fd-open-four'),
    () => {
      expect(m.judgeOpen(readDemo(forms, 'o3'))).toEqual([]);
    },
  );

  test(
    'fd-held-twelve: 12 or fewer entries are held in the cookbook, exactly 2 in the mental health form (the rules of its two scores), and none in the other three',
    marks('fd-held-twelve'),
    () => {
      expect(m.judgeHeld(readDemo(forms, 'o3'))).toEqual([]);
    },
  );

  test(
    'fd-held-named: every held entry says "not carried" and names its key and what was refused',
    marks('fd-held-named'),
    () => {
      expect(m.judgeNamed(readDemo(forms, 'o3'))).toEqual([]);
    },
  );

  test(
    'fd-three-features: the cookbook is held by the six features the rulings name and no other, each told as "not carried"; the mental health form by its helper alone; intents are reported, and held nowhere',
    marks('fd-three-features'),
    () => {
      expect(m.judgeFeatures(readDemo(forms, 'o3'), drawings())).toEqual([]);
    },
  );
});

describe('nothing is passed over in silence', () => {
  test(
    'fd-intents-told: intents are reported and never held; the mental health form is held by the rules of its two scores alone, its 13 places with `behaviours` are acted on, and without those two rules it opens whole',
    marks('fd-intents-told'),
    () => {
      const readings = readDemo(forms, 'o3');
      const reading = readings.find((one) => one.file === m.MENTAL_HEALTH);
      const text = JSON.parse(textOf(m.MENTAL_HEALTH)) as unknown;
      let places = 0;
      walk(text, (key) => (places += key === 'behaviours' ? 1 : 0));
      expect(places).toBe(13);
      const told = (last: string): Set<string> =>
        new Set(
          (reading?.reported ?? [])
            .filter((f) => m.saysNotCarried(f) && f.where.key?.split('.').at(-1) === last)
            .map((f) => f.where.question ?? f.where.page ?? 'the form'),
        );

      // Figure 3 of the restated prediction (docs/one-engine/experiment-rulings.md).
      expect(reading?.held.map((f) => [f.cause, f.where.question])).toEqual([
        ['H4', 'phq2Score'],
        ['H4', 'phq9TotalScore'],
      ]);

      // Figure 7: reported, never held; an entry for "*" is not reported, for it is acted on.
      const ofIntents = (list: m.Finding[] | undefined): m.Finding[] =>
        (list ?? []).filter((f) => m.featureOf(f, {}) === 'intents');
      expect(readings.flatMap((one) => ofIntents(one.held))).toEqual([]);
      expect(told('behaviours').size).toBe(0);
      expect(told('availableIntents').size).toBe(1);
      const cookbook = readings.find((one) => one.file === m.COOKBOOK);
      for (const one of [reading, cookbook])
        expect(
          ofIntents(one?.reported).filter(
            (f) => f.where.key === 'availableIntents' && m.saysNotCarried(f),
          ),
        ).toHaveLength(1);
      const named = ofIntents(cookbook?.reported)
        .filter((f) => f.where.question === 'eligibilityScreen' && m.saysNotCarried(f))
        .map((f) => f.what)
        .join('\n');
      for (const intent of ['COOKBOOK_BASELINE', 'COOKBOOK_FOLLOWUP'])
        expect(named).toMatch(new RegExp(`["\`]${intent}["\`]`));

      // Figure 8: three copies without the two rules: as written, spelled plainly, and stripped.
      interface Holder {
        id?: string;
        behaviours?: ({ intent: string } & Record<string, unknown>)[];
        questionOptions?: { calculate?: unknown };
      }
      const copy = (change: (holder: Holder) => void): string => {
        const form = structuredClone(text);
        const visit = (value: unknown): void => {
          if (value === null || typeof value !== 'object') return;
          const holder = value as Holder;
          if (['phq2Score', 'phq9TotalScore'].includes(holder.id ?? ''))
            delete holder.questionOptions?.calculate;
          if (holder.behaviours !== undefined) change(holder);
          for (const inner of Object.values(value)) visit(inner);
        };
        visit(form);
        return JSON.stringify(form);
      };
      const readCopy = (change: (holder: Holder) => void): ReturnType<typeof forms.readForm> =>
        forms.readForm(copy(change), madeUpDictionary, { dialect: 'o3' });
      const asWritten = readCopy(() => undefined);
      const plainly = readCopy((holder) => {
        for (const { intent, ...keys } of holder.behaviours ?? []) {
          expect(intent).toBe('*');
          Object.assign(holder, keys);
        }
        delete holder.behaviours;
      });
      const stripped = readCopy((holder) => delete holder.behaviours);
      expect(asWritten.report.held).toEqual([]);
      expect(asWritten.report.state).toMatch(/^would open whole/);
      expect(asWritten.model).toEqual(plainly.model);
      expect(asWritten.model).not.toEqual(stripped.model);
    },
  );

  test(
    'fd-every-question: every question of the five files is in the model, once and in order, or is named by a held entry',
    marks('fd-every-question'),
    () => {
      const wrong: string[] = [];
      for (const file of filesIn(demoDir)) {
        const { model, report } = forms.readForm(textOf(file), madeUpDictionary, { dialect: 'o3' });
        const inModel = model === null ? [] : allQuestions(model).map((q) => q.id);
        const held = new Set(report.held.map((f) => f.where.question));
        const inFile: string[] = [];
        const ofQuestions = (questions: { id: string; questions?: never[] }[]): void => {
          for (const q of questions) {
            inFile.push(q.id);
            ofQuestions(q.questions ?? []);
          }
        };
        const form = JSON.parse(textOf(file)) as {
          pages: { sections?: { questions?: { id: string }[] }[] }[];
        };
        for (const page of form.pages)
          for (const section of page.sections ?? []) ofQuestions(section.questions ?? []);
        for (const id of inFile)
          if (!inModel.includes(id) && !held.has(id)) wrong.push(`${file}: ${id} is nowhere`);
        const kept = inFile.filter((id) => inModel.includes(id));
        if (JSON.stringify(kept) !== JSON.stringify(inModel))
          wrong.push(`${file}: order or number`);
      }
      expect(wrong).toEqual([]);
    },
  );

  test(
    "fd-calcedd: the cookbook's rule `calcEDD(lmp)` is typed as a rule of its question, and holds nothing",
    marks('fd-calcedd'),
    () => {
      const { model, report } = forms.readForm(textOf(m.COOKBOOK), madeUpDictionary, {
        dialect: 'o3',
      });
      expect(report.held.filter((f) => f.where.question === 'computedEdd')).toEqual([]);
      const question = model && allQuestions(model).find((q) => q.id === 'computedEdd');
      const rule = question?.rules.find((one) => one.text.includes('calcEDD(lmp)'));
      expect(rule?.tree).toBeTruthy();
      expect(rule?.acts).toBe(true);
    },
  );
});

describe('the command that prints the measure', () => {
  test(
    'fd-command: `npm run forms:dialects` prints the measure the checks take, the same twice',
    marks('fd-command'),
    () => {
      const run = (): string =>
        execFileSync('npm', ['run', '--silent', 'forms:dialects'], {
          cwd: repoRoot,
          encoding: 'utf8',
          maxBuffer: 64 * 1024 * 1024,
        });
      const printed = run();
      expect(run()).toBe(printed);
      const marked = readDemo(forms, 'o3');
      const held = marked.reduce((sum, one) => sum + one.held.length, 0);
      expect(printed).toContain(
        `Would open whole: ${String(marked.filter(m.isOpen).length)} of 5.`,
      );
      expect(printed).toContain(`Entries held: ${String(held)} `);
      expect(printed).toMatch(/AMPATH's census: \d+, \d+, \d+\./);
      expect(printed).toMatch(/AMPATH's findings that moved: \d+\./);
      for (const one of marked)
        for (const f of one.held) expect(printed).toContain(m.say(one.file, f));
    },
  );
});
