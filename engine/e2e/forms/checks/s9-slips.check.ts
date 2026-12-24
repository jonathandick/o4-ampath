// The core's side of the mistakes planted in sprint 9 that no check caught
// (the design note, section 22g, items 3 and 5; docs/proposals/
// forms-sprint-9-faults.md, "The six slips"). Each stands beside the check that let it through, which
// is not changed. Written from the rows of specs/o4-forms-s9-amendment.md and what was planted; the
// engine's code was not read, but for the census command (e2e/forms/README.md, "Sprint 10's
// corrections"). Everything here is made up.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, test } from 'vitest';
import {
  MISSING,
  codedQuestion,
  dictionaryFile,
  forms,
  marks,
  read,
  readFile,
  repoRoot,
  type FormReport,
} from '../support/forms.js';
import { ENC, FIELDS, MALARIA, PULSE, edited, engine, type Plan6 } from '../support/s6.js';
import {
  FP_GROUP,
  at7,
  edit7,
  fill7,
  groupOf,
  opened,
  planned7,
  type Answers,
  type Json,
} from '../support/s7.js';
import { eightOf, hiddenWhen, num, refusedWhen } from '../support/s8.js';
import {
  END_TIME,
  SIGN_IN,
  SIGN_OUT,
  START_TIME,
  heldWithTimes,
  idOf,
  inZones,
  numberOn,
  oneOf,
  timeQuestion,
} from '../support/s9.js';
import type { QuestionState } from '../support/state.js';

// ---- An odd id that only a rule names.

const linesFor = (report: FormReport, id: string) =>
  report.reported.filter((f) => f.cause === 'P4' && f.what.includes(id));

describe('an id of odd length that only a rule names, told to the form’s author', () => {
  test(
    's9-Pf-rule: one line for each such id, in a hide rule and in a check of an answer, however many rules name it, saying at which question; none for an id of 36 characters there',
    marks('s9-Pf-rule'),
    () => {
      const [short, long, both] = [idOf(35, 'r'), idOf(37, 's'), idOf(34, 't')];
      const { report } = read(
        eightOf(
          codedQuestion('c1'),
          num('q0', hiddenWhen(`c1 === '${short}'`)),
          num('q1', refusedWhen(`c1 === '${long}'`, 'No')),
          num('q2', hiddenWhen(`c1 === '${both}' || c1 === '${MALARIA}'`)),
          num('q3', hiddenWhen(`c1 !== '${both}'`)),
        ),
      );
      expect(report.held).toEqual([]);
      for (const [odd, question] of [
        [short, 'q0'],
        [long, 'q1'],
        [both, 'q2'],
      ] as const) {
        const lines = linesFor(report, odd);
        expect(
          lines.map((f) => f.where.question),
          odd,
        ).toEqual([question]);
        expect(forms.printReport(report)).toContain(lines[0]?.what);
      }
      expect(linesFor(report, MALARIA)).toEqual([]);
      expect(report.reported.filter((f) => f.cause === 'P4')).toHaveLength(3);
    },
  );
  test(
    's9-Pf-rule-forms: the four of AMPATH’s forms that write such an id in a rule and nowhere else each have their line for it, and say so in the printed report',
    marks('s9-Pf-rule-forms'),
    () => {
      const LMP = '1a8a8b0b4-1350-11df-a1f1-0026b9348838';
      const ODD: Record<string, [id: string, question: string][]> = {
        'poc clinical encounter form v1.0.json': [
          ['1a899f04c-1350-11df-a1f1-0026b9348838', 'abdOmeNfinDinGs'],
          [LMP, 'lmPdAte'],
        ],
        'poc clinical encounter form v1.1.json': [[LMP, 'lmPdAte']],
        'poc clinical encounter form v1.2.json': [[LMP, 'lmPdAte']],
        'poc pre exposure prophylaxis initial encounter form v1.4.json': [
          ['fa8e484e-3f90-4a35-b64f-c60f256c3f', 'initialPrepDrugsPlan'],
        ],
      };
      for (const [file, odd] of Object.entries(ODD)) {
        const { report } = readFile(file);
        for (const [id, question] of odd) {
          const lines = linesFor(report, id);
          expect(
            lines.map((f) => f.where.question),
            `${file}: ${id}`,
          ).toEqual([question]);
          expect(forms.printReport(report)).toContain(lines[0]?.what);
        }
      }
    },
  );
});

// ---- The census: a form in use that the engine opens and the screen would refuse.

/**
 * The census over a folder and a list of forms in use, both made up. The screen refuses a form that
 * the engine opens when the core does not name a concept that the form needs, since the server is
 * then never asked for it. No form is so today; so `leftOut` stands a core in the real one's place,
 * alike in everything but that its `conceptsNamed` leaves out that one concept.
 */
function censusOf(inUse: Record<string, Json>, others: Record<string, Json>, leftOut = ''): string {
  const folder = mkdtempSync(path.join(tmpdir(), 'o4-census-'));
  try {
    mkdirSync(path.join(folder, 'forms'));
    for (const [name, form] of Object.entries({ ...inUse, ...others }))
      writeFileSync(path.join(folder, 'forms', `${name}.json`), JSON.stringify(form));
    // The survey's table, as the census reads it: from where the command is run.
    mkdirSync(path.join(folder, 'docs/proposals'), { recursive: true });
    const row = (name: string, i: number, grade: string): string =>
      `| ${String(i + 1)} | ${name} | 1.0 | yes | Made up | 24 Dec 2026 | ${grade} | - |`;
    writeFileSync(
      path.join(folder, 'docs/proposals/survey-ampath-forms-in-use-22-dec.md'),
      [
        '| # | Form | Version | Published | Evidence | Last changed | Grade | Engine today |',
        '| - | - | - | - | - | - | - | - |',
        ...Object.keys(inUse).map((name, i) => row(name, i, 'Likely in use')),
        ...Object.keys(others).map((name, i) => row(name, i + 90, 'No evidence')),
      ].join('\n'),
    );
    const core = pathToFileURL(path.join(repoRoot, 'packages/forms/src/index.ts')).href;
    writeFileSync(
      path.join(folder, 'core.mjs'),
      `import * as core from '${core}?real';
       export * from '${core}?real';
       export const conceptsNamed = (text) =>
         core.conceptsNamed(text).filter((id) => id !== '${leftOut}');`,
    );
    writeFileSync(
      path.join(folder, 'stand-in.mjs'),
      `import { registerHooks } from 'node:module';
       registerHooks({
         resolve(name, context, next) {
           const found = next(name, context);
           return found.url === '${core}'
             ? { ...found, format: 'module', url: '${pathToFileURL(path.join(folder, 'core.mjs')).href}' }
             : found;
         },
       });`,
    );
    return execFileSync(
      process.execPath,
      [
        '--import',
        path.join(folder, 'stand-in.mjs'),
        path.join(repoRoot, 'packages/forms/bin/census.mjs'),
        path.join(folder, 'forms'),
        dictionaryFile,
      ],
      { cwd: folder, encoding: 'utf8' },
    );
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

test(
  's9-Sa-differ: over a made-up list of three forms in use, one held and one that asks for a concept the core does not name, the census counts two that open and one that the screen would open; with that concept named, two and two; a form that is not in use is counted in neither',
  marks('s9-Sa-differ'),
  () => {
    const inUse = {
      'made up plain': eightOf(num('q0')),
      'made up with a pulse': eightOf(num('q0'), numberOn('pulse', PULSE)),
      'made up and held': eightOf(num('q0'), numberOn('none', MISSING)),
    };
    const others = { 'made up and not in use': eightOf(num('q0')) };
    const counts = (printed: string) =>
      [
        /^.*Forms in use that open: (\d+ of \d+)/m,
        /^.*Forms in use that the screen would open, with every concept on the server: (\d+ of \d+)/m,
      ].map((line) => line.exec(printed)?.[1]);
    expect(counts(censusOf(inUse, others))).toEqual(['2 of 3', '2 of 3']);
    expect(counts(censusOf(inUse, others, PULSE))).toEqual(['2 of 3', '1 of 3']);
  },
);

// ---- The day a visit began.

/** 20:00 on 23 Dec in New York; 01:00 on the 24th in UTC, 04:00 in Nairobi. */
const BEGAN = '2026-12-24T01:00:00.000+0000';
/** Forty minutes later: 20:40 on the 23rd in New York. */
const LATER = '2026-12-24T01:40:00.000Z';
/** A form of one number dated `day`, worked out in a visit that began then, and planned. */
function plannedOn(day: string, today: string, instant = LATER) {
  const facts = { visitStart: BEGAN };
  const answers = { ...ENC, encDate: day, q0: 70 };
  const w = fill7(opened(eightOf(num('q0'))).model, [answers], { day, facts });
  const fields = { ...FIELDS, visit: 'visit-made-up-1', visitStart: BEGAN };
  const plan = engine.planSave(w.model, w.state, w.answers, fields, { day: today, instant });
  return { plan, refused: at7(w, 'encDate').refused.map((r) => r.kind) };
}
const DAY_THERE: Record<string, string> = {
  UTC: '2026-12-24',
  'Africa/Nairobi': '2026-12-24',
  'America/New_York': '2026-12-23',
};

describe('the day a visit began is the day where she is', () => {
  test(
    's9-Za-visit: a visit begun at 20:00 in New York, a form of the same evening there: not refused as before the visit began, saved that evening or the morning after; the day before is; and in UTC and Nairobi, where it began on the 24th, a form of the 23rd is',
    marks('s9-Za-visit'),
    () =>
      inZones((zone) => {
        const began = DAY_THERE[zone] ?? '';
        const next = began === '2026-12-23' ? '2026-12-24' : '2026-12-25';
        for (const [today, instant] of [
          [began, LATER],
          [next, `${next}T15:00:00.000Z`],
        ] as const) {
          const where = `${zone}, on ${today}`;
          const same = plannedOn(began, today, instant);
          expect(same.refused, where).toEqual([]);
          expect(same.plan.planned, `${where}: ${JSON.stringify(same).slice(0, 300)}`).toBe(true);
          const before = zone === 'America/New_York' ? '2026-12-22' : '2026-12-23';
          const { plan, refused } = plannedOn(before, today, instant);
          expect(refused, where).toEqual(['beforeVisit']);
          expect(plan.planned, where).toBe(false);
          if (plan.planned) return;
          expect(
            plan.stops.map((s) => s.question),
            where,
          ).toContain('encDate');
          expect(plan.stops[0]?.message, where).toMatch(/before this visit began/);
        }
      }),
  );
  test(
    's9-Za-visit-words: a form dated before it is refused with the day and hour the visit began by the clock where she is: 23 Dec 2026, 20:00 in New York, 24 Dec 2026, 04:00 in Nairobi',
    marks('s9-Za-visit-words'),
    () =>
      inZones((zone) => {
        const { plan } = plannedOn('2026-12-20', DAY_THERE[zone] ?? '');
        if (plan.planned) throw new Error(`${zone}: planned`);
        const began = {
          UTC: '24 Dec 2026, 01:00',
          'Africa/Nairobi': '24 Dec 2026, 04:00',
          'America/New_York': '23 Dec 2026, 20:00',
        }[zone];
        expect(plan.stops[0]?.message, zone).toContain(`before this visit began, ${began ?? '?'}`);
      }),
  );
});

// ---- The date of a saved form that holds a time.

test(
  's9-Fb-date: the date of a saved form changed, and a number with it, so that every answer goes again: each time she did not touch goes as the clock said it, 10:30, and never as the server wrote it, in rows too',
  marks('s9-Fb-date'),
  () => {
    const [IN, OUT] = ['anesthesiaDateTime', 'leavesDateTime'];
    const { model } = opened(
      eightOf(
        oneOf(SIGN_IN, IN),
        oneOf(SIGN_OUT, OUT),
        num('q0'),
        groupOf('g', 'Rows', FP_GROUP, [timeQuestion('at')], 'repeating'),
      ),
    );
    const times = { [IN]: '10:30', [OUT]: '11:45', 'at#0': '00:05', 'at#1': '23:59' };
    const plan: Plan6 = planned7(fill7(model, [{ ...ENC, q0: 70, ...times }]));
    const day = '2026-12-21';
    for (const offset of ['+0000', '+0300', '-0500']) {
      const held = heldWithTimes(plan, offset);
      const edit = edited(edit7(model, held, [{ encDate: day, q0: 71 }], { day }));
      expect(edit.encounter?.['date'], offset).toMatchObject({ sent: day });
      const sent = edit.replace as { path: string; concept: string; value: unknown }[];
      const byPlace = Object.fromEntries(sent.map((o) => [o.path, [o.concept, o.value]]));
      expect(byPlace, offset).toMatchObject({
        [`o4-forms-${IN}`]: [START_TIME, '10:30'],
        [`o4-forms-${OUT}`]: [END_TIME, '11:45'],
        'o4-forms-at-0': [START_TIME, '00:05'],
        'o4-forms-at-1': [START_TIME, '23:59'],
      });
      expect(JSON.stringify(edit), offset).not.toContain('1970');
    }
  },
);

// ---- Which row a sum waits on.

test(
  's9-Cd-cause-row: a group of two rows whose sum cannot be worked out in one of them only: the cause names the empty question of that row, by its address, and the other row has none',
  marks('s9-Cd-cause-row'),
  () => {
    const sum = num('r2');
    const { model } = opened(
      eightOf(
        groupOf(
          'g',
          'Rows',
          FP_GROUP,
          [
            numberOn('r0', PULSE),
            num('r1'),
            {
              ...sum,
              questionOptions: {
                ...(sum['questionOptions'] as Json),
                calculate: { calculateExpression: 'r0 + r1' },
              },
            },
          ],
          'repeating',
        ),
      ),
    );
    const causes = (answers: Answers): unknown[] => {
      const w = fill7(model, [{ ...ENC, ...answers }]);
      return ['r2#0', 'r2#1'].map(
        (address) => (at7(w, address).calculation as Cause | undefined)?.cause,
      );
    };
    type Cause = QuestionState['calculation'] & { cause?: unknown };
    const whole = { 'r0#0': 60, 'r1#0': 10, 'r0#1': 80, 'r1#1': 20 };
    expect(causes(whole)).toEqual([undefined, undefined]);
    for (const [empty, at] of [
      ['r0#1', 1],
      ['r1#1', 1],
      ['r0#0', 0],
    ] as const) {
      const expected: unknown[] = [undefined, undefined];
      expected[at] = { kind: 'empty', question: empty };
      expect(causes({ ...whole, [empty]: null }), empty).toEqual(expected);
    }
  },
);
