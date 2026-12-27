// No answer is left out of a save without a word: question by question, over every form in use
// (docs/forms/nested-groups-finding.md, at the top of the repository, section 5, the checks sitting,
// item 1). The core alone: no server. Written from that page; the engine's code was not read.
//
// For each question that is saved as an observation: answers that show it are looked for, it is
// answered, and the plan is asked for it. It is there, with its value and inside the groups the form
// writes it in, or a stop names it. A form does not end at its first failure, as it does in the count
// (e2e/forms-count). A question that no answers tried show is on the list this prints, not passed;
// the list is kept in e2e/forms/not-shown.json, and a question that is not on it must be shown.
// NESTED_SEARCH=1 looks again for those on the list (a minute and a half more).
//
// A form that is held for a group inside a group keeps the page's rule too: it loses nothing. So the
// checks of the forms that have one go green with the hold, and go on holding once they open again.
// The same is so of the one form with dates with a time (section 7).
import { appendFileSync, mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { describe, expect, test } from 'vitest';
import { formFiles, marks, readFile } from '../support/forms.js';
import { formsInUse } from '../support/s9.js';
import { nestedIn, notHeldFor, walk, type Walked } from '../support/nested.js';
import { notHeldForTime } from '../support/sweep.js';

const notShown = JSON.parse(
  readFileSync(path.join(import.meta.dirname, '..', 'not-shown.json'), 'utf8'),
) as { forms: Record<string, Record<string, string>> };
const RESULTS = path.join(import.meta.dirname, '..', '.results');

const slug = (file: string): string =>
  file.replace(/^poc |\.json$/gi, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/-$/, ''); // prettier-ignore
/** The forms in use that do not open, each for a cause of its own that is not a group's. */
const SHUT = [
  'poc children nutrition form v1.0.json',
  'poc counselling form v1.0.json',
  'poc defaulter tracing form v1.2.json',
  'poc ebola screening form v1.0.json',
  'poc intra-dialytic monitoring tool v1.0.json',
  'poc mdt form v1.3.json',
  'poc nutrition assessment form v1.1.json',
  'poc tb treatment form v1.1.json',
  'poc telecare form v1.4.json',
  'poc theatre nursing notes v1.0.json',
  'poc who labour care guide v1.0.json',
];
/** The page's count, section 1: the forms in use, open on 27 Dec 2026, with a group inside a group. */
const NESTED = [
  'poc anc initial visit form v1.0.json',
  'poc anc return visit form v1.0.json',
  'poc pediatric return encounter form v2.1.json',
  'poc pnc initial visit form v1.0.json',
  'poc pnc return visit form v1.1.json',
];
/** The page's section 7: a date with a time is planned without its time. It is held for that. */
const TIMED = 'poc pre operation checklist clinical form v1.0.json';
const TIMES = ['timeGiven', 'regularMedicationTimeGiven', 'timeArrivedReception'];

/** Null where a form is held for one of the page's two holds: the time's for the one form with times. */
const whyShut = (file: string): string | null =>
  (file === TIMED ? notHeldForTime : notHeldFor)(readFile(file));

/** Goes through a form, and prints what could not be gone through. */
function through(file: string): Walked | null {
  const r = readFile(file);
  if (r.report.held.length > 0 || !r.model) return null;
  const listed = Object.keys(notShown.forms[file] ?? {});
  const again = process.env['NESTED_SEARCH'] === '1';
  const w = again ? walk(r.model, [], 300) : walk(r.model, listed);
  const lines = w.notShown.map((x) => `  ${x.address} (${JSON.stringify(x.label)}): ${x.why}`);
  if (lines.length > 0) {
    const said = `${file}: ${String(lines.length)} questions NOT gone through\n${lines.join('\n')}\n`;
    process.stderr.write(said);
    mkdirSync(RESULTS, { recursive: true });
    appendFileSync(path.join(RESULTS, 'not-shown.txt'), said);
  }
  return w;
}
/** What a form in use must keep, all of it said at once. */
function holds(file: string, w: Walked): void {
  expect(w.through.length, 'nothing was gone through').toBeGreaterThan(0);
  expect(w.lost, 'shown and answered, not in what is sent, and nothing says so').toEqual([]);
  const listed = Object.keys(notShown.forms[file] ?? {});
  const missed = w.notShown.map((x) => x.address).filter((a) => !listed.includes(a));
  expect(missed, 'not shown by any answers tried, and not on not-shown.json').toEqual([]);
}

describe('every answer shown and given is in the plan, or a stop names it', () => {
  for (const file of formsInUse().filter((f) => !SHUT.includes(f))) {
    const id = `in-plan-${slug(file)}`;
    test(`${id}: ${file}, question by question`, marks(id), () => {
      const w = through(file);
      if (w) holds(file, w);
      else expect(whyShut(file), 'it does not open').toBeNull();
    });
  }
  // The forms whose own check waits: what the page's count does not name is held already.
  for (const file of [...NESTED, TIMED]) {
    const id = `in-plan-outside-${slug(file)}`;
    test(
      `${id}: ${file}, every question but the counted ones: none outside the count is lost`,
      marks(id),
      () => {
        const w = through(file);
        const counted = (x: { address: string; nested: boolean }): boolean =>
          x.nested || (file === TIMED && TIMES.includes(x.address));
        if (w) holds(file, { ...w, lost: w.lost.filter((x) => !counted(x)) });
        else expect(whyShut(file), 'it does not open').toBeNull();
      },
    );
  }
  test(
    'in-plan-shut: the forms in use that do not open today: one that has come to open loses no answer without a word; what no answers tried show is printed',
    marks('in-plan-shut'),
    () => {
      for (const file of SHUT) {
        const w = through(file);
        if (w) expect(w.lost, `${file}: lost, and nothing says so`).toEqual([]);
      }
    },
  );
});

describe('the page’s count, from AMPATH’s files', () => {
  test(
    'nested-count: 71 questions of 8 forms are in a group inside a group, 53 of 6 in use; the five that open are the five named here',
    marks('nested-count'),
    () => {
      const counted = (files: string[]): [forms: number, questions: number] => {
        const each = files.map((f) => nestedIn(f).length).filter((n) => n > 0);
        return [each.length, each.reduce((sum, n) => sum + n, 0)];
      };
      const inUse = formsInUse();
      expect(inUse).toHaveLength(72);
      expect(counted(formFiles())).toEqual([8, 71]);
      expect(counted(inUse)).toEqual([6, 53]);
      expect(inUse.filter((f) => !SHUT.includes(f) && nestedIn(f).length > 0).sort()).toEqual(
        NESTED,
      );
    },
  );
  test(
    'nested-others-open: the 55 forms in use that open and have no group inside a group and no date with a time open still',
    marks('nested-others-open'),
    () => {
      const others = formsInUse().filter(
        (f) => !SHUT.includes(f) && !NESTED.includes(f) && f !== TIMED,
      );
      expect(others).toHaveLength(55);
      const held = others.filter((f) => readFile(f).report.held.length > 0);
      expect(held).toEqual([]);
    },
  );
});
